'use client'

import { BookOpenIcon, ClockIcon, CrownIcon, GraduationCapIcon, SignatureIcon, UserIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { formatLiveDateTime } from '@/lib/data/liveExam'
import type { ArenaContestListEntry } from '@/lib/data/contestWatch'
import type { ReadyExam } from '@/lib/jutge_api_client'

export type LiveExamPickerRow = {
    title: string
    exp_time_start: string
    course_name?: string
    instructor_name?: string
    role?: string
}

export function liveExamPickerCourseLine(row: Pick<LiveExamPickerRow, 'course_name' | 'instructor_name'>): string {
    const course = row.course_name?.trim() ?? ''
    const instructor = row.instructor_name?.trim() ?? ''
    if (course && instructor) return `${course} (${instructor})`
    if (course) return course
    if (instructor) return instructor
    return '—'
}

function liveExamPickerTimeLabel(expTimeStart: string | undefined): string {
    const raw = expTimeStart?.trim() ?? ''
    if (!raw) return '—'
    const date = new Date(raw)
    if (Number.isNaN(date.getTime())) return '—'
    return formatLiveDateTime(raw)
}

function liveExamPickerMetaText(value: string | undefined): string {
    const trimmed = value?.trim() ?? ''
    return trimmed || '—'
}

export function readyExamToPickerRow(exam: ReadyExam): LiveExamPickerRow {
    return {
        title: exam.title,
        exp_time_start: exam.exp_time_start,
        course_name: exam.course_name,
        instructor_name: exam.instructor_name,
        role: exam.role,
    }
}

export function arenaContestToPickerRow(contest: ArenaContestListEntry): LiveExamPickerRow {
    return {
        title: contest.title,
        exp_time_start: contest.exp_time_start,
        course_name: contest.course_name,
        instructor_name: contest.instructor_name,
    }
}

export function liveExamPickerItemLabel(row: LiveExamPickerRow): string {
    return `${row.title} ${liveExamPickerCourseLine(row)}`
}

function LiveExamPickerMetaItem({
    icon,
    label,
    value,
}: {
    icon: ReactNode
    label: string
    value: string
}) {
    return (
        <span className="inline-flex min-w-0 max-w-full items-center gap-1">
            <span className="inline-flex shrink-0 text-muted-foreground" role="img" aria-label={label}>
                {icon}
            </span>
            <span className="min-w-0 truncate">{value}</span>
        </span>
    )
}

function LiveExamPickerRoleIcon({ role }: { role: string }) {
    switch (role) {
        case 'controller':
            return (
                <span className="inline-flex shrink-0 text-foreground" role="img" aria-label="Instructor">
                    <GraduationCapIcon aria-hidden className="size-3.5" />
                </span>
            )
        case 'administrator':
            return (
                <span className="inline-flex shrink-0 text-foreground" role="img" aria-label="Administrator">
                    <CrownIcon aria-hidden className="size-3.5" />
                </span>
            )
        case 'participant':
            return (
                <span className="inline-flex shrink-0 text-foreground" role="img" aria-label="Participant">
                    <UserIcon aria-hidden className="size-3.5" />
                </span>
            )
        default:
            return null
    }
}

export function LiveExamPickerOption({ row }: { row: LiveExamPickerRow }) {
    const roleIcon = row.role ? <LiveExamPickerRoleIcon role={row.role} /> : null
    return (
        <div className="flex min-w-0 flex-col gap-1 text-left">
            <span className="flex min-w-0 items-center gap-1.5 leading-snug">
                <span className="min-w-0 truncate font-medium">{row.title}</span>
                {roleIcon}
            </span>
            <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-xs leading-snug text-muted-foreground">
                <LiveExamPickerMetaItem
                    icon={<ClockIcon aria-hidden className="size-3.5" />}
                    label="Start time"
                    value={liveExamPickerTimeLabel(row.exp_time_start)}
                />
                <LiveExamPickerMetaItem
                    icon={<BookOpenIcon aria-hidden className="size-3.5" />}
                    label="Course"
                    value={liveExamPickerMetaText(row.course_name)}
                />
                <LiveExamPickerMetaItem
                    icon={<SignatureIcon aria-hidden className="size-3.5" />}
                    label="Owner"
                    value={liveExamPickerMetaText(row.instructor_name)}
                />
            </span>
        </div>
    )
}