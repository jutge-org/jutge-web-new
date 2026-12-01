'use client'

import SmoothButton from '@/components/smoothui/smooth-button'
import { cn } from '@/lib/utils'
import { SparklesIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

const SPRING_DEFAULT = {
    bounce: 0.1,
    duration: 0.25,
    type: 'spring' as const,
}

export type AISuggestion = {
    id: string
    label: string
}

export type AISuggestionsProps = {
    suggestions: readonly AISuggestion[]
    onSelect: (id: string) => void
    disabled?: boolean
    className?: string
}

/**
 * Follow-up chips shown after an assistant turn.
 * Selecting one is left to the parent (usually sends another user message).
 */
export default function AISuggestions({ suggestions, onSelect, disabled = false, className }: AISuggestionsProps) {
    const shouldReduceMotion = useReducedMotion()

    if (suggestions.length === 0) {
        return null
    }

    return (
        <motion.div
            animate={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
            aria-label="AI Suggestions"
            className={cn('flex flex-col gap-2.5', className)}
            initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
            role="group"
            transition={shouldReduceMotion ? { duration: 0 } : SPRING_DEFAULT}
        >
            <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground">
                <SparklesIcon aria-hidden className="size-3.5 shrink-0 text-blue" />
                AI Suggestions
            </p>
            <div className="flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                    <SmoothButton
                        key={suggestion.id}
                        type="button"
                        color="blue"
                        disabled={disabled}
                        onClick={() => onSelect(suggestion.id)}
                        shape="pill"
                        size="xs"
                        variant="soft"
                    >
                        {suggestion.label}
                    </SmoothButton>
                ))}
            </div>
        </motion.div>
    )
}