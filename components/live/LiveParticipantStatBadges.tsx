'use client'

import type { VariantProps } from 'class-variance-authority'
import { BanIcon, LogInIcon, LogOutIcon, SigmaIcon, type LucideIcon } from 'lucide-react'

import { Badge, type badgeVariants } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { LiveRosterParticipantStats } from '@/lib/data/liveExam'
import { cn } from '@/lib/utils'

export type LiveParticipantStatTone = 'total' | 'entered' | 'finished' | 'banned'

const toneClassName: Record<LiveParticipantStatTone, string> = {
    total: 'bg-blue-600 text-white hover:bg-blue-600',
    entered: 'bg-emerald-600 text-white hover:bg-emerald-600',
    finished: 'bg-red-500 text-white hover:bg-red-500',
    banned: '',
}

const toneVariant: Record<LiveParticipantStatTone, VariantProps<typeof badgeVariants>['variant']> = {
    total: 'default',
    entered: 'default',
    finished: 'default',
    banned: 'secondary',
}

const toneIcon: Record<LiveParticipantStatTone, LucideIcon> = {
    total: SigmaIcon,
    entered: LogInIcon,
    finished: LogOutIcon,
    banned: BanIcon,
}

type LiveParticipantStatBadgeProps = {
    tone: LiveParticipantStatTone
    label: string
    count: number
}

function LiveParticipantStatBadge({ tone, label, count }: LiveParticipantStatBadgeProps) {
    const Icon = toneIcon[tone]

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Badge
                    variant={toneVariant[tone]}
                    className={cn(
                        'gap-1 p-2 leading-none tabular-nums',
                        toneClassName[tone],
                    )}
                >
                    <Icon aria-hidden />
                    {count}
                    <span className="sr-only">{label}</span>
                </Badge>
            </TooltipTrigger>
            <TooltipContent side="top">{label}</TooltipContent>
        </Tooltip>
    )
}

export function LiveParticipantStatBadges({ stats }: { stats: LiveRosterParticipantStats }) {
    return (
        <TooltipProvider>
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Participant counts">
                <LiveParticipantStatBadge tone="total" label="Total participants" count={stats.total} />
                <LiveParticipantStatBadge tone="entered" label="Entered" count={stats.entered} />
                <LiveParticipantStatBadge tone="finished" label="Finished" count={stats.finished} />
                <LiveParticipantStatBadge tone="banned" label="Banned" count={stats.banned} />
            </div>
        </TooltipProvider>
    )
}