/** Border + ring from SmoothButton `variant="candy" color="blue"`. */
export const candyBlueBorderClassName = 'border-[0.5px] border-blue-fg/25'

export const candyBlueRingClassName =
    'ring-1 ring-[color-mix(in_oklab,var(--color-foreground)_15%,var(--color-blue))]'

/** Neutral surface: candy edge on hover (transparent ring at rest avoids layout shift). */
export const candyEdgeHoverClassName =
    'ring-1 ring-transparent hover:border-[0.5px] hover:border-blue-fg/25 hover:ring-[color-mix(in_oklab,var(--color-foreground)_15%,var(--color-blue))] hover:shadow-black/20 hover:shadow-md'

/** Same blue border + ring as candy edge on hover, without translate, shadow lift, or border-width change (avoids card jitter). */
export const candyEdgeHoverNoLiftClassName =
    'ring-1 ring-transparent hover:border-blue-fg/25 hover:ring-[color-mix(in_oklab,var(--color-foreground)_15%,var(--color-blue))]'

/** Fill gradient — SmoothButton `variant="candy" color="blue"`. */
export const candyBlueGradientClassName =
    'bg-gradient-to-b from-[var(--color-blue)] to-[var(--color-blue-hover)] dark:from-[var(--color-blue)] dark:to-[var(--color-blue-hover)] dark:bg-none'

/** Matches SmoothButton `variant="candy" color="blue"`. */
export const candyTabIndicatorClassName = `${candyBlueBorderClassName} ${candyBlueGradientClassName} shadow-black/20 shadow-md ${candyBlueRingClassName}`

/** Slider fill — candy blue without `dark:bg-none` (tabs use that for a different surface). */
export const candySliderFillClassName =
    'bg-[var(--color-blue)] bg-gradient-to-b from-[var(--color-blue)] to-[var(--color-blue-hover)]'

export const candySliderIndicatorClassName = candySliderFillClassName

export const candySliderThumbClassName = `${candyBlueBorderClassName} ${candySliderFillClassName} ${candyBlueRingClassName} shadow-black/20 shadow-md`

export const candyActiveTabClassName =
    'data-active:text-[var(--color-blue-fg)] data-active:text-shadow-sm data-active:hover:text-[var(--color-blue-fg)]'

export const smoothSegmentTabsPanelClassName = 'pt-0 text-inherit'

export const candySegmentTabsListClassName = 'h-auto w-full p-1'

/** Default segment tab label styles (candy blue active text). */
export const candySegmentTabClassName = `${candyActiveTabClassName} py-1.5 text-center`