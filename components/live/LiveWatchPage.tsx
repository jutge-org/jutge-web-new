'use client'

import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'

import MainBreadcrumbs from '@/components/general/MainBreadcrumbs'
import { NotFoundView } from '@/components/general/NotFoundView'
import { ContestWatchForm } from '@/components/live/ContestWatchForm'
import { LivePage } from '@/components/live/LiveChrome'
import { LiveRankingDisplay } from '@/components/live/LiveRankingDisplay'
import {
    contestWatchPath,
    examProblemsFromRanking,
    fetchPublicContestRanking,
    fetchPublicContestTitle,
    fetchPublicContestWatchColors,
    isContestWatchNotFoundError,
    normalizeContestWatchKey,
} from '@/lib/data/contestWatch'
import { liveErrorMessage } from '@/lib/data/liveExam'
import type { ColorMapping, Ranking } from '@/lib/jutge_api_client'

export function LiveWatchIndexPage() {
    return (
        <LivePage title="Watch">
            <p className="text-muted-foreground">Choose a contest and follow its public ranking.</p>
            <ContestWatchForm />
        </LivePage>
    )
}

export function LiveWatchPage() {
    const router = useRouter()
    const params = useParams<{ examKey: string }>()
    const rawExamKey = params.examKey
    const examKey = rawExamKey ? normalizeContestWatchKey(rawExamKey) : undefined
    const [ranking, setRanking] = useState<Ranking | null>(null)
    const [colors, setColors] = useState<ColorMapping | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [contestTitle, setContestTitle] = useState<string | null>(null)
    const [notFound, setNotFound] = useState(false)

    useEffect(() => {
        if (!rawExamKey || !examKey || rawExamKey === examKey) return
        router.replace(contestWatchPath(examKey))
    }, [rawExamKey, examKey, router])

    const loadRanking = useCallback(async () => {
        if (!examKey) return
        try {
            const [nextRanking, nextColors] = await Promise.all([
                fetchPublicContestRanking(examKey),
                fetchPublicContestWatchColors(),
            ])
            setRanking(nextRanking)
            setColors(nextColors)
            setNotFound(false)
            setError(null)
        } catch (loadError) {
            if (isContestWatchNotFoundError(loadError)) {
                setNotFound(true)
                setError(null)
                setRanking(null)
                setColors(null)
                return
            }
            throw loadError
        }
    }, [examKey])

    useEffect(() => {
        if (!examKey) {
            setContestTitle(null)
            return
        }
        let cancelled = false
        void fetchPublicContestTitle(examKey)
            .then((title) => {
                if (!cancelled) setContestTitle(title)
            })
            .catch(() => {
                if (!cancelled) setContestTitle(null)
            })
        return () => {
            cancelled = true
        }
    }, [examKey])

    useEffect(() => {
        if (!examKey) return
        let cancelled = false
        setRanking(null)
        setColors(null)
        setError(null)
        setNotFound(false)
        setLoading(true)
        void loadRanking()
            .catch((loadError: unknown) => {
                if (!cancelled && !isContestWatchNotFoundError(loadError)) {
                    setError(liveErrorMessage(loadError, 'Could not load the ranking.'))
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [examKey, loadRanking])

    const examProblems = useMemo(
        () => (ranking ? examProblemsFromRanking(ranking) : []),
        [ranking],
    )

    const canPoll = Boolean(examKey) && !notFound
    const examTitle = contestTitle ?? examKey ?? ''

    const breadcrumbs = useMemo(
        () =>
            examKey
                ? [
                      {
                          title: notFound ? 'Page not found' : (contestTitle ?? examKey),
                          url: contestWatchPath(examKey),
                      },
                  ]
                : [],
        [examKey, contestTitle, notFound],
    )

    if (notFound) {
        return (
            <>
                {breadcrumbs.length > 0 ? <MainBreadcrumbs breadcrumbs={breadcrumbs} /> : null}
                <LivePage>
                    <NotFoundView />
                </LivePage>
            </>
        )
    }

    return (
        <>
            {breadcrumbs.length > 0 ? <MainBreadcrumbs breadcrumbs={breadcrumbs} /> : null}
            <LiveRankingDisplay
                examTitle={examTitle}
                canPoll={canPoll}
                loadRanking={loadRanking}
                ranking={ranking}
                colors={colors}
                error={error}
                onError={setError}
                initialLoading={loading}
                examProblems={examProblems}
            />
        </>
    )
}