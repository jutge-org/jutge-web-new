import { CourseListsLoading } from '@/components/courses/CourseDetail'
import { CourseLists } from '@/components/courses/CourseLists'
import { SubmissionsList } from '@/components/submissions/SubmissionsList'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { SupervisionStudentPageData } from '@/lib/data/supervision'

type SupervisionStudentViewProps = {
    data: SupervisionStudentPageData
}

export function SupervisionStudentViewLoading() {
    return (
        <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading supervision data">
            <CourseListsLoading count={2} />
        </div>
    )
}

export function SupervisionStudentView({ data }: SupervisionStudentViewProps) {
    const showExamSubmissions = data.supervisionContext.scope === 'exam' && data.submissionRows !== undefined

    return (
        <div className="flex flex-col gap-6">
            <CourseLists
                courseKey={data.courseKey}
                lists={data.lists}
                languages={data.languages}
                statuses={data.statuses}
                lastSubmissions={data.lastSubmissions}
                supervisionContext={data.supervisionContext}
            />
            {showExamSubmissions ? (
                <Card className="gap-0 overflow-hidden border border-border py-0 shadow-sm ring-0">
                    <CardHeader className="border-b border-border px-3 py-2 [.border-b]:pb-2">
                        <CardTitle className="text-base font-semibold">Submissions</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0!">
                        <SubmissionsList
                            rows={data.submissionRows ?? []}
                            showAnnotationColumn={false}
                            showToolbar={false}
                            emptyMessage="This student has not submitted any solution in this exam yet."
                        />
                    </CardContent>
                </Card>
            ) : null}
        </div>
    )
}
