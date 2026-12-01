'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

import { ExamRankingTable } from '@/components/exams/ExamRankingTable'
import { LiveNotice, LivePage, LiveSpinner } from '@/components/live/LiveChrome'
import { LiveHeaderClock } from '@/components/live/LiveHeaderClock'
import { LiveRankingToolbar } from '@/components/live/LiveRankingToolbar'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useLiveRankingRefreshPoll } from '@/hooks/useLiveRankingRefreshPoll'
import {
    LIVE_RANKING_AUTOSCROLL_END_PAUSE_MS,
    LIVE_RANKING_AUTOSCROLL_PX_PER_SECOND,
} from '@/lib/data/liveRankingAutoscroll'
import { liveErrorMessage } from '@/lib/data/liveExam'
import { readLiveRankingRefreshSpeed, type LiveRankingRefreshSpeed } from '@/lib/data/liveRankingRefresh'
import { useLiveRankingFullscreen } from '@/store/liveRankingFullscreen'
import type { ColorMapping, InstructorExamProblem, Ranking } from '@/lib/jutge_api_client'

export type LiveRankingDisplayProps = {
    examTitle: string
    canPoll: boolean
    loadRanking: () => Promise<void>
    ranking: Ranking | null
    colors: ColorMapping | null
    error: string | null
    onError: (message: string | null) => void
    initialLoading: boolean
    examProblems: InstructorExamProblem[]
}

export function LiveRankingDisplay({
    examTitle,
    canPoll,
    loadRanking,
    ranking,
    colors,
    error,
    onError,
    initialLoading,
    examProblems,
}: LiveRankingDisplayProps) {
    const [refreshing, setRefreshing] = useState(false)
    const [speed, setSpeed] = useState<LiveRankingRefreshSpeed>(() => readLiveRankingRefreshSpeed())
    const stageRef = useRef<HTMLDivElement>(null)
    const rankingScrollRef = useRef<HTMLDivElement>(null)
    const [autoscroll, setAutoscroll] = useState(false)
    const fullscreen = useLiveRankingFullscreen((state) => state.active)
    const setFullscreen = useLiveRankingFullscreen((state) => state.setActive)

    const pollRanking = useCallback(() => {
        void loadRanking().catch((loadError: unknown) =>
            onError(liveErrorMessage(loadError, 'Could not load the ranking.')),
        )
    }, [loadRanking, onError])

    useLiveRankingRefreshPoll(canPoll, speed, pollRanking)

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
        onError(null)
        setRefreshing(true)
        void loadRanking()
            .catch((loadError: unknown) => onError(liveErrorMessage(loadError, 'Could not load the ranking.')))
            .finally(() => setRefreshing(false))
    }

    const trimmedTitle = examTitle.trim()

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
            {initialLoading && (ranking === null || colors === null) ? <LiveSpinner /> : null}
            {ranking && colors ? (
                <ExamRankingTable ranking={ranking} examProblems={examProblems} colors={colors} />
            ) : null}
        </>
    )

    if (fullscreen) {
        return (
            <div ref={stageRef} className="fixed inset-0 z-40 flex min-h-0 flex-col bg-background">
                <div className="flex shrink-0 items-center gap-2 px-4 py-0.5 text-sm sm:px-6">
                    <div className="flex min-w-0 flex-1 items-center justify-start gap-2">
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Link
                                        href="/"
                                        className="shrink-0 transition-opacity hover:opacity-80"
                                        aria-label="Home"
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src="/logos/jutge.svg"
                                            alt=""
                                            className="h-6 w-auto dark:invert"
                                        />
                                    </Link>
                                </TooltipTrigger>
                                <TooltipContent>Home</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                        <LiveHeaderClock />
                    </div>
                    {trimmedTitle ? (
                        <h1
                            className="min-w-0 max-w-[min(100%,28rem)] shrink truncate px-2 text-center text-sm font-semibold leading-none tracking-tight"
                            title={trimmedTitle}
                        >
                            {trimmedTitle}
                        </h1>
                    ) : (
                        <h1 className="sr-only">Ranking</h1>
                    )}
                    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">{toolbar}</div>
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