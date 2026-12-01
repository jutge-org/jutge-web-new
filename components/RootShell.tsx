'use client'

import { LayoutWidthContainer } from '@/components/layout/LayoutWidthContainer'
import { isFullscreenSolutionEditorPath } from '@/lib/solutions'
import { isFullscreenSubmissionEditorPath } from '@/lib/submissions'
import { isBlackScreenPath, isUtilityEditorViewPath } from '@/lib/utilities'
import { useClockFullscreen } from '@/store/clockFullscreen'
import { useLiveRankingFullscreen } from '@/store/liveRankingFullscreen'
import { usePublicPathname } from '@/hooks/usePublicPathname'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

type RootShellProps = {
    children: ReactNode
    header: ReactNode
    footer: ReactNode
}

export function RootShell({ children, header, footer }: RootShellProps) {
    const pathname = usePublicPathname()
    const clockFullscreen = useClockFullscreen((state) => state.active)
    const liveRankingFullscreen = useLiveRankingFullscreen((state) => state.active)

    if (
        isFullscreenSubmissionEditorPath(pathname) ||
        isFullscreenSolutionEditorPath(pathname) ||
        isBlackScreenPath(pathname) ||
        isUtilityEditorViewPath(pathname)
    ) {
        return children
    }

    const hideClockChrome = clockFullscreen && pathname === '/utilities/clock'
    const hideLiveRankingChrome = liveRankingFullscreen && pathname === '/ranking'
    const hideChrome = hideClockChrome || hideLiveRankingChrome

    return (
        <>
            {hideChrome ? null : header}
            <LayoutWidthContainer
                as="main"
                id="main-content"
                className={cn(
                    'flex flex-1 flex-col',
                    hideChrome ? 'p-0' : 'px-4 pt-4 pb-8 sm:px-6',
                )}
            >
                {children}
            </LayoutWidthContainer>
            {hideChrome ? null : footer}
        </>
    )
}
