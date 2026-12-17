export const DASHBOARD_CARD_ACCENTS_ON = 'on' as const
export const DASHBOARD_CARD_ACCENTS_OFF = 'off' as const

export const DASHBOARD_CARD_ACCENTS_OPTIONS = [DASHBOARD_CARD_ACCENTS_ON, DASHBOARD_CARD_ACCENTS_OFF] as const

export type DashboardCardAccentsPreference = (typeof DASHBOARD_CARD_ACCENTS_OPTIONS)[number]

export const DEFAULT_DASHBOARD_CARD_ACCENTS: DashboardCardAccentsPreference = DASHBOARD_CARD_ACCENTS_ON

export function parseDashboardCardAccents(value: string | null): DashboardCardAccentsPreference | null {
    if ((DASHBOARD_CARD_ACCENTS_OPTIONS as readonly string[]).includes(value ?? '')) {
        return value as DashboardCardAccentsPreference
    }

    return null
}

export function isDashboardCardAccentsEnabled(preference: DashboardCardAccentsPreference): boolean {
    return preference === DASHBOARD_CARD_ACCENTS_ON
}

/**
 * Extra border classes for dashboard widget shells, on top of a uniform `border border-border`.
 * Colorful mode uses a thicker colored top edge; subdued mode is a plain border all around.
 */
export function dashboardCardShellBorderClass(accentClassName: string, accentsEnabled: boolean): string {
    return accentsEnabled ? `border-t-2 ${accentClassName}` : ''
}

/** Title-row icon color; matches card top accents when enabled, otherwise muted. */
export function dashboardCardTitleIconClass(colorClassName: string, accentsEnabled: boolean): string {
    return accentsEnabled ? colorClassName : 'text-muted-foreground'
}

/** Base chrome for home dashboard widgets that use shadcn `Card` (drops the default card ring). */
export const DASHBOARD_HOME_WIDGET_SHELL_CLASS = 'border border-border bg-card shadow-sm ring-0'

export function dashboardHomeWidgetShellClass(accentClassName: string, accentsEnabled: boolean): string {
    const accent = dashboardCardShellBorderClass(accentClassName, accentsEnabled)
    return accent ? `${DASHBOARD_HOME_WIDGET_SHELL_CLASS} ${accent}` : DASHBOARD_HOME_WIDGET_SHELL_CLASS
}
