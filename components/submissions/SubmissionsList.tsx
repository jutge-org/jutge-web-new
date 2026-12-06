'use client'

import type { RowClickedEvent } from 'ag-grid-community'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import type { ReactNode } from 'react'
import { SearchIcon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { fetchProblemSubmissionsRowsAction, fetchSubmissionsRowsAction } from '@/lib/data/submissionsActions'
import { AgTableAutoHeight, AgTableFull } from '@/components/administrator/AgTable'
import { CompilerLink, VerdictLink } from '@/components/documentation/ReferenceLink'
import { EmailAddressText } from '@/components/general/EmailAddressText'
import { JutgeIllustratedEmptyState } from '@/components/general/JutgeIllustratedEmptyState'
import { ProblemIconImage } from '@/components/problems/ProblemIconImage'
import { ProblemIdLabel } from '@/components/problems/ProblemIdLabel'
import { useSiteMode } from '@/components/SiteModeProvider'
import { SubmissionsListToolbar } from '@/components/submissions/SubmissionsListToolbar'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
    DEFAULT_SUBMISSIONS_COLUMN_VISIBILITY,
    LIVE_SUBMISSIONS_COLUMN_VISIBILITY,
    PENDING_SUBMISSION_REFRESH_INTERVAL_MS,
    PENDING_SUBMISSION_REFRESH_MAX_COUNT,
    type ProblemSubmissionRow,
    type SubmissionRow,
    type SubmissionsColumnField,
    type SubmissionsColumnVisibility,
    type SubmissionsVerdictFilter,
    buildProblemSubmissionSearchHaystack,
    filterSubmissions,
    tallySubmissionOkKo,
} from '@/lib/submissions'
import { cn } from '@/lib/utils'
import { Skeleton } from '../ui/skeleton'

dayjs.extend(relativeTime)

type SubmissionsListProps =
    | {
          rows: SubmissionRow[]
          variant?: 'default'
          showHelp?: boolean
          showAnnotationColumn?: boolean
          showToolbar?: boolean
          /** Column header filters when the toolbar is hidden (defaults to same as `showToolbar`). */
          columnFilters?: boolean
          loading?: boolean
          onRefreshPending?: () => Promise<SubmissionRow[]>
          emptyMessage?: string
          tutorLatestLimit?: {
              limit: number
              onLimitChange: (limit: number) => void
          }
          toolbarLeadingActions?: ReactNode
      }
    | {
          rows: ProblemSubmissionRow[]
          variant: 'problem'
          problemNm: string
          showHelp?: boolean
          loading?: boolean
          onRefreshPending?: () => Promise<ProblemSubmissionRow[]>
          emptyMessage?: string
      }

