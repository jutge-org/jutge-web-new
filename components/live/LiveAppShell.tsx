'use client'

import { Settings2Icon } from 'lucide-react'

import { LiveBreadcrumbsInLayout } from '@/app/LiveBreadcrumbsInLayout'
import { AppearanceSettingsDialog } from '@/components/AppearanceSettingsDialog'
import { LiveAuthToolbar } from '@/components/live/LiveAuthToolbar'
import { LiveExamWidgetToolbarButton } from '@/components/live/LiveExamWidgetToolbarButton'
import { LiveStudentSubNav } from '@/components/live/LiveStudentSubNav'
import { LiveTutorSubNav } from '@/components/live/LiveTutorSubNav'
import { LiveHeaderClock } from '@/components/live/LiveHeaderClock'
import { LiveWallClockProvider } from '@/hooks/use-live-wall-clock'
import { ExamFloatingWidgetNavHost } from '@/components/live/ExamFloatingWidgetNavHost'
import { headerToolbarIconButtonClassName } from '@/components/layout/headerToolbarClasses'
import { LayoutWidthContainer } from '@/components/layout/LayoutWidthContainer'
import { SubNavInLayout } from '@/components/layout/SubNavInLayout'
import { AppFooter } from '@/components/layout/AppFooter'
import { RootShell } from '@/components/RootShell'
import SmoothButton from '@/components/smoothui/smooth-button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useAppearancePreferences } from '@/components/AppearancePreferencesProvider'
import { dispatchOpenAppearanceSettings } from '@/lib/appearanceSettings'
import { contextualChromeBackgroundClassName } from '@/lib/contextualChromeGradients'
import { isContextualHeaderGradientsEnabled } from '@/lib/contextualHeaderGradients'
import { cn } from '@/lib/utils'
import { usePublicPathname } from '@/hooks/usePublicPathname'
import type { ReactNode } from 'react'

function liveSupervisionChromeClassName(pathname: string, gradientsEnabled: boolean): string | undefined {
    if (!pathname.startsWith('/supervision')) return undefined
    return contextualChromeBackgroundClassName(pathname, gradientsEnabled)
}

function LiveAppShellInner({ children }: { children: ReactNode }) {
    const pathname = usePublicPathname()
    const { contextualHeaderGradients } = useAppearancePreferences()
    const gradientsEnabled = isContextualHeaderGradientsEnabled(contextualHeaderGradients)
    const supervisionChrome = liveSupervisionChromeClassName(pathname, gradientsEnabled)

    return (
        <RootShell
            header={
                <header
                    className={cn(
                        'sticky top-0 z-50 border-b border-border',
                        supervisionChrome ?? 'bg-background',
                    )}
                >
                    <LayoutWidthContainer className="flex h-11 items-center justify-between gap-4 px-4 sm:px-6">
                        <LiveBreadcrumbsInLayout />
                        <div className="flex shrink-0 items-center gap-1">
                            <LiveHeaderClock />
                            <LiveExamWidgetToolbarButton />
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <SmoothButton
                                            type="button"
                                            variant="outline"
                                            size="icon-sm"
                                            className={headerToolbarIconButtonClassName}
                                            aria-label="Settings"
                                            onClick={dispatchOpenAppearanceSettings}
                                        >
                                            <Settings2Icon aria-hidden />
                                        </SmoothButton>
                                    </TooltipTrigger>
                                    <TooltipContent>Settings</TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                            <LiveAuthToolbar />
                        </div>
                    </LayoutWidthContainer>
                    <SubNavInLayout />
                </header>
                }
                footer={<AppFooter className={supervisionChrome} />}
            >
                {children}
            </RootShell>
    )
}

export function LiveAppShell({ children }: { children: ReactNode }) {
    return (
        <LiveWallClockProvider>
            <ExamFloatingWidgetNavHost />
            <LiveStudentSubNav />
            <LiveTutorSubNav />
            <LiveAppShellInner>{children}</LiveAppShellInner>
            <AppearanceSettingsDialog />
        </LiveWallClockProvider>
    )
}
