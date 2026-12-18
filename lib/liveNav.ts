import {
    contestKeyFromLiveArenaPath,
    contestLiveRankingIndexPath,
    contestLiveSubmissionsIndexPath,
    contestQueuePath,
    contestWatchPath,
} from '@/lib/data/contestWatch'
import { examStatus, liveExamShowsDocuments } from '@/lib/data/liveExam'
import type { RunningExam } from '@/lib/jutge_api_client'
import { pathsHrefEqual } from '@/lib/siteNavLinks'
import { isLiveKind, siteBrand, type SiteKind } from '@/lib/siteMode'
import type { MainBreadcrumbSegment } from '@/store/MainBreadcrumbs'

export type LiveNavItem = {
    href: string
    label: string
}

const LIVE_META_NAV: LiveNavItem[] = [
    { href: '/interpreters', label: 'Interpreters' },
    { href: '/utilities', label: 'Utilities' },
    { href: '/documentation', label: 'Documentation' },
    { href: '/about', label: 'About' },
]

function appendLiveMetaNav(items: LiveNavItem[]): LiveNavItem[] {
    return [...items, ...LIVE_META_NAV]
}

export function liveNavItems(
    kind: SiteKind,
    role: 'student' | 'tutor' | null,
    started: boolean,
    exam: RunningExam | null = null,
): LiveNavItem[] {
    if (role === 'tutor') {
        const items: LiveNavItem[] = [
            { href: '/', label: 'Home' },
            { href: '/problems', label: 'Problems' },
            { href: '/participants', label: 'Participants' },
        ]
        if (isLiveKind(kind)) items.push({ href: '/supervision', label: 'Supervision' })
        items.push({ href: '/submissions', label: 'Submissions' })
        if (liveExamShowsDocuments(kind, exam)) items.push({ href: '/documents', label: 'Documents' })
        items.push(
            { href: '/ranking', label: 'Ranking' },
            { href: '/statistics', label: 'Statistics' },
            { href: '/control', label: 'Control' },
            ...LIVE_META_NAV,
        )
        return items
    }
    if (role === 'student') {
        const items: LiveNavItem[] = [{ href: '/', label: 'Home' }]
        if (!started) {
            if (liveExamShowsDocuments(kind, exam)) items.push({ href: '/documents', label: 'Documents' })
            return appendLiveMetaNav(items)
        }
        items.push(
            { href: '/problems', label: 'Problems' },
            { href: '/submissions', label: 'Submissions' },
        )
        if (liveExamShowsDocuments(kind, exam)) items.push({ href: '/documents', label: 'Documents' })
        if (kind === 'contest') items.push({ href: '/ranking', label: 'Rankings' })
        return appendLiveMetaNav(items)
    }
    const items: LiveNavItem[] = [{ href: '/', label: 'Home' }]
    if (kind === 'contest') {
        items.push({ href: contestLiveRankingIndexPath, label: 'Live ranking' })
        items.push({ href: contestLiveSubmissionsIndexPath, label: 'Live submissions' })
    }
    return appendLiveMetaNav(items)
}

export function navIsCurrent(pathname: string, href: string): boolean {
    if (href === '/') return pathname === '/'
    return pathname === href || pathname.startsWith(`${href}/`)
}

/** Whether `pathname` is this segment URL or a sub-route of it. */
export function pathIsUnderOrEqual(pathname: string, segmentUrl: string): boolean {
    if (pathsHrefEqual(pathname, segmentUrl)) return true
    if (segmentUrl === '/') return false
    const base = segmentUrl.replace(/\/+$/, '')
    return pathname.startsWith(`${base}/`)
}

/** Stored page crumbs apply only while the current route is still under the last segment. */
export function breadcrumbTrailMatchesPathname(pathname: string, segments: readonly MainBreadcrumbSegment[]): boolean {
    if (segments.length === 0) return false
    const last = segments[segments.length - 1]
    return pathIsUnderOrEqual(pathname, last.url)
}

/** Breadcrumb trail when the page has not registered segments via MainBreadcrumbs. */
export function liveFallbackBreadcrumbs(
    pathname: string,
    brand: string,
    items: readonly LiveNavItem[],
): readonly MainBreadcrumbSegment[] {
    const liveKey = contestKeyFromLiveArenaPath(pathname)
    if (liveKey) {
        if (pathname.endsWith('/submissions') || pathname.endsWith('/submissions/')) {
            return [{ title: liveKey, url: contestQueuePath(liveKey) }]
        }
        return [{ title: liveKey, url: contestWatchPath(liveKey) }]
    }
    const byLength = [...items].sort((a, b) => b.href.length - a.href.length)
    for (const item of byLength) {
        if (navIsCurrent(pathname, item.href)) {
            if (item.href === '/') return [{ title: brand, url: '/' }]
            return [{ title: item.label, url: item.href }]
        }
    }
    return [{ title: brand, url: '/' }]
}

export function liveNavItemsForSession(
    kind: SiteKind,
    role: 'student' | 'tutor' | null,
    exam: RunningExam | null,
): LiveNavItem[] {
    return liveNavItems(kind, role, examStatus(exam) !== 'waiting', exam)
}

const LIVE_META_NAV_HREFS = new Set(LIVE_META_NAV.map((item) => item.href))

/** Controller quick links in the sticky sub-nav (exam sections; no site meta). */
export function liveTutorHomeNavItems(kind: SiteKind, exam: RunningExam | null): LiveNavItem[] {
    return liveNavItems(kind, 'tutor', true, exam).filter((item) => !LIVE_META_NAV_HREFS.has(item.href))
}

/** Participant quick links in the sticky sub-nav (exam or contest; no meta sections). */
export function liveStudentLiveNavItems(kind: SiteKind, exam: RunningExam | null): LiveNavItem[] {
    const started = examStatus(exam) !== 'waiting'
    const items: LiveNavItem[] = [{ href: '/', label: 'Home' }]
    if (!started) {
        if (liveExamShowsDocuments(kind, exam)) items.push({ href: '/documents', label: 'Documents' })
        return items
    }
    items.push({ href: '/problems', label: 'Problems' })
    if (liveExamShowsDocuments(kind, exam)) items.push({ href: '/documents', label: 'Documents' })
    items.push({ href: '/submissions', label: 'Submissions' })
    if (kind === 'contest') items.push({ href: '/ranking', label: 'Ranking' })
    return items
}

export function liveSiteBrand(kind: SiteKind): string {
    return siteBrand(kind)
}