export function SubmissionsList(props: SubmissionsListProps) {
    const {
        rows: initialRows,
        variant = 'default',
        showHelp = false,
        loading = false,
        onRefreshPending,
        emptyMessage,
    } = props
    const showAnnotationColumn = props.variant === 'problem' ? true : (props.showAnnotationColumn ?? true)
    const showToolbar = props.variant === 'problem' ? true : (props.showToolbar ?? true)
    const enableColumnFilters =
        props.variant === 'problem' ? showToolbar : (props.columnFilters ?? showToolbar)
    const tutorLatestLimit = props.variant === 'problem' ? undefined : props.tutorLatestLimit
    const toolbarLeadingActions = props.variant === 'problem' ? undefined : props.toolbarLeadingActions
    const problemNm = props.variant === 'problem' ? props.problemNm : undefined
    const site = useSiteMode()
    const router = useRouter()
    const [rows, setRows] = useState(initialRows)
    const [searchQuery, setSearchQuery] = useState('')
    const [verdictFilter, setVerdictFilter] = useState<SubmissionsVerdictFilter>('all')
    const [columnVisibility, setColumnVisibility] = useState<SubmissionsColumnVisibility>(
        showAnnotationColumn ? DEFAULT_SUBMISSIONS_COLUMN_VISIBILITY : LIVE_SUBMISSIONS_COLUMN_VISIBILITY,
    )
    const [refreshing, setRefreshing] = useState(false)

    useEffect(() => {
        setRows(initialRows)
    }, [initialRows])

    const handleRefresh = useCallback(async () => {
        if (!onRefreshPending || refreshing) return
        setRefreshing(true)
        try {
            const nextRows = await onRefreshPending()
            setRows(nextRows)
        } finally {
            setRefreshing(false)
        }
    }, [onRefreshPending, refreshing])

    const hasPending = rows.some((row) => row.verdict === 'Pending')

    useEffect(() => {
        if (!hasPending) return

        let refreshCount = 0
        const intervalId = window.setInterval(async () => {
            refreshCount += 1

            const nextRows = onRefreshPending
                ? await onRefreshPending()
                : problemNm !== undefined
                  ? await fetchProblemSubmissionsRowsAction(problemNm)
                  : await fetchSubmissionsRowsAction()

            setRows(nextRows)

            if (
                refreshCount >= PENDING_SUBMISSION_REFRESH_MAX_COUNT ||
                !nextRows.some((row) => row.verdict === 'Pending')
            ) {
                window.clearInterval(intervalId)
            }
        }, PENDING_SUBMISSION_REFRESH_INTERVAL_MS)

        return () => window.clearInterval(intervalId)
    }, [hasPending, onRefreshPending, problemNm])

    const visibleRows = useMemo(() => {
        if (variant === 'problem') {
            return filterSubmissions(
                rows as ProblemSubmissionRow[],
                searchQuery,
                verdictFilter,
                buildProblemSubmissionSearchHaystack,
            )
        }

        return filterSubmissions(rows as SubmissionRow[], searchQuery, verdictFilter)
    }, [rows, searchQuery, verdictFilter, variant])

    const okKoCounts = useMemo(() => tallySubmissionOkKo(rows), [rows])
    const showStudentEmail = variant === 'default' && rows.some((row) => row.studentEmail)
    const liveCompactTable = variant === 'default' && site.kind !== 'normal' && !showAnnotationColumn
    const evenControllerColumns = liveCompactTable && showStudentEmail
    const liveSingleStudentTable = liveCompactTable && !showStudentEmail
    const narrowProblemColumn = variant === 'default' && site.kind !== 'normal'
    const liveControllerSubmissions = liveCompactTable

    const onRowClicked = useCallback(
        (event: RowClickedEvent<SubmissionRow>) => {
            const href = event.data?.submissionHref
            if (!liveControllerSubmissions || !href) return
            const target = event.event?.target
            if (target instanceof HTMLElement && target.closest('a')) return
            router.push(href)
        },
        [liveControllerSubmissions, router],
    )

    function handleColumnVisibilityChange(field: SubmissionsColumnField, visible: boolean) {
        setColumnVisibility((current) => ({ ...current, [field]: visible }))
    }

    const colDefs = useMemo(
        () => [
            ...(showStudentEmail
                ? [
                      {
                          field: 'studentEmail',
                          headerName: 'Student',
                          ...(evenControllerColumns ? { flex: 1, minWidth: 160 } : { width: 220 }),
                          sortable: true,
                          filter: enableColumnFilters,
                          cellRenderer: (params: { data: SubmissionRow }) =>
                              params.data.studentEmail ? (
                                  <EmailAddressText email={params.data.studentEmail} className="text-sm" />
                              ) : null,
                          valueGetter: (params: { data: SubmissionRow }) => params.data.studentEmail ?? '',
                      },
                  ]
                : []),
            variant === 'problem'
                ? {
                      field: 'language_id',
                      headerName: 'Language',
                      width: 120,
                      sortable: true,
                      filter: enableColumnFilters,
                      hide: !columnVisibility.language_id,
                      cellRenderer: (params: { data: ProblemSubmissionRow }) => (
                          <Tooltip>
                              <TooltipTrigger asChild>
                                  <Link
                                      href={params.data.languageHref}
                                      className="text-sm hover:text-primary hover:underline"
                                  >
                                      {params.data.language_id}
                                  </Link>
                              </TooltipTrigger>
                              <TooltipContent side="top">{params.data.languageTitle}</TooltipContent>
                          </Tooltip>
                      ),
                      valueGetter: (params: { data: ProblemSubmissionRow }) => params.data.language_id,
                  }
                : {
                      field: 'problem_id',
                      headerName: 'Problem',
                      ...(liveSingleStudentTable
                          ? { flex: 1, minWidth: 100 }
                          : narrowProblemColumn
                            ? { width: 120 }
                            : { width: 130 }),
                      sortable: true,
                      filter: enableColumnFilters,
                      hide: !columnVisibility.problem_id,
                      cellStyle: { display: 'flex', alignItems: 'center' },
                      cellRenderer: (params: { data: SubmissionRow }) => (
                          <Tooltip>
                              <TooltipTrigger asChild>
                                  <Link
                                      href={params.data.problemHref}
                                      className="inline-flex min-w-0 items-center gap-1.5 text-sm hover:text-primary hover:underline"
                                  >
                                      {params.data.iconUrl ? (
                                          <ProblemIconImage
                                              iconUrl={params.data.iconUrl}
                                              size="2xs"
                                              className="shrink-0"
                                          />
                                      ) : null}
                                      <ProblemIdLabel problemId={params.data.problem_id} />
                                  </Link>
                              </TooltipTrigger>
                              <TooltipContent side="top">{params.data.problemTitle}</TooltipContent>
                          </Tooltip>
                      ),
                      valueGetter: (params: { data: SubmissionRow }) => params.data.problem_id,
                  },
            {
                field: 'submission_id',
                headerName: evenControllerColumns || liveSingleStudentTable ? 'Sub' : 'Submission',
                width: evenControllerColumns || liveSingleStudentTable ? 84 : 130,
                sortable: true,
                filter: enableColumnFilters,
                hide: !columnVisibility.submission_id,
                cellRenderer: (params: { data: SubmissionRow }) => (
                    <Link href={params.data.submissionHref} className="text-sm hover:text-primary hover:underline">
                        {params.data.submission_id}
                    </Link>
                ),
            },
            {
                field: 'verdict',
                headerName: 'Verdict',
                ...(liveSingleStudentTable
                    ? { flex: 2, minWidth: 220 }
                    : { width: evenControllerColumns ? 200 : showAnnotationColumn ? 160 : 120 }),
                sortable: true,
                filter: enableColumnFilters,
                hide: !columnVisibility.verdict,
                cellStyle: { display: 'flex', alignItems: 'center' },
                cellRenderer: (params: { data: SubmissionRow }) => (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <span className="inline-flex min-w-0 items-center gap-1.5 leading-none">
                                {params.data.verdictEmoji ? (
                                    <span
                                        aria-hidden
                                        className={
                                            params.data.verdict === 'Pending' ? 'shrink-0 animate-pulse' : 'shrink-0'
                                        }
                                    >
                                        {params.data.verdictEmoji}
                                    </span>
                                ) : null}
                                <VerdictLink verdictId={params.data.verdict} className="shrink-0 leading-none" />
                                {params.data.verdict_info ? (
                                    <span className="min-w-0 truncate text-xs text-muted-foreground">
                                        {params.data.verdict_info}
                                    </span>
                                ) : null}
                            </span>
                        </TooltipTrigger>
                        <TooltipContent side="left" className="flex flex-col">
                            <p>{params.data.verdictFullName}</p>
                            {params.data.verdict_info ? <p className="text-xs">({params.data.verdict_info})</p> : null}
                        </TooltipContent>
                    </Tooltip>
                ),
                valueGetter: (params: { data: SubmissionRow }) =>
                    params.data.verdict_info
                        ? `${params.data.verdict} ${params.data.verdict_info}`
                        : params.data.verdict,
            },
            {
                field: 'compiler_id',
                headerName: 'Compiler',
                width: evenControllerColumns || liveSingleStudentTable ? 100 : 120,
                sortable: true,
                filter: enableColumnFilters,
                hide: !columnVisibility.compiler_id,
                cellStyle: { display: 'flex', alignItems: 'center' },
                cellRenderer: (params: { data: SubmissionRow }) => (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <span className="inline-flex items-center leading-none">
                                <CompilerLink compilerId={params.data.compiler_id} className="leading-none" />
                            </span>
                        </TooltipTrigger>
                        <TooltipContent side="top">{params.data.compilerFullName}</TooltipContent>
                    </Tooltip>
                ),
                valueGetter: (params: { data: SubmissionRow }) => params.data.compiler_id,
            },
            {
                field: 'time_inMs',
                headerName: 'Time',
                ...(evenControllerColumns || liveSingleStudentTable ? { flex: 1, minWidth: 132 } : { width: 180 }),
                sortable: true,
                filter: enableColumnFilters,
                hide: !columnVisibility.time_inMs,
                sort: 'desc',
                cellRenderer: (params: { data: SubmissionRow }) => (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <span>{dayjs(params.data.time_inMs).fromNow()}</span>
                        </TooltipTrigger>
                        <TooltipContent side="top">{params.data.time_in}</TooltipContent>
                    </Tooltip>
                ),
                valueGetter: (params: { data: SubmissionRow }) => params.data.time_inMs,
            },
            ...(showAnnotationColumn
                ? [
                      {
                          field: 'annotation',
                          headerName: 'Annotation',
                          flex: 1,
                          sortable: true,
                          filter: enableColumnFilters,
                          hide: !columnVisibility.annotation,
                          cellRenderer: (params: { data: SubmissionRow }) =>
                              params.data.annotation ? (
                                  <span className="text-muted-foreground">{params.data.annotation}</span>
                              ) : null,
                          valueGetter: (params: { data: SubmissionRow }) => params.data.annotation ?? '',
                      },
                  ]
                : []),
        ],
        [
            columnVisibility,
            evenControllerColumns,
            liveSingleStudentTable,
            narrowProblemColumn,
            enableColumnFilters,
            showAnnotationColumn,
            showStudentEmail,
            variant,
        ],
    )

    if (loading) {
        return (
            <div className="flex flex-col gap-4">
                {showToolbar ? (
                    <SubmissionsListToolbar
                        variant={variant}
                        searchQuery={searchQuery}
                        onSearchQueryChange={setSearchQuery}
                        verdictFilter={verdictFilter}
                        onVerdictFilterChange={setVerdictFilter}
                        columnVisibility={columnVisibility}
                        onColumnVisibilityChange={handleColumnVisibilityChange}
                        showHelp={showHelp}
                        showAnnotationColumn={showAnnotationColumn}
                        tutorLatestLimit={tutorLatestLimit}
                        onRefresh={onRefreshPending ? handleRefresh : undefined}
                        refreshing={refreshing}
                        leadingActions={toolbarLeadingActions}
                    />
                ) : null}
                <div
                    aria-busy="true"
                    aria-label="Loading submissions"
                    className="flex min-h-64 items-center justify-center border border-dashed border-border bg-muted/20"
                >
                    <Spinner className="size-8 text-muted-foreground" />
                </div>
            </div>
        )
    }

    if (rows.length === 0) {
        const description =
            emptyMessage ??
            (variant === 'problem' ? 'You have not submitted any solution to this problem yet.' : 'No submissions yet.')
        if (!showToolbar) {
            return <p className="px-4 py-8 text-center text-sm text-muted-foreground">{description}</p>
        }
        if (variant === 'default' && site.kind !== 'normal') {
            if (tutorLatestLimit) {
                return (
                    <div className="flex flex-col gap-4">
                        <SubmissionsListToolbar
                            variant={variant}
                            searchQuery={searchQuery}
                            onSearchQueryChange={setSearchQuery}
                            verdictFilter={verdictFilter}
                            onVerdictFilterChange={setVerdictFilter}
                            columnVisibility={columnVisibility}
                            onColumnVisibilityChange={handleColumnVisibilityChange}
                            showHelp={showHelp}
                            showAnnotationColumn={showAnnotationColumn}
                            tutorLatestLimit={tutorLatestLimit}
                            onRefresh={handleRefresh}
                            refreshing={refreshing}
                            leadingActions={toolbarLeadingActions}
                        />
                        <JutgeIllustratedEmptyState title="No submissions" description={description} />
                    </div>
                )
            }
            return <JutgeIllustratedEmptyState title="No submissions" description={description} />
        }
        return <p className="w-full border p-12 text-sm text-muted-foreground text-center">{description}</p>
    }

    return (
        <div className={cn('flex flex-col', showToolbar ? 'gap-4' : 'gap-0')}>
            {showToolbar ? (
                <SubmissionsListToolbar
                    variant={variant}
                    searchQuery={searchQuery}
                    onSearchQueryChange={setSearchQuery}
                    verdictFilter={verdictFilter}
                    onVerdictFilterChange={setVerdictFilter}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={handleColumnVisibilityChange}
                    visibleCount={visibleRows.length}
                    totalCount={rows.length}
                    okCount={okKoCounts.ok}
                    koCount={okKoCounts.ko}
                    showHelp={showHelp}
                    showAnnotationColumn={showAnnotationColumn}
                    tutorLatestLimit={tutorLatestLimit}
                    onRefresh={onRefreshPending ? handleRefresh : undefined}
                    refreshing={refreshing}
                    leadingActions={toolbarLeadingActions}
                />
            ) : null}

            {showToolbar && visibleRows.length === 0 ? (
                <Empty className="border border-dashed border-border bg-muted/20 py-12">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <SearchIcon aria-hidden />
                        </EmptyMedia>
                        <EmptyTitle>No matching submissions</EmptyTitle>
                        <EmptyDescription>
                            Try a different search term, adjust filters, or clear the search box.
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <TooltipProvider>
                    <div
                        className={cn(
                            !showToolbar && '[&_.ag-root-wrapper]:border-0 [&_.ag-cell]:overflow-visible',
                            liveControllerSubmissions && '[&_.ag-row]:cursor-pointer',
                        )}
                    >
                        {showToolbar ? (
                            <AgTableFull
                                rowData={visibleRows}
                                columnDefs={colDefs}
                                onRowClicked={liveControllerSubmissions ? onRowClicked : undefined}
                            />
                        ) : (
                            <AgTableAutoHeight
                                rowData={visibleRows}
                                columnDefs={colDefs}
                                onRowClicked={liveControllerSubmissions ? onRowClicked : undefined}
                                wrapperBorder={false}
                                themeParams={{
                                    backgroundColor: 'var(--card)',
                                    oddRowBackgroundColor: 'var(--card)',
                                    chromeBackgroundColor: 'var(--card)',
                                }}
                            />
                        )}
                    </div>
                </TooltipProvider>
            )}
        </div>
    )
}
