'use client'

import { useEffect, useMemo, useState } from 'react'

import { ExamSubmissionsTable } from '@/components/exams/ExamSubmissionsTable'
import { ExamTimerCard } from '@/components/live/ExamTimerCard'
import { LiveNotice, LivePage, LiveSpinner } from '@/components/live/LiveChrome'
import { LiveSignInRequiredCard } from '@/components/live/LiveSignInRequiredCard'
import { LiveExamDocumentsSection } from '@/components/live/LiveExamDocumentsSection'
import { LiveExamProblemsCards } from '@/components/live/LiveExamProblemsSection'
import { ControllerExamTimerCard } from '@/components/live/ControllerExamTimerCard'
import {
    ControllerExamMarkdownCard,
    ControllerExamParticipantsCard,
    ControllerExamPasswordCard,
    LiveControllerExamCard,
    LiveControllerExamResourcesCard,
} from '@/components/live/LiveControllerExamCard'
import { LiveExamInfoCard } from '@/components/live/LiveExamInfoCard'
import { LiveSectionHeading } from '@/components/live/LiveSectionHeading'
import {
    SmoothCollapsible,
    SmoothCollapsibleContent,
    SmoothCollapsibleTrigger,
} from '@/components/smoothui/collapsible'
import { LiveStudentExamYamlCard } from '@/components/live/LiveStudentExamYamlCard'
import { useLiveSession } from '@/components/live/LiveSessionProvider'
import { Card, CardContent } from '@/components/ui/card'
import {
    examStartedAtMs,
    examStatus,
    fetchLiveExamSubmissions,
    finishTimeMs,
    liveExamShowsDocuments,
} from '@/lib/data/liveExam'
import jutge from '@/lib/jutge'
import type { SubmissionRow } from '@/lib/submissions'
import type { RunningExam } from '@/lib/jutge_api_client'
import { useLiveWallClockMs } from '@/hooks/use-live-wall-clock'
import { useSiteMode } from '@/components/SiteModeProvider'
import { cn } from '@/lib/utils'

export function LiveDashboard() {
    const session = useLiveSession()
    const now = useLiveWallClockMs()
    const [docError, setDocError] = useState<string | null>(null)
    const [submissions, setSubmissions] = useState<SubmissionRow[] | undefined>(undefined)
    const studentExam = session.role === 'student' ? session.exam : null
    const clockReady = now > 0
    const status =
        studentExam && clockReady
            ? examStatus(studentExam, now)
            : studentExam?.time_start == null
              ? 'waiting'
              : 'running'
    const isRunning = status === 'running'

    useEffect(() => {
        if (!session.authenticated || session.role !== 'student' || examStatus(session.exam) !== 'waiting') return
        const timer = window.setInterval(() => {
            void session.refresh()
        }, 10_000)
        return () => window.clearInterval(timer)
    }, [session])

    useEffect(() => {
        if (!session.authenticated || session.role !== 'tutor') return
        const timer = window.setInterval(() => {
            void session.refresh()
        }, 10_000)
        return () => window.clearInterval(timer)
    }, [session])

    useEffect(() => {
        if (!studentExam || !isRunning) return
        const exam = studentExam
        let cancelled = false

        async function loadSubmissions() {
            const rows = await fetchLiveExamSubmissions(jutge, exam)
            if (!cancelled) setSubmissions(rows)
        }

        void loadSubmissions()
        const timer = window.setInterval(() => {
            void loadSubmissions()
        }, 10_000)

        return () => {
            cancelled = true
            window.clearInterval(timer)
        }
    }, [studentExam, isRunning])

    if (session.loading) return <LiveSpinner />
    if (!session.authenticated) {
        return (
            <LivePage title="Dashboard">
                <LiveSignInRequiredCard />
            </LivePage>
        )
    }

    if (session.role === 'tutor') {
        const tutorExam = session.exam
        const tutorStatus = session.tutorStatus
        if (!tutorExam || !tutorStatus) return <LiveSpinner label="Loading exam…" />

        const timerNow = clockReady ? now : new Date(tutorExam.exp_time_start).getTime()

        return (
            <LivePage>
                {session.error ? <LiveNotice>{session.error}</LiveNotice> : null}
                <section
                    aria-labelledby="live-controller-exam-heading"
                    className="flex w-full flex-col gap-4"
                >
                    <LiveControllerExamCard
                        className="w-full"
                        exam={tutorExam}
                        examKey={session.examKey}
                        headingId="live-controller-exam-heading"
                    />
                    <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-stretch">
                        <ControllerExamPasswordCard
                            className="w-full sm:min-w-0 sm:flex-1"
                            exam={tutorExam}
                            tutorStatus={tutorStatus}
                        />
                        <ControllerExamParticipantsCard
                            className="w-full sm:min-w-0 sm:flex-1"
                            exam={tutorExam}
                        />
                    </div>
                    <Card className="w-full overflow-hidden rounded-2xl border border-border bg-card py-0 shadow-sm ring-0">
                        <CardContent className="p-0">
                            <ControllerExamTimerCard
                                exam={tutorExam}
                                now={timerNow}
                                tutorStatus={tutorStatus}
                            />
                        </CardContent>
                    </Card>
                    <LiveControllerExamResourcesCard className="w-full" exam={tutorExam} />
                    <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-stretch">
                        <ControllerExamMarkdownCard
                            className="w-full sm:min-w-0"
                            emptyText="No description"
                            headingId="live-controller-description-heading"
                            markdown={tutorExam.description}
                            title="Description"
                        />
                        <ControllerExamMarkdownCard
                            className="w-full sm:min-w-0"
                            emptyText="No instructions"
                            headingId="live-controller-instructions-heading"
                            markdown={tutorExam.instructions}
                            title="Instructions"
                        />
                    </div>
                </section>
            </LivePage>
        )
    }

    const exam = session.exam
    if (!exam) return <LiveSpinner label="Loading exam…" />

    const finishMs = finishTimeMs(exam, null)
    const finished = clockReady && status === 'finished'
    const submittedAtMs = submissions?.[0]?.time_inMs ?? null
    const timerNow = clockReady ? now : examStartedAtMs(exam)

    return (
        <LivePage className={status === 'waiting' ? 'min-h-0 flex-1' : undefined}>
            {session.error ? <LiveNotice>{session.error}</LiveNotice> : null}
            <LiveExamInformationSection
                exam={exam}
                examKey={session.examKey}
                status={status}
                now={now}
                finished={finished}
                finishMs={finishMs}
                submittedAtMs={submittedAtMs}
                timerNow={timerNow}
            />
            {isRunning ? (
                <StudentExamSections
                    exam={exam}
                    submissions={submissions}
                    docError={docError}
                    setDocError={setDocError}
                />
            ) : null}
            <section
                aria-labelledby="live-dev-heading"
                className={cn(status !== 'running' && 'mt-auto shrink-0')}
            >
                <SmoothCollapsible defaultOpen={false} className="flex flex-col gap-4">
                    <SmoothCollapsibleTrigger id="live-dev-heading">
                        <span className="text-lg font-medium">Dev</span>
                    </SmoothCollapsibleTrigger>
                    <SmoothCollapsibleContent>
                        <LiveStudentExamYamlCard data={exam} ariaLabel="student.exam.get" />
                    </SmoothCollapsibleContent>
                </SmoothCollapsible>
            </section>
        </LivePage>
    )
}

function LiveExamInformationSection({
    exam,
    examKey,
    status,
    now,
    finished,
    finishMs,
    submittedAtMs,
    timerNow,
}: {
    exam: RunningExam
    examKey?: string | null
    status: ReturnType<typeof examStatus>
    now: number
    finished: boolean
    finishMs: number
    submittedAtMs: number | null
    timerNow: number
}) {
    const started = status !== 'waiting'

    return (
        <section aria-labelledby="live-exam-info-heading" className="flex flex-col gap-4">
            <div className="flex flex-col items-center gap-4 lg:flex-row lg:items-stretch lg:justify-between">
                <LiveExamInfoCard
                    className="min-w-0 flex-1 self-stretch"
                    exam={exam}
                    examKey={examKey}
                    finishMs={finishMs}
                    headingId="live-exam-info-heading"
                    status={status}
                    now={now}
                />
                <div className="flex h-[280px] w-64 shrink-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                    <ExamTimerCard
                        exam={exam}
                        now={timerNow}
                        started={started}
                        finished={finished}
                        finishMs={finishMs}
                        submittedAtMs={submittedAtMs}
                        continueExam={{ href: '/problems' }}
                        viewConfirmation={{ href: '/submissions' }}
                    />
                </div>
            </div>
        </section>
    )
}

function StudentExamSections({
    exam,
    submissions,
    docError,
    setDocError,
}: {
    exam: RunningExam
    submissions: SubmissionRow[] | undefined
    docError: string | null
    setDocError: (value: string | null) => void
}) {
    const site = useSiteMode()
    const documents = useMemo(
        () => [...exam.documents].sort((a, b) => a.title.localeCompare(b.title)),
        [exam.documents],
    )
    const showDocuments = liveExamShowsDocuments(site.kind, exam) && documents.length > 0

    return (
        <>
            <section className="flex flex-col gap-4" aria-labelledby="live-problems-heading">
                <LiveExamProblemsCards exam={exam} />
            </section>
            {showDocuments ? (
                <section className="flex flex-col gap-4" aria-labelledby="live-documents-heading">
                    <LiveExamDocumentsSection
                        documents={documents}
                        docError={docError}
                        onError={setDocError}
                    />
                </section>
            ) : null}
            {submissions && submissions.length > 0 ? (
                <section className="flex flex-col gap-4" aria-labelledby="live-submissions-heading">
                    <LiveSectionHeading id="live-submissions-heading" href="/submissions">
                        Submissions
                    </LiveSectionHeading>
                    <Card className="gap-0 overflow-x-auto border border-border pt-0 pb-0 shadow-sm ring-0">
                        <CardContent className="p-0">
                            <ExamSubmissionsTable submissions={submissions} />
                        </CardContent>
                    </Card>
                </section>
            ) : null}
        </>
    )
}