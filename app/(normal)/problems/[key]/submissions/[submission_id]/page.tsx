'use client'

import { useCallback, useEffect, useState } from 'react'
import { notFound, useParams } from 'next/navigation'

import { AuthedGate } from '@/components/ClientGates'
import { useSiteMode } from '@/components/SiteModeProvider'
import MainBreadcrumbs from '@/components/general/MainBreadcrumbs'
import { QuizGradedSubmissionView } from '@/components/quiz/QuizGradedSubmissionView'
import { QuizOpenSubmissionView } from '@/components/quiz/QuizOpenSubmissionView'
import { ProblemDetail } from '@/components/problems/ProblemDetail'
import { SubmissionDetailView } from '@/components/submissions/SubmissionDetailView'
import { SubmissionPendingRefresh } from '@/components/submissions/SubmissionPendingRefresh'
import { hasInstructorProblemAccess, useProblemShell } from '@/hooks/useProblemShell'
import jutge from '@/lib/jutge'
import { buildSubmissionNavLinks, type SubmissionNavLinks } from '@/lib/submissions'
import { problemLoadedBreadcrumbs, problemTrailBreadcrumbs } from '@/lib/problemBreadcrumbs'
import type { SubmissionCodeMetricsData } from '@/lib/codeMetrics'
import {
    EMPTY_SUBMISSION_SECTIONS,
    fetchSubmissionCodeMetricsForDetail,
    fetchSubmissionDetailCore,
    resolveIsExamOrContestForCodeMetrics,
    fetchSubmissionSections,
    fetchSubmissionSource,
    type SubmissionDetailCore,
    type SubmissionDetailSections,
    type SubmissionSourceContent,
} from '@/lib/data/submissions'
import { fetchTradingCardsForSubmission, type TradingCardRow } from '@/lib/data/tradingCards'
import { fetchQuizAttempt } from '@/lib/data/quiz'
import { isQuizCompilerId, isQuizProblem } from '@/lib/problems'
import type { QuizAttempt } from '@/lib/jutge_api_client'

export default function ProblemSubmissionDetailPage() {
    return (
        <AuthedGate>
            {(user) => (
                <ProblemSubmissionDetailPageContent
                    isAdministrator={user.administrator}
                    isInstructor={user.instructor}
                />
            )}
        </AuthedGate>
    )
}

