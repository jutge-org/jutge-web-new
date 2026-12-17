'use client'

import { AgTableFull } from '@/components/administrator/AgTable'
import { PageSpinner } from '@/components/ClientGates'
import SmoothButton from '@/components/smoothui/smooth-button'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { fetchAdminProfilerEndpoints } from '@/lib/administrator/client'
import {
    collectProfilerJutgeAiAppliedFilters,
    saveProfilerJutgeAiContext,
} from '@/lib/administrator/profilerJutgeAi'
import {
    profilerYearOptions,
    readProfilerToolbarPrefs,
    writeProfilerToolbarPrefs,
} from '@/lib/administrator/profilerToolbarPrefs'
import type { EndpointProfilerRow } from '@/lib/jutge_api_client'
import { cn } from '@/lib/utils'
import type { ColDef, GridApi, GridReadyEvent, ValueFormatterParams } from 'ag-grid-community'
import {
    BotIcon,
    CheckIcon,
    DownloadIcon,
    EraserIcon,
    FunnelIcon,
    HashIcon,
    PercentIcon,
    RotateCwIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

function formatNumber(value: number): string {
    if (!Number.isFinite(value)) return '—'
    return value.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

function sumField(rows: EndpointProfilerRow[], field: 'queries' | 'tot'): number {
    let total = 0
    for (const row of rows) {
        total += row[field]
    }
    return total
}

function sumProfilerDenominators(rows: EndpointProfilerRow[]): { queryTotal: number; durationTotal: number } {
    return { queryTotal: sumField(rows, 'queries'), durationTotal: sumField(rows, 'tot') }
}

function sumProfilerDenominatorsFromGrid(api: GridApi<EndpointProfilerRow>): {
    queryTotal: number
    durationTotal: number
} {
    let queryTotal = 0
    let durationTotal = 0
    api.forEachNodeAfterFilter((node) => {
        const data = node.data
        if (!data) return
        queryTotal += data.queries
        durationTotal += data.tot
    })
    return { queryTotal, durationTotal }
}

function compileExcludePatterns(text: string): { patterns: RegExp[]; invalidLineNumbers: number[] } {
    const patterns: RegExp[] = []
    const invalidLineNumbers: number[] = []
    const lines = text.split('\n')
    for (let index = 0; index < lines.length; index++) {
        const line = lines[index]?.trim() ?? ''
        if (!line) continue
        try {
            patterns.push(new RegExp(line))
        } catch {
            invalidLineNumbers.push(index + 1)
        }
    }
    return { patterns, invalidLineNumbers }
}

function endpointMatchesAnyPattern(endpoint: string, patterns: RegExp[]): boolean {
    for (const pattern of patterns) {
        const flags = pattern.flags.replace(/[gy]/g, '')
        if (new RegExp(pattern.source, flags).test(endpoint)) return true
    }
    return false
}

function filterProfilerRows(rows: EndpointProfilerRow[], patterns: RegExp[]): EndpointProfilerRow[] {
    if (patterns.length === 0) return rows
    return rows.filter((row) => !endpointMatchesAnyPattern(row.endpoint, patterns))
}

export default function ProfilerView() {
    const currentYear = new Date().getFullYear()
    const yearOptions = useMemo(() => profilerYearOptions(currentYear), [currentYear])
    const initialToolbarPrefsRef = useRef(readProfilerToolbarPrefs(currentYear))

    const [year, setYear] = useState(initialToolbarPrefsRef.current.year)
    const [month, setMonth] = useState(initialToolbarPrefsRef.current.month)
    const [rows, setRows] = useState<EndpointProfilerRow[] | null>(null)
    const [loading, setLoading] = useState(true)
    const [showPercentages, setShowPercentages] = useState(initialToolbarPrefsRef.current.showPercentages)
    const [resetCacheOnNextRefresh, setResetCacheOnNextRefresh] = useState(false)
    const [excludePatternsText, setExcludePatternsText] = useState(initialToolbarPrefsRef.current.excludePatternsText)
    const [excludeFilterDialogOpen, setExcludeFilterDialogOpen] = useState(false)
    const [draftExcludePatternsText, setDraftExcludePatternsText] = useState('')

    const load = useCallback(async (reset_cache: boolean) => {
        setLoading(true)
        try {
            const data = await fetchAdminProfilerEndpoints({ year, month, reset_cache })
            setRows(data)
            if (reset_cache) {
                setResetCacheOnNextRefresh(false)
            }
        } catch {
            toast.error('Could not load profiler endpoints.')
            setRows([])
        } finally {
            setLoading(false)
        }
    }, [year, month])

    useEffect(() => {
        void load(false)
    }, [load])

    useEffect(() => {
        writeProfilerToolbarPrefs({ year, month, showPercentages, excludePatternsText })
    }, [year, month, showPercentages, excludePatternsText])

    const excludePatterns = useMemo(
        () => compileExcludePatterns(excludePatternsText).patterns,
        [excludePatternsText],
    )
    const hasExcludeFilter = excludePatterns.length > 0

    const visibleRows = useMemo(
        () => (rows ? filterProfilerRows(rows, excludePatterns) : []),
        [rows, excludePatterns],
    )

    const gridApiRef = useRef<GridApi<EndpointProfilerRow> | null>(null)
    const [percentDenominators, setPercentDenominators] = useState(() =>
        sumProfilerDenominators([]),
    )

    const syncPercentDenominators = useCallback(() => {
        const api = gridApiRef.current
        setPercentDenominators(
            api ? sumProfilerDenominatorsFromGrid(api) : sumProfilerDenominators(visibleRows),
        )
    }, [visibleRows])

    useEffect(() => {
        syncPercentDenominators()
    }, [syncPercentDenominators])

    const onProfilerGridReady = useCallback(
        (event: GridReadyEvent<EndpointProfilerRow>) => {
            gridApiRef.current = event.api
            syncPercentDenominators()
        },
        [syncPercentDenominators],
    )

    const { queryTotal, durationTotal } = percentDenominators

    useEffect(() => {
        if (!showPercentages) return
        gridApiRef.current?.refreshCells({ columns: ['queries', 'tot'], force: true })
    }, [durationTotal, queryTotal, showPercentages])

    const openExcludeFilterDialog = useCallback(() => {
        setDraftExcludePatternsText(excludePatternsText)
        setExcludeFilterDialogOpen(true)
    }, [excludePatternsText])

    const applyExcludeFilter = useCallback(() => {
        const { invalidLineNumbers } = compileExcludePatterns(draftExcludePatternsText)
        if (invalidLineNumbers.length > 0) {
            toast.error(`Invalid regular expression on line ${invalidLineNumbers.join(', ')}.`)
            return
        }
        setExcludePatternsText(draftExcludePatternsText)
        setExcludeFilterDialogOpen(false)
    }, [draftExcludePatternsText])

    const exportCsv = useCallback(() => {
        const api = gridApiRef.current
        if (!api) {
            toast.error('Table is not ready yet.')
            return
        }
        const monthPart = String(month).padStart(2, '0')
        api.exportDataAsCsv({ fileName: `profiler-${year}-${monthPart}.csv` })
    }, [month, year])

    const persistProfilerAnalyzeContext = useCallback(() => {
        const api = gridApiRef.current
        if (!api) {
            toast.error('Table is not ready yet.')
            return false
        }
        const csv = api.getDataAsCsv()
        if (!csv?.trim()) {
            toast.error('The table has no rows to analyze.')
            return false
        }
        const appliedFilters = collectProfilerJutgeAiAppliedFilters({
            excludePatternsText,
            showPercentages,
            gridFilterModel: (api.getFilterModel() ?? {}) as Record<string, unknown>,
        })
        saveProfilerJutgeAiContext({ year, month, csv, appliedFilters })
        return true
    }, [excludePatternsText, month, showPercentages, year])

    const colDefs = useMemo((): ColDef<EndpointProfilerRow>[] => {
        const queriesColumn: ColDef<EndpointProfilerRow> = showPercentages
            ? {
                field: 'queries',
                width: 184,
                type: 'rightAligned',
                filter: false,
                sort: 'desc',
                headerName: 'Queries (%)',
                valueGetter: (p) => {
                    const value = p.data?.queries ?? 0
                    return queryTotal > 0 ? (value / queryTotal) * 100 : 0
                },
                valueFormatter: (p: ValueFormatterParams<EndpointProfilerRow, number>) =>
                    formatNumber(p.value ?? 0),
            }
            : {
                field: 'queries',
                headerName: 'Queries',
                width: 148,
                type: 'rightAligned',
                filter: false,
                sort: 'desc',
                valueFormatter: (p) => formatNumber(p.value ?? 0),
            }

        const totColumn: ColDef<EndpointProfilerRow> = showPercentages
            ? {
                field: 'tot',
                headerName: 'Tot (%)',
                width: 128,
                type: 'rightAligned',
                filter: false,
                valueGetter: (p) => {
                    const value = p.data?.tot ?? 0
                    return durationTotal > 0 ? (value / durationTotal) * 100 : 0
                },
                valueFormatter: (p: ValueFormatterParams<EndpointProfilerRow, number>) =>
                    formatNumber(p.value ?? 0),
            }
            : {
                field: 'tot',
                headerName: 'Tot (ms)',
                width: 132,
                type: 'rightAligned',
                filter: false,
                valueFormatter: (p) => formatNumber(typeof p.value === 'number' ? p.value : 0),
            }

        return [
            { field: 'endpoint', flex: 2, filter: true, type: 'rightAligned' },
            queriesColumn,
            {
                field: 'min',
                headerName: 'Min (ms)',
                width: 132,
                type: 'rightAligned',
                filter: false,
                valueFormatter: (p) => formatNumber(typeof p.value === 'number' ? p.value : 0),
            },
            {
                field: 'avg',
                headerName: 'Avg (ms)',
                width: 132,
                type: 'rightAligned',
                filter: false,
                valueFormatter: (p) => formatNumber(typeof p.value === 'number' ? p.value : 0),
            },
            {
                field: 'max',
                headerName: 'Max (ms)',
                width: 132,
                type: 'rightAligned',
                filter: false,
                valueFormatter: (p) => formatNumber(typeof p.value === 'number' ? p.value : 0),
            },
            totColumn,
        ]
    }, [durationTotal, queryTotal, showPercentages])

    if (rows === null && loading) {
        return <PageSpinner />
    }

    return (
        <>
            <TooltipProvider>
                <div className="mb-3 flex flex-row flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-row flex-wrap items-center gap-2">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="justify-center gap-2 w-36"
                                    disabled={loading || rows === null}
                                    asChild
                                >
                                    <Link
                                        href="/administrator/profiler/analyze"
                                        onClick={(event) => {
                                            if (!persistProfilerAnalyzeContext()) {
                                                event.preventDefault()
                                            }
                                        }}
                                    >
                                        <BotIcon className="size-4" aria-hidden />
                                        Analyze
                                    </Link>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top">
                                Send the current table view to JutgeAI for analysis (same data as CSV download)
                            </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="justify-center gap-2 w-36"
                                    disabled={loading || rows === null}
                                    onClick={exportCsv}
                                >
                                    <DownloadIcon className="size-4" aria-hidden />
                                    Download
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top">
                                Download the current table view as CSV (filters, sort, and display mode)
                            </TooltipContent>
                        </Tooltip>
                    </div>
                    <div className="flex flex-row flex-wrap items-center justify-end gap-2">
                        <ButtonGroup>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        type="button"
                                        variant={hasExcludeFilter ? 'default' : 'outline'}
                                        size="icon"
                                        aria-label="Exclude endpoints by regular expression"
                                        onClick={openExcludeFilterDialog}
                                    >
                                        <FunnelIcon aria-hidden />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="top">Exclude endpoints (regular expressions)</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        aria-label={
                                            showPercentages
                                                ? 'Switch to absolute values for queries and total time'
                                                : 'Switch to percentages for queries and total time'
                                        }
                                        onClick={() => setShowPercentages((prev) => !prev)}
                                    >
                                        {showPercentages ? <HashIcon aria-hidden /> : <PercentIcon aria-hidden />}
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="top">
                                    {showPercentages
                                        ? 'Show absolute values (queries, total time)'
                                        : 'Show percentages (queries, total time)'}
                                </TooltipContent>
                            </Tooltip>
                        </ButtonGroup>
                        <Select value={String(year)} onValueChange={(value) => setYear(Number(value))}>
                            <SelectTrigger className="w-28" aria-label="Year">
                                <SelectValue placeholder="Year" />
                            </SelectTrigger>
                            <SelectContent>
                                {yearOptions.map((y) => (
                                    <SelectItem key={y} value={String(y)}>
                                        {y}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={String(month)} onValueChange={(value) => setMonth(Number(value))}>
                            <SelectTrigger className="w-24" aria-label="Month">
                                <SelectValue placeholder="Month" />
                            </SelectTrigger>
                            <SelectContent>
                                {Array.from({ length: 12 }, (_, index) => index + 1).map((m) => (
                                    <SelectItem key={m} value={String(m)}>
                                        {m}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant={resetCacheOnNextRefresh ? 'default' : 'outline'}
                                    size="icon"
                                    aria-label={
                                        resetCacheOnNextRefresh
                                            ? 'Cache reset armed; next refresh rebuilds from query logs'
                                            : 'Arm cache reset on next refresh'
                                    }
                                    aria-pressed={resetCacheOnNextRefresh}
                                    onClick={() => setResetCacheOnNextRefresh((prev) => !prev)}
                                >
                                    <EraserIcon aria-hidden />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top">
                                {resetCacheOnNextRefresh
                                    ? 'Reset cache on next refresh'
                                    : 'Arm cache reset on next refresh'}
                            </TooltipContent>
                        </Tooltip>
                        <SmoothButton
                            type="button"
                            color="blue"
                            variant="candy"
                            size="xs"
                            className="w-32"
                            disabled={loading}
                            onClick={() => void load(resetCacheOnNextRefresh)}
                        >
                            <RotateCwIcon className={cn('size-4', loading && 'animate-spin')} aria-hidden />
                            Refresh
                        </SmoothButton>
                    </div>
                </div>
            </TooltipProvider>
            <Dialog open={excludeFilterDialogOpen} onOpenChange={setExcludeFilterDialogOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Exclude endpoints</DialogTitle>
                        <DialogDescription>
                            Enter one regular expression per line. Endpoints that match any pattern are hidden from the
                            table.
                        </DialogDescription>
                    </DialogHeader>
                    <Textarea
                        value={draftExcludePatternsText}
                        onChange={(event) => setDraftExcludePatternsText(event.target.value)}
                        placeholder={'^health\\.\\n/misc\\.'}
                        className="h-36 font-mono text-sm"
                        aria-label="Endpoint exclude patterns"
                        spellCheck={false}
                    />
                    <SmoothButton
                        type="button"
                        color="blue"
                        variant="candy"
                        size="xs"
                        className="w-full"
                        onClick={applyExcludeFilter}
                    >
                        <CheckIcon className="size-4" aria-hidden />
                        Apply
                    </SmoothButton>
                </DialogContent>
            </Dialog>
            <div className={cn('min-w-0', loading && rows !== null && 'pointer-events-none opacity-60')}>
                <AgTableFull
                    rowData={visibleRows}
                    columnDefs={colDefs}
                    getRowId={(params: { data: EndpointProfilerRow }) => params.data.endpoint}
                    onGridReady={onProfilerGridReady}
                    onFilterChanged={syncPercentDenominators}
                    onRowDataUpdated={syncPercentDenominators}
                />
            </div>
        </>
    )
}