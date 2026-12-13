'use client'

import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import { BanIcon, CircleCheckIcon, LogOutIcon, SendIcon } from 'lucide-react'
import { NavigationGuardProvider, useNavigationGuard } from 'next-navigation-guard'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

dayjs.extend(relativeTime)

import { WidgetSpinner } from '@/components/general/WidgetSpinner'
import {
    QuizReadingTypographyControls,
    QuizReadingTypographyProvider,
} from '@/components/quiz/QuizReadingTypography'
import { QuizMarkdown } from '@/components/quiz/QuizMarkdown'
import { QuizQuestionAnswer } from '@/components/quiz/QuizQuestionAnswer'
import { SmoothDialogContent } from '@/components/smoothui/dialog/animated-content'
import SmoothButton from '@/components/smoothui/smooth-button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { saveQuizAttempt, submitQuizAttempt } from '@/lib/data/quiz'
import { invalidateQuizOverview } from '@/hooks/useQuizOverview'
import { answersMapFromQuestions, buildQuizAnswersIn, formatQuizScoreLabel } from '@/lib/quizModel'
import type { QuizAnswer, QuizAttempt } from '@/lib/jutge_api_client'

const QUIZ_AUTOSAVE_DEBOUNCE_MS = 800

function QuizUnsavedNavigationGuard({ enabled }: { enabled: boolean }) {
    const { active, accept, reject } = useNavigationGuard({ enabled })

    function handleOpenChange(open: boolean) {
        if (!open) {
            reject()
        }
    }

    return (
        <Dialog open={active} onOpenChange={handleOpenChange}>
            <SmoothDialogContent
                className="flex flex-col gap-6 rounded-xl p-8 sm:max-w-sm"
                onCloseAutoFocus={() => reject()}
            >
                <DialogHeader className="gap-4 space-y-0">
                    <DialogTitle>Unsaved quiz answers</DialogTitle>
                    <DialogDescription>
                        Your latest answers have not been saved yet. If you leave now, those changes may be lost.
                    </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-2 pt-6">
                    <SmoothButton
                        type="button"
                        color="green"
                        variant="candy"
                        size="xs"
                        className="w-full"
                        onClick={() => reject()}
                    >
                        <BanIcon aria-hidden />
                        Stay on this quiz
                    </SmoothButton>
                    <SmoothButton
                        type="button"
                        color="destructive"
                        variant="candy"
                        size="xs"
                        className="w-full"
                        onClick={() => accept()}
                    >
                        <LogOutIcon aria-hidden />
                        Leave anyway
                    </SmoothButton>
                </div>
            </SmoothDialogContent>
        </Dialog>
    )
}

type QuizOpenSubmissionViewProps =
    | {
        loading: true
        submissionId: string
        attempt?: never
    }
    | {
          loading?: false
          attempt: QuizAttempt
          submissionId: string
          onSubmitted?: (attempt: QuizAttempt) => void
      }

export function QuizOpenSubmissionView(props: QuizOpenSubmissionViewProps) {
    const { submissionId } = props

    if (props.loading) {
        return (
            <Card className="ring-0 border border-border shadow-sm">
                <CardHeader className="border-b border-border">
                    <CardTitle className="text-lg font-semibold">Quiz</CardTitle>
                </CardHeader>
                <CardContent>
                    <WidgetSpinner label="Loading quiz" />
                </CardContent>
            </Card>
        )
    }

    const { attempt, onSubmitted } = props
    return (
        <QuizOpenSubmissionContent
            attempt={attempt}
            submissionId={submissionId}
            onSubmitted={onSubmitted}
        />
    )
}

function QuizOpenSubmissionContent({
    attempt,
    submissionId,
    onSubmitted,
}: {
    attempt: QuizAttempt
    submissionId: string
    onSubmitted?: (attempt: QuizAttempt) => void
}) {
    const [answers, setAnswers] = useState<Record<string, QuizAnswer>>(() =>
        answersMapFromQuestions(attempt.questions),
    )
    const [annotation, setAnnotation] = useState(attempt.annotation ?? '')
    const [submitting, setSubmitting] = useState(false)
    const [submitConfirmed, setSubmitConfirmed] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [isDirty, setIsDirty] = useState(false)
    const [lastSavedAtMs, setLastSavedAtMs] = useState<number | null>(null)
    const [, setRelativeTimeTick] = useState(0)
    const questionCount = attempt.questions.length
    const skipAutosaveRef = useRef(true)
    const autosaveGenerationRef = useRef(0)
    const autosaveInFlightRef = useRef(0)
    const answersRef = useRef(answers)
    const annotationRef = useRef(annotation)
    const attemptRef = useRef(attempt)
    answersRef.current = answers
    annotationRef.current = annotation
    attemptRef.current = attempt

    useEffect(() => {
        skipAutosaveRef.current = true
        setAnswers(answersMapFromQuestions(attempt.questions))
        setAnnotation(attempt.annotation ?? '')
        autosaveInFlightRef.current = 0
        setIsSaving(false)
        setIsDirty(false)
        setLastSavedAtMs(null)
    }, [attempt])

    useEffect(() => {
        if (!isDirty && !isSaving) {
            return
        }

        function onBeforeUnload(event: BeforeUnloadEvent) {
            event.preventDefault()
        }

        window.addEventListener('beforeunload', onBeforeUnload)
        return () => window.removeEventListener('beforeunload', onBeforeUnload)
    }, [isDirty, isSaving])

    useEffect(() => {
        if (lastSavedAtMs == null) {
            return
        }

        const timer = window.setInterval(() => {
            setRelativeTimeTick((tick) => tick + 1)
        }, 60_000)

        return () => window.clearInterval(timer)
    }, [lastSavedAtMs])

    useEffect(() => {
        if (skipAutosaveRef.current) {
            skipAutosaveRef.current = false
            return
        }

        setIsDirty(true)
        autosaveGenerationRef.current += 1
        const generation = autosaveGenerationRef.current

        const timer = window.setTimeout(() => {
            void (async () => {
                autosaveInFlightRef.current += 1
                setIsSaving(true)
                try {
                    const saved = await saveQuizAttempt(
                        buildQuizAnswersIn(attemptRef.current, answersRef.current, annotationRef.current),
                    )
                    if (generation !== autosaveGenerationRef.current) {
                        return
                    }
                    if (!saved) {
                        toast.error('Could not save the quiz.')
                        return
                    }
                    skipAutosaveRef.current = true
                    setAnswers(answersMapFromQuestions(saved.questions))
                    setAnnotation(saved.annotation ?? '')
                    setIsDirty(false)
                    setLastSavedAtMs(Date.now())
                } finally {
                    autosaveInFlightRef.current -= 1
                    setIsSaving(autosaveInFlightRef.current > 0)
                }
            })()
        }, QUIZ_AUTOSAVE_DEBOUNCE_MS)

        return () => window.clearTimeout(timer)
    }, [answers, annotation])

    useEffect(() => {
        if (!submitConfirmed || submitting) return
        const timer = window.setTimeout(() => setSubmitConfirmed(false), 10_000)
        return () => window.clearTimeout(timer)
    }, [submitConfirmed, submitting])

    function setQuestionAnswer(questionId: string, answer: QuizAnswer) {
        setAnswers((current) => ({ ...current, [questionId]: answer }))
    }

    async function handleSubmitClick() {
        if (submitting) return
        if (!submitConfirmed) {
            setSubmitConfirmed(true)
            return
        }
        setSubmitting(true)
        try {
            const submitted = await submitQuizAttempt(buildQuizAnswersIn(attempt, answers, annotation))
            if (!submitted) {
                toast.error('Could not submit the quiz.')
                setSubmitConfirmed(false)
                return
            }
            setSubmitConfirmed(false)
            setIsDirty(false)
            invalidateQuizOverview(submitted.problem_id)
            onSubmitted?.(submitted)
        } finally {
            setSubmitting(false)
        }
    }

    const hasStatement = attempt.statement.trim().length > 0
    const submitLabel = submitting ? 'Submitting…' : submitConfirmed ? 'Yes, submit' : 'Submit'
    const lastSavedLabel = lastSavedAtMs != null ? dayjs(lastSavedAtMs).fromNow() : null
    const saveStatusText = lastSavedLabel ? `Saved (${lastSavedLabel})` : 'Saved'

    const hasUnsavedChanges = isDirty || isSaving

    return (
        <NavigationGuardProvider>
            <QuizUnsavedNavigationGuard enabled={hasUnsavedChanges} />
            <QuizReadingTypographyProvider>
                <TooltipProvider>
                    <div className="flex flex-col gap-6">
                    <Card className="ring-0 border border-border shadow-sm">
                        <CardHeader className="border-b border-border">
                            <CardTitle>Statement</CardTitle>
                            <CardAction>
                                <QuizReadingTypographyControls />
                            </CardAction>
                        </CardHeader>
                        {hasStatement ? (
                            <CardContent>
                                <QuizMarkdown problemId={attempt.problem_id}>{attempt.statement}</QuizMarkdown>
                            </CardContent>
                        ) : null}
                    </Card>

                    {attempt.questions.map((question, index) => {
                        const heading =
                            questionCount === 1
                                ? question.title
                                : `${index + 1}. ${question.title}`
                        const scoreLabel = formatQuizScoreLabel(question.max_score)

                        return (
                            <Card key={question.id} className="ring-0 border border-border shadow-sm">
                                <CardHeader className="border-b border-border">
                                    <CardTitle className="text-base font-semibold">{heading}</CardTitle>
                                    {scoreLabel ? (
                                        <CardAction className="text-sm font-normal text-muted-foreground">
                                            {scoreLabel}
                                        </CardAction>
                                    ) : null}
                                </CardHeader>
                                <CardContent>
                                    <div className="grid items-start gap-6 md:grid-cols-2 md:gap-8">
                                        <QuizMarkdown problemId={attempt.problem_id}>{question.text}</QuizMarkdown>
                                        <QuizQuestionAnswer
                                            problemId={attempt.problem_id}
                                            question={question}
                                            answer={answers[question.id]!}
                                            onAnswerChange={(answer) => setQuestionAnswer(question.id, answer)}
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        )
                    })}

                    <Card className="ring-0 border border-border shadow-sm">
                        <CardHeader className="border-b border-border">
                            <CardTitle className="text-base font-semibold">Submission {submissionId}</CardTitle>
                            <CardAction
                                className="flex items-center gap-1.5 text-sm font-normal text-muted-foreground"
                                aria-live="polite"
                                aria-atomic="true"
                            >
                                {isSaving ? (
                                    <>
                                        <Spinner className="size-3.5 shrink-0" />
                                        <span>Saving</span>
                                    </>
                                ) : (
                                    <>
                                        <span aria-hidden>💾</span> {saveStatusText}
                                    </>
                                )}
                            </CardAction>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                            <div className="flex w-full max-w-md flex-col gap-2">
                                <Label htmlFor="quiz-submission-annotation" className="sr-only">
                                    Submission annotation
                                </Label>
                                <Input
                                    id="quiz-submission-annotation"
                                    value={annotation}
                                    maxLength={60}
                                    placeholder="Some annotation"
                                    onChange={(event) => setAnnotation(event.target.value)}
                                />
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2 self-end">
                                <SmoothButton
                                    type="button"
                                    variant="candy"
                                    color={submitConfirmed ? 'green' : 'blue'}
                                    className="w-52"
                                    loading={submitting}
                                    disabled={submitting}
                                    aria-live="polite"
                                    onClick={() => void handleSubmitClick()}
                                >
                                    {submitConfirmed ? (
                                        <CircleCheckIcon aria-hidden />
                                    ) : (
                                        <SendIcon aria-hidden />
                                    )}
                                    {submitLabel}
                                </SmoothButton>
                            </div>
                        </CardContent>
                    </Card>
                    </div>
                </TooltipProvider>
            </QuizReadingTypographyProvider>
        </NavigationGuardProvider>
    )
}