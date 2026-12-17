import type { SupervisionStudentPageData } from '@/lib/data/supervision'
import type { CourseListItemRow } from '@/lib/data/lists'
import type { AbstractStatus, TutorSubmission } from '@/lib/jutge_api_client'
import { abstractProblemKey } from '@/lib/problems'
import {
    supervisionHref,
    supervisionSubmissionRouteId,
    type SupervisionContext,
    type SupervisionScope,
} from '@/lib/supervision'
import { parseSubmissionTime, type LastSubmissionInfo } from '@/lib/submissions'

export const SUPERVISION_STUDENT_JUTGE_AI_CONTEXT_STORAGE_KEY = 'jutge.supervision.studentJutgeAi.context'

export type SupervisionStudentJutgeAiTableRow =
    | {
          kind: 'problem'
          status: string
          problem_nm: string
          title: string
          last_submission_id: string
          problem_type: string
      }
    | {
          kind: 'separator'
          description: string
      }

export type SupervisionStudentJutgeAiListSnapshot = {
    title: string
    rows: SupervisionStudentJutgeAiTableRow[]
}

export type SupervisionStudentJutgeAiSubmissionSnapshot = {
    problem_nm: string
    submission_id: string
    compiler_id: string
    state: string
    time_in: string
    veredict: string
    veredict_info: string
    score: string
}

export type SupervisionStudentJutgeAiSnapshot = {
    capturedAt: string
    courseTitle: string
    lists: SupervisionStudentJutgeAiListSnapshot[]
    submissions: SupervisionStudentJutgeAiSubmissionSnapshot[]
}

export type SupervisionStudentJutgeAiContext = {
    contextKey: string
    snapshot: SupervisionStudentJutgeAiSnapshot
}

function resolveSupervisionScope(ctx: SupervisionContext): SupervisionScope {
    return ctx.scope ?? 'course'
}

export function supervisionStudentAnalyzeHref(ctx: SupervisionContext): string {
    return `${supervisionHref(ctx.courseKey, ctx.email, resolveSupervisionScope(ctx))}/analyze`
}

export function supervisionStudentJutgeAiContextKey(ctx: SupervisionContext): string {
    return `${resolveSupervisionScope(ctx)}:${ctx.courseKey}:${ctx.email}`
}

function formatProblemStatus(statuses: Record<string, AbstractStatus>, problem_nm: string): string {
    return statuses[problem_nm]?.status?.trim() ?? ''
}

function mapListItemToSnapshotRow(
    item: CourseListItemRow,
    statuses: Record<string, AbstractStatus>,
    lastSubmissions: Record<string, LastSubmissionInfo>,
): SupervisionStudentJutgeAiTableRow {
    if (item.kind === 'separator') {
        return { kind: 'separator', description: item.description?.trim() || '—' }
    }

    return {
        kind: 'problem',
        status: formatProblemStatus(statuses, item.problem_nm),
        problem_nm: item.problem_nm,
        title: item.title,
        last_submission_id: lastSubmissions[item.problem_nm]?.submission_id ?? '',
        problem_type: item.driver_id?.trim() ?? '—',
    }
}

function submissionProblemNm(submission: TutorSubmission): string {
    return abstractProblemKey(submission.problem_id)
}

function formatSubmissionTimeLean(time_in: TutorSubmission['time_in']): string {
    const date = parseSubmissionTime(time_in)
    if (Number.isNaN(date.getTime())) {
        return String(time_in)
    }
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hours}:${minutes}`
}

function mapSubmissionToSnapshot(
    submission: TutorSubmission,
    ctx: SupervisionContext,
): SupervisionStudentJutgeAiSubmissionSnapshot {
    const problem_nm = submissionProblemNm(submission)

    return {
        problem_nm,
        submission_id: supervisionSubmissionRouteId(ctx, submission),
        compiler_id: submission.compiler_id,
        state: submission.state,
        time_in: formatSubmissionTimeLean(submission.time_in),
        veredict: submission.veredict?.trim() ?? '',
        veredict_info: submission.veredict_info?.trim() ?? '',
        score: submission.score?.trim() ?? '',
    }
}

function normalizeTutorSubmissionsList(submissions: TutorSubmission[] | null | undefined): TutorSubmission[] {
    if (!submissions) {
        return []
    }
    return Array.isArray(submissions) ? submissions : Object.values(submissions)
}

export function buildSupervisionStudentJutgeAiSubmissionSnapshots(
    submissions: TutorSubmission[],
    ctx: SupervisionContext,
): SupervisionStudentJutgeAiSubmissionSnapshot[] {
    return normalizeTutorSubmissionsList(submissions)
        .map((submission) => mapSubmissionToSnapshot(submission, ctx))
        .sort((a, b) => parseSubmissionTime(b.time_in).getTime() - parseSubmissionTime(a.time_in).getTime())
}

function buildSubmissionSnapshots(data: SupervisionStudentPageData): SupervisionStudentJutgeAiSubmissionSnapshot[] {
    return buildSupervisionStudentJutgeAiSubmissionSnapshots(data.submissions, data.supervisionContext)
}

export function buildSupervisionStudentJutgeAiSnapshot(
    data: SupervisionStudentPageData,
): SupervisionStudentJutgeAiSnapshot {
    const lists = data.lists.map((list) => ({
        title: list.title,
        rows: list.items.map((item) => mapListItemToSnapshotRow(item, data.statuses, data.lastSubmissions)),
    }))

    const statusProblemItems = data.statusProblemItems
    if (lists.length === 0 && statusProblemItems && statusProblemItems.length > 0) {
        lists.push({
            title: 'Problems',
            rows: statusProblemItems.map((item) =>
                mapListItemToSnapshotRow(item, data.statuses, data.lastSubmissions),
            ),
        })
    }

    return {
        capturedAt: new Date().toISOString(),
        courseTitle: data.courseTitle,
        lists,
        submissions: buildSubmissionSnapshots(data),
    }
}

export function saveSupervisionStudentJutgeAiContext(context: SupervisionStudentJutgeAiContext): void {
    sessionStorage.setItem(SUPERVISION_STUDENT_JUTGE_AI_CONTEXT_STORAGE_KEY, JSON.stringify(context))
}

export function readSupervisionStudentJutgeAiContext(
    expectedContextKey: string,
): SupervisionStudentJutgeAiContext | null {
    try {
        const raw = sessionStorage.getItem(SUPERVISION_STUDENT_JUTGE_AI_CONTEXT_STORAGE_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw) as SupervisionStudentJutgeAiContext
        if (
            parsed.contextKey !== expectedContextKey ||
            !parsed.snapshot ||
            typeof parsed.snapshot.capturedAt !== 'string'
        ) {
            return null
        }
        return parsed
    } catch {
        return null
    }
}

export function formatSupervisionStudentJutgeAiCapturedLabel(iso: string): string {
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return iso
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date)
}

function escapeCsvCell(value: string | number): string {
    const text = String(value)
    if (/[",\n\r]/.test(text)) {
        return `"${text.replaceAll('"', '""')}"`
    }
    return text
}

function formatSubmissionsCsv(submissions: SupervisionStudentJutgeAiSubmissionSnapshot[]): string {
    const lines = [
        '### Submissions (course problems)',
        '',
        '```csv',
        'problem_nm,submission_id,compiler_id,state,time_in,veredict,veredict_info,score',
    ]

    if (submissions.length === 0) {
        lines.push('EMPTY LIST')
    } else {
        for (const row of submissions) {
            lines.push(
                [
                    escapeCsvCell(row.problem_nm),
                    escapeCsvCell(row.submission_id),
                    escapeCsvCell(row.compiler_id),
                    escapeCsvCell(row.state),
                    escapeCsvCell(row.time_in),
                    escapeCsvCell(row.veredict),
                    escapeCsvCell(row.veredict_info),
                    escapeCsvCell(row.score),
                ].join(','),
            )
        }
    }

    lines.push('```')
    return `${lines.join('\n')}\n`
}

function formatListCsv(list: SupervisionStudentJutgeAiListSnapshot): string {
    const lines = [
        `### List: ${list.title}`,
        '',
        '```csv',
        'status,problem_nm,title,last_submission_id,problem_type',
    ]

    for (const row of list.rows) {
        if (row.kind === 'separator') {
            lines.push(escapeCsvCell(row.description))
            continue
        }

        lines.push(
            [
                escapeCsvCell(row.status),
                escapeCsvCell(row.problem_nm),
                escapeCsvCell(row.title),
                escapeCsvCell(row.last_submission_id),
                escapeCsvCell(row.problem_type),
            ].join(','),
        )
    }

    lines.push('```')
    return `${lines.join('\n')}\n`
}

export function buildSupervisionStudentJutgeAiPrompt(context: SupervisionStudentJutgeAiContext): string {
    const { snapshot } = context
    const captured = formatSupervisionStudentJutgeAiCapturedLabel(snapshot.capturedAt)
    const listSections = snapshot.lists.map(formatListCsv).join('\n')
    const submissions = snapshot.submissions ?? []
    const submissionsSection = formatSubmissionsCsv(submissions)

    return `You are helping a Jutge.org course tutor review an anonymous student's programming progress (same tabular data as the supervision student overview).

Do not infer, request, or reference personal identity (name, email, username, or account identifiers). The CSV exports contain only problem identifiers, statuses, submission ids, and submission metadata (no source code).

Course: ${snapshot.courseTitle}
Data snapshot captured: ${captured}

Analyze this student's progress across lists: overall completion, problems with no submission yet, rejected or scored outcomes vs accepted, patterns by problem type, and list-by-list pacing. Use the submissions CSV to discuss attempt counts per problem, verdict patterns over time, compiler usage, and whether failures look persistent or improving. Highlight gaps, likely sticking points, and concrete tutoring priorities. Flag anything that may need follow-up during supervision.

${listSections}
${submissionsSection}
`
}