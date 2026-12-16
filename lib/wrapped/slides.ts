export const SLIDE_IDS = [
    'intro',
    'heatmap_stats',
    'heatmap_calendar',
    'rhythm',
    'course',
    'verdict',
    'ranking',
    'performance',
    'recap',
] as const

export type SlideId = (typeof SLIDE_IDS)[number]

export function getActiveSlideIds(): SlideId[] {
    return [...SLIDE_IDS]
}
