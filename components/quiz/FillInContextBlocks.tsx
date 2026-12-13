'use client'

import { FillInCodeBlock } from '@/components/quiz/FillInCodeBlock'
import { QuizMarkdown } from '@/components/quiz/QuizMarkdown'
import { Input } from '@/components/ui/input'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    fillInCodeBlankClassName,
    fillInInlineBlankClassName,
    splitFillInBlocks,
    type FillInBlock,
} from '@/lib/quizModel'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

type FillInBlankDef = {
    id: string
    maxlength: number
    placeholder: string | null
    options: string[] | null
}

type FillInContextBlocksProps = {
    problemId: string
    context: string
    blankIds: string[]
    blanks: FillInBlankDef[]
} & (
    | {
          variant: 'answer'
          values: Record<string, string>
          onBlankChange: (id: string, value: string) => void
      }
    | {
          variant: 'review'
          values: Record<string, string>
          feedbackBlanks: Record<string, { id: string; value: string; correct: boolean }>
      }
)

export function FillInContextBlocks(props: FillInContextBlocksProps) {
    const { problemId, context, blankIds, blanks } = props
    const blankById = Object.fromEntries(blanks.map((blank) => [blank.id, blank]))
    const blocks = splitFillInBlocks(context, blankIds)

    function wrapClassName(inCode: boolean) {
        return inCode ? fillInCodeBlankClassName : fillInInlineBlankClassName
    }

    function renderAnswerBlank(blankId: string, inCode: boolean): ReactNode {
        if (props.variant !== 'answer') {
            return null
        }

        const blank = blankById[blankId]
        if (!blank) {
            return null
        }

        const value = props.values[blankId] ?? ''
        const fieldId = `fillin-${blankId}`
        const wrapClass = wrapClassName(inCode)

        if (blank.options && blank.options.length > 0) {
            return (
                <span className={wrapClass}>
                    <Select value={value || undefined} onValueChange={(next) => props.onBlankChange(blankId, next)}>
                        <SelectTrigger
                            id={fieldId}
                            size="sm"
                            className={cn('h-8 w-auto min-w-24', inCode && 'font-mono text-sm')}
                        >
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
            <span className={wrapClass}>
                <Input
                    id={fieldId}
                    value={value}
                    maxLength={blank.maxlength}
                    placeholder={blank.placeholder ?? undefined}
                    onChange={(event) => props.onBlankChange(blankId, event.target.value)}
                    className="inline-flex h-8 font-mono text-sm"
                    style={{ width: `${widthCh}ch` }}
                />
            </span>
        )
    }

    function renderReviewBlank(blankId: string, inCode: boolean): ReactNode {
        if (props.variant !== 'review') {
            return null
        }

        const value =
            props.values[blankId]?.trim() || props.feedbackBlanks[blankId]?.value?.trim() || ''
        const display = value || '????'
        const correct = props.feedbackBlanks[blankId]?.correct

        return (
            <span
                className={cn(
                    wrapClassName(inCode),
                    'rounded px-1.5 py-0.5 font-mono text-sm text-foreground',
                    correct === true && 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300',
                    correct === false && 'bg-destructive/15 text-destructive',
                    correct === undefined && 'bg-muted text-foreground',
                )}
            >
                {display}
            </span>
        )
    }

    function renderBlank(blankId: string, inCode: boolean) {
        return props.variant === 'answer'
            ? renderAnswerBlank(blankId, inCode)
            : renderReviewBlank(blankId, inCode)
    }

    return (
        <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            {blocks.map((block, blockIndex) => (
                <FillInBlockView
                    key={`fillin-block-${blockIndex}`}
                    block={block}
                    problemId={problemId}
                    renderBlank={renderBlank}
                />
            ))}
        </div>
    )
}

function FillInBlockView({
    block,
    problemId,
    renderBlank,
}: {
    block: FillInBlock
    problemId: string
    renderBlank: (blankId: string, inCode: boolean) => ReactNode
}) {
    if (block.type === 'code') {
        return (
            <FillInCodeBlock
                language={block.language}
                segments={block.segments}
                renderBlank={(blankId) => renderBlank(blankId, true)}
            />
        )
    }

    return (
        <div>
            {block.segments.map((segment, index) => {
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

                return <span key={segment.id}>{renderBlank(segment.id, false)}</span>
            })}
        </div>
    )
}