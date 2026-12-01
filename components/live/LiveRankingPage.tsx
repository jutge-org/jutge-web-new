'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import { LiveNotice, LivePage, LiveSpinner } from '@/components/live/LiveChrome'
import { LiveRankingDisplay } from '@/components/live/LiveRankingDisplay'
import { LiveSignInRequiredCard } from '@/components/live/LiveSignInRequiredCard'
import { useLiveSession } from '@/components/live/LiveSessionProvider'
import { useSiteMode } from '@/components/SiteModeProvider'
import { fetchPublicContestWatchColors, liveRankingExamProblems } from '@/lib/data/contestWatch'
import {
    canAccessLiveRanking,
    examStatus,
    fetchStudentRanking,
    fetchTutorRanking,
    liveErrorMessage,
} from '@/lib/data/liveExam'
import type { ColorMapping, Ranking } from '@/lib/jutge_api_client'

export function LiveRankingPage() {
    const site = useSiteMode()
    const session = useLiveSession()
    const [ranking, setRanking] = useState<Ranking | null>(null)
    const [colors, setColors] = useState<ColorMapping | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    const examProblems = useMemo(
        () => (ranking ? liveRankingExamProblems(ranking, session.exam?.problems) : []),
        [ranking, session.exam?.problems],
    )

    const canLoad = canAccessLiveRanking(site.kind, session.role, session.exam)

    const loadRanking = useCallback(async () => {
        const load = session.role === 'tutor' ? fetchTutorRanking() : fetchStudentRanking()
        const [nextRanking, nextColors] = await Promise.all([load, fetchPublicContestWatchColors()])
        setRanking(nextRanking)
        setColors(nextColors)
    }, [session.role])

    useEffect(() => {
        if (!canLoad) return
        let cancelled = false
        setLoading(true)
        void loadRanking()
            .catch((loadError: unknown) => {
                if (!cancelled) setError(liveErrorMessage(loadError, 'Could not load the ranking.'))
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [canLoad, loadRanking])

    if (session.loading) return <LiveSpinner />
    if (!session.authenticated) {
        return (
            <LivePage>
                <LiveSignInRequiredCard />
            </LivePage>
        )
    }
    if (session.role === 'student' && site.kind !== 'contest') {
        return (
            <LivePage>
                <LiveNotice>The ranking is not available in an exam.</LiveNotice>
            </LivePage>
        )
    }
    if (session.role === 'student' && examStatus(session.exam) === 'waiting') {
        return (
            <LivePage>
                <LiveNotice>The ranking is not available yet.</LiveNotice>
            </LivePage>
        )
    }

    const examTitle = session.exam?.title?.trim() ?? ''

    return (
        <LiveRankingDisplay
            examTitle={examTitle}
            canPoll={canLoad}
            loadRanking={loadRanking}
            ranking={ranking}
            colors={colors}
            error={error}
            onError={setError}
            initialLoading={loading}
            examProblems={examProblems}
        />
    )
}
