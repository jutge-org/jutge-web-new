'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CircleFadingPlayIcon, CirclePlayIcon, Loader2Icon } from 'lucide-react'
import { toast } from 'sonner'

import { problemHeaderRoundIconClassName } from '@/components/problems/problemHeaderRoundIcon'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { startQuizAttempt } from '@/lib/data/quiz'
import type { QuizOverview } from '@/lib/jutge_api_client'

type ProblemQuizTakeButtonProps = {
    pageKey: string
    problemId: string
    overview: QuizOverview | null | undefined
    overviewLoading: boolean
    onOverviewChange: () => Promise<QuizOverview | null>
}

function quizSubmissionHref(pageKey: string, submissionId: string) {
    return `/problems/${pageKey}/submissions/${submissionId}`
}

export function ProblemQuizTakeButton({
    pageKey,
    problemId,
    overview,
    overviewLoading,
    onOverviewChange,
}: ProblemQuizTakeButtonProps) {
    const router = useRouter()
    const [starting, setStarting] = useState(false)

    const busy = overviewLoading || starting

    const openSubmissionId = overview?.open_submission_id ?? null
    const canStart = overview?.can_start === true

    let label = 'Take quiz'
    let disabled = true
    let showStart = false
    let showResume = false

    if (busy) {
        label = 'Loading quiz'
    } else if (openSubmissionId) {
        label = 'Resume quiz'
        disabled = false
        showResume = true
    } else if (canStart) {
        label = 'Take quiz'
        disabled = false
        showStart = true
    } else if (overview) {
        label = typeof overview.reason === 'string' ? overview.reason : 'Cannot take quiz'
    } else {
        label = 'Quiz unavailable'
    }

    async function handleClick() {
        if (disabled || busy || !overview) return

        if (openSubmissionId) {
            router.push(quizSubmissionHref(pageKey, openSubmissionId))
            return
        }

        if (!canStart) return

        setStarting(true)
        try {
            const submissionId = await startQuizAttempt(problemId)
            if (!submissionId) {
                toast.error('Could not start the quiz.')
                await onOverviewChange()
                return
            }
            await onOverviewChange()
            router.push(quizSubmissionHref(pageKey, submissionId))
        } finally {
            setStarting(false)
        }
    }

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    className={problemHeaderRoundIconClassName}
                    aria-label={label}
                    disabled={disabled || busy}
                    onClick={() => void handleClick()}
                >
                    {busy ? (
                        <Loader2Icon className="size-8 shrink-0 animate-spin stroke-[1.5]" aria-hidden />
                    ) : showStart ? (
                        <CirclePlayIcon className="size-8 shrink-0 stroke-[1.5]" aria-hidden />
                    ) : showResume ? (
                        <CircleFadingPlayIcon className="size-8 shrink-0 stroke-[1.5]" aria-hidden />
                    ) : (
                        <CirclePlayIcon className="size-8 shrink-0 stroke-[1.5] opacity-40" aria-hidden />
                    )}
                </Button>
            </TooltipTrigger>
            <TooltipContent side="top">{label}</TooltipContent>
        </Tooltip>
    )
}