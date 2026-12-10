'use client'

import { QuizMarkdown } from '@/components/quiz/QuizMarkdown'
import { cn } from '@/lib/utils'

type QuizStaticListProps = {
    problemId: string
    itemIds: string[]
    itemLabels: Record<string, string>
    ariaLabel: string
    itemClassName?: (itemId: string, index: number) => string | undefined
}

export function QuizStaticList({
    problemId,
    itemIds,
    itemLabels,
    ariaLabel,
    itemClassName,
}: QuizStaticListProps) {
    return (
        <ul className="divide-y divide-border rounded-lg border border-border bg-card" aria-label={ariaLabel}>
            {itemIds.map((itemId, index) => (
                <li
                    key={itemId}
                    className={cn('bg-card px-3 py-2.5 text-sm', itemClassName?.(itemId, index))}
                >
                    <QuizMarkdown problemId={problemId} inline>
                        {itemLabels[itemId] ?? itemId}
                    </QuizMarkdown>
                </li>
            ))}
        </ul>
    )
}