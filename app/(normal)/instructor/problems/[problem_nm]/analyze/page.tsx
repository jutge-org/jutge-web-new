'use client'

import { useEffect, useState } from 'react'
import { notFound, useParams } from 'next/navigation'

import { InstructorPageShell } from '@/components/instructor/InstructorPageShell'
import { InstructorProblemSubNav } from '@/components/instructor/problems/InstructorProblemSubNav'
import { ProblemJutgeAiView } from '@/components/instructor/problems/ProblemJutgeAiView'
import { fetchInstructorProblemJutgeAiInitialPrompt } from '@/lib/data/instructorProblemJutgeAi'

export default function InstructorProblemAnalyzePage() {
    const { problem_nm } = useParams<{ problem_nm: string }>()
    const baseHref = `/instructor/problems/${problem_nm}`
    const [initialPrompt, setInitialPrompt] = useState<string | null | undefined>(undefined)
    const [loadError, setLoadError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false
        setInitialPrompt(undefined)
        setLoadError(null)

        void (async () => {
            try {
                const result = await fetchInstructorProblemJutgeAiInitialPrompt(problem_nm)
                if (cancelled) {
                    return
                }
                if (result.status === 'not_found') {
                    setInitialPrompt(null)
                    return
                }
                if (result.status === 'unsupported') {
                    setInitialPrompt(null)
                    return
                }
                setInitialPrompt(result.prompt)
            } catch (error) {
                if (cancelled) {
                    return
                }
                const message = error instanceof Error ? error.message : String(error)
                setLoadError(message)
                setInitialPrompt(null)
            }
        })()

        return () => {
            cancelled = true
        }
    }, [problem_nm])

    if (initialPrompt === null && !loadError) {
        notFound()
    }

    return (
        <InstructorPageShell
            breadcrumbs={[
                { title: 'Instructor', url: '/instructor' },
                { title: 'Problems', url: '/instructor/problems' },
                { title: problem_nm, url: `${baseHref}/properties` },
                { title: 'Analyze', url: `${baseHref}/analyze` },
            ]}
        >
            <InstructorProblemSubNav problem_nm={problem_nm} baseHref={baseHref} activeSegment="analyze" />
            <ProblemJutgeAiView
                initialPrompt={initialPrompt === undefined ? undefined : initialPrompt}
                loadError={loadError}
                problemNm={problem_nm}
            />
        </InstructorPageShell>
    )
}