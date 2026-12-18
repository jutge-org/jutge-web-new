'use client'

import { useSiteMode } from '@/components/SiteModeProvider'
import { defaultLayoutWidthForSiteKind, type LayoutWidth } from '@/lib/layoutWidth'
import { useOpenWebLayoutWidth, useOpenWebSettingsStore } from '@/store/openWebSettings'
import { createContext, useContext, type ReactNode } from 'react'

type LayoutWidthContextValue = {
    layoutWidth: LayoutWidth
    setLayoutWidth: (layoutWidth: LayoutWidth) => void
}

const LayoutWidthContext = createContext<LayoutWidthContextValue | null>(null)

function syncLayoutWidthDataset(layoutWidth: LayoutWidth) {
    document.documentElement.dataset.layoutWidth = layoutWidth
}

export function LayoutWidthProvider({ children }: { children: ReactNode }) {
    const site = useSiteMode()
    const storedLayoutWidth = useOpenWebLayoutWidth()
    const settingsReady = useOpenWebSettingsStore((state) => state.ready)
    const layoutWidth = settingsReady ? storedLayoutWidth : defaultLayoutWidthForSiteKind(site.kind)
    const setLayoutWidthInStore = useOpenWebSettingsStore((state) => state.setLayoutWidth)

    function setLayoutWidth(next: LayoutWidth) {
        setLayoutWidthInStore(next)
        syncLayoutWidthDataset(next)
    }

    return <LayoutWidthContext.Provider value={{ layoutWidth, setLayoutWidth }}>{children}</LayoutWidthContext.Provider>
}

export function useLayoutWidth() {
    const context = useContext(LayoutWidthContext)
    if (!context) {
        throw new Error('useLayoutWidth must be used within a LayoutWidthProvider')
    }

    return context
}

export { DEFAULT_LAYOUT_WIDTH } from '@/lib/layoutWidth'
