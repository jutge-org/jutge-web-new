'use client'

import {
    ChevronsDownIcon,
    Maximize2Icon,
    Minimize2Icon,
    PauseIcon,
    RabbitIcon,
    RefreshCwIcon,
    SnailIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { ExamRankingTable } from '@/components/exams/ExamRankingTable'
import { LiveNotice, LivePage, LiveSpinner } from '@/components/live/LiveChrome'
import { LiveHeaderClock } from '@/components/live/LiveHeaderClock'
import { LiveSignInRequiredCard } from '@/components/live/LiveSignInRequiredCard'
import { useLiveSession } from '@/components/live/LiveSessionProvider'
import { useSiteMode } from '@/components/SiteModeProvider'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useLiveRankingFullscreen } from '@/store/liveRankingFullscreen'
import { cn } from '@/lib/utils'
import {
    fetchPublicContestWatchColors,
    liveRankingExamProblems,
} from '@/lib/data/contestWatch'
import {
    canAccessLiveRanking,
    examStatus,
    fetchStudentRanking,
    fetchTutorRanking,
    liveErrorMessage,
} from '@/lib/data/liveExam'
import {
    parseLiveRankingRefreshSpeed,
    readLiveRankingRefreshSpeed,
    writeLiveRankingRefreshSpeed,
    type LiveRankingRefreshSpeed,
} from '@/lib/data/liveRankingRefresh'
import { useLiveRankingRefreshPoll } from '@/hooks/useLiveRankingRefreshPoll'
import {
    LIVE_RANKING_AUTOSCROLL_END_PAUSE_MS,
    LIVE_RANKING_AUTOSCROLL_PX_PER_SECOND,
} from '@/lib/data/liveRankingAutoscroll'
import type { ColorMapping, Ranking } from '@/lib/jutge_api_client'

type LiveRankingToolbarProps = {
    speed: LiveRankingRefreshSpeed
    onSpeedChange: (speed: LiveRankingRefreshSpeed) => void
    refreshing: boolean
    onRefresh: () => void
    fullscreen: boolean
    onFullscreenChange: () => void
    autoscroll?: boolean
    onAutoscrollChange?: () => void
}

function LiveRankingToolbar({
    speed,
    onSpeedChange,
    refreshing,
    onRefresh,
    fullscreen,
    onFullscreenChange,
    autoscroll = false,
    onAutoscrollChange,
}: LiveRankingToolbarProps) {
    const fullscreenLabel = fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'

    return (
        <>
            <Select
                value={speed}
                onValueChange={(value) => {
                    const next = parseLiveRankingRefreshSpeed(value)
                    onSpeedChange(next)
                    writeLiveRankingRefreshSpeed(next)
                }}
            >
                <SelectTrigger className="w-36" aria-label="Auto-refresh interval">
                    <SelectValue placeholder="Speed" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="30">
                        <div className="flex flex-row gap-2 items-center">
                            <SnailIcon className="h-4 w-4" aria-hidden /> Slow (30s)
                        </div>
                    </SelectItem>
                    <SelectItem value="10">
                        <div className="flex flex-row gap-2 items-center">
                            <RabbitIcon className="h-4 w-4" aria-hidden /> Fast (10s)
                        </div>
                    </SelectItem>
                    <SelectItem value="0">
                        <div className="flex flex-row gap-2 items-center">
                            <PauseIcon className="h-4 w-4" aria-hidden /> Pause
                        </div>
                    </SelectItem>
                </SelectContent>
            </Select>
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="shrink-0"
                            onClick={onRefresh}
                            disabled={refreshing}
                            aria-label="Refresh ranking"
                        >
                            <RefreshCwIcon
                                className={cn('size-4', refreshing && 'animate-spin')}
                                aria-hidden
                            />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">Refresh ranking</TooltipContent>
                </Tooltip>
                {fullscreen && onAutoscrollChange ? (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className={cn('shrink-0', autoscroll && 'bg-muted')}
                                aria-label={autoscroll ? 'Stop auto-scroll' : 'Start auto-scroll'}
                                aria-pressed={autoscroll}
                                onClick={onAutoscrollChange}
                            >
                                {autoscroll ? (
                                    <PauseIcon className="size-4" aria-hidden />
                                ) : (
                                    <ChevronsDownIcon className="size-4" aria-hidden />
                                )}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top">
                            {autoscroll ? 'Stop auto-scroll' : 'Auto-scroll ranking'}
                        </TooltipContent>
                    </Tooltip>
                ) : null}
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className={cn('shrink-0', fullscreen && 'bg-muted')}
                            aria-label={fullscreenLabel}
                            aria-pressed={fullscreen}
                            onClick={onFullscreenChange}
                        >
                            {fullscreen ? <Minimize2Icon aria-hidden /> : <Maximize2Icon aria-hidden />}
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">{fullscreenLabel}</TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </>
    )
}

export function LiveRankingPage() {
    const site = useSiteMode()
    const session = useLiveSession()
    const [ranking, setRanking] = useState<Ranking | null>(null)
    const [colors, setColors] = useState<ColorMapping | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [speed, setSpeed] = useState<LiveRankingRefreshSpeed>(() => readLiveRankingRefreshSpeed())
    const stageRef = useRef<HTMLDivElement>(null)
    const rankingScrollRef = useRef<HTMLDivElement>(null)
    const [autoscroll, setAutoscroll] = useState(false)
    const fullscreen = useLiveRankingFullscreen((state) => state.active)
    const setFullscreen = useLiveRankingFullscreen((state) => state.setActive)

    const examProblems = useMemo(
        () =>
            ranking
                ? liveRankingExamProblems(ranking, session.exam?.problems)
                : [],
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

    const pollRanking = useCallback(() => {
        void loadRanking().catch((loadError: unknown) =>
            setError(liveErrorMessage(loadError, 'Could not load the ranking.')),
        )
    }, [loadRanking])

    useLiveRankingRefreshPoll(canLoad, speed, pollRanking)

    useEffect(() => {
        return () => setFullscreen(false)
    }, [setFullscreen])

    useEffect(() => {
        if (fullscreen) return
        setAutoscroll(false)
    }, [fullscreen])

    useEffect(() => {
        if (!fullscreen || !autoscroll) return

        const scrollEl = rankingScrollRef.current
        if (!scrollEl) return

        let frameId = 0
        let lastTime = 0
        let pauseUntil = 0
        let pausingAtEnd = false

        function tick(time: number) {
            const el = rankingScrollRef.current
            if (!el) return

            if (pausingAtEnd) {
                if (time < pauseUntil) {
                    frameId = requestAnimationFrame(tick)
                    return
                }
                el.scrollTop = 0
                pausingAtEnd = false
                lastTime = 0
            }

            const maxScroll = el.scrollHeight - el.clientHeight
            if (maxScroll <= 1) {
                lastTime = 0
                frameId = requestAnimationFrame(tick)
                return
            }

            if (lastTime === 0) {
                lastTime = time
                frameId = requestAnimationFrame(tick)
                return
            }

            const deltaMs = time - lastTime
            lastTime = time
            el.scrollTop = Math.min(
                maxScroll,
                el.scrollTop + (LIVE_RANKING_AUTOSCROLL_PX_PER_SECOND * deltaMs) / 1000,
            )

            if (el.scrollTop >= maxScroll - 1) {
                pausingAtEnd = true
                pauseUntil = time + LIVE_RANKING_AUTOSCROLL_END_PAUSE_MS
                lastTime = 0
            }

            frameId = requestAnimationFrame(tick)
        }

        scrollEl.scrollTop = 0
        lastTime = 0
        pausingAtEnd = false
        frameId = requestAnimationFrame(tick)

        return () => {
            cancelAnimationFrame(frameId)
        }
    }, [autoscroll, fullscreen])

    useEffect(() => {
        if (!fullscreen) return

        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'

        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setFullscreen(false)
                return
            }
            if (event.key !== 'Tab') return

            const stage = stageRef.current
            if (!stage) return
            const focusable = [...stage.querySelectorAll<HTMLElement>('button:not([disabled])')].filter(
                (element) => element.tabIndex !== -1,
            )
            if (focusable.length === 0) return

            const first = focusable[0]
            const last = focusable[focusable.length - 1]
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault()
                last.focus()
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault()
                first.focus()
            }
        }

        window.addEventListener('keydown', onKeyDown)
        return () => {
            document.body.style.overflow = previousOverflow
            window.removeEventListener('keydown', onKeyDown)
        }
    }, [fullscreen, setFullscreen])

    function refreshNow() {
        setError(null)
        setRefreshing(true)
        void loadRanking()
            .catch((loadError: unknown) => setError(liveErrorMessage(loadError, 'Could not load the ranking.')))
            .finally(() => setRefreshing(false))
    }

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

    const toolbar = (
        <LiveRankingToolbar
            speed={speed}
            onSpeedChange={setSpeed}
            refreshing={refreshing}
            onRefresh={refreshNow}
            fullscreen={fullscreen}
            onFullscreenChange={() => setFullscreen(!fullscreen)}
            autoscroll={autoscroll}
            onAutoscrollChange={
                fullscreen
                    ? () => {
                          setAutoscroll((on) => !on)
                      }
                    : undefined
            }
        />
    )

    const rankingBody = (
        <>
            {error ? <LiveNotice>{error}</LiveNotice> : null}
            {loading && (ranking === null || colors === null) ? <LiveSpinner /> : null}
            {ranking && colors ? (
                <ExamRankingTable ranking={ranking} examProblems={examProblems} colors={colors} />
            ) : null}
        </>
    )

    if (fullscreen) {
        return (
            <div
                ref={stageRef}
                className="fixed inset-0 z-40 flex min-h-0 flex-col bg-background"
            >
                <div className="flex shrink-0 items-center gap-2 px-4 py-0.5 text-sm sm:px-6">
                    <div className="flex min-w-0 flex-1 items-center justify-start">
                        <LiveHeaderClock />
                    </div>
                    {examTitle ? (
                        <h1
                            className="min-w-0 max-w-[min(100%,28rem)] shrink truncate px-2 text-center text-sm font-semibold leading-none tracking-tight"
                            title={examTitle}
                        >
                            {examTitle}
                        </h1>
                    ) : (
                        <h1 className="sr-only">Ranking</h1>
                    )}
                    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
                        {toolbar}
                    </div>
                </div>
                <div
                    ref={rankingScrollRef}
                    className="min-h-0 flex-1 overflow-auto overscroll-contain px-4 pb-4 sm:px-6 sm:pb-6"
                >
                    {rankingBody}
                </div>
            </div>
        )
    }

    return (
        <LivePage>
            <div className="flex flex-row items-center gap-2 text-sm">
                <div className="grow" />
                {toolbar}
            </div>
            {rankingBody}
        </LivePage>
    )
}