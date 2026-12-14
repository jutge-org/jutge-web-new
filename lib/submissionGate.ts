import type { Status } from '@/lib/jutge_api_client'

/** Flip to `true` for local UI testing without submissions disabled on the API. */
export const FORCE_DISPLAY_SUBMISSION_DISABLED_IN_SOURCE = false

/**
 * When true, always show the guest-home submission-disabled block using
 * {@link FORCE_DISPLAY_SUBMISSION_DISABLED_MESSAGE} (or the API message when present).
 */
export const FORCE_DISPLAY_SUBMISSION_DISABLED =
    FORCE_DISPLAY_SUBMISSION_DISABLED_IN_SOURCE || process.env.NEXT_PUBLIC_FORCE_SUBMISSION_DISABLED_BLOCK === 'true'

/** Sample message when forcing display and the API returns none. */
export const FORCE_DISPLAY_SUBMISSION_DISABLED_MESSAGE =
    'Submissions are temporarily paused for maintenance. They will be available again as soon as possible. You can still access the problems and watch previous submissions.'

/** Message to show when submissions are gated off, or null when submissions are accepted. */
export function resolveSubmissionsDisabledMessage(status: Status | null): string | null {
    if (FORCE_DISPLAY_SUBMISSION_DISABLED) {
        return status?.message?.trim() || FORCE_DISPLAY_SUBMISSION_DISABLED_MESSAGE
    }
    if (status && !status.can_submit) {
        return status.message
    }
    return null
}
