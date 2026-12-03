'use client'

import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'

import MainBreadcrumbs from '@/components/general/MainBreadcrumbs'
import { NotFoundView } from '@/components/general/NotFoundView'
import { ContestWatchForm } from '@/components/live/ContestWatchForm'
import { LivePage } from '@/components/live/LiveChrome'
import { LiveQueueDisplay } from '@/components/live/LiveQueueDisplay'
import { useLiveSession } from '@/components/live/LiveSessionProvider'
import {
    contestQueuePath,
    fetchPublicContestQueue,
    fetchPublicContestRanking,
    fetchPublicContestTitle,
    isContestWatchNotFoundError,
    liveRankingExamProblems,
    normalizeContestWatchKey,
} from '@/lib/data/contestWatch'
import { liveErrorMessage } from '@/lib/data/liveExam'
import type { PublicContestQueueItem } from '@/lib/data/contestWatch'

export function LiveQueueIndexPage() {
    return (
        <LivePage title="Live submissions">
            <p className="text-muted-foreground">Choose a contest and follow its latest submissions.</p>
            <ContestWatchForm mode="queue" />
        </LivePage>
    )
}

export function LiveQueuePage() {
    const router = useRouter()
    const params = useParams<{ examKey: string }>()
    const session = useLiveSession()
    const rawExamKey = params.examKey
    const examKey = rawExamKey ? normalizeContestWatchKey(rawExamKey) : undefined
    const [queue, setQueue] = useState<PublicContestQueueItem[] | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [contestTitle, setContestTitle] = useState<string | null>(null)
    const [notFound, setNotFound] = useState(false)
    const [examProblems, setExamProblems] = useState<ReturnType<typeof liveRankingExamProblems>>([])

    useEffect(() => {
        if (!rawExamKey || !examKey || rawExamKey === examKey) return
        router.replace(contestQueuePath(examKey))
    }, [rawExamKey, examKey, router])

    const loadQueue = useCallback(async () => {
        if (!examKey) return
        try {
            const [nextQueue, ranking] = await Promise.all([
                fetchPublicContestQueue(examKey),
                fetchPublicContestRanking(examKey),
            ])
            setQueue(nextQueue)
            setExamProblems(liveRankingExamProblems(ranking, session.exam?.problems))
            setNotFound(false)
            setError(null)
        } catch (loadError) {
            if (isContestWatchNotFoundError(loadError)) {
                setNotFound(true)
                setError(null)
                setQueue(null)
                return
            }
            throw loadError
        }
    }, [examKey, session.exam?.problems])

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
        setQueue(null)
        setError(null)
        setNotFound(false)
        setLoading(true)
        void loadQueue()
            .catch((loadError: unknown) => {
                if (!cancelled && !isContestWatchNotFoundError(loadError)) {
                    setError(liveErrorMessage(loadError, 'Could not load the queue.'))
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [examKey, loadQueue])

    const canPoll = Boolean(examKey) && !notFound
    const examTitle = contestTitle ?? examKey ?? ''

    const breadcrumbs = useMemo(
        () =>
            examKey
                ? [
                      {
                          title: notFound ? 'Page not found' : (contestTitle ?? examKey),
                          url: contestQueuePath(examKey),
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
            <LiveQueueDisplay
                examTitle={examTitle}
                canPoll={canPoll}
                loadQueue={loadQueue}
                queue={queue}
                examProblems={examProblems}
                error={error}
                onError={setError}
                initialLoading={loading}
            />
        </>
    )
}