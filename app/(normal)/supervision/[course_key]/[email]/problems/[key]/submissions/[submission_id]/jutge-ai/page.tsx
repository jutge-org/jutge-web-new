'use client'

import { useEffect, useMemo, useState } from 'react'
import { notFound, useParams } from 'next/navigation'

import { SupervisorInstructorGate } from '@/components/ClientGates'
import { ProblemDetail } from '@/components/problems/ProblemDetail'
import { SupervisionSubmissionJutgeAiView } from '@/components/supervision/SupervisionSubmissionJutgeAiView'
import { SupervisionPageShell } from '@/components/supervision/SupervisionPageShell'
import {
    SupervisionProblemNav,
    supervisionProblemNavPropsFromDetail,
} from '@/components/supervision/SupervisionProblemNav'
import { useSupervisionPageMeta, supervisionContextWithMeta } from '@/hooks/use-supervision-page-meta'
import { useSupervisionProblemShell } from '@/hooks/use-supervision-problem-shell'
import { useSupervisionParams } from '@/hooks/use-supervision-params'
import { fetchSupervisionStudentProfile } from '@/lib/data/supervision'
import { fetchSupervisionJutgeAiInitialPrompt } from '@/lib/data/supervisionJutgeAi'
import {
    supervisionProblemBreadcrumbs,
    supervisionProblemSubmissionsHref,
    supervisionSubmissionHref,
    supervisionBaseBreadcrumbs,
} from '@/lib/supervision'

export default function SupervisionSubmissionJutgeAiPage() {
    return (
        <SupervisorInstructorGate>
            <SupervisionSubmissionJutgeAiPageContent />
        </SupervisorInstructorGate>
    )
}

function SupervisionSubmissionJutgeAiPageContent() {
    const params = useParams<{ key: string; submission_id: string }>()
    const key = params.key
    const submission_id = params.submission_id
    const baseContext = useSupervisionParams()
    const meta = useSupervisionPageMeta(baseContext)
    const context = useMemo(() => supervisionContextWithMeta(baseContext, meta), [baseContext, meta])
    const shell = useSupervisionProblemShell({ key, context, includeAssets: false })
    const [initialPrompt, setInitialPrompt] = useState<string | null | undefined>(undefined)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [studentName, setStudentName] = useState<string | undefined>(undefined)

    useEffect(() => {
        let cancelled = false
        setStudentName(undefined)

        void fetchSupervisionStudentProfile(context.courseKey, context.email, context.scope).then((profile) => {
            if (cancelled) return
            const name = profile?.name?.trim()
            setStudentName(name || context.email || '—')
        })

        return () => {
            cancelled = true
        }
    }, [context.courseKey, context.email, context.scope])

    useEffect(() => {
        let cancelled = false
        setInitialPrompt(undefined)
        setLoadError(null)

        void (async () => {
            try {
                const result = await fetchSupervisionJutgeAiInitialPrompt(context, key, submission_id)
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
    }, [context, key, submission_id])

    if (shell.detail === null) {
        notFound()
    }

    if (initialPrompt === null && !loadError) {
        notFound()
    }

    const problemId = shell.detail?.problem.problem_id ?? key
    const jutgeAiReady = initialPrompt !== undefined && studentName !== undefined
    const submissionHref = supervisionSubmissionHref(context, problemId, submission_id)
    const jutgeAiHref = `${submissionHref}/jutge-ai`

    const breadcrumbs =
        shell.detail && shell.problem_nm
            ? supervisionProblemBreadcrumbs(
                  context,
                  key,
                  shell.detail.problem.problem_nm,
                  shell.detail.problem.title,
                  [
                      {
                          title: 'Submissions',
                          url: supervisionProblemSubmissionsHref(context, key),
                      },
                      { title: submission_id, url: submissionHref },
                      { title: 'JutgeAI', url: jutgeAiHref },
                  ],
                  meta?.courseTitle,
              )
            : [
                  ...supervisionBaseBreadcrumbs(context, meta?.courseTitle),
                  { title: 'Submissions', url: '#' },
                  { title: submission_id, url: submissionHref },
                  { title: 'JutgeAI', url: jutgeAiHref },
              ]

    const navProps = supervisionProblemNavPropsFromDetail(key, context, shell.detail, shell.problem_nm)

    return (
        <SupervisionPageShell context={context} courseTitle={meta?.courseTitle} breadcrumbs={breadcrumbs}>
            {shell.detail ? (
                <ProblemDetail
                    pageKey={key}
                    data={shell.detail}
                    status={shell.status}
                    readOnly
                    showNav={false}
                    showStatement={false}
                    showTestcases={false}
                    overlapHeader={false}
                    supervisionContext={context}
                >
                    <div className="flex flex-col gap-6">
                        <SupervisionProblemNav {...navProps} />
                        <SupervisionSubmissionJutgeAiView
                            initialPrompt={jutgeAiReady ? initialPrompt : undefined}
                            loadError={loadError}
                            problemId={problemId}
                            studentName={studentName ?? '—'}
                            submissionId={submission_id}
                        />
                    </div>
                </ProblemDetail>
            ) : (
                <ProblemDetail
                    loading
                    pageKey={key}
                    showNav={false}
                    showStatement={false}
                    showTestcases={false}
                    overlapHeader={false}
                >
                    <div className="flex flex-col gap-6">
                        <SupervisionProblemNav {...navProps} />
                        <SupervisionSubmissionJutgeAiView
                            initialPrompt={jutgeAiReady ? initialPrompt : undefined}
                            loadError={loadError}
                            problemId={problemId}
                            studentName={studentName ?? '—'}
                            submissionId={submission_id}
                        />
                    </div>
                </ProblemDetail>
            )}
        </SupervisionPageShell>
    )
}