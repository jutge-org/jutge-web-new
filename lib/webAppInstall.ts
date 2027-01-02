import type { Metadata } from 'next'
import type { MetadataRoute } from 'next'
import { isLiveKind, siteBrand, sitePublicOrigin, type SiteKind } from '@/lib/siteMode'

export const WEB_APP_DESCRIPTION = 'The Open client for Jutge.org'

const KIND_SLUG: Record<SiteKind, string> = {
    normal: 'normal',
    exam: 'exam',
    contest: 'contest',
}

/** Title shown under the home-screen icon (keep short for iOS). */
export function webAppShortName(kind: SiteKind): string {
    if (kind === 'exam') return 'Jutge Exam'
    if (kind === 'contest') return 'Jutge Contest'
    return 'Jutge'
}

export function webAppIconBase(kind: SiteKind): string {
    return `/pwa/${KIND_SLUG[kind]}`
}

export function webAppThemeColors(kind: SiteKind): { themeColor: string; backgroundColor: string } {
    const brand = '#3aa8e0'
    if (isLiveKind(kind)) {
        return { themeColor: '#141414', backgroundColor: '#141414' }
    }
    return { themeColor: brand, backgroundColor: '#ffffff' }
}

export function buildWebAppManifest(kind: SiteKind, requestOrigin: string): MetadataRoute.Manifest {
    const { themeColor, backgroundColor } = webAppThemeColors(kind)
    const iconBase = webAppIconBase(kind)
    const origin = requestOrigin.replace(/\/$/, '') || sitePublicOrigin(kind)

    return {
        id: `${origin}/`,
        name: siteBrand(kind),
        short_name: webAppShortName(kind),
        description: WEB_APP_DESCRIPTION,
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        theme_color: themeColor,
        background_color: backgroundColor,
        categories: ['education'],
        icons: [
            {
                src: `${iconBase}/icon-192.png`,
                sizes: '192x192',
                type: 'image/png',
            },
            {
                src: `${iconBase}/icon-512.png`,
                sizes: '512x512',
                type: 'image/png',
            },
            {
                src: `${iconBase}/icon-512.png`,
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
            },
        ],
    }
}

export function webAppMetadataExtras(kind: SiteKind): Pick<Metadata, 'appleWebApp' | 'themeColor' | 'icons'> {
    const { themeColor, backgroundColor } = webAppThemeColors(kind)
    const iconBase = webAppIconBase(kind)

    return {
        themeColor: isLiveKind(kind)
            ? backgroundColor
            : [
                  { media: '(prefers-color-scheme: light)', color: themeColor },
                  { media: '(prefers-color-scheme: dark)', color: '#141414' },
              ],
        appleWebApp: {
            capable: true,
            title: webAppShortName(kind),
            statusBarStyle: isLiveKind(kind) ? 'black-translucent' : 'default',
        },
        icons: {
            icon: '/favicon.ico',
            apple: [{ url: `${iconBase}/apple-touch-icon.png`, sizes: '180x180', type: 'image/png' }],
        },
    }
}