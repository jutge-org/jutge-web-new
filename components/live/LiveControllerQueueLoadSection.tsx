'use client'

import { Pie, PieChart } from 'recharts'
import { useEffect, useState } from 'react'

import { AnimatedStatValue } from '@/components/general/AnimatedStatValue'
import { Card, CardContent } from '@/components/ui/card'
import { ChartContainer, type ChartConfig } from '@/components/ui/chart'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { fetchRecentSubmissions } from '@/lib/data/misc'
import type { RecentSubmissions } from '@/lib/jutge_api_client'

const REFRESH_MS = 60_000
const MAX_SUBMISSIONS_PER_MINUTE = 20

const INTERVALS = [
    { key: 'latest_01_minutes' as const, minutes: 1, label: '1m', period: 'the last minute' },
    { key: 'latest_05_minutes' as const, minutes: 5, label: '5m', period: 'the last 5 minutes' },
    { key: 'latest_15_minutes' as const, minutes: 15, label: '15m', period: 'the last 15 minutes' },
    { key: 'latest_60_minutes' as const, minutes: 60, label: '1h', period: 'the last hour' },
] as const

const chartConfig = {
    submissions: {
        label: 'Submissions',
        color: 'var(--color-brand)',
    },
    track: {
        label: 'Capacity',
        color: 'var(--muted)',
    },
} satisfies ChartConfig

const CONTROLLER_CARD_CLASS = 'w-full overflow-hidden rounded-2xl border border-border py-0 shadow-sm ring-0'

function submissionPercentage(count: number, minutes: number): number {
    const max = MAX_SUBMISSIONS_PER_MINUTE * minutes
    return Math.min(100, (count / max) * 100)
}

type QueueLoadGaugeProps = {
    count: number
    minutes: number
    label: string
    period: string
    replayKey: number
}

function QueueLoadGauge({ count, minutes, label, period, replayKey }: QueueLoadGaugeProps) {
    const percentage = submissionPercentage(count, minutes)
    const submissionWord = count === 1 ? 'submission' : 'submissions'
    const trackData = [{ key: 'track', value: 100, fill: 'var(--color-track)' }]
    const progressData = [
        { key: 'submissions', value: percentage, fill: 'var(--color-submissions)' },
        { key: 'empty', value: 100 - percentage, fill: 'transparent' },
    ]

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div
                    className="relative size-28 min-w-0 shrink-0 cursor-default sm:size-32"
                    role="img"
                    aria-label={`${count} ${submissionWord} in ${period}`}
                >
                    <ChartContainer
                        config={chartConfig}
                        className="aspect-square h-full w-full"
                        initialDimension={{ width: 96, height: 96 }}
                    >
                        <PieChart>
                            <Pie
                                data={trackData}
                                dataKey="value"
                                startAngle={180}
                                endAngle={-180}
                                innerRadius="72%"
                                outerRadius="86%"
                                cx="50%"
                                cy="50%"
                                strokeWidth={0}
                                isAnimationActive={false}
                            />
                            <Pie
                                data={progressData}
                                dataKey="value"
                                startAngle={180}
                                endAngle={-180}
                                innerRadius="72%"
                                outerRadius="94%"
                                cx="50%"
                                cy="50%"
                                strokeWidth={0}
                                cornerRadius={2}
                                isAnimationActive={false}
                            />
                        </PieChart>
                    </ChartContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center leading-none">
                        <span className="text-sm font-semibold tracking-tight tabular-nums text-foreground">
                            <AnimatedStatValue value={count} replayKey={replayKey} />
                        </span>
                        <span className="mt-0.5 text-[10px] text-muted-foreground sm:text-xs">{label}</span>
                    </div>
                </div>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-64 text-center">
                {count.toLocaleString()} {submissionWord} in {period}
            </TooltipContent>
        </Tooltip>
    )
}

function GaugeSkeleton() {
    return (
        <div className="flex size-28 flex-col items-center justify-center gap-1.5 sm:size-32">
            <Skeleton className="size-20 rounded-full sm:size-[5.5rem]" />
            <Skeleton className="h-2.5 w-6" />
        </div>
    )
}

export function LiveControllerQueueLoadSection() {
    const [recentSubmissions, setRecentSubmissions] = useState<RecentSubmissions | null>(null)
    const [replayKey, setReplayKey] = useState(0)

    useEffect(() => {
        let cancelled = false

        async function load() {
            const data = await fetchRecentSubmissions()
            if (cancelled) return
            if (data) {
                setRecentSubmissions(data)
                setReplayKey((key) => key + 1)
            }
        }

        void load()
        const timer = window.setInterval(() => {
            void load()
        }, REFRESH_MS)

        return () => {
            cancelled = true
            window.clearInterval(timer)
        }
    }, [])

    return (
        <section aria-labelledby="live-queue-load-heading" className="w-full">
            <Card className={CONTROLLER_CARD_CLASS}>
                <CardContent className="px-4 py-0 sm:px-5">
                    <div
                        className="flex flex-wrap items-center gap-4 sm:flex-nowrap sm:gap-6"
                        aria-busy={!recentSubmissions}
                    >
                        <h3
                            id="live-queue-load-heading"
                            className="shrink-0 text-sm font-semibold tracking-tight text-foreground"
                        >
                            Queue load
                        </h3>
                        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 sm:justify-evenly">
                            {!recentSubmissions ? (
                                <>
                                    <span className="sr-only">Loading queue load</span>
                                    {Array.from({ length: 4 }, (_, index) => (
                                        <GaugeSkeleton key={index} />
                                    ))}
                                </>
                            ) : (
                                <TooltipProvider>
                                    {INTERVALS.map(({ key, minutes, label, period }) => (
                                        <QueueLoadGauge
                                            key={key}
                                            count={recentSubmissions[key]}
                                            minutes={minutes}
                                            label={label}
                                            period={period}
                                            replayKey={replayKey}
                                        />
                                    ))}
                                </TooltipProvider>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </section>
    )
}