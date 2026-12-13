'use client'

import { QuizMarkdown } from '@/components/quiz/QuizMarkdown'
import { QuizReadingTypographySurface } from '@/components/quiz/QuizReadingTypography'
import { QuizSortableList } from '@/components/quiz/QuizSortableList'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
    fillInInlineBlankClassName,
    quizQuestionKind,
    splitFillInContextParagraphs,
} from '@/lib/quizModel'
import type { QuizAnswer, QuizQuestion } from '@/lib/jutge_api_client'

type QuizQuestionAnswerProps = {
    problemId: string
    question: QuizQuestion
    answer: QuizAnswer
    onAnswerChange: (answer: QuizAnswer) => void
}

export function QuizQuestionAnswer({ problemId, question, answer, onAnswerChange }: QuizQuestionAnswerProps) {
    const kind = quizQuestionKind(question.q)

    switch (kind) {
        case 'OpenQuestion':
            return (
                <OpenQuestionInput
                    problemId={problemId}
                    question={question}
                    answer={answer}
                    onAnswerChange={onAnswerChange}
                />
            )
        case 'MultipleChoice':
            return (
                <MultipleChoiceInput
                    problemId={problemId}
                    question={question}
                    answer={answer}
                    onAnswerChange={onAnswerChange}
                />
            )
        case 'FillIn':
            return (
                <FillInInput
                    problemId={problemId}
                    question={question}
                    answer={answer}
                    onAnswerChange={onAnswerChange}
                />
            )
        case 'Ordering':
            return (
                <OrderingInput
                    problemId={problemId}
                    question={question}
                    answer={answer}
                    onAnswerChange={onAnswerChange}
                />
            )
        case 'Matching':
            return (
                <MatchingInput
                    problemId={problemId}
                    question={question}
                    answer={answer}
                    onAnswerChange={onAnswerChange}
                />
            )
        default:
            return (
                <SingleChoiceInput
                    problemId={problemId}
                    question={question}
                    answer={answer}
                    onAnswerChange={onAnswerChange}
                />
            )
    }
}

type SharedProps = {
    problemId: string
    question: QuizQuestion
    answer: QuizAnswer
    onAnswerChange: (answer: QuizAnswer) => void
}

const choiceRowClassName =
    'quiz-choice-row grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2.5 gap-y-0 text-inherit font-normal leading-normal text-foreground'

const choiceControlClassName = 'quiz-choice-control shrink-0'

function SingleChoiceInput({ problemId, question, answer, onAnswerChange }: SharedProps) {
    if (!('choices' in question.q)) {
        return null
    }

    const selected = 'choice_id' in answer ? (answer.choice_id ?? '') : ''

    return (
        <QuizReadingTypographySurface>
            <RadioGroup
                value={selected}
                onValueChange={(choiceId) =>
                    onAnswerChange({ type: question.q.type, choice_id: choiceId || null })
                }
                className="gap-3"
            >
                {question.q.choices.map((choice) => {
                    const choiceFieldId = `${question.id}-${choice.id}`
                    return (
                        <label key={choice.id} htmlFor={choiceFieldId} className={choiceRowClassName}>
                            <RadioGroupItem
                                value={choice.id}
                                id={choiceFieldId}
                                className={choiceControlClassName}
                            />
                            <QuizMarkdown problemId={problemId}>{choice.text}</QuizMarkdown>
                        </label>
                    )
                })}
            </RadioGroup>
        </QuizReadingTypographySurface>
    )
}

function MultipleChoiceInput({ problemId, question, answer, onAnswerChange }: SharedProps) {
    if (!('choices' in question.q)) {
        return null
    }

    const selected = 'choice_ids' in answer ? new Set(answer.choice_ids) : new Set<string>()

    return (
        <MultipleChoiceCheckboxes
            choices={question.q.choices}
            selected={selected}
            questionId={question.id}
            problemId={problemId}
            onToggle={(choiceId, checked) => {
                const next = new Set(selected)
                if (checked) {
                    next.add(choiceId)
                } else {
                    next.delete(choiceId)
                }
                onAnswerChange({
                    type: question.q.type,
                    choice_ids: [...next],
                })
            }}
        />
    )
}

function MultipleChoiceCheckboxes({
    choices,
    selected,
    questionId,
    problemId,
    onToggle,
}: {
    choices: { id: string; text: string }[]
    selected: Set<string>
    questionId: string
    problemId: string
    onToggle: (choiceId: string, checked: boolean) => void
}) {
    return (
        <QuizReadingTypographySurface className="flex flex-col gap-3">
            {choices.map((choice) => {
                const choiceFieldId = `${questionId}-${choice.id}`
                const checked = selected.has(choice.id)
                return (
                    <label key={choice.id} htmlFor={choiceFieldId} className={choiceRowClassName}>
                        <Checkbox
                            id={choiceFieldId}
                            checked={checked}
                            onCheckedChange={(value) => onToggle(choice.id, value === true)}
                            className={choiceControlClassName}
                        />
                        <QuizMarkdown problemId={problemId}>{choice.text}</QuizMarkdown>
                    </label>
                )
            })}
        </QuizReadingTypographySurface>
    )
}

function OpenQuestionInput({ question, answer, onAnswerChange }: SharedProps) {
    const placeholder = 'placeholder' in question.q ? question.q.placeholder : ''
    const text = 'text' in answer ? answer.text : ''

    return (
        <Textarea
            value={text}
            rows={8}
            placeholder={placeholder}
            onChange={(event) =>
                onAnswerChange({
                    type: question.q.type,
                    text: event.target.value,
                })
            }
        />
    )
}

function FillInInput({
    problemId,
    question,
    answer,
    onAnswerChange,
}: {
    problemId: string
    question: QuizQuestion
    answer: QuizAnswer
    onAnswerChange: (answer: QuizAnswer) => void
}) {
    if (!('context' in question.q)) {
        return null
    }

    const blanks = question.q.blanks
    const blankIds = blanks.map((blank) => blank.id)
    const values = 'blanks' in answer ? answer.blanks : {}

    function setBlankValue(id: string, value: string) {
        onAnswerChange({
            type: question.q.type,
            blanks: { ...values, [id]: value },
        })
    }

    return (
        <div className="text-sm leading-relaxed text-muted-foreground">
            <FillInSegments
                problemId={problemId}
                context={question.q.context}
                blankIds={blankIds}
                blanks={blanks}
                values={values}
                onBlankChange={setBlankValue}
            />
        </div>
    )
}

function FillInSegments({
    problemId,
    context,
    blankIds,
    blanks,
    values,
    onBlankChange,
}: {
    problemId: string
    context: string
    blankIds: string[]
    blanks: { id: string; maxlength: number; placeholder: string | null; options: string[] | null }[]
    values: Record<string, string>
    onBlankChange: (id: string, value: string) => void
}) {
    const blankById = Object.fromEntries(blanks.map((blank) => [blank.id, blank]))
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

                        const blank = blankById[segment.id]
                        if (!blank) {
                            return null
                        }

                        const value = values[segment.id] ?? ''
                        const fieldId = `fillin-${segment.id}`

                        if (blank.options && blank.options.length > 0) {
                            return (
                                <span key={segment.id} className={fillInInlineBlankClassName}>
                                    <Select
                                        value={value || undefined}
                                        onValueChange={(next) => onBlankChange(segment.id, next)}
                                    >
                                        <SelectTrigger id={fieldId} size="sm" className="h-8 w-auto min-w-24">
                                            <SelectValue placeholder={blank.placeholder ?? '…'} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {blank.options.map((option) => (
                                                <SelectItem key={option} value={option}>
                                                    {option}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </span>
                            )
                        }

                        const widthCh = Math.max(6, Math.min(blank.maxlength, 24))

                        return (
                            <span key={segment.id} className={fillInInlineBlankClassName}>
                                <Input
                                    id={fieldId}
                                    value={value}
                                    maxLength={blank.maxlength}
                                    placeholder={blank.placeholder ?? undefined}
                                    onChange={(event) => onBlankChange(segment.id, event.target.value)}
                                    className="inline-flex h-8 font-mono text-sm"
                                    style={{ width: `${widthCh}ch` }}
                                />
                            </span>
                        )
                    })}
                </div>
            ))}
        </div>
    )
}

function OrderingInput({ problemId, question, answer, onAnswerChange }: SharedProps) {
    if (!('items' in question.q) || !('label' in question.q)) {
        return null
    }

    const labels = Object.fromEntries(question.q.items.map((item) => [item.id, item.text]))
    const itemIds = 'item_ids' in answer ? answer.item_ids : question.q.items.map((item) => item.id)

    return (
        <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-foreground">{question.q.label}</p>
            <QuizSortableList
                problemId={problemId}
                itemIds={itemIds}
                itemLabels={labels}
                ariaLabel="Ordering question"
                onReorder={(next) =>
                    onAnswerChange({
                        type: question.q.type,
                        item_ids: next,
                    })
                }
            />
        </div>
    )
}

function MatchingInput({ problemId, question, answer, onAnswerChange }: SharedProps) {
    if (!('left' in question.q) || !('right' in question.q)) {
        return null
    }

    const leftLabels = Object.fromEntries(question.q.left.map((item) => [item.id, item.text]))
    const rightLabels = Object.fromEntries(question.q.right.map((item) => [item.id, item.text]))

    let leftOrder = question.q.left.map((item) => item.id)
    let rightOrder = question.q.right.map((item) => item.id)

    if ('pairs' in answer && answer.pairs.length > 0) {
        const pairedLeft = answer.pairs.map((pair) => pair.left_id)
        const pairedRight = answer.pairs.map((pair) => pair.right_id)
        if (pairedLeft.length === leftOrder.length) {
            leftOrder = pairedLeft
        }
        if (pairedRight.length === rightOrder.length) {
            rightOrder = pairedRight
        }
    }

    function emitPairs(nextLeft: string[], nextRight: string[]) {
        const limit = Math.min(nextLeft.length, nextRight.length)
        const pairs = []
        for (let index = 0; index < limit; index += 1) {
            pairs.push({ left_id: nextLeft[index]!, right_id: nextRight[index]! })
        }
        onAnswerChange({
            type: question.q.type,
            pairs,
        })
    }

    const columnLabels = Array.isArray(question.q.labels)
        ? question.q.labels.map((label) => String(label))
        : []

    return (
        <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-foreground">{columnLabels[0] ?? 'Left column'}</p>
                <QuizSortableList
                    problemId={problemId}
                    itemIds={leftOrder}
                    itemLabels={leftLabels}
                    ariaLabel="Matching left column"
                    onReorder={(next) => emitPairs(next, rightOrder)}
                />
            </div>
            <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-foreground">{columnLabels[1] ?? 'Right column'}</p>
                <QuizSortableList
                    problemId={problemId}
                    itemIds={rightOrder}
                    itemLabels={rightLabels}
                    ariaLabel="Matching right column"
                    onReorder={(next) => emitPairs(leftOrder, next)}
                />
            </div>
        </div>
    )
}