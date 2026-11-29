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

/** Top border class for dashboard widgets when accents are optional. */
export function dashboardCardTopBorderClass(
    accentClassName: string,
    accentsEnabled: boolean,
): string {
    return accentsEnabled ? accentClassName : 'border-t-border'
}