'use client'

import { SaveIcon, SendIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { WidgetSpinner } from '@/components/general/WidgetSpinner'
import {
    QuizReadingTypographyControls,
    QuizReadingTypographyProvider,
} from '@/components/quiz/QuizReadingTypography'
import { QuizMarkdown } from '@/components/quiz/QuizMarkdown'
import { QuizQuestionAnswer } from '@/components/quiz/QuizQuestionAnswer'
import SmoothButton from '@/components/smoothui/smooth-button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TooltipProvider } from '@/components/ui/tooltip'
import { saveQuizAttempt } from '@/lib/data/quiz'
import { answersMapFromQuestions, buildQuizAnswersIn, formatQuizScoreLabel } from '@/lib/quizModel'
import type { QuizAnswer, QuizAttempt } from '@/lib/jutge_api_client'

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

    const { attempt } = props
    return <QuizOpenSubmissionContent attempt={attempt} submissionId={submissionId} />
}

function QuizOpenSubmissionContent({
    attempt,
    submissionId,
}: {
    attempt: QuizAttempt
    submissionId: string
}) {
    const [answers, setAnswers] = useState<Record<string, QuizAnswer>>(() =>
        answersMapFromQuestions(attempt.questions),
    )
    const [annotation, setAnnotation] = useState(attempt.annotation ?? '')
    const [saving, setSaving] = useState(false)
    const questionCount = attempt.questions.length

    useEffect(() => {
        setAnswers(answersMapFromQuestions(attempt.questions))
        setAnnotation(attempt.annotation ?? '')
    }, [attempt])

    function setQuestionAnswer(questionId: string, answer: QuizAnswer) {
        setAnswers((current) => ({ ...current, [questionId]: answer }))
    }

    async function handleSave() {
        if (saving) return
        setSaving(true)
        try {
            const saved = await saveQuizAttempt(buildQuizAnswersIn(attempt, answers, annotation))
            if (!saved) {
                toast.error('Could not save the quiz.')
                return
            }
            setAnswers(answersMapFromQuestions(saved.questions))
            setAnnotation(saved.annotation ?? '')
            toast.success('Answers saved. Buit quiz not submitted yet.')
        } finally {
            setSaving(false)
        }
    }

    const hasStatement = attempt.statement.trim().length > 0

    return (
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
                                    color="blue"
                                    className="w-36"
                                    loading={saving}
                                    onClick={() => void handleSave()}
                                >
                                    <SaveIcon aria-hidden />
                                    Save
                                </SmoothButton>
                                <SmoothButton type="button" variant="candy" color="blue" className="w-36">
                                    <SendIcon aria-hidden />
                                    Submit
                                </SmoothButton>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </TooltipProvider>
        </QuizReadingTypographyProvider>
    )
}