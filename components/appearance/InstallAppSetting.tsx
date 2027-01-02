'use client'

import { useWebAppInstallOptional } from '@/components/WebAppInstallProvider'
import { Button } from '@/components/ui/button'
import { isIosHomeScreenInstallBrowser, isStandaloneDisplayMode } from '@/lib/webAppInstallClient'
import { DownloadIcon } from 'lucide-react'
import { useEffect, useState } from 'react'

export function InstallAppSetting() {
    const install = useWebAppInstallOptional()
    const [standalone, setStandalone] = useState(false)
    const [ios, setIos] = useState(false)

    useEffect(() => {
        setStandalone(isStandaloneDisplayMode())
        setIos(isIosHomeScreenInstallBrowser())
    }, [])

    if (standalone) {
        return (
            <p className="text-sm text-muted-foreground">
                You are using Jutge from your home screen. Updates load when you open the app.
            </p>
        )
    }

    return (
        <div className="space-y-3">
            {install?.canPromptInstall ? (
                <Button
                    type="button"
                    className="w-full sm:w-auto"
                    disabled={install.installing}
                    onClick={() => void install.promptInstall()}
                >
                    <DownloadIcon className="size-4" aria-hidden />
                    Install app
                </Button>
            ) : null}
            {ios ? (
                <p className="text-sm text-muted-foreground">
                    On iPhone or iPad: tap <span className="font-medium text-foreground">Share</span> in Safari, then{' '}
                    <span className="font-medium text-foreground">Add to Home Screen</span>.
                </p>
            ) : (
                <p className="text-sm text-muted-foreground">
                    On Android, Jutge shows an install suggestion at the bottom of the screen when your browser is ready.
                    You can also install later from here.
                </p>
            )}
        </div>
    )
}