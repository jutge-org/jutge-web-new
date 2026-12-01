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

import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
    parseLiveRankingRefreshSpeed,
    writeLiveRankingRefreshSpeed,
    type LiveRankingRefreshSpeed,
} from '@/lib/data/liveRankingRefresh'
import { cn } from '@/lib/utils'

export type LiveRankingToolbarProps = {
    speed: LiveRankingRefreshSpeed
    onSpeedChange: (speed: LiveRankingRefreshSpeed) => void
    refreshing: boolean
    onRefresh: () => void
    fullscreen: boolean
    onFullscreenChange: () => void
    autoscroll?: boolean
    onAutoscrollChange?: () => void
}

export function LiveRankingToolbar({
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