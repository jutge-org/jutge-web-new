export type LiveExamListLayout = 'cards' | 'rows' | 'table'

export type LiveExamListLayoutScope = 'problems' | 'documents'

export const LIVE_EXAM_LIST_LAYOUT_PARAM = 'view'

const STORAGE_KEYS: Record<LiveExamListLayoutScope, string> = {
    problems: 'jutge:live:problems-layout',
    documents: 'jutge:live:documents-layout',
}

const PATH_BY_SCOPE: Record<LiveExamListLayoutScope, string> = {
    problems: '/problems',
    documents: '/documents',
}

export function parseLiveExamListLayout(value: string | null | undefined): LiveExamListLayout | null {
    if (value === 'cards' || value === 'rows' || value === 'table') return value
    return null
}

export function getNextLiveExamListLayout(
    current: LiveExamListLayout,
    _scope: LiveExamListLayoutScope,
): LiveExamListLayout {
    if (current === 'cards') return 'rows'
    if (current === 'rows') return 'table'
    return 'cards'
}

/** Default problems list layout from exam size when the user has no saved preference. */
export function defaultLiveExamProblemsLayout(problemCount: number): LiveExamListLayout {
    if (problemCount <= 4) return 'rows'
    if (problemCount <= 8) return 'cards'
    return 'table'
}

export function readLiveExamListLayout(
    scope: LiveExamListLayoutScope,
    fallback: LiveExamListLayout = 'cards',
): LiveExamListLayout {
    if (typeof window === 'undefined') return fallback
    return parseLiveExamListLayout(localStorage.getItem(STORAGE_KEYS[scope])) ?? fallback
}

export function writeLiveExamListLayout(scope: LiveExamListLayoutScope, layout: LiveExamListLayout): void {
    try {
        localStorage.setItem(STORAGE_KEYS[scope], layout)
    } catch {
        // ignore quota / private mode
    }
}

export function liveExamListLayoutPath(scope: LiveExamListLayoutScope): string {
    return PATH_BY_SCOPE[scope]
}

export function shouldSyncLiveExamListLayoutUrl(scope: LiveExamListLayoutScope, pathname: string): boolean {
    const base = PATH_BY_SCOPE[scope]
    return pathname === base || pathname.startsWith(`${base}/`)
}

export function liveExamListLayoutSearchParams(current: URLSearchParams, layout: LiveExamListLayout): URLSearchParams {
    const next = new URLSearchParams(current.toString())
    if (layout === 'cards') {
        next.delete(LIVE_EXAM_LIST_LAYOUT_PARAM)
    } else {
        next.set(LIVE_EXAM_LIST_LAYOUT_PARAM, layout)
    }
    return next
}
