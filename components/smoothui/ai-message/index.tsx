'use client'

import SmoothButton from '@/components/smoothui/smooth-button'
import { cn } from '@/lib/utils'
import { Check, Copy, Pencil, RotateCcw, ThumbsDown, ThumbsUp } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'

const COPIED_RESET_MS = 1600
const ACTION_STAGGER_MS = 30

/**
 * The reveal is CSS so it needs no state and cannot desync from the pointer.
 * `motion`'s `animate` target was not being re-applied on state change here, and
 * a hover fade does not need a spring — a 200ms ease-out is the whole effect.
 */
const ACTION_STYLES = `
.ai-message-action {
  opacity: 0;
  transform: translateX(var(--ai-message-slide)) scale(0.9);
  transition:
    opacity 200ms cubic-bezier(.23, 1, .32, 1),
    transform 200ms cubic-bezier(.23, 1, .32, 1),
    background-color 150ms ease,
    color 150ms ease;
}
.ai-message-action-agent { --ai-message-slide: -6px; }
.ai-message-root:hover .ai-message-action,
.ai-message-root:focus-within .ai-message-action {
  opacity: 1;
  transform: translateX(0) scale(1);
}
.ai-message-pop { animation: ai-message-pop 250ms cubic-bezier(.23, 1, .32, 1); }
@keyframes ai-message-pop {
  0% { transform: scale(1); }
  45% { transform: scale(1.25); }
  100% { transform: scale(1); }
}
@media (prefers-reduced-motion: reduce) {
  .ai-message-action { transition-duration: 0ms; transition-delay: 0ms !important; transform: none; }
  .ai-message-root:hover .ai-message-action,
  .ai-message-root:focus-within .ai-message-action { transform: none; }
  .ai-message-pop { animation: none; }
}
`

export type AIMessageAuthor = 'user' | 'assistant'

export type AIMessageProps = {
    /** Rendered to the side of the bubble — an avatar or an orb. */
    avatar?: ReactNode
    /**
     * Draw the tinted bubble. Turn it off for assistant turns that carry their own
     * surfaces — reasoning traces, tool calls, diffs — where a bubble around a
     * stack of cards reads as a box inside a box.
     */
    bubble?: boolean
    /**
     * User bubbles clip tall content with an internal scroll. Turn this off when
     * children manage their own scroll so chrome (e.g. a collapse control) stays
     * visible outside the scrolling region.
     */
    bubbleScroll?: boolean
    children: ReactNode
    className?: string
    /** Plain text handed to the clipboard. Omit to hide the copy action. */
    copyText?: string
    /**
     * Who wrote it. Named `from` rather than `role` on purpose: `role` is an ARIA
     * attribute, and a component prop of that name misleads both readers and
     * accessibility linters.
     */
    from?: AIMessageAuthor
    /** Puts a user message back in the composer. */
    onEdit?: () => void
    onRetry?: () => void
    onVote?: (vote: 'up' | 'down') => void
    /** Preformatted timestamp, e.g. "14:32". */
    timestamp?: string
}

/**
 * A chat message with actions that stay out of the way.
 *
 * The action row slides out of the bubble's own edge rather than fading in from
 * nowhere, so it reads as belonging to that message. It is revealed on hover and
 * on focus-within, because a hover-only control row is unreachable by keyboard.
 */
const AIMessage = ({
    avatar,
    bubble = true,
    bubbleScroll = true,
    children,
    className,
    copyText,
    onEdit,
    onRetry,
    onVote,
    from = 'assistant',
    timestamp,
}: AIMessageProps) => {
    const [hasCopied, setHasCopied] = useState(false)
    const [vote, setVote] = useState<'up' | 'down' | null>(null)

    const isUser = from === 'user'

    useEffect(() => {
        if (!hasCopied) {
            return
        }
        const timeout = setTimeout(() => setHasCopied(false), COPIED_RESET_MS)
        return () => clearTimeout(timeout)
    }, [hasCopied])

    const copy = async () => {
        if (!copyText) {
            return
        }
        try {
            await navigator.clipboard.writeText(copyText)
            setHasCopied(true)
        } catch {
            // A blocked clipboard is not worth interrupting the conversation over.
        }
    }

    const actions = [
        copyText
            ? {
                  active: hasCopied,
                  icon: hasCopied ? Check : Copy,
                  key: 'copy',
                  label: hasCopied ? 'Copied' : 'Copy',
                  onClick: copy,
              }
            : null,
        onEdit
            ? {
                  active: false,
                  icon: Pencil,
                  key: 'edit',
                  label: 'Edit message',
                  onClick: onEdit,
              }
            : null,
        onRetry
            ? {
                  active: false,
                  icon: RotateCcw,
                  key: 'retry',
                  label: 'Retry',
                  onClick: onRetry,
              }
            : null,
        // Voting on your own message makes no sense, so the feedback pair is
        // assistant-only even when the consumer passes `onVote` for the thread.
        onVote && !isUser
            ? {
                  active: vote === 'up',
                  icon: ThumbsUp,
                  key: 'up',
                  label: 'Good response',
                  onClick: () => {
                      setVote('up')
                      onVote('up')
                  },
              }
            : null,
        onVote && !isUser
            ? {
                  active: vote === 'down',
                  icon: ThumbsDown,
                  key: 'down',
                  label: 'Bad response',
                  onClick: () => {
                      setVote('down')
                      onVote('down')
                  },
              }
            : null,
    ].filter((action): action is NonNullable<typeof action> => action !== null)

    return (
        <div
            className={cn(
                // The reveal is scoped to this class rather than Tailwind's `group`, so a
                // `group` ancestor elsewhere on the page cannot reveal every row at once.
                'ai-message-root flex w-full flex-row gap-2.5',
                className,
            )}
        >
            {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a static, local stylesheet with no interpolation */}
            <style dangerouslySetInnerHTML={{ __html: ACTION_STYLES }} />

            {avatar ? <div className="mt-0.5 shrink-0">{avatar}</div> : null}

            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div
                    className={cn(
                        'text-sm leading-relaxed',
                        'w-full min-w-0 max-w-none',
                        bubble && 'rounded-2xl px-3.5 py-2.5',
                        bubble &&
                            isUser &&
                            (bubbleScroll
                                ? 'max-h-96 overflow-y-auto rounded-bl-md bg-muted text-foreground'
                                : 'rounded-bl-md bg-muted text-foreground'),
                        bubble && !isUser && 'rounded-bl-md bg-muted text-foreground',
                        !bubble && 'text-foreground',
                    )}
                >
                    {children}
                </div>

                <div className="flex flex-row items-center gap-1 px-1">
                    {/* The timestamp comes first so it stays pinned to the left edge
              of the message column. Putting the (always-mounted, invisible)
              action slots before it pushed it toward the middle of the row. */}
                    {timestamp ? <span className="text-muted-foreground text-xs tabular-nums">{timestamp}</span> : null}

                    {/* Always mounted, only faded — mounting the row on hover changed its
              height, so every message below jumped as the pointer moved down a
              thread. The reveal is plain CSS rather than a motion `animate`
              target: the group already knows about hover and focus-within, so no
              state, no listeners, and the row cannot get stuck half-revealed. */}
                    {actions.map((action, index) => {
                        const Icon = action.icon
                        return (
                            <SmoothButton
                                aria-label={action.label}
                                aria-pressed={action.active}
                                className={cn(
                                    'ai-message-action size-7',
                                    'ai-message-action-agent',
                                    action.active ? 'text-foreground' : 'text-muted-foreground',
                                )}
                                key={action.key}
                                onClick={action.onClick}
                                size="icon-sm"
                                style={{ transitionDelay: `${index * ACTION_STAGGER_MS}ms` }}
                                type="button"
                                title={action.label}
                                variant="ghost"
                            >
                                <Icon
                                    aria-hidden="true"
                                    className={action.key === 'copy' && hasCopied ? 'ai-message-pop' : undefined}
                                    key={action.key === 'copy' && hasCopied ? 'copied' : 'idle'}
                                    size={14}
                                />
                            </SmoothButton>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}

export default AIMessage
