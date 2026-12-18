export const LAYOUT_WIDTH_STORAGE_KEY = 'jutge-layout-width'

export const LAYOUT_WIDTH_CONSTRAINED = 'constrained' as const
export const LAYOUT_WIDTH_WIDE = 'wide' as const
export const LAYOUT_WIDTH_FULL = 'full' as const

export const LAYOUT_WIDTH_OPTIONS = [LAYOUT_WIDTH_CONSTRAINED, LAYOUT_WIDTH_WIDE, LAYOUT_WIDTH_FULL] as const

export type LayoutWidth = (typeof LAYOUT_WIDTH_OPTIONS)[number]

import { isLiveKind, type SiteKind } from '@/lib/siteMode'

export const DEFAULT_LAYOUT_WIDTH: LayoutWidth = LAYOUT_WIDTH_CONSTRAINED

export function defaultLayoutWidthForSiteKind(kind: SiteKind): LayoutWidth {
    return isLiveKind(kind) ? LAYOUT_WIDTH_WIDE : DEFAULT_LAYOUT_WIDTH
}

export function parseLayoutWidth(value: string | null): LayoutWidth | null {
    if ((LAYOUT_WIDTH_OPTIONS as readonly string[]).includes(value ?? '')) {
        return value as LayoutWidth
    }

    return null
}

export function layoutWidthMaxWidthClass(layoutWidth: LayoutWidth): string | undefined {
    switch (layoutWidth) {
        case LAYOUT_WIDTH_CONSTRAINED:
            return 'max-w-5xl'
        case LAYOUT_WIDTH_WIDE:
            return 'max-w-7xl'
        case LAYOUT_WIDTH_FULL:
            return undefined
    }
}

/** `unifiedSettingsKey` must match `LOCAL_SETTINGS_STORAGE_KEY` in openWebSettings (avoid importing there). */
export function layoutWidthBootstrapScript(
    fallback: LayoutWidth,
    unifiedSettingsKey = 'settings',
): string {
    const validValues = LAYOUT_WIDTH_OPTIONS.map((value) => `'${value}'`).join(',')
    return `(function(){try{var valid=[${validValues}];var w=null;var raw=localStorage.getItem('${unifiedSettingsKey}');if(raw){var parsed=JSON.parse(raw);var lw=parsed&&parsed.appearance&&parsed.appearance.layoutWidth;if(valid.includes(lw))w=lw}if(!w){var legacy=localStorage.getItem('${LAYOUT_WIDTH_STORAGE_KEY}');if(valid.includes(legacy))w=legacy}if(valid.includes(w))document.documentElement.dataset.layoutWidth=w;else document.documentElement.dataset.layoutWidth='${fallback}'}catch(e){document.documentElement.dataset.layoutWidth='${fallback}'}})();`
}
