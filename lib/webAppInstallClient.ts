export const WEB_APP_INSTALL_DISMISS_STORAGE_KEY = 'jutge-web-app-install-dismissed'

const INSTALL_BANNER_DISMISS_MS = 14 * 24 * 60 * 60 * 1000

export type BeforeInstallPromptEvent = Event & {
    prompt: () => Promise<void>
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

/** True when the app runs from a home-screen icon (PWA) rather than the browser tab. */
export function isStandaloneDisplayMode(): boolean {
    if (typeof window === 'undefined') {
        return false
    }
    const nav = window.navigator as Navigator & { standalone?: boolean }
    return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
}

/** iOS/iPadOS Safari (not Chrome/Firefox on iOS). */
export function isIosHomeScreenInstallBrowser(): boolean {
    if (typeof navigator === 'undefined') {
        return false
    }
    const ua = navigator.userAgent
    const iosDevice =
        /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    if (!iosDevice) {
        return false
    }
    return !/CriOS|FxiOS|EdgiOS/.test(ua)
}

/** Chromium on Android — the platform that fires `beforeinstallprompt`. */
export function isAndroidInstallTarget(): boolean {
    if (typeof navigator === 'undefined') {
        return false
    }
    return /Android/i.test(navigator.userAgent)
}

export function isInstallBannerDismissed(): boolean {
    if (typeof localStorage === 'undefined') {
        return false
    }
    try {
        const raw = localStorage.getItem(WEB_APP_INSTALL_DISMISS_STORAGE_KEY)
        if (!raw) {
            return false
        }
        const dismissedAt = Date.parse(raw)
        if (Number.isNaN(dismissedAt)) {
            return false
        }
        return Date.now() - dismissedAt < INSTALL_BANNER_DISMISS_MS
    } catch {
        return false
    }
}

export function dismissInstallBanner(): void {
    try {
        localStorage.setItem(WEB_APP_INSTALL_DISMISS_STORAGE_KEY, new Date().toISOString())
    } catch {
        // ignore
    }
}

export async function registerWebAppServiceWorker(): Promise<void> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
        return
    }
    try {
        await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
    } catch {
        // Banner stays hidden until the browser fires beforeinstallprompt.
    }
}