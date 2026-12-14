import { toast } from 'sonner'

export const PASSWORD_EXPIRATION_STORAGE_KEY = 'days_until_password_expiration'

/** Flip to `true` for local UI testing without a near-expiry password. */
export const FORCE_DISPLAY_PASSWORD_EXPIRATION_WARNINGS_IN_SOURCE = false

/**
 * When true, always show the post-sign-in toast and the signed-in home alert using
 * {@link FORCE_DISPLAY_PASSWORD_EXPIRATION_DAYS}, regardless of API data.
 */
export const FORCE_DISPLAY_PASSWORD_EXPIRATION_WARNINGS =
    FORCE_DISPLAY_PASSWORD_EXPIRATION_WARNINGS_IN_SOURCE ||
    process.env.NEXT_PUBLIC_FORCE_PASSWORD_EXPIRATION_WARNINGS === 'true'

/** Sample days used for copy when {@link FORCE_DISPLAY_PASSWORD_EXPIRATION_WARNINGS} is enabled. */
export const FORCE_DISPLAY_PASSWORD_EXPIRATION_DAYS = 14

/** Show a toast after sign-in when days remaining are below this threshold. */
export const PASSWORD_EXPIRATION_TOAST_DAYS = 31

/** Show a banner on the signed-in home page when days remaining are below this threshold. */
export const PASSWORD_EXPIRATION_HOME_ALERT_DAYS = 15

export function resolveDaysUntilPasswordExpiration(days: number | null): number | null {
    if (FORCE_DISPLAY_PASSWORD_EXPIRATION_WARNINGS) {
        return FORCE_DISPLAY_PASSWORD_EXPIRATION_DAYS
    }
    return days
}

export function isPasswordExpirationToastDays(days: number): boolean {
    if (FORCE_DISPLAY_PASSWORD_EXPIRATION_WARNINGS) return true
    return Number.isFinite(days) && days < PASSWORD_EXPIRATION_TOAST_DAYS
}

export function isPasswordExpirationHomeAlertDays(days: number): boolean {
    if (FORCE_DISPLAY_PASSWORD_EXPIRATION_WARNINGS) return true
    return Number.isFinite(days) && days < PASSWORD_EXPIRATION_HOME_ALERT_DAYS
}

export function passwordExpirationWhenPhrase(days: number): string {
    if (days <= 0) return 'today'
    if (days === 1) return 'in 1 day'
    return `in ${days} days`
}

export function passwordExpirationWarningMessage(days: number): string {
    const when = passwordExpirationWhenPhrase(days)
    if (days <= 0) {
        return 'Your password must be changed today. Update it in your profile before you lose access.'
    }
    return `Your password expires ${when}. Change it in your profile to avoid losing access.`
}

export function readStoredDaysUntilPasswordExpiration(): number | null {
    const raw = localStorage.getItem(PASSWORD_EXPIRATION_STORAGE_KEY)
    if (raw === null) return null
    const days = Number(raw)
    if (!Number.isFinite(days)) {
        localStorage.removeItem(PASSWORD_EXPIRATION_STORAGE_KEY)
        return null
    }
    return days
}

export function writeStoredDaysUntilPasswordExpiration(days: number | null): void {
    if (days === null) {
        localStorage.removeItem(PASSWORD_EXPIRATION_STORAGE_KEY)
        return
    }
    localStorage.setItem(PASSWORD_EXPIRATION_STORAGE_KEY, String(days))
}

export function notifyPasswordExpirationAfterSignIn(days: number): void {
    const effectiveDays = resolveDaysUntilPasswordExpiration(days) ?? days
    if (!isPasswordExpirationToastDays(effectiveDays)) return
    toast.warning(passwordExpirationWarningMessage(effectiveDays))
}
