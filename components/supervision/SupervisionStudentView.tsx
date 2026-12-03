'use client'

import { useMemo } from 'react'
import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react'

import { CourseListsLoading } from '@/components/courses/CourseDetail'
import { CourseListItemsTable } from '@/components/courses/CourseListItemsTable'
import { CourseLists } from '@/components/courses/CourseLists'
import { ProblemCountBadge } from '@/components/courses/ProblemCountBadge'
import { SubmissionsList } from '@/components/submissions/SubmissionsList'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useCourseListAccordionPreference } from '@/hooks/use-course-list-accordion-preference'
import { tallyProblemStatuses } from '@/lib/courses'
import type { SupervisionStudentPageData } from '@/lib/data/supervision'
import {
    ADMIN_SUPERVISION_PROBLEMS_ACCORDION_KEY,
    EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY,
} from '@/lib/supervision'
import { tallySubmissionOkKo } from '@/lib/submissions'
import { cn } from '@/lib/utils'

type SupervisionStudentViewProps = {
    data: SupervisionStudentPageData
}

export function SupervisionStudentViewLoading() {
    return (
        <div className="flex flex-col gap-10" aria-busy="true" aria-label="Loading supervision data">
            <CourseListsLoading count={2} />
        </div>
    )
}

export function SupervisionStudentView({ data }: SupervisionStudentViewProps) {
    const scope = data.supervisionContext.scope
    const showAdminProblems = scope === 'admin' && data.statusProblemItems !== undefined
    const showFlatSubmissions =
        (scope === 'exam' || scope === 'admin') && data.submissionRows !== undefined
    const submissionOkKo = showFlatSubmissions ? tallySubmissionOkKo(data.submissionRows ?? []) : null
    const problemStatusCounts = showAdminProblems
        ? tallyProblemStatuses(
              data.statusProblemItems?.map((item) => (item.kind === 'problem' ? item.problem_nm : '')) ?? [],
              data.statuses,
          )
        : null

    const accordionListNames = useMemo(() => {
        const names = data.lists.map((list) => list.list_nm)
        if (showAdminProblems) {
            names.push(ADMIN_SUPERVISION_PROBLEMS_ACCORDION_KEY)
        }
        if (showFlatSubmissions) {
            names.push(EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY)
        }
        return names
    }, [data.lists, showAdminProblems, showFlatSubmissions])

    const [openItems, setOpenItems] = useCourseListAccordionPreference(
        data.courseKey,
        accordionListNames,
        scope === 'admin' ? [] : undefined,
        scope !== 'admin',
    )
    const problemsOpen = openItems.includes(ADMIN_SUPERVISION_PROBLEMS_ACCORDION_KEY)
    const problemsExpandLabel = problemsOpen ? 'Collapse Problems' : 'Expand Problems'
    const submissionsOpen = openItems.includes(EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY)
    const submissionsExpandLabel = submissionsOpen ? 'Collapse Submissions' : 'Expand Submissions'

    function toggleAccordion(key: string) {
        setOpenItems((current) =>
            current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
        )
    }

    return (
        <div className="flex flex-col gap-10">
            <CourseLists
                courseKey={data.courseKey}
                lists={data.lists}
                languages={data.languages}
                statuses={data.statuses}
                lastSubmissions={data.lastSubmissions}
                supervisionContext={data.supervisionContext}
                accordionState={{ openItems, setOpenItems }}
            />
            {showAdminProblems ? (
                <TooltipProvider>
                    <Card className="gap-0 overflow-hidden border border-border py-0 shadow-sm ring-0">
                        <CardHeader
                            className={cn(
                                'flex items-center bg-card px-3 py-2 [.border-b]:pb-2',
                                problemsOpen && 'border-b border-border',
                            )}
                        >
                            <div className="flex w-full items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => toggleAccordion(ADMIN_SUPERVISION_PROBLEMS_ACCORDION_KEY)}
                                    aria-expanded={problemsOpen}
                                    className="flex min-w-0 flex-1 items-center text-left"
                                >
                                    <CardTitle className="text-base font-semibold">Problems</CardTitle>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => toggleAccordion(ADMIN_SUPERVISION_PROBLEMS_ACCORDION_KEY)}
                                    aria-label={problemsExpandLabel}
                                    className="flex shrink-0 items-center gap-1.5"
                                >
                                    {problemStatusCounts ? (
                                        <div className="flex items-center gap-1.5">
                                            {problemStatusCounts.ok > 0 ? (
                                                <ProblemCountBadge tone="ok" count={problemStatusCounts.ok} />
                                            ) : null}
                                            {problemStatusCounts.scored > 0 ? (
                                                <ProblemCountBadge tone="scored" count={problemStatusCounts.scored} />
                                            ) : null}
                                            {problemStatusCounts.ko > 0 ? (
                                                <ProblemCountBadge tone="ko" count={problemStatusCounts.ko} />
                                            ) : null}
                                            {problemStatusCounts.total > 0 ? (
                                                <ProblemCountBadge
                                                    tone="total"
                                                    count={problemStatusCounts.total}
                                                    className="ml-2"
                                                />
                                            ) : null}
                                        </div>
                                    ) : null}
                                    {problemsOpen ? (
                                        <ChevronUpIcon
                                            className="ml-2 size-4 shrink-0 text-muted-foreground"
                                            aria-hidden
                                        />
                                    ) : (
                                        <ChevronDownIcon
                                            className="ml-2 size-4 shrink-0 text-muted-foreground"
                                            aria-hidden
                                        />
                                    )}
                                </button>
                            </div>
                        </CardHeader>
                        {problemsOpen ? (
                            <CardContent className="p-0!">
                                {(data.statusProblemItems?.length ?? 0) === 0 ? (
                                    <p className="px-4 py-3 text-sm text-muted-foreground italic">
                                        This student has no problem statuses yet.
                                    </p>
                                ) : (
                                    <CourseListItemsTable
                                        items={data.statusProblemItems ?? []}
                                        languages={data.languages}
                                        statuses={data.statuses}
                                        lastSubmissions={data.lastSubmissions}
                                        supervisionContext={data.supervisionContext}
                                        columnFilters
                                    />
                                )}
                            </CardContent>
                        ) : null}
                    </Card>
                </TooltipProvider>
            ) : null}
            {showFlatSubmissions ? (
                <TooltipProvider>
                    <Card className="gap-0 overflow-hidden border border-border py-0 shadow-sm ring-0">
                        <CardHeader
                            className={cn(
                                'flex items-center bg-card px-3 py-2 [.border-b]:pb-2',
                                submissionsOpen && 'border-b border-border',
                            )}
                        >
                            <div className="flex w-full items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => toggleAccordion(EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY)}
                                    aria-expanded={submissionsOpen}
                                    className="flex min-w-0 flex-1 items-center text-left"
                                >
                                    <CardTitle className="text-base font-semibold">Submissions</CardTitle>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => toggleAccordion(EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY)}
                                    aria-label={submissionsExpandLabel}
                                    className="flex shrink-0 items-center gap-1.5"
                                >
                                    {submissionOkKo ? (
                                        <div className="flex items-center gap-1.5">
                                            {submissionOkKo.ok > 0 ? (
                                                <ProblemCountBadge
                                                    tone="ok"
                                                    count={submissionOkKo.ok}
                                                    label="Accepted submissions"
                                                />
                                            ) : null}
                                            {submissionOkKo.ko > 0 ? (
                                                <ProblemCountBadge
                                                    tone="ko"
                                                    count={submissionOkKo.ko}
                                                    label="Rejected submissions"
                                                />
                                            ) : null}
                                        </div>
                                    ) : null}
                                    {submissionsOpen ? (
                                        <ChevronUpIcon
                                            className="ml-2 size-4 shrink-0 text-muted-foreground"
                                            aria-hidden
                                        />
                                    ) : (
                                        <ChevronDownIcon
                                            className="ml-2 size-4 shrink-0 text-muted-foreground"
                                            aria-hidden
                                        />
                                    )}
                                </button>
                            </div>
                        </CardHeader>
                        {submissionsOpen ? (
                            <CardContent className="p-0!">
                                <SubmissionsList
                                    rows={data.submissionRows ?? []}
                                    showToolbar={false}
                                    columnFilters
                                    emptyMessage={
                                        scope === 'admin'
                                            ? 'This student has not submitted any solution yet.'
                                            : 'This student has not submitted any solution in this exam yet.'
                                    }
                                />
                            </CardContent>
                        ) : null}
                    </Card>
                </TooltipProvider>
            ) : null}
        </div>
    )
}