'use client'

import { useCallback, useEffect, useState } from 'react'

import { fetchQuizOverview } from '@/lib/data/quiz'
import type { QuizOverview } from '@/lib/jutge_api_client'

const QUIZ_OVERVIEW_INVALIDATED_EVENT = 'jutge-quiz-overview-invalidated'

export function invalidateQuizOverview(problemId: string) {
    if (typeof window === 'undefined') return
    window.dispatchEvent(
        new CustomEvent(QUIZ_OVERVIEW_INVALIDATED_EVENT, { detail: { problemId } }),
    )
}

type UseQuizOverviewResult = {
    /** undefined while loading; null when the request failed. */
    overview: QuizOverview | null | undefined
    overviewLoading: boolean
    reloadOverview: () => Promise<QuizOverview | null>
}

export function useQuizOverview(problemId: string | undefined, enabled: boolean): UseQuizOverviewResult {
    const [overview, setOverview] = useState<QuizOverview | null | undefined>(undefined)

    const reloadOverview = useCallback(async () => {
        if (!enabled || !problemId) {
            setOverview(undefined)
            return null
        }

        setOverview(undefined)
        const next = await fetchQuizOverview(problemId)
        setOverview(next)
        return next
    }, [enabled, problemId])

    useEffect(() => {
        if (!enabled || !problemId) {
            setOverview(undefined)
            return
        }

        let cancelled = false
        setOverview(undefined)

        void fetchQuizOverview(problemId).then((next) => {
            if (!cancelled) setOverview(next)
        })

        return () => {
            cancelled = true
        }
    }, [enabled, problemId])

    useEffect(() => {
        if (!enabled || !problemId) return

        function handleInvalidated(event: Event) {
            const detail = (event as CustomEvent<{ problemId: string }>).detail
            if (detail?.problemId !== problemId) return

            void fetchQuizOverview(problemId).then((next) => {
                setOverview(next)
            })
        }

        window.addEventListener(QUIZ_OVERVIEW_INVALIDATED_EVENT, handleInvalidated)
        return () => window.removeEventListener(QUIZ_OVERVIEW_INVALIDATED_EVENT, handleInvalidated)
    }, [enabled, problemId])

    const overviewLoading = enabled && Boolean(problemId) && overview === undefined

    return { overview, overviewLoading, reloadOverview }
}