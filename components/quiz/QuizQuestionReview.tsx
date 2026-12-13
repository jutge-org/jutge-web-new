'use client'

import { QuizMarkdown } from '@/components/quiz/QuizMarkdown'
import { QuizReadingTypographySurface } from '@/components/quiz/QuizReadingTypography'
import { QuizStaticList } from '@/components/quiz/QuizStaticList'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
    fillInInlineBlankClassName,
    quizQuestionBody,
    quizQuestionKind,
    splitFillInContextParagraphs,
} from '@/lib/quizModel'
import type { QuizFeedback, QuizQuestion } from '@/lib/jutge_api_client'
import { cn } from '@/lib/utils'

type QuizQuestionReviewProps = {
    problemId: string
    question: QuizQuestion
}

const choiceRowClassName =
    'quiz-choice-row grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2.5 gap-y-0 text-inherit font-normal leading-normal text-foreground'

const choiceControlClassName = 'quiz-choice-control shrink-0'

export function QuizQuestionReview({ problemId, question }: QuizQuestionReviewProps) {
    const body = quizQuestionBody(question)
    const kind = quizQuestionKind(body)
    const draft = question.draft
    const feedback = question.feedback

    switch (kind) {
        case 'OpenQuestion':
            return <OpenQuestionReview problemId={problemId} question={question} feedback={feedback} draft={draft} />
        case 'MultipleChoice':
            return (
                <MultipleChoiceReview
                    problemId={problemId}
                    question={question}
                    feedback={feedback}
                    draft={draft}
                />
            )
        case 'FillIn':
            return (
                <FillInReview
                    problemId={problemId}
                    question={question}
                    feedback={feedback}
                    draft={draft}
                />
            )
        case 'Ordering':
            return <OrderingReview problemId={problemId} question={question} feedback={feedback} draft={draft} />
        case 'Matching':
            return <MatchingReview problemId={problemId} question={question} feedback={feedback} draft={draft} />
        default:
            return (
                <SingleChoiceReview
                    problemId={problemId}
                    question={question}
                    feedback={feedback}
                    draft={draft}
                />
            )
    }
}

type ReviewProps = {
    problemId: string
    question: QuizQuestion
    feedback: QuizFeedback | null
    draft: QuizQuestion['draft']
}

function SingleChoiceReview({ problemId, question, feedback, draft }: ReviewProps) {
    const body = quizQuestionBody(question)
    if (!('choices' in body)) {
        return null
    }

    const selected = draft && 'choice_id' in draft ? (draft.choice_id ?? '') : ''

    return (
        <QuizReadingTypographySurface>
            <RadioGroup value={selected} className="pointer-events-none gap-3" aria-readonly>
                {body.choices.map((choice) => {
                    const choiceFieldId = `${question.id}-review-${choice.id}`
                    return (
                        <label key={choice.id} htmlFor={choiceFieldId} className={choiceRowClassName}>
                            <RadioGroupItem
                                value={choice.id}
                                id={choiceFieldId}
                                className={choiceControlClassName}
                                disabled
                            />
                            <QuizMarkdown problemId={problemId}>{choice.text}</QuizMarkdown>
                        </label>
                    )
                })}
            </RadioGroup>
            {feedback && 'hint' in feedback && feedback.hint ? (
                <div className="mt-4 border-t border-border pt-4">
                    <QuizMarkdown problemId={problemId}>{feedback.hint}</QuizMarkdown>
                </div>
            ) : null}
        </QuizReadingTypographySurface>
    )
}

function MultipleChoiceReview({ problemId, question, feedback, draft }: ReviewProps) {
    const body = quizQuestionBody(question)
    if (!('choices' in body)) {
        return null
    }

    const selectedIds =
        draft && 'choice_ids' in draft
            ? new Set(draft.choice_ids)
            : feedback && 'choice_ids' in feedback
              ? new Set(feedback.choice_ids)
              : new Set<string>()

    return (
        <QuizReadingTypographySurface className="pointer-events-none flex flex-col gap-3" aria-readonly>
            {body.choices.map((choice) => {
                const choiceFieldId = `${question.id}-review-${choice.id}`
                return (
                    <label key={choice.id} htmlFor={choiceFieldId} className={choiceRowClassName}>
                        <Checkbox
                            id={choiceFieldId}
                            checked={selectedIds.has(choice.id)}
                            disabled
                            className={choiceControlClassName}
                        />
                        <QuizMarkdown problemId={problemId}>{choice.text}</QuizMarkdown>
                    </label>
                )
            })}
        </QuizReadingTypographySurface>
    )
}

function OpenQuestionReview({ problemId, question, feedback, draft }: ReviewProps) {
    const text =
        (feedback && 'text' in feedback ? feedback.text : null) ??
        (draft && 'text' in draft ? draft.text : '') ??
        ''

    if (!text.trim()) {
        return <p className="text-sm text-muted-foreground italic">No answer given</p>
    }

    return (
        <div className="rounded-md border border-border bg-muted/20 px-3 py-3 text-sm">
            <QuizMarkdown problemId={problemId}>{text}</QuizMarkdown>
        </div>
    )
}

function FillInReview({ problemId, question, feedback, draft }: ReviewProps) {
    const body = quizQuestionBody(question)
    if (!('context' in body)) {
        return null
    }

    const blanks = body.blanks
    const blankIds = blanks.map((blank) => blank.id)
    const values = draft && 'blanks' in draft ? draft.blanks : {}
    const feedbackBlanks =
        feedback && 'blanks' in feedback
            ? Object.fromEntries(feedback.blanks.map((blank) => [blank.id, blank]))
            : {}

    return (
        <div className="text-sm leading-relaxed text-muted-foreground">
            <FillInReviewSegments
                problemId={problemId}
                context={body.context}
                blankIds={blankIds}
                values={values}
                feedbackBlanks={feedbackBlanks}
            />
        </div>
    )
}

function FillInReviewSegments({
    problemId,
    context,
    blankIds,
    values,
    feedbackBlanks,
}: {
    problemId: string
    context: string
    blankIds: string[]
    values: Record<string, string>
    feedbackBlanks: Record<string, { id: string; value: string; correct: boolean }>
}) {
    const paragraphs = splitFillInContextParagraphs(context, blankIds)

    return (
        <div className="space-y-2">
            {paragraphs.map((segments, paragraphIndex) => (
                <div key={`paragraph-${paragraphIndex}`}>
                    {segments.map((segment, index) => {
                        if (segment.kind === 'text') {
                            if (!segment.value) {
                                return null
                            }
                            return (
                                <QuizMarkdown key={`text-${index}`} problemId={problemId} inline>
                                    {segment.value}
                                </QuizMarkdown>
                            )
                        }

                        const value = values[segment.id]?.trim() || feedbackBlanks[segment.id]?.value?.trim() || ''
                        const display = value || '????'
                        const correct = feedbackBlanks[segment.id]?.correct

                        return (
                            <span
                                key={segment.id}
                                className={cn(
                                    fillInInlineBlankClassName,
                                    'rounded px-1.5 py-0.5 font-mono text-sm text-foreground',
                                    correct === true && 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300',
                                    correct === false && 'bg-destructive/15 text-destructive',
                                    correct === undefined && 'bg-muted text-foreground',
                                )}
                            >
                                {display}
                            </span>
                        )
                    })}
                </div>
            ))}
        </div>
    )
}

function OrderingReview({ problemId, question, feedback, draft }: ReviewProps) {
    const body = quizQuestionBody(question)
    if (!('items' in body) || !('label' in body)) {
        return null
    }

    const labels = Object.fromEntries(body.items.map((item) => [item.id, item.text]))
    const itemIds =
        draft && 'item_ids' in draft
            ? draft.item_ids
            : feedback && 'item_ids' in feedback
              ? feedback.item_ids
              : body.items.map((item) => item.id)

    return (
        <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-foreground">{body.label}</p>
            <QuizStaticList
                problemId={problemId}
                itemIds={itemIds}
                itemLabels={labels}
                ariaLabel="Ordering answer"
            />
        </div>
    )
}

function MatchingReview({ problemId, question, feedback, draft }: ReviewProps) {
    const body = quizQuestionBody(question)
    if (!('left' in body) || !('right' in body)) {
        return null
    }

    const leftLabels = Object.fromEntries(body.left.map((item) => [item.id, item.text]))
    const rightLabels = Object.fromEntries(body.right.map((item) => [item.id, item.text]))

    const feedbackPairs = feedback && 'pairs' in feedback ? feedback.pairs : []
    const pairs =
        draft && 'pairs' in draft && draft.pairs.length > 0
            ? draft.pairs.map((pair) => {
                  const graded = feedbackPairs.find(
                      (row) => row.left_id === pair.left_id && row.right_id === pair.right_id,
                  )
                  return graded ?? { ...pair, correct: true }
              })
            : feedbackPairs.length > 0
              ? feedbackPairs
              : []

    const leftOrder = pairs.map((pair) => pair.left_id)
    const rightOrder = pairs.map((pair) => pair.right_id)

    const columnLabels = Array.isArray(body.labels) ? body.labels.map((label) => String(label)) : []

    function rowClass(index: number) {
        const row = pairs[index]
        if (!row || !('correct' in row)) {
            return undefined
        }
        return row.correct
            ? 'bg-emerald-600/10 text-emerald-900 dark:text-emerald-200'
            : 'bg-destructive/10 text-destructive'
    }

    return (
        <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-foreground">{columnLabels[0] ?? 'Left column'}</p>
                <QuizStaticList
                    problemId={problemId}
                    itemIds={leftOrder}
                    itemLabels={leftLabels}
                    ariaLabel="Matching left column"
                    itemClassName={(_, index) => rowClass(index)}
                />
            </div>
            <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-foreground">{columnLabels[1] ?? 'Right column'}</p>
                <QuizStaticList
                    problemId={problemId}
                    itemIds={rightOrder}
                    itemLabels={rightLabels}
                    ariaLabel="Matching right column"
                    itemClassName={(_, index) => rowClass(index)}
                />
            </div>
        </div>
    )
}