import { solutionProglangPathSegment } from '@/lib/solutions'
import type { ProblemInstructorNavTabs } from '@/lib/problemNav'
import { parseProblemKey } from '@/lib/problems'
import {
    buildLastSubmissionsByProblemNm,
    parseSubmissionTime,
    type LastSubmissionInfo,
    type SubmissionNavLinks,
} from '@/lib/submissions'
import type { Submission, TutorSubmission } from '@/lib/jutge_api_client'
import type { MainBreadcrumbSegment } from '@/store/MainBreadcrumbs'
import { useOpenWebSettingsStore } from '@/store/openWebSettings'

export type SupervisionCourseOption = {
    courseKey: string
    title: string
    iconUrl: string
    archived: boolean
}

export type SupervisionStudentOption = {
    email: string
    name: string
}

export type SupervisionScope = 'course' | 'exam' | 'admin'

/** URL segment for administrator supervision (API `course_key` is empty). */
export const ADMIN_SUPERVISION_ROUTE_KEY = '_admin'

/** Storage key for the last student supervised on a live exam (no course). */
export const EXAM_SUPERVISION_ROSTER_KEY = 'live-exam'

/** Accordion section id for the submissions card on exam supervision student pages. */
export const EXAM_SUPERVISION_SUBMISSIONS_ACCORDION_KEY = 'submissions'

/** Accordion section id for the problems card on administrator supervision student pages. */
export const ADMIN_SUPERVISION_PROBLEMS_ACCORDION_KEY = 'admin-problems'

export type SupervisionContext = {
    courseKey: string
    email: string
    studentName?: string
    /** Course supervision includes a course segment. Exam supervision uses the live roster. */
    scope?: SupervisionScope
}

const SUPERVISION_COURSE_STORAGE_PREFIX = 'jutge-supervision-course:'
const SUPERVISION_STUDENT_STORAGE_PREFIX = 'jutge-supervision-student:'

export function supervisionCourseStorageKey(userId: string): string {
    return `${SUPERVISION_COURSE_STORAGE_PREFIX}${userId}`
}

export function supervisionStudentStorageKey(userId: string, courseKey: string): string {
    return `${SUPERVISION_STUDENT_STORAGE_PREFIX}${userId}:${courseKey}`
}

export function parseStoredSupervisionCourseKey(
    stored: string | null,
    availableCourseKeys: readonly string[],
): string | null {
    if (!stored?.trim()) {
        return null
    }

    const courseKey = stored.trim()
    return availableCourseKeys.includes(courseKey) ? courseKey : null
}

export function parseStoredSupervisionStudentEmail(
    stored: string | null,
    availableStudentEmails: readonly string[],
): string | null {
    if (!stored?.trim()) {
        return null
    }

    const email = stored.trim()
    return availableStudentEmails.includes(email) ? email : null
}

/** Decode legacy `%40` segments; new links keep `@` and dots literal (see `proxy.ts`). */
export function normalizeSupervisionEmail(email: string): string {
    const trimmed = email.trim()
    try {
        return decodeURIComponent(trimmed)
    } catch {
        return trimmed
    }
}

export function supervisionHref(courseKey: string, email: string, scope: SupervisionScope = 'course'): string {
    const segment = normalizeSupervisionEmail(email)
    if (scope === 'exam') return `/supervision/${segment}`
    if (scope === 'admin') return `/supervision/${ADMIN_SUPERVISION_ROUTE_KEY}/${segment}`
    return `/supervision/${courseKey}/${segment}`
}

export function supervisionProfileHref(ctx: SupervisionContext): string {
    return `${supervisionHref(ctx.courseKey, ctx.email, supervisionScopeOf(ctx))}/profile`
}

export function adminSupervisionHref(email: string): string {
    return supervisionHref(ADMIN_SUPERVISION_ROUTE_KEY, email, 'admin')
}

export function isAdminSupervisionScope(ctx: SupervisionContext): boolean {
    return supervisionScopeOf(ctx) === 'admin'
}

/** `course_key` sent to `tutor.normalSupervision` (empty for administrator supervision). */
export function supervisionApiCourseKey(ctx: SupervisionContext): string {
    return isAdminSupervisionScope(ctx) ? '' : ctx.courseKey
}

export function adminSupervisionContext(email: string): SupervisionContext {
    return { scope: 'admin', courseKey: ADMIN_SUPERVISION_ROUTE_KEY, email }
}

export function examSupervisionContext(email: string): SupervisionContext {
    return { scope: 'exam', courseKey: '', email }
}

/** Live exam/contest supervision with a participant segment (not the `/supervision` picker). */
export function isLiveSupervisionSessionPath(pathname: string): boolean {
    return pathname.startsWith('/supervision/')
}

/** Shared by `TutorSubmission` and `tutor.examctl.latestSubmissions`. */
export type ExamSubmissionIdentifiable = {
    submission_id: string
    exam_submission_id: string | null
}

/** Exam/contest supervision URLs and `tutor.examSupervision.submissions.*` use `exam_submission_id`. */
export function examSupervisionSubmissionId(submission: ExamSubmissionIdentifiable): string {
    const examId = submission.exam_submission_id?.trim()
    if (examId) return examId
    return submission.submission_id
}

export function supervisionSubmissionRouteId(ctx: SupervisionContext, submission: TutorSubmission): string {
    return isExamSupervisionScope(ctx) ? examSupervisionSubmissionId(submission) : submission.submission_id
}

function isExamSupervisionScope(ctx: SupervisionContext): boolean {
    return supervisionScopeOf(ctx) === 'exam'
}

function supervisionScopeOf(ctx: SupervisionContext): SupervisionScope {
    return ctx.scope ?? 'course'
}

export function supervisionProblemHref(ctx: SupervisionContext, key: string): string {
    return `${supervisionHref(ctx.courseKey, ctx.email, supervisionScopeOf(ctx))}/problems/${key}`
}

export function supervisionProblemSubmissionsHref(ctx: SupervisionContext, key: string): string {
    return `${supervisionProblemHref(ctx, key)}/submissions`
}

export function supervisionProblemSolutionsHref(ctx: SupervisionContext, key: string): string {
    return `${supervisionProblemHref(ctx, key)}/solutions`
}

export function supervisionProblemTestcasesHref(ctx: SupervisionContext, key: string): string {
    return `${supervisionProblemHref(ctx, key)}/testcases`
}

export function supervisionSolutionViewHref(ctx: SupervisionContext, pageKey: string, proglang: string): string {
    return `${supervisionProblemSolutionsHref(ctx, pageKey)}/${solutionProglangPathSegment(proglang)}/view`
}

export function supervisionSolutionDownloadHref(ctx: SupervisionContext, pageKey: string, proglang: string): string {
    return `${supervisionProblemSolutionsHref(ctx, pageKey)}/${solutionProglangPathSegment(proglang)}`
}

export function supervisionSubmissionHref(ctx: SupervisionContext, problem_id: string, submission_id: string): string {
    return `${supervisionProblemHref(ctx, problem_id)}/submissions/${submission_id}`
}

export function supervisionSubmissionCodeHref(
    ctx: SupervisionContext,
    problem_id: string,
    submission_id: string,
): string {
    return `${supervisionSubmissionHref(ctx, problem_id, submission_id)}/code`
}

export function supervisionSubmissionTestcaseHref(
    ctx: SupervisionContext,
    problem_id: string,
    submission_id: string,
    testcase: string,
): string {
    return `${supervisionSubmissionHref(ctx, problem_id, submission_id)}/diffs/${testcase}`
}

export function supervisionSubmissionTestcaseDiffHref(
    ctx: SupervisionContext,
    problem_id: string,
    submission_id: string,
    testcase: string,
): string {
    return `${supervisionSubmissionTestcaseHref(ctx, problem_id, submission_id, testcase)}/diff`
}

export function storeSupervisionCoursePreference(_userId: string, courseKey: string): void {
    useOpenWebSettingsStore.getState().setSupervisionLastCourse(courseKey)
}

export type SupervisionProblemTab = 'statement' | 'submissions' | 'solutions' | 'testcases'

export type SupervisionProblemNavItem = {
    tab: SupervisionProblemTab
    label: string
    href: string
}

export function supervisionProblemNavItems(
    ctx: SupervisionContext,
    pageKey: string,
    instructorTabs: ProblemInstructorNavTabs = { showSolutionsTab: false, showTestcasesTab: false },
): SupervisionProblemNavItem[] {
    const items: SupervisionProblemNavItem[] = [
        { tab: 'statement', label: 'Statement', href: supervisionProblemHref(ctx, pageKey) },
        { tab: 'submissions', label: 'Submissions', href: supervisionProblemSubmissionsHref(ctx, pageKey) },
    ]

    if (instructorTabs.showSolutionsTab) {
        items.push({
            tab: 'solutions',
            label: 'Solutions',
            href: supervisionProblemSolutionsHref(ctx, pageKey),
        })
    }

    if (instructorTabs.showTestcasesTab) {
        items.push({
            tab: 'testcases',
            label: 'Test cases',
            href: supervisionProblemTestcasesHref(ctx, pageKey),
        })
    }

    return items
}

export function supervisionProblemTabFromPathname(
    pathname: string,
    pageKey: string,
    ctx: SupervisionContext,
): SupervisionProblemTab {
    const base = supervisionProblemHref(ctx, pageKey)

    if (pathname.startsWith(`${base}/submissions`)) {
        return 'submissions'
    }

    if (pathname === `${base}/solutions` || pathname.startsWith(`${base}/solutions/`)) {
        return 'solutions'
    }

    if (pathname === `${base}/testcases` || pathname.startsWith(`${base}/testcases/`)) {
        return 'testcases'
    }

    return 'statement'
}

export function buildSupervisionLastSubmissionsByProblemNm(
    submissions: TutorSubmission[],
    ctx: SupervisionContext,
): Record<string, LastSubmissionInfo> {
    const latest = buildLastSubmissionsByProblemNm(submissions as Submission[])
    const result: Record<string, LastSubmissionInfo> = {}

    for (const [problem_nm, info] of latest) {
        const matching = submissions
            .filter((s) => {
                const p = parseProblemKey(s.problem_id)
                return (p.kind === 'problem_id' || p.kind === 'problem_nm') && p.problem_nm === problem_nm
            })
            .sort((a, b) => parseSubmissionTime(b.time_in).getTime() - parseSubmissionTime(a.time_in).getTime())

        const latestSubmission = matching.find((s) => s.submission_id === info.submission_id) ?? matching[0]
        if (!latestSubmission) {
            continue
        }

        const routeSubmissionId = supervisionSubmissionRouteId(ctx, latestSubmission)

        result[problem_nm] = {
            submission_id: routeSubmissionId,
            submissionHref: supervisionSubmissionHref(ctx, latestSubmission.problem_id, routeSubmissionId),
        }
    }

    return result
}

export function buildSupervisionSubmissionNavLinks(
    submissions: Submission[],
    currentSubmissionId: string,
    ctx: SupervisionContext,
    pageKey: string,
    subpath = '',
): SubmissionNavLinks | null {
    const sorted = [...submissions].sort(
        (a, b) => parseSubmissionTime(b.time_in).getTime() - parseSubmissionTime(a.time_in).getTime(),
    )
    const routeSubmissionId = (submission: Submission) =>
        supervisionSubmissionRouteId(ctx, submission as TutorSubmission)
    const index = sorted.findIndex((submission) => routeSubmissionId(submission) === currentSubmissionId)
    if (index === -1) {
        return null
    }

    const href = (submission: Submission) =>
        `${supervisionSubmissionHref(ctx, submission.problem_id, routeSubmissionId(submission))}${subpath}`

    return {
        previousHref: index < sorted.length - 1 ? href(sorted[index + 1]) : null,
        listHref: supervisionProblemSubmissionsHref(ctx, pageKey),
        nextHref: index > 0 ? href(sorted[index - 1]) : null,
        lastHref: index > 0 ? href(sorted[0]) : null,
    }
}

export function supervisionBaseBreadcrumbs(ctx: SupervisionContext, courseTitle?: string): MainBreadcrumbSegment[] {
    const studentLabel = ctx.studentName?.trim() || ctx.email
    const studentUrl = supervisionHref(ctx.courseKey, ctx.email, supervisionScopeOf(ctx))
    if (supervisionScopeOf(ctx) === 'exam') {
        return [
            { title: 'Supervision', url: '/supervision' },
            { title: studentLabel, url: studentUrl },
        ]
    }
    if (supervisionScopeOf(ctx) === 'admin') {
        return [
            { title: 'Supervision', url: '/supervision' },
            { title: 'Administrator', url: '/supervision' },
            { title: studentLabel, url: studentUrl },
        ]
    }
    return [
        { title: 'Supervision', url: '/supervision' },
        { title: courseTitle ?? ctx.courseKey, url: '/supervision' },
        { title: studentLabel, url: studentUrl },
    ]
}

export function supervisionProblemBreadcrumbs(
    ctx: SupervisionContext,
    pageKey: string,
    problem_nm: string,
    title: string,
    trail: readonly MainBreadcrumbSegment[] = [],
    courseTitle?: string,
): MainBreadcrumbSegment[] {
    return [
        ...supervisionBaseBreadcrumbs(ctx, courseTitle),
        { title: problem_nm, url: supervisionProblemHref(ctx, problem_nm) },
        { title, url: supervisionProblemHref(ctx, pageKey) },
        ...trail,
    ]
}
