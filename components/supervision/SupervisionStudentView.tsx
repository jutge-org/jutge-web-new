'use client'

import { useMemo } from 'react'
import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react'

import { CourseListsLoading } from '@/components/courses/CourseDetail'
import { CourseLists } from '@/components/courses/CourseLists'
import { ProblemCountBadge } from '@/components/courses/ProblemCountBadge'
import { SubmissionsList } from '@/components/submissions/SubmissionsList'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useCourseListAccordionPreference } from '@/hooks/use-course-list-accordion-preference'
import type { SupervisionStudentPageData } from '@/lib/data/supervision'
import { EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY } from '@/lib/supervision'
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
    const showExamSubmissions = data.supervisionContext.scope === 'exam' && data.submissionRows !== undefined
    const submissionOkKo = showExamSubmissions ? tallySubmissionOkKo(data.submissionRows ?? []) : null

    const accordionListNames = useMemo(() => {
        const names = data.lists.map((list) => list.list_nm)
        if (showExamSubmissions) {
            names.push(EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY)
        }
        return names
    }, [data.lists, showExamSubmissions])

    const [openItems, setOpenItems] = useCourseListAccordionPreference(data.courseKey, accordionListNames)
    const submissionsOpen = openItems.includes(EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY)
    const submissionsExpandLabel = submissionsOpen ? 'Collapse Submissions' : 'Expand Submissions'

    function toggleSubmissions() {
        setOpenItems((current) =>
            current.includes(EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY)
                ? current.filter((item) => item !== EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY)
                : [...current, EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY],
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
            {showExamSubmissions ? (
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
                                    onClick={toggleSubmissions}
                                    aria-expanded={submissionsOpen}
                                    className="flex min-w-0 flex-1 items-center text-left"
                                >
                                    <CardTitle className="text-base font-semibold">Submissions</CardTitle>
                                </button>
                                <button
                                    type="button"
                                    onClick={toggleSubmissions}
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
                                    showAnnotationColumn={false}
                                    showToolbar={false}
                                    emptyMessage="This student has not submitted any solution in this exam yet."
                                />
                            </CardContent>
                        ) : null}
                    </Card>
                </TooltipProvider>
            ) : null}
        </div>
    )
}