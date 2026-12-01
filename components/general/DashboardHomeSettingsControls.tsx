'use client'

import type { ReactNode } from 'react'

import { GithubIcon } from '@/components/GithubIcon'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
    DASHBOARD_CARD_ACCENTS_OFF,
    DASHBOARD_CARD_ACCENTS_ON,
    type DashboardCardAccentsPreference,
} from '@/lib/dashboardCardAccents'
import type { DashboardCardSize } from '@/lib/dashboardModules'
import { cn } from '@/lib/utils'
import {
    useOpenWebDashboardCardAccents,
    useOpenWebDashboardCardSize,
    useOpenWebShowHomeGithubCorner,
    useOpenWebSettingsStore,
} from '@/store/openWebSettings'
import { PaletteIcon, RectangleHorizontalIcon, SquareIcon } from 'lucide-react'

type ControlVariant = 'settings' | 'compact'

type ToggleItemProps = {
    value: string
    label: string
    icon: ReactNode
    variant: ControlVariant
}

function DashboardSettingToggleItem({ value, label, icon, variant }: ToggleItemProps) {
    return (
        <ToggleGroupItem
            value={value}
            aria-label={label}
            className={cn(
                variant === 'compact'
                    ? 'flex h-8 min-h-0 flex-1 flex-row items-center justify-center gap-1.5 px-2 text-xs font-normal'
                    : 'flex h-auto min-h-16 flex-col items-center justify-center gap-1.5 px-2 py-3 text-xs font-normal',
            )}
        >
            {icon}
            <span>{label}</span>
        </ToggleGroupItem>
    )
}

type GitHubCornerToggleProps = {
    variant?: ControlVariant
    className?: string
}

export function GitHubCornerToggle({ variant = 'settings', className }: GitHubCornerToggleProps) {
    const showHomeGithubCorner = useOpenWebShowHomeGithubCorner()
    const setShowHomeGithubCorner = useOpenWebSettingsStore((state) => state.setShowHomeGithubCorner)
    const iconClass = variant === 'compact' ? 'size-3.5' : 'size-4'

    return (
        <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            value={showHomeGithubCorner ? 'show' : 'hide'}
            onValueChange={(value) => {
                if (value) {
                    setShowHomeGithubCorner(value === 'show')
                }
            }}
            className={cn('grid w-full grid-cols-2', className)}
        >
            <DashboardSettingToggleItem
                value="show"
                label="Show"
                variant={variant}
                icon={<GithubIcon className={iconClass} aria-hidden />}
            />
            <DashboardSettingToggleItem
                value="hide"
                label="Hide"
                variant={variant}
                icon={<SquareIcon className={iconClass} aria-hidden />}
            />
        </ToggleGroup>
    )
}

type DashboardCardAccentsToggleProps = {
    variant?: ControlVariant
    className?: string
}

export function DashboardCardAccentsToggle({ variant = 'settings', className }: DashboardCardAccentsToggleProps) {
    const dashboardCardAccents = useOpenWebDashboardCardAccents()
    const setDashboardCardAccents = useOpenWebSettingsStore((state) => state.setDashboardCardAccents)
    const iconClass = variant === 'compact' ? 'size-3.5' : 'size-4'

    return (
        <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            value={dashboardCardAccents}
            onValueChange={(value) => value && setDashboardCardAccents(value as DashboardCardAccentsPreference)}
            className={cn('grid w-full grid-cols-2', className)}
        >
            <DashboardSettingToggleItem
                value={DASHBOARD_CARD_ACCENTS_ON}
                label="Colorful"
                variant={variant}
                icon={<PaletteIcon className={iconClass} aria-hidden />}
            />
            <DashboardSettingToggleItem
                value={DASHBOARD_CARD_ACCENTS_OFF}
                label="Subdued"
                variant={variant}
                icon={<SquareIcon className={iconClass} aria-hidden />}
            />
        </ToggleGroup>
    )
}

type DashboardCardSizeToggleProps = {
    variant?: ControlVariant
    className?: string
}

export function DashboardCardSizeToggle({ variant = 'settings', className }: DashboardCardSizeToggleProps) {
    const dashboardCardSize = useOpenWebDashboardCardSize()
    const setDashboardCardSize = useOpenWebSettingsStore((state) => state.setDashboardCardSize)
    const iconClass = variant === 'compact' ? 'size-3.5' : 'size-4'

    return (
        <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            value={dashboardCardSize}
            onValueChange={(value) => value && setDashboardCardSize(value as DashboardCardSize)}
            className={cn('grid w-full grid-cols-2', className)}
        >
            <DashboardSettingToggleItem
                value="small"
                label="Small"
                variant={variant}
                icon={<RectangleHorizontalIcon className={iconClass} aria-hidden />}
            />
            <DashboardSettingToggleItem
                value="large"
                label="Double"
                variant={variant}
                icon={<SquareIcon className={iconClass} aria-hidden />}
            />
        </ToggleGroup>
    )
}

const COMPACT_FIELDS = [
    { id: 'github-corner', label: 'GitHub corner', Control: GitHubCornerToggle },
    { id: 'card-accents', label: 'Card accents', Control: DashboardCardAccentsToggle },
    { id: 'card-size', label: 'Card size', Control: DashboardCardSizeToggle },
] as const

/** Compact GitHub corner, card accents, and card size toggles for the customize-dashboard chrome. */
export function DashboardHomeQuickSettings() {
    return (
        <div className="grid w-full gap-3 border-t border-border pt-3 sm:grid-cols-3">
            {COMPACT_FIELDS.map(({ id, label, Control }) => (
                <div key={id} className="min-w-0 space-y-1.5">
                    <span className="text-xs font-medium text-muted-foreground">{label}</span>
                    <Control variant="compact" />
                </div>
            ))}
        </div>
    )
}
