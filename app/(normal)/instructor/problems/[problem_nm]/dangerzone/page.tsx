'use client'

import { useParams } from 'next/navigation'
import { ProblemDangerZoneView } from '@/components/instructor/problems/ProblemDangerZoneView'
import { InstructorPageShell } from '@/components/instructor/InstructorPageShell'
import { InstructorProblemSubNav } from '@/components/instructor/problems/InstructorProblemSubNav'

export default function InstructorProblemDangerZonePage() {
    const { problem_nm } = useParams<{ problem_nm: string }>()
    const baseHref = `/instructor/problems/${problem_nm}`

    return (
        <InstructorPageShell
            breadcrumbs={[
                { title: 'Instructor', url: '/instructor' },
                { title: 'Problems', url: '/instructor/problems' },
                { title: problem_nm, url: `${baseHref}/properties` },
            ]}
        >
            <InstructorProblemSubNav problem_nm={problem_nm} baseHref={baseHref} activeSegment="dangerzone" />
            <ProblemDangerZoneView />
        </InstructorPageShell>
    )
}
