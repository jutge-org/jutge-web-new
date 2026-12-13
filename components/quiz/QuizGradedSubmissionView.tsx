'use client'

import type { ReactNode } from 'react'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import { ChevronLeftIcon, ChevronRightIcon, ChevronsRightIcon, ChevronUpIcon } from 'lucide-react'

import {
    QuizReadingTypographyControls,
    QuizReadingTypographyProvider,
} from '@/components/quiz/QuizReadingTypography'
import { QuizMarkdown } from '@/components/quiz/QuizMarkdown'
import { QuizQuestionReview } from '@/components/quiz/QuizQuestionReview'
import { QuizSupervisionGetQuizDebugCard } from '@/components/quiz/QuizSupervisionGetQuizDebugCard'
import { SubmissionNavButton } from '@/components/submissions/SubmissionNavButton'
import { SubmissionScoreArcade } from '@/components/submissions/SubmissionScoreArcade'
import { VerdictIconImage } from '@/components/documentation/VerdictIconImage'
import { CompilerLink, VerdictLink } from '@/components/documentation/ReferenceLink'
import { WidgetSpinner } from '@/components/general/WidgetSpinner'
import { Badge } from '@/components/ui/badge'
import { ButtonGroup } from '@/components/ui/button-group'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TooltipProvider } from '@/components/ui/tooltip'
import { formatQuizEarnedBadge, quizAttemptScoringTotals } from '@/lib/quizModel'
import { parseSubmissionTime, type SubmissionNavLinks } from '@/lib/submissions'
import type { SubmissionDetailCore } from '@/lib/data/submissions'
import type { QuizAttempt } from '@/lib/jutge_api_client'
import { cn } from '@/lib/utils'

dayjs.extend(relativeTime)

type QuizGradedSubmissionViewProps =
    | {
          loading: true
          submissionId?: string
      }
    | {
          loading?: false
          attempt: QuizAttempt
          core: SubmissionDetailCore
          navigation?: SubmissionNavLinks | null
          /** Raw tutor getQuiz response (supervision debug). */
          getQuizDebug?: { apiMethod: string; data: QuizAttempt }
      }

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="grid gap-0.5 py-0.5 sm:grid-cols-[8rem_1fr] sm:gap-3">
            <dt className="pr-4 text-sm font-medium text-foreground sm:text-right">{label}</dt>
            <dd className="text-sm text-muted-foreground">{children}</dd>
        </div>
    )
}

export function QuizGradedSubmissionView(props: QuizGradedSubmissionViewProps) {
    if (props.loading) {
        return (
            <Card className="ring-0 border border-border shadow-sm">
                <CardHeader className="border-b border-border">
                    <CardTitle className="text-lg font-semibold">
                        {props.submissionId ?? 'Quiz submission'}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <WidgetSpinner label="Loading quiz results" />
                </CardContent>
            </Card>
        )
    }

    const { attempt, core, navigation, getQuizDebug } = props
    const { submission } = core
    const submittedAt = dayjs(parseSubmissionTime(submission.time_in))
    const submittedAtLabel = `${submittedAt.isSame(dayjs(), 'day') ? submittedAt.format('HH:mm:ss') : submittedAt.format('YYYY-MM-DD HH:mm:ss')} (${submittedAt.fromNow()})`
    const finishedAt = attempt.time_out ? dayjs(attempt.time_out) : null
    const finishedAtLabel = finishedAt
        ? `${finishedAt.isSame(dayjs(), 'day') ? finishedAt.format('HH:mm:ss') : finishedAt.format('YYYY-MM-DD HH:mm:ss')} (${finishedAt.fromNow()})`
        : null
    const hasStatement = attempt.statement.trim().length > 0
    const questionCount = attempt.questions.length
    const isPending = submission.state !== 'done'
    const scoringSummary = core.verdict === 'SC' ? quizAttemptScoringTotals(attempt) : null

    return (
        <QuizReadingTypographyProvider>
            <TooltipProvider>
                <div className="flex flex-col gap-6">
                    <Card className="ring-0 border border-border shadow-sm">
                        <CardHeader className="border-b border-border">
                            <CardTitle className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                                {core.verdictEmoji ? (
                                    <span aria-hidden className="text-xl">
                                        Submission
                                    </span>
                                ) : null}
                                <span>{submission.submission_id}</span>
                            </CardTitle>
                            {navigation ? (
                                <CardAction>
                                    <ButtonGroup>
                                        <SubmissionNavButton href={navigation.listHref} label="Submissions list">
                                            <ChevronUpIcon />
                                        </SubmissionNavButton>
                                        <SubmissionNavButton href={navigation.previousHref} label="Previous submission">
                                            <ChevronLeftIcon />
                                        </SubmissionNavButton>
                                        <SubmissionNavButton href={navigation.nextHref} label="Next submission">
                                            <ChevronRightIcon />
                                        </SubmissionNavButton>
                                        <SubmissionNavButton href={navigation.lastHref} label="Last submission">
                                            <ChevronsRightIcon />
                                        </SubmissionNavButton>
                                    </ButtonGroup>
                                </CardAction>
                            ) : null}
                        </CardHeader>
                        <CardContent className="px-6 py-4">
                            <div className="flex items-start gap-4 sm:gap-6">
                                {scoringSummary ? (
                                    <SubmissionScoreArcade
                                        obtained={scoringSummary.obtained}
                                        total={scoringSummary.total}
                                    />
                                ) : (
                                    <VerdictIconImage
                                        verdictId={core.verdict}
                                        size="lg"
                                        className={cn(isPending && 'animate-pulse')}
                                    />
                                )}
                                <dl className="min-w-0 flex-1">
                                    <DetailRow label="Verdict">
                                        <span
                                            className={cn(
                                                'inline-flex flex-wrap items-center',
                                                isPending && 'animate-pulse',
                                            )}
                                        >
                                            <VerdictLink verdictId={core.verdict} className="font-medium">
                                                {core.verdictFullName}
                                            </VerdictLink>
                                            {scoringSummary ? (
                                                <span
                                                    className="ml-1 tabular-nums text-foreground"
                                                    aria-label={`${scoringSummary.obtained} of ${scoringSummary.total} points`}
                                                >
                                                    {scoringSummary.obtained}/{scoringSummary.total}
                                                </span>
                                            ) : null}
                                            {submission.veredict_info ? (
                                                <span className="ml-1">({submission.veredict_info})</span>
                                            ) : null}
                                        </span>
                                    </DetailRow>
                                    <DetailRow label="Compiler">
                                        <CompilerLink compilerId={submission.compiler_id} className="font-medium" />
                                    </DetailRow>
                                    <DetailRow label="Creation time">{submittedAtLabel}</DetailRow>
                                    {finishedAtLabel ? (
                                        <DetailRow label="Submission time">{finishedAtLabel}</DetailRow>
                                    ) : null}
                                    {submission.annotation ? (
                                        <DetailRow label="Annotation">{submission.annotation}</DetailRow>
                                    ) : null}
                                </dl>
                            </div>
                        </CardContent>
                    </Card>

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

                    {getQuizDebug ? (
                        <QuizSupervisionGetQuizDebugCard
                            apiMethod={getQuizDebug.apiMethod}
                            data={getQuizDebug.data}
                        />
                    ) : null}

                    {attempt.questions.map((question, index) => {
                        const heading =
                            questionCount === 1
                                ? question.title
                                : `${index + 1}. ${question.title}`
                        const earnedBadge = formatQuizEarnedBadge(question.earned, question.max_score)

                        return (
                            <Card key={question.id} className="ring-0 border border-border shadow-sm">
                                <CardHeader className="border-b border-border">
                                    <CardTitle className="text-base font-semibold">{heading}</CardTitle>
                                    {earnedBadge ? (
                                        <CardAction>
                                            <Badge
                                                variant={earnedBadge.positive ? 'default' : 'destructive'}
                                                className={cn(
                                                    earnedBadge.positive &&
                                                        'border-transparent bg-emerald-600 text-white',
                                                )}
                                            >
                                                {earnedBadge.label}
                                            </Badge>
                                        </CardAction>
                                    ) : null}
                                </CardHeader>
                                <CardContent>
                                    <div className="grid items-start gap-6 md:grid-cols-2 md:gap-8">
                                        <QuizMarkdown problemId={attempt.problem_id}>
                                            {question.text}
                                        </QuizMarkdown>
                                        <QuizQuestionReview problemId={attempt.problem_id} question={question} />
                                    </div>
                                </CardContent>
                            </Card>
                        )
                    })}
                </div>
            </TooltipProvider>
        </QuizReadingTypographyProvider>
    )
}