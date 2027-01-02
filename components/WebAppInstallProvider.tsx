'use client'

import { useSiteMode } from '@/components/SiteModeProvider'
import { Button } from '@/components/ui/button'
import { webAppIconBase, webAppShortName } from '@/lib/webAppInstall'
import {
    type BeforeInstallPromptEvent,
    dismissInstallBanner,
    isAndroidInstallTarget,
    isInstallBannerDismissed,
    isStandaloneDisplayMode,
    registerWebAppServiceWorker,
} from '@/lib/webAppInstallClient'
import { cn } from '@/lib/utils'
import { DownloadIcon, XIcon } from 'lucide-react'
import Image from 'next/image'
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react'

type WebAppInstallContextValue = {
    canPromptInstall: boolean
    promptInstall: () => Promise<void>
    installing: boolean
}

const WebAppInstallContext = createContext<WebAppInstallContextValue | null>(null)

export function useWebAppInstallOptional(): WebAppInstallContextValue | null {
    return useContext(WebAppInstallContext)
}

export function WebAppInstallProvider({ children }: { children: ReactNode }) {
    const site = useSiteMode()
    const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
    const [bannerOpen, setBannerOpen] = useState(false)
    const [installing, setInstalling] = useState(false)

    useEffect(() => {
        void registerWebAppServiceWorker()
    }, [])

    useEffect(() => {
        if (isStandaloneDisplayMode() || isInstallBannerDismissed()) {
            return
        }

        function onBeforeInstallPrompt(event: Event) {
            event.preventDefault()
            const deferred = event as BeforeInstallPromptEvent
            setInstallPrompt(deferred)
            if (isAndroidInstallTarget()) {
                setBannerOpen(true)
            }
        }

        function onAppInstalled() {
            setInstallPrompt(null)
            setBannerOpen(false)
        }

        window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
        window.addEventListener('appinstalled', onAppInstalled)
        return () => {
            window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
            window.removeEventListener('appinstalled', onAppInstalled)
        }
    }, [])

    const promptInstall = useCallback(async () => {
        if (!installPrompt) {
            return
        }
        setInstalling(true)
        try {
            await installPrompt.prompt()
            await installPrompt.userChoice
        } finally {
            setInstallPrompt(null)
            setBannerOpen(false)
            setInstalling(false)
        }
    }, [installPrompt])

    const dismissBanner = useCallback(() => {
        dismissInstallBanner()
        setBannerOpen(false)
    }, [])

    const contextValue = useMemo(
        () => ({
            canPromptInstall: installPrompt !== null,
            promptInstall,
            installing,
        }),
        [installPrompt, promptInstall, installing],
    )

    const shortName = webAppShortName(site.kind)
    const iconSrc = `${webAppIconBase(site.kind)}/icon-192.png`

    return (
        <WebAppInstallContext.Provider value={contextValue}>
            {children}
            {bannerOpen && installPrompt ? (
                <InstallBanner
                    shortName={shortName}
                    iconSrc={iconSrc}
                    installing={installing}
                    onInstall={() => void promptInstall()}
                    onDismiss={dismissBanner}
                />
            ) : null}
        </WebAppInstallContext.Provider>
    )
}

type InstallBannerProps = {
    shortName: string
    iconSrc: string
    installing: boolean
    onInstall: () => void
    onDismiss: () => void
}

function InstallBanner({ shortName, iconSrc, installing, onInstall, onDismiss }: InstallBannerProps) {
    return (
        <div
            role="region"
            aria-labelledby="web-app-install-banner-title"
            aria-describedby="web-app-install-banner-desc"
            className={cn(
                'fixed inset-x-0 bottom-0 z-40 border-t border-border bg-popover px-4 pt-4 text-popover-foreground shadow-lg',
                'pb-[max(1rem,env(safe-area-inset-bottom))]',
                'animate-in slide-in-from-bottom-4 fade-in-0 duration-300',
            )}
        >
            <div className="relative mx-auto flex max-w-lg items-start gap-3">
                <Image
                    src={iconSrc}
                    alt=""
                    width={48}
                    height={48}
                    className="size-12 shrink-0 rounded-xl"
                    unoptimized
                />
                <div className="min-w-0 flex-1 space-y-3">
                    <div className="space-y-1 pr-6">
                        <p id="web-app-install-banner-title" className="text-sm font-semibold leading-tight">
                            Install {shortName}
                        </p>
                        <p id="web-app-install-banner-desc" className="text-sm text-muted-foreground">
                            Open Jutge from your home screen—full screen, like a native app.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button type="button" size="sm" disabled={installing} onClick={onInstall}>
                            <DownloadIcon className="size-4" aria-hidden />
                            Install
                        </Button>
                        <Button type="button" size="sm" variant="ghost" disabled={installing} onClick={onDismiss}>
                            Not now
                        </Button>
                    </div>
                </div>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="absolute top-3 right-3 shrink-0"
                    aria-label="Dismiss install suggestion"
                    disabled={installing}
                    onClick={onDismiss}
                >
                    <XIcon className="size-4" aria-hidden />
                </Button>
            </div>
        </div>
    )
}