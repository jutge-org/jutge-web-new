import { cn } from '@/lib/utils'

const chromeBaseClassName = 'bg-muted dark:bg-background'

/**
 * Opaque panel border for chrome that uses a tinted gradient.
 * `--border` is translucent in dark mode, so it picks up the gradient and looks colored.
 */
export const contextualChromeOpaqueBorderClassName =
    'border-x border-b border-t-0 border-[oklch(0.922_0_0)] dark:border-[oklch(0.36_0_0)]'

/** Background for header, footer, and other app chrome (optional role tint). */
export function contextualChromeBackgroundClassName(pathname: string, gradientsEnabled: boolean): string {
    if (gradientsEnabled && pathname.startsWith('/administrator')) {
        return cn(
            chromeBaseClassName,
            'bg-gradient-to-r from-orange-300 to-muted',
            'dark:from-orange-950 dark:to-background',
        )
    }
    if (gradientsEnabled && pathname.startsWith('/instructor')) {
        return cn(
            chromeBaseClassName,
            'bg-gradient-to-r from-purple-300 to-muted',
            'dark:from-purple-950 dark:to-background',
        )
    }
    if (gradientsEnabled && pathname.startsWith('/supervision')) {
        return cn(
            chromeBaseClassName,
            'bg-gradient-to-r from-emerald-300 to-muted',
            'dark:from-emerald-950 dark:to-background',
        )
    }

    return chromeBaseClassName
}