function ProblemSubmissionDetailPageContent({
    isAdministrator,
    isInstructor,
}: {
    isAdministrator: boolean
    isInstructor: boolean
}) {
    const params = useParams<{ key: string; submission_id: string }>()
    const key = params.key
    const submission_id = params.submission_id
    const submissionHref = `/problems/${key}/submissions/${submission_id}`
    const site = useSiteMode()
    const shell = useProblemShell({ key, isAuthenticated: true, includeAssets: false })
    const [core, setCore] = useState<SubmissionDetailCore | null | undefined>(undefined)
    const [sections, setSections] = useState<SubmissionDetailSections | undefined>(undefined)
    const [source, setSource] = useState<SubmissionSourceContent | null | undefined>(undefined)
    const [codeMetrics, setCodeMetrics] = useState<SubmissionCodeMetricsData | null | undefined>(undefined)
    const [tradingCards, setTradingCards] = useState<TradingCardRow[] | undefined>(undefined)
    const [navigation, setNavigation] = useState<SubmissionNavLinks | null | undefined>(undefined)
    const [quizAttempt, setQuizAttempt] = useState<QuizAttempt | null | undefined>(undefined)

    const isQuiz =
        isQuizProblem(shell.detail?.problem.abstract_problem.driver_id) ||
        isQuizCompilerId(core?.submission.compiler_id)

    const applyDetail = useCallback(
        async (options?: { cancelled?: () => boolean; allowNotFound?: boolean }) => {
            const cancelled = options?.cancelled ?? (() => false)
            const resolved = await fetchSubmissionDetailCore(jutge, key, submission_id)
            if (cancelled()) return false
            if (!resolved) {
                if (options?.allowNotFound !== false) {
                    setCore(null)
                }
                return false
            }

            setCore(resolved.core)

            const { submission } = resolved.core
            if (submission.state !== 'done') {
                setSections(EMPTY_SUBMISSION_SECTIONS)
                setSource(null)
                setCodeMetrics(null)
                setTradingCards([])
                return true
            }

            void fetchSubmissionSections(jutge, submission, resolved.tables).then((result) => {
                if (!cancelled()) setSections(result)
            })
            void fetchSubmissionSource(jutge, submission, resolved.tables).then((result) => {
                if (!cancelled()) setSource(result)
            })
            void resolveIsExamOrContestForCodeMetrics(site.kind).then((isExamOrContest) =>
                fetchSubmissionCodeMetricsForDetail(jutge, submission, resolved.core.verdict, {
                    isExamOrContest,
                }).then((result) => {
                    if (!cancelled()) setCodeMetrics(result)
                }),
            )
            void fetchTradingCardsForSubmission(jutge, submission.problem_id, submission.submission_id).then(
                (result) => {
                    if (!cancelled()) setTradingCards(result)
                },
            )
            return true
        },
        [key, site.kind, submission_id],
    )

    useEffect(() => {
        let cancelled = false
        setCore(undefined)
        setSections(undefined)
        setSource(undefined)
        setCodeMetrics(undefined)
        setTradingCards(undefined)
        setQuizAttempt(undefined)

        void applyDetail({ cancelled: () => cancelled })

        return () => {
            cancelled = true
        }
    }, [applyDetail])

    useEffect(() => {
        if (!isQuiz || !core) {
            setQuizAttempt(null)
            return
        }

        let cancelled = false
        setQuizAttempt(undefined)

        void fetchQuizAttempt(core.submission.problem_id, submission_id).then((attempt) => {
            if (!cancelled) {
                setQuizAttempt(attempt)
            }
        })

        return () => {
            cancelled = true
        }
    }, [core, isQuiz, submission_id])

    useEffect(() => {
        if (!shell.problem_nm) return

        let cancelled = false
        setNavigation(undefined)

        void jutge.student.submissions.getForAbstractProblems(shell.problem_nm).then((submissions) => {
            if (!cancelled) {
                setNavigation(buildSubmissionNavLinks(submissions, submission_id, key))
            }
        })

        return () => {
            cancelled = true
        }
    }, [key, shell.problem_nm, submission_id])

    if (shell.detail === null) {
        notFound()
    }

    if (core === null) {
        notFound()
    }

    const breadcrumbs =
        shell.detail && shell.problem_nm
            ? problemLoadedBreadcrumbs(key, shell.detail.problem.problem_nm, shell.detail.problem.title, [
                  { title: 'Submissions', url: `/problems/${key}/submissions` },
                  { title: submission_id, url: submissionHref },
              ])
            : problemTrailBreadcrumbs(key, [
                  { title: 'Submissions', url: `/problems/${key}/submissions` },
                  { title: submission_id, url: submissionHref },
              ])

    const codeHref = `${submissionHref}/code`
    const access = hasInstructorProblemAccess(shell.isInstructorOwner, isAdministrator)
    const debugHref = access === true ? `${submissionHref}/debug/view` : undefined
    const showOpenQuizView =
        isQuiz &&
        core &&
        quizAttempt !== null &&
        quizAttempt !== undefined &&
        quizAttempt.state === 'open'

    const showGradedQuizView =
        isQuiz &&
        core &&
        quizAttempt !== null &&
        quizAttempt !== undefined &&
        quizAttempt.state !== 'open'

    const submissionView = !core ? (
        <SubmissionDetailView loading submissionId={submission_id} />
    ) : showOpenQuizView ? (
        <QuizOpenSubmissionView
            attempt={quizAttempt}
            submissionId={submission_id}
            onSubmitted={(submitted) => {
                setQuizAttempt(submitted)
                void applyDetail({ allowNotFound: false })
            }}
        />
    ) : isQuiz && quizAttempt === undefined ? (
        core.submission.state === 'done' ? (
            <QuizGradedSubmissionView loading submissionId={submission_id} />
        ) : (
            <QuizOpenSubmissionView loading submissionId={submission_id} />
        )
    ) : showGradedQuizView ? (
        <QuizGradedSubmissionView attempt={quizAttempt} core={core} navigation={navigation ?? null} />
    ) : isQuiz && core.submission.state !== 'done' && quizAttempt === null ? (
        <SubmissionDetailView loading submissionId={submission_id} />
    ) : (
        <>
            <SubmissionPendingRefresh
                isPending={core.verdict === 'Pending'}
                onRefresh={() => {
                    void applyDetail({ allowNotFound: false })
                }}
            />
            <SubmissionDetailView
                data={core}
                sections={sections}
                source={source}
                codeMetrics={codeMetrics}
                tradingCards={tradingCards}
                codeHref={codeHref}
                debugHref={debugHref}
                problemKey={key}
                navigation={navigation ?? null}
                jutgeAiAnalyseHref={isInstructor ? `${submissionHref}/jutge-ai` : undefined}
            />
        </>
    )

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
                    isAdministrator={isAdministrator}
                    showStatement={false}
                    showTestcases={false}
                >
                    {submissionView}
                </ProblemDetail>
            ) : (
                <ProblemDetail loading pageKey={key} showStatement={false} showTestcases={false}>
                    {submissionView}
                </ProblemDetail>
            )}
        </div>
    )
}
