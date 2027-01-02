import { AppearancePreferencesProvider } from '@/components/AppearancePreferencesProvider'
import { AppToaster } from '@/components/AppToaster'
import { AuthProvider } from '@/components/AuthProvider'
import { LayoutWidthProvider } from '@/components/layout/LayoutWidthProvider'
import { SettingsProvider } from '@/components/SettingsProvider'
import { SiteModeProvider } from '@/components/SiteModeProvider'
import { SkipLink } from '@/components/SkipLink'
import { WebAppInstallProvider } from '@/components/WebAppInstallProvider'
import { ThemeProvider } from '@/components/ThemeProvider'
import { defaultLayoutWidthForSiteKind, layoutWidthBootstrapScript } from '@/lib/layoutWidth'
import { LOCAL_SETTINGS_STORAGE_KEY } from '@/lib/openWebSettings'
import { isLiveKind, resolveSiteModeFromRequest, siteBrand } from '@/lib/siteMode'
import { WEB_APP_DESCRIPTION, webAppMetadataExtras } from '@/lib/webAppInstall'
import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import './globals.css'

export async function generateMetadata(): Promise<Metadata> {
    const headerList = await headers()
    const site = resolveSiteModeFromRequest(headerList.get('host'), headerList.get('x-forwarded-host'))
    const brand = siteBrand(site.kind)
    return {
        title: {
            default: brand,
            template: `%s — ${brand}`,
        },
        description: WEB_APP_DESCRIPTION,
        ...webAppMetadataExtras(site.kind),
    }
}

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const headerList = await headers()
    const site = resolveSiteModeFromRequest(headerList.get('host'), headerList.get('x-forwarded-host'))
    const defaultLayoutWidth = defaultLayoutWidthForSiteKind(site.kind)

    return (
        <html
            lang="en"
            className="bg-background"
            data-layout-width={defaultLayoutWidth}
            suppressHydrationWarning
        >
            <head>
                <meta name="apple-mobile-web-app-capable" content="yes" />
                <script
                    dangerouslySetInnerHTML={{
                        __html: layoutWidthBootstrapScript(defaultLayoutWidth, LOCAL_SETTINGS_STORAGE_KEY),
                    }}
                />
            </head>
            <body className="flex min-h-dvh flex-col bg-background text-foreground antialiased">
                <SkipLink />
                <ThemeProvider defaultTheme={isLiveKind(site.kind) ? 'dark' : 'system'}>
                    <SiteModeProvider value={site}>
                        <AuthProvider>
                            <SettingsProvider>
                                <LayoutWidthProvider>
                                    <AppearancePreferencesProvider>
                                        <WebAppInstallProvider>
                                            {children}
                                            <AppToaster />
                                        </WebAppInstallProvider>
                                    </AppearancePreferencesProvider>
                                </LayoutWidthProvider>
                            </SettingsProvider>
                        </AuthProvider>
                    </SiteModeProvider>
                </ThemeProvider>
            </body>
        </html>
    )
}
