'use client'

import { useCallback, useEffect, useState } from 'react'

import { fetchQuizOverview } from '@/lib/data/quiz'
import type { QuizOverview } from '@/lib/jutge_api_client'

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

    const overviewLoading = enabled && Boolean(problemId) && overview === undefined

    return { overview, overviewLoading, reloadOverview }
}