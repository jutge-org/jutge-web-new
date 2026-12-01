import dayjs from 'dayjs'
import duration from 'dayjs/plugin/duration'
import relativeTime from 'dayjs/plugin/relativeTime'

import jutge from '@/lib/jutge'
import { saveFileWithDialog } from '@/lib/saveFileWithDialog'
import { getPreferredLanguageId } from '@/lib/data/auth'
import { abstractProblemsToIconUrlMap, abstractProblemsToTitleMap } from '@/lib/data/problems'
import { fetchSubmissionsInRange } from '@/lib/data/submissions'
import {
    examSupervisionContext,
    examSupervisionSubmissionId,
    supervisionProblemHref,
    supervisionSubmissionHref,
} from '@/lib/supervision'
import { formatSubmissionTime, parseSubmissionTime, type SubmissionRow } from '@/lib/submissions'
import { isDocumentZip } from '@/lib/instructor/documents'
import { getExamStatus } from '@/lib/exams'
import type { SiteKind } from '@/lib/siteMode'
import type {
    Download,
    Exam,
    JutgeApiClient,
    Ranking,
    ReadyExam,
    RunningExam,
    RunningExamDocument,
    StudentExamCourse,
} from '@/lib/jutge_api_client'
import { NotFoundError, UnauthorizedError } from '@/lib/jutge_api_client'

dayjs.extend(duration)
dayjs.extend(relativeTime)

export const TUTOR_EXAM_LATEST_SUBMISSIONS_DEFAULT_LIMIT = 100
export const TUTOR_EXAM_LATEST_SUBMISSIONS_ALL_LIMIT = 1_000_000

export const TUTOR_EXAM_LATEST_SUBMISSION_LIMIT_OPTIONS = [
    { label: '100', value: 100 },
    { label: '250', value: 250 },
    { label: '1000', value: 1000 },
    { label: '5000', value: 5000 },
    { label: 'All', value: TUTOR_EXAM_LATEST_SUBMISSIONS_ALL_LIMIT },
] as const

export type TutorExamLatestSubmissionsLimit = (typeof TUTOR_EXAM_LATEST_SUBMISSION_LIMIT_OPTIONS)[number]['value']

export async function fetchTutorExamLatestSubmissions(
    client: JutgeApiClient,
    limit: number = TUTOR_EXAM_LATEST_SUBMISSIONS_DEFAULT_LIMIT,
): Promise<SubmissionRow[]> {
    const [entries, tables, preferredLanguageId] = await Promise.all([
        client.tutor.examctl.latestSubmissions({ limit }),
        client.tables.get(),
        getPreferredLanguageId(),
    ])

    const problemNms = [...new Set(entries.map((entry) => entry.problem))]
    let problemTitles = new Map<string, string>()
    let problemIconUrls = new Map<string, string | null>()

    if (problemNms.length > 0) {
        try {
            const abstractProblems = await client.problems.getAbstractProblems(problemNms.join(','))
            problemTitles = abstractProblemsToTitleMap(abstractProblems, preferredLanguageId)
            problemIconUrls = abstractProblemsToIconUrlMap(abstractProblems)
        } catch {
            // Titles fall back to problem id.
        }
    }

    const rows = entries.map((entry): SubmissionRow => {
        const problem_id = entry.problem_id
        const problem_nm = entry.problem
        const supervisionCtx = examSupervisionContext(entry.email)
        const problemTitle = problemTitles.get(problem_id) ?? problemTitles.get(problem_nm) ?? problem_nm
        const problemHref = supervisionProblemHref(supervisionCtx, problem_id)
        const iconUrl = problemIconUrls.get(problem_id) ?? problemIconUrls.get(problem_nm) ?? null
        const verdict = entry.verdict ?? 'Pending'
        const verdictMeta = tables.verdicts[verdict]
        const compilerMeta = tables.compilers[entry.compiler_id]
        const routeSubmissionId = examSupervisionSubmissionId(entry)

        return {
            submission_id: routeSubmissionId,
            rowKey: `${problem_id}:${routeSubmissionId}`,
            submissionHref: supervisionSubmissionHref(supervisionCtx, problem_id, routeSubmissionId),
            problem_id,
            problem_nm,
            problemTitle,
            problemHref,
            iconUrl,
            verdict,
            verdictFullName: verdictMeta?.name ?? verdict,
            verdict_info: entry.verdict_info,
            verdictEmoji: verdictMeta?.emoji,
            compiler_id: entry.compiler_id,
            compilerFullName: compilerMeta?.name ?? entry.compiler_id,
            time_in: formatSubmissionTime(entry.time_in),
            time_inMs: parseSubmissionTime(entry.time_in).getTime(),
            annotation: null,
            studentEmail: entry.email,
        }
    })

    return rows.sort((a, b) => b.time_inMs - a.time_inMs)
}

export type TutorExamCtl = Awaited<ReturnType<JutgeApiClient['tutor']['examctl']['get']>>

export type LiveTutorStatus = Pick<
    TutorExamCtl,
    | 'status'
    | 'time_start'
    | 'time_end_min'
    | 'time_end_max'
    | 'time_end_avg'
    | 'time_end_mode'
    | 'password'
    | 'starter_name'
    | 'starter_email'
>

function tutorExamCtlPlace(ctl: TutorExamCtl): string | null {
    const place = (ctl as TutorExamCtl & { place?: string }).place?.trim()
    return place || null
}

export function tutorExamCtlToRunningExam(ctl: TutorExamCtl): RunningExam {
    const exam: RunningExam & { place?: string } = {
        title: ctl.title,
        description: ctl.description,
        course_name: ctl.course_name,
        instructor_name: ctl.instructor_name,
        instructions: ctl.instructions,
        time_start: ctl.time_start,
        exp_time_start: ctl.exp_time_start,
        extra_minutes: 0,
        running_time: ctl.running_time,
        contest: ctl.contest,
        problems: ctl.problems,
        compilers: ctl.compilers,
        documents: ctl.documents,
    }
    const place = tutorExamCtlPlace(ctl)
    if (place) exam.place = place
    return exam
}

export function tutorExamCtlToLiveTutorStatus(ctl: TutorExamCtl): LiveTutorStatus {
    return {
        status: ctl.status,
        time_start: ctl.time_start,
        time_end_min: ctl.time_end_min,
        time_end_max: ctl.time_end_max,
        time_end_avg: ctl.time_end_avg,
        time_end_mode: ctl.time_end_mode,
        password: ctl.password,
        starter_name: ctl.starter_name,
        starter_email: ctl.starter_email,
    }
}

export function formatExamStarterLabel(starterName: string | null, starterEmail: string | null): string | null {
    const name = starterName?.trim() ?? ''
    const email = starterEmail?.trim() ?? ''
    if (name && email) return `${name} (${email})`
    if (name) return name
    if (email) return email
    return null
}

export type LiveRosterEntry = {
    email: string
    name: string
    start_time: string | null
    end_time: string | null
    entered: number
    finished: number
    banned: number
    invited: number
    submission_ips: string[]
    login_ips: string[]
}

export function isLiveAuthFailure(error: unknown): boolean {
    return error instanceof UnauthorizedError || error instanceof NotFoundError
}

export function liveErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && error.message) return error.message
    return fallback
}

export function filterReadyExams(exams: ReadyExam[], contest: boolean): ReadyExam[] {
    return exams.filter((exam) => exam.contest === contest)
}

export { fetchReadyExamsUnauthenticated as fetchReadyExams } from '@/lib/data/liveAuth'

export async function probeLiveRole(): Promise<
    { role: 'tutor'; status: LiveTutorStatus; exam: RunningExam } | { role: 'student'; exam: RunningExam }
> {
    try {
        const ctl = await jutge.tutor.examctl.get()
        return {
            role: 'tutor',
            status: tutorExamCtlToLiveTutorStatus(ctl),
            exam: tutorExamCtlToRunningExam(ctl),
        }
    } catch (error) {
        if (!isLiveAuthFailure(error)) throw error
    }
    const exam = await jutge.student.exam.get()
    return { role: 'student', exam }
}

export async function refreshStudentExam(): Promise<RunningExam> {
    return jutge.student.exam.get()
}

export async function fetchLiveExamSubmissions(client: JutgeApiClient, exam: RunningExam): Promise<SubmissionRow[]> {
    const start = exam.time_start ? new Date(exam.time_start) : new Date(exam.exp_time_start)
    const end = new Date()
    const problemNms = new Set(exam.problems.map((problem) => problem.problem_nm))
    const rows = await fetchSubmissionsInRange(client, start, end)
    return rows.filter((row) => problemNms.has(row.problem_nm)).sort((a, b) => b.time_inMs - a.time_inMs)
}

export async function refreshTutorExam(): Promise<{ status: LiveTutorStatus; exam: RunningExam }> {
    const ctl = await jutge.tutor.examctl.get()
    return {
        status: tutorExamCtlToLiveTutorStatus(ctl),
        exam: tutorExamCtlToRunningExam(ctl),
    }
}

export async function refreshTutorStatus(): Promise<LiveTutorStatus> {
    const ctl = await jutge.tutor.examctl.get()
    return tutorExamCtlToLiveTutorStatus(ctl)
}

async function downloadExamDocumentFile(
    documentNm: string,
    fetchFile: (document_nm: string) => Promise<Download>,
    fallbackExt: string,
    fallbackType: string,
): Promise<void> {
    const file = await fetchFile(documentNm)
    const blob = new Blob([new Uint8Array(file.data)], { type: file.type || fallbackType })
    await saveFileWithDialog({ blob, suggestedName: file.name || `${documentNm}${fallbackExt}` })
}

export async function downloadExamDocument(document: Pick<RunningExamDocument, 'document_nm' | 'type'>): Promise<void> {
    if (isDocumentZip(document)) {
        return downloadExamDocumentZip(document.document_nm)
    }
    return downloadExamDocumentPdf(document.document_nm)
}

export async function downloadExamDocumentPdf(documentNm: string): Promise<void> {
    const file = await jutge.student.exam.getDocumentPdf(documentNm)
    const blob = new Blob([new Uint8Array(file.data)], { type: file.type || 'application/pdf' })
    const url = URL.createObjectURL(blob)
    const opened = window.open(url, '_blank', 'noopener,noreferrer')
    if (opened) {
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
        return
    }
    URL.revokeObjectURL(url)
    await saveFileWithDialog({ blob, suggestedName: file.name || `${documentNm}.pdf` })
}

export async function downloadExamDocumentZip(documentNm: string): Promise<void> {
    return downloadExamDocumentFile(
        documentNm,
        (document_nm) => jutge.student.exam.getDocumentZip(document_nm),
        '.zip',
        'application/zip',
    )
}

export async function finishLiveExam(): Promise<void> {
    await jutge.student.exam.finishExam()
}

export async function fetchStudentRanking(): Promise<Ranking> {
    return jutge.student.exam.getRanking()
}

export async function fetchTutorRanking(): Promise<Ranking> {
    return jutge.tutor.examctl.getRanking()
}

export async function fetchLiveRoster(): Promise<LiveRosterEntry[]> {
    return jutge.tutor.examctl.liveRoster()
}

function liveRosterEndTimeMs(endTime: string | null): number | null {
    if (!endTime) return null
    const ms = new Date(endTime).getTime()
    return Number.isFinite(ms) ? ms : null
}

/** Live exam roster size (denominator for end-time participant counts). */
export function liveRosterParticipantTotal(roster: LiveRosterEntry[]): number {
    return roster.length
}

export type LiveRosterParticipantStats = {
    total: number
    entered: number
    finished: number
    banned: number
    invited: number
}

export function liveRosterParticipantStats(roster: LiveRosterEntry[]): LiveRosterParticipantStats {
    let entered = 0
    let finished = 0
    let banned = 0
    let invited = 0
    for (const entry of roster) {
        if (entry.entered) entered += 1
        if (entry.finished) finished += 1
        if (entry.banned) banned += 1
        if (entry.invited) invited += 1
    }
    return { total: roster.length, entered, finished, banned, invited }
}

/** Roster students whose computed end time matches the given instant (second precision). */
export function liveRosterCountAtEndMs(roster: LiveRosterEntry[], endMs: number): number {
    const targetSec = Math.floor(endMs / 1000)
    let count = 0
    for (const entry of roster) {
        const ms = liveRosterEndTimeMs(entry.end_time)
        if (ms == null) continue
        if (Math.floor(ms / 1000) === targetSec) count += 1
    }
    return count
}

export function formatEndMarkParticipantLabel(count: number, total: number): string {
    return `${count}/${total} participants`
}

export async function fetchMultipleIps() {
    return jutge.tutor.examctl.multipleIPs()
}

export type LiveMultipleIpRow = Awaited<ReturnType<typeof fetchMultipleIps>>[number]

export async function fetchLiveLoginsPageData(): Promise<{
    roster: LiveRosterEntry[]
    multipleIpByEmail: Map<string, LiveMultipleIpRow>
}> {
    const [multipleIpRows, roster] = await Promise.all([fetchMultipleIps(), fetchLiveRoster()])
    const multipleIpByEmail = new Map(multipleIpRows.map((entry) => [entry.email, entry]))
    const sortedRoster = [...roster].sort((a, b) => {
        const byName = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
        return byName !== 0 ? byName : a.email.localeCompare(b.email)
    })
    return { roster: sortedRoster, multipleIpByEmail }
}

export async function fetchExamStatistics() {
    return jutge.tutor.examctl.getStatistics()
}

export type LiveExamStatus = 'waiting' | 'running' | 'finished'

export function tutorExamCtlStatusToLiveStatus(status: string): LiveExamStatus {
    if (status === 'finished') return 'finished'
    if (status === 'started') return 'running'
    return 'waiting'
}

export function formatTutorExamCtlStatusLabel(status: string): string {
    if (status === 'started') return 'Running'
    if (status === 'finished') return 'Finished'
    return 'Waiting to start'
}

export function finishTimeMs(exam: RunningExam, meta: Exam | null): number {
    if (meta?.time_end) {
        return new Date(meta.time_end).getTime()
    }
    const startMs = exam.time_start ? new Date(exam.time_start).getTime() : new Date(exam.exp_time_start).getTime()
    return startMs + (exam.running_time + exam.extra_minutes) * 60_000
}

export function examStatus(
    exam: RunningExam | null,
    now: number = Date.now(),
    meta: Exam | null = null,
): LiveExamStatus {
    if (!exam) return 'waiting'
    if (meta && getExamStatus(meta).tone === 'finished') return 'finished'
    if (exam.time_start == null) return 'waiting'
    if (finishTimeMs(exam, meta) <= now) return 'finished'
    return 'running'
}

/** Exam hosts hide the documents section when the running exam has no attached documents; contests always show it. */
export function liveExamShowsDocuments(kind: SiteKind, exam: RunningExam | null): boolean {
    if (kind !== 'exam') return true
    return (exam?.documents?.length ?? 0) > 0
}

/** Controllers (`tutor`) on exams and contests; participants (`student`) on started contests only. */
export function canAccessLiveRanking(
    kind: SiteKind,
    role: 'student' | 'tutor' | null,
    exam: RunningExam | null,
): boolean {
    if (role === 'tutor') return true
    return role === 'student' && kind === 'contest' && examStatus(exam) !== 'waiting'
}

/** Live exam/contest controllers must not use per-problem submissions, statistics, or new submits. */
export function liveProblemParticipantUiBlocked(
    kind: SiteKind,
    role: 'student' | 'tutor' | null,
    sessionReady: boolean,
): boolean {
    if (kind === 'normal') return false
    if (!sessionReady) return false
    return role === 'tutor'
}

export function examStartedAtMs(exam: RunningExam): number {
    return exam.time_start ? new Date(exam.time_start).getTime() : new Date(exam.exp_time_start).getTime()
}

/** Scheduled running window: start through finish (from `running_time` + `extra_minutes`). */
export function examTotalDurationMs(exam: RunningExam, finishMs: number): number {
    return Math.max(finishMs - examStartedAtMs(exam), 1)
}

export const EXAM_RED_ZONE_FRACTION = 0.1

/** Elapsed fraction (0–1) at which the final red zone on the timer ring begins. */
export function examRedZoneElapsedFraction(): number {
    return 1 - EXAM_RED_ZONE_FRACTION
}

/** Remaining time at which urgent styling and the red ring arc begin (one tenth of total). */
export function examRedZoneRemainingMs(exam: RunningExam, finishMs: number): number {
    return examTotalDurationMs(exam, finishMs) * EXAM_RED_ZONE_FRACTION
}

/** Elapsed fraction from official start to finish (0–1). */
export function examElapsedProgress(exam: RunningExam, finishMs: number, now: number): number {
    const startedAtMs = examStartedAtMs(exam)
    const totalMs = examTotalDurationMs(exam, finishMs)
    const spentMs = Math.max(0, Math.min(totalMs, now - startedAtMs))
    return spentMs / totalMs
}

export function formatClock(ms: number): string {
    const total = Math.max(0, Math.floor(ms / 1000))
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const seconds = total % 60
    const pad = (value: number) => String(value).padStart(2, '0')
    if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`
    return `${pad(minutes)}:${pad(seconds)}`
}

export function formatInstant(value: string | null): string {
    if (!value) return '—'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value
    return date.toLocaleString()
}

export function formatLiveDateTimeSeconds(value: string | number | null): string {
    if (value == null) return '—'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return String(value)
    return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}

export function formatLiveDateTime(value: string | number): string {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return String(value)
    const d = dayjs(date)
    const time = d.format('HH:mm:ss')
    if (d.isSame(dayjs(), 'day')) return time
    return `${d.format('YYYY-MM-DD')} ${time}`
}

/** Wall clock for live exam info (hours and minutes only). */
export function formatLiveWallClock(value: string | number): string {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return String(value)
    const d = dayjs(date)
    const time = d.format('HH:mm')
    if (d.isSame(dayjs(), 'day')) return time
    return `${d.format('YYYY-MM-DD')} ${time}`
}

export function formatLiveDateTimeWithRelative(value: string | number, nowMs: number): string {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return String(value)
    return `${formatLiveDateTime(value)} (${dayjs(date).from(dayjs(nowMs))})`
}

export function formatLiveTime24(value: string | number): string {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return String(value)
    return dayjs(date).format('HH:mm:ss')
}

export function formatRunningTimeHuman(minutes: number): string {
    const rounded = Math.max(0, Math.round(minutes))
    return dayjs.duration(rounded, 'minutes').humanize()
}

function pluralUnit(value: number, singular: string, plural: string): string {
    return `${value} ${value === 1 ? singular : plural}`
}

/** Whole minutes as an exact phrase (e.g. "1 day 2 hours 30 minutes"). */
export function formatRunningTimeHumanExact(minutes: number): string {
    const rounded = Math.max(0, Math.round(minutes))
    const days = Math.floor(rounded / (24 * 60))
    const remainderMinutes = rounded - days * 24 * 60
    const hours = Math.floor(remainderMinutes / 60)
    const mins = remainderMinutes % 60
    const parts: string[] = []
    if (days > 0) {
        parts.push(pluralUnit(days, 'day', 'days'))
        if (hours > 0) parts.push(pluralUnit(hours, 'hour', 'hours'))
    } else {
        if (hours > 0) parts.push(pluralUnit(hours, 'hour', 'hours'))
        if (mins > 0 || parts.length === 0) parts.push(pluralUnit(mins, 'minute', 'minutes'))
    }
    return parts.join(' ')
}

export function formatRemainingHuman(ms: number): string {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000))
    return dayjs.duration(totalSeconds, 'seconds').humanize()
}

const REMAINING_EXACT_SECONDS_THRESHOLD_MS = 5 * 60 * 1000

export function formatRemainingHumanExact(ms: number): string {
    const clampedMs = Math.max(0, ms)
    const totalSeconds = Math.floor(clampedMs / 1000)
    const duration = dayjs.duration(totalSeconds, 'seconds')
    const hours = Math.floor(duration.asHours())
    const minutes = duration.minutes()
    const seconds = duration.seconds()
    const parts: string[] = []
    if (hours > 0) parts.push(pluralUnit(hours, 'hour', 'hours'))
    if (minutes > 0 || hours > 0) parts.push(pluralUnit(minutes, 'minute', 'minutes'))
    const includeSeconds = clampedMs <= REMAINING_EXACT_SECONDS_THRESHOLD_MS
    if (includeSeconds && (seconds > 0 || parts.length === 0)) {
        parts.push(pluralUnit(seconds, 'second', 'seconds'))
    }
    if (!includeSeconds && parts.length === 0) {
        parts.push(pluralUnit(0, 'minute', 'minutes'))
    }
    return parts.join(' ')
}

export function runningExamDurationMinutes(exam: RunningExam): number {
    return Math.max(0, Math.round(exam.running_time + exam.extra_minutes))
}

type RunningExamWithCourse = RunningExam & { course?: StudentExamCourse }

export function runningExamCourseTitle(exam: RunningExam): string | null {
    const fromApi = exam.course_name?.trim()
    if (fromApi) return fromApi
    const title = (exam as RunningExamWithCourse).course?.title?.trim()
    return title || null
}

export function runningExamInstructorName(exam: RunningExam): string | null {
    const fromApi = exam.instructor_name?.trim()
    return fromApi || null
}

export function runningExamPlace(exam: RunningExam): string | null {
    const fromExam = (exam as RunningExam & { place?: string }).place?.trim()
    return fromExam || null
}

export async function resolveLiveExamPlace(examKey: string | null | undefined): Promise<string | null> {
    const key = examKey?.trim()
    if (!key) return null
    try {
        const detail = await jutge.student.exams.get(key)
        const place = detail.place?.trim()
        return place || null
    } catch {
        return null
    }
}

export async function resolveLiveExamCourseTitle(
    exam: RunningExam,
    examKey: string | null | undefined,
): Promise<string | null> {
    const inline = runningExamCourseTitle(exam)
    if (inline) return inline
    const key = examKey?.trim()
    if (!key) return null
    try {
        const detail = await jutge.student.exams.get(key)
        const title = detail.course?.title?.trim()
        return title || null
    } catch {
        return null
    }
}
