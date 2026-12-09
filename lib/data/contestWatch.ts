import jutge from '@/lib/jutge'
import {
    NotFoundError,
    type ArenaContest,
    type ArenaRankingIn,
    type ColorMapping,
    type InstructorExamProblem,
    type Ranking,
} from '@/lib/jutge_api_client'

/** Public arena contest row; `course_name` and `instructor_name` ship in the next API release. */
export type ArenaContestListEntry = ArenaContest & {
    course_name?: string
    instructor_name?: string
}

/** Contest identity used in watch URLs: `username:exam_nm`. */
export function contestExamKey(contest: Pick<ArenaContest, 'username' | 'exam_nm'>): string {
    return `${contest.username}:${contest.exam_nm}`
}

/** Accepts legacy `%3A` watch URLs and normal keys with a literal colon. */
export function normalizeContestWatchKey(examKey: string): string {
    if (examKey.includes(':') || !examKey.includes('%')) return examKey
    try {
        const decoded = decodeURIComponent(examKey)
        return decoded.includes(':') ? decoded : examKey
    } catch {
        return examKey
    }
}

/** Public live ranking index (pick a contest). */
export const contestLiveRankingIndexPath = '/live/ranking'

/** Public live submissions index (pick a contest). */
export const contestLiveSubmissionsIndexPath = '/live/submissions'

/** Public live ranking; keeps the contest key colon unencoded. */
export function contestWatchPath(examKey: string): string {
    return `/live/${normalizeContestWatchKey(examKey)}/ranking`
}

/** Public live submissions queue; same contest key as ranking. */
export function contestQueuePath(examKey: string): string {
    return `/live/${normalizeContestWatchKey(examKey)}/submissions`
}

/** Contest key from `/live/{key}/ranking` or `/live/{key}/submissions`, if present. */
export function contestKeyFromLiveArenaPath(pathname: string): string | null {
    const match = /^\/live\/([^/]+)\/(ranking|submissions)\/?$/.exec(pathname)
    if (!match) return null
    return normalizeContestWatchKey(match[1]!)
}

export const PUBLIC_CONTEST_QUEUE_LIMIT = 20

export type PublicContestQueueItem = Awaited<ReturnType<typeof jutge.arena.getQueue>>[number]

export async function fetchPublicContestQueue(
    examKey: string,
    limit: number = PUBLIC_CONTEST_QUEUE_LIMIT,
): Promise<PublicContestQueueItem[]> {
    const contest = parseContestExamKey(examKey)
    if (!contest) throw new Error('This contest key is not valid.')
    return jutge.arena.getQueue({ ...contest, limit })
}

export function parseContestExamKey(examKey: string): ArenaRankingIn | null {
    const key = normalizeContestWatchKey(examKey)
    const separator = key.indexOf(':')
    if (separator <= 0 || separator >= key.length - 1) return null
    return {
        username: key.slice(0, separator),
        exam_nm: key.slice(separator + 1),
    }
}

export async function fetchArenaContests(): Promise<ArenaContestListEntry[]> {
    return jutge.arena.getContests() as Promise<ArenaContestListEntry[]>
}

/** Contest title from the public arena list, if the contest is listed. */
export async function fetchPublicContestTitle(examKey: string): Promise<string | null> {
    const key = normalizeContestWatchKey(examKey)
    const contests = await fetchArenaContests()
    const match = contests.find((contest) => contestExamKey(contest) === key)
    const title = match?.title?.trim()
    return title || null
}

export async function fetchPublicContestRanking(examKey: string): Promise<Ranking> {
    const contest = parseContestExamKey(examKey)
    if (!contest) throw new Error('This contest key is not valid.')
    return jutge.arena.getRanking(contest)
}

/** Missing contest, non-contest exam, or invalid watch key — show the generic not-found page. */
export function isContestWatchNotFoundError(error: unknown): boolean {
    if (error instanceof NotFoundError) return true
    if (!(error instanceof Error)) return false
    const message = error.message
    if (message === 'This contest key is not valid.') return true
    if (/exam\s+.+\s+is not a contest/i.test(message)) return true
    if (/contest\s+.+\s+not found/i.test(message)) return true
    return false
}

export async function fetchPublicContestWatchColors(): Promise<ColorMapping> {
    return jutge.misc.getHexColors()
}

export function examProblemsFromRanking(ranking: Ranking): InstructorExamProblem[] {
    return (ranking[0]?.rankingResults ?? []).map((result, index) => ({
        problem_nm: result.problem_nm,
        weight: null,
        icon: null,
        caption: `P${index + 1}`,
    }))
}

/** Problem columns for a live ranking, preferring running-exam metadata when present. */
export function liveRankingExamProblems(
    ranking: Ranking,
    runningProblems?: { problem_nm: string; weight: number | null; icon: string | null; caption: string | null }[],
): InstructorExamProblem[] {
    const byNm = new Map((runningProblems ?? []).map((problem) => [problem.problem_nm, problem]))
    return (ranking[0]?.rankingResults ?? []).map((result, index) => {
        const fromExam = byNm.get(result.problem_nm)
        if (fromExam) return fromExam
        return {
            problem_nm: result.problem_nm,
            weight: null,
            icon: null,
            caption: `P${index + 1}`,
        }
    })
}
