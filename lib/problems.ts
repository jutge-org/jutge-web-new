import { includesForSearch } from '@/lib/utils'
import type { AbstractStatus, Problem } from '@/lib/jutge_api_client'
import type { ProblemRow } from '@/lib/data/problems'
import { resolveClientSiteKind, sitePublicOrigin, type SiteKind } from '@/lib/siteMode'

export type ProblemsListFilter = 'attempted' | 'solved' | 'failed' | 'available'

export const PROBLEMS_LIST_FILTERS: ProblemsListFilter[] = ['attempted', 'solved', 'failed', 'available']

export const DEFAULT_PROBLEMS_LIST_FILTER: ProblemsListFilter = 'attempted'

export const PROBLEMS_LIST_FILTER_LABELS: Record<ProblemsListFilter, string> = {
    attempted: 'Attempted',
    solved: 'Solved',
    failed: 'Failed',
    available: 'Available',
}

export function isProblemsListFilter(value: string): value is ProblemsListFilter {
    return (PROBLEMS_LIST_FILTERS as string[]).includes(value)
}

export function filterProblemsByListFilter(
    problems: ProblemRow[],
    statuses: Record<string, AbstractStatus> | undefined,
    filter: ProblemsListFilter,
): ProblemRow[] {
    if (filter === 'available') {
        return problems
    }

    if (!statuses) {
        return []
    }

    if (filter === 'attempted') {
        return problems.filter((problem) => problem.problem_nm in statuses)
    }

    if (filter === 'solved') {
        return problems.filter((problem) => statuses[problem.problem_nm]?.status === 'accepted')
    }

    return problems.filter((problem) => {
        const status = statuses[problem.problem_nm]
        return status !== undefined && status.status !== 'accepted'
    })
}

export type ProblemsListFilterCounts = Record<ProblemsListFilter, number>

export function countProblemsByListFilters(
    problems: ProblemRow[],
    statuses: Record<string, AbstractStatus> | undefined,
): ProblemsListFilterCounts {
    return Object.fromEntries(
        PROBLEMS_LIST_FILTERS.map((filter) => [
            filter,
            filterProblemsByListFilter(problems, statuses, filter).length,
        ]),
    ) as ProblemsListFilterCounts
}

export function problemIconUrl(
    icon: string | null | undefined,
    siteKind: SiteKind = resolveClientSiteKind(),
): string | null {
    if (!icon) {
        return null
    }

    return `${sitePublicOrigin(siteKind)}/img/problems-icons/${icon.slice(0, 2)}/${icon}.webp`
}

export function resolveProblemIconUrl(
    problemNm: string,
    iconByNm: ReadonlyMap<string, string>,
    storedIconUrl?: string | null,
): string | null {
    return storedIconUrl ?? iconByNm.get(problemNm) ?? null
}

export type ProblemsColumnField = 'status' | 'problem_nm' | 'title' | 'author' | 'language_ids' | 'driver_id'

export type ProblemsColumnVisibility = Record<ProblemsColumnField, boolean>

export const DEFAULT_PROBLEMS_COLUMN_VISIBILITY: ProblemsColumnVisibility = {
    status: true,
    problem_nm: true,
    title: true,
    author: true,
    language_ids: true,
    driver_id: true,
}

export const PROBLEMS_COLUMN_LABELS: Record<ProblemsColumnField, string> = {
    status: 'Status',
    problem_nm: 'Problem',
    title: 'Title',
    author: 'Author',
    language_ids: 'Languages',
    driver_id: 'Driver',
}

function buildProblemSearchHaystack(problem: ProblemRow): string {
    return [
        problem.problem_nm,
        problem.title,
        problem.author ?? '',
        problem.driver_id ?? '',
        ...problem.language_ids,
    ].join(' ')
}

export function filterProblems(problems: ProblemRow[], searchQuery: string): ProblemRow[] {
    const query = searchQuery.trim()
    if (!query) {
        return problems
    }

    return problems.filter((problem) => includesForSearch(buildProblemSearchHaystack(problem), query))
}

export const PROBLEM_ID_RE = /^([A-Z]\d{5})_([a-z]{2})$/
export const PROBLEM_NM_RE = /^[A-Z]\d{5}$/

export type ParsedProblemKey =
    | { kind: 'problem_id'; problem_id: string; problem_nm: string; language_id: string }
    | { kind: 'problem_nm'; problem_nm: string }
    | { kind: 'invalid' }

export function parseProblemCompilerIds(compilers: string | null): string[] {
    if (!compilers) return []
    return compilers.trim().split(/\s+/).filter(Boolean)
}

export function splitProblemId(problemId: string): { main: string; suffix: string | null } {
    const underscoreIndex = problemId.indexOf('_')
    if (underscoreIndex === -1) {
        return { main: problemId, suffix: null }
    }

    return {
        main: problemId.slice(0, underscoreIndex),
        suffix: problemId.slice(underscoreIndex + 1),
    }
}

export function pickPreferredId(availableIds: string[], preferredId: string | null | undefined): string {
    if (preferredId && availableIds.includes(preferredId)) {
        return preferredId
    }
    return availableIds[0] ?? ''
}

export function isQuizProblem(driverId: string | null | undefined): boolean {
    return driverId === 'quiz'
}

export function isQuizCompilerId(compilerId: string | null | undefined): boolean {
    return compilerId?.toLowerCase() === 'quiz'
}

export function isGameProblem(driverId: string | null | undefined): boolean {
    return driverId === 'game'
}

export function problemSupportsSolutionsAndTestcases(driverId: string | null | undefined): boolean {
    return !isGameProblem(driverId) && !isQuizProblem(driverId)
}

export function isProblemDeprecated(problem: Pick<Problem, 'abstract_problem'>): boolean {
    return Boolean(problem.abstract_problem.deprecation)
}

export function isProblemUnchecked(problem: Pick<Problem, 'checked'>): boolean {
    return problem.checked === 0
}

export function hasProblemHealthIssues(problem: Pick<Problem, 'abstract_problem' | 'checked'>): boolean {
    return isProblemDeprecated(problem) || isProblemUnchecked(problem)
}

export function isGraphicProblem(driverId: string | null | undefined): boolean {
    return driverId === 'graphic'
}

/** True when the pathname is a problem statement tab or sub-route (`/problems/P68688/...`), not the list or search pages. */
export function isProblemDetailPath(pathname: string): boolean {
    if (!pathname.startsWith('/problems/')) return false
    const rest = pathname.slice('/problems/'.length)
    if (!rest || rest.includes('//')) return false
    const segment = rest.split('/')[0] ?? ''
    if (segment === 'public' || segment === 'search' || segment === 'passcodes') return false
    return parseProblemKey(segment).kind !== 'invalid'
}

export function parseProblemKey(key: string): ParsedProblemKey {
    const idMatch = key.match(PROBLEM_ID_RE)
    if (idMatch) {
        return {
            kind: 'problem_id',
            problem_id: key,
            problem_nm: idMatch[1],
            language_id: idMatch[2],
        }
    }

    if (PROBLEM_NM_RE.test(key)) {
        return { kind: 'problem_nm', problem_nm: key }
    }

    return { kind: 'invalid' }
}

/** Abstract problem name (`P68688`), so language variants count as one problem. */
export function abstractProblemKey(problemId: string): string {
    const parsed = parseProblemKey(problemId)
    if (parsed.kind === 'problem_id' || parsed.kind === 'problem_nm') {
        return parsed.problem_nm
    }
    return problemId
}
