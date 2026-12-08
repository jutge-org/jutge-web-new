'use client'

import { useEffect, useState } from 'react'
import { notFound, useParams } from 'next/navigation'

import { InstructorGate } from '@/components/ClientGates'
import MainBreadcrumbs from '@/components/general/MainBreadcrumbs'
import { InstructorSubmissionJutgeAiView } from '@/components/instructor/jutgeai/InstructorSubmissionJutgeAiView'
import { ProblemDetail } from '@/components/problems/ProblemDetail'
import { useProblemShell } from '@/hooks/useProblemShell'
import { fetchInstructorSubmissionJutgeAiInitialPrompt } from '@/lib/data/instructorSubmissionJutgeAi'
import { problemLoadedBreadcrumbs, problemTrailBreadcrumbs } from '@/lib/problemBreadcrumbs'

export default function ProblemSubmissionJutgeAiPage() {
    return (
        <InstructorGate>
            <ProblemSubmissionJutgeAiPageContent />
        </InstructorGate>
    )
}

function ProblemSubmissionJutgeAiPageContent() {
    const params = useParams<{ key: string; submission_id: string }>()
    const key = params.key
    const submission_id = params.submission_id
    const submissionHref = `/problems/${key}/submissions/${submission_id}`
    const jutgeAiHref = `${submissionHref}/jutge-ai`
    const shell = useProblemShell({ key, isAuthenticated: true, includeAssets: false })
    const [initialPrompt, setInitialPrompt] = useState<string | null | undefined>(undefined)
    const [loadError, setLoadError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false
        setInitialPrompt(undefined)
        setLoadError(null)

        void (async () => {
            try {
                const result = await fetchInstructorSubmissionJutgeAiInitialPrompt(key, submission_id)
                if (cancelled) return
                if (result.status === 'not_found') {
                    setInitialPrompt(null)
                    return
                }
                if (result.status === 'pending') {
                    setLoadError('Analysis is only available after the submission has finished.')
                    setInitialPrompt(null)
                    return
                }
                setInitialPrompt(result.prompt)
            } catch (error) {
                if (cancelled) return
                const message = error instanceof Error ? error.message : String(error)
                setLoadError(message)
                setInitialPrompt(null)
            }
        })()

        return () => {
            cancelled = true
        }
    }, [key, submission_id])

    if (shell.detail === null) {
        notFound()
    }

    if (initialPrompt === null && !loadError) {
        notFound()
    }

    const problemId = shell.detail?.problem.problem_id ?? key

    const breadcrumbs =
        shell.detail && shell.problem_nm
            ? problemLoadedBreadcrumbs(key, shell.detail.problem.problem_nm, shell.detail.problem.title, [
                  { title: 'Submissions', url: `/problems/${key}/submissions` },
                  { title: submission_id, url: submissionHref },
                  { title: 'JutgeAI', url: jutgeAiHref },
              ])
            : problemTrailBreadcrumbs(key, [
                  { title: 'Submissions', url: `/problems/${key}/submissions` },
                  { title: submission_id, url: submissionHref },
                  { title: 'JutgeAI', url: jutgeAiHref },
              ])

    return (
        <div className="flex flex-col gap-6">
            <MainBreadcrumbs breadcrumbs={breadcrumbs} />
            {shell.detail ? (
                <ProblemDetail
                    pageKey={key}
                    data={shell.detail}
                    status={shell.status}
                    defaultCompilerId={shell.defaultCompilerId}
                    isInstructorOwner={shell.isInstructorOwner}
                    showStatement={false}
                    showTestcases={false}
                >
                    <InstructorSubmissionJutgeAiView
                        initialPrompt={initialPrompt === undefined ? undefined : initialPrompt}
                        loadError={loadError}
                        problemId={problemId}
                        submissionId={submission_id}
                    />
                </ProblemDetail>
            ) : (
                <ProblemDetail loading pageKey={key} showStatement={false} showTestcases={false}>
                    <InstructorSubmissionJutgeAiView
                        initialPrompt={initialPrompt === undefined ? undefined : initialPrompt}
                        loadError={loadError}
                        problemId={problemId}
                        submissionId={submission_id}
                    />
                </ProblemDetail>
            )}
        </div>
    )
}