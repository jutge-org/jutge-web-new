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

function liveExamPickerMetaAriaLabel(row: LiveExamPickerRow): string {
    const time = liveExamPickerTimeLabel(row.exp_time_start)
    const course = liveExamPickerMetaText(row.course_name)
    const owner = liveExamPickerMetaText(row.instructor_name)
    return `Start time ${time}. Course ${course}. Owner ${owner}.`
}

function LiveExamPickerMetaSegment({ icon, text }: { icon: ReactNode; text: string }) {
    return (
        <span className="mr-3 inline-flex max-w-full min-w-0 items-center gap-1.5 last:mr-0">
            <span className="inline-flex shrink-0 text-muted-foreground">{icon}</span>
            <span>{text}</span>
        </span>
    )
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
    const time = liveExamPickerTimeLabel(row.exp_time_start)
    const course = liveExamPickerMetaText(row.course_name)
    const owner = liveExamPickerMetaText(row.instructor_name)
    return (
        <div className="flex w-full min-w-0 flex-col gap-1 overflow-hidden text-left">
            <span className="flex min-w-0 items-center gap-1.5 overflow-hidden leading-snug">
                <span className="min-w-0 flex-1 truncate font-medium">{row.title}</span>
                {roleIcon}
            </span>
            <span
                aria-label={liveExamPickerMetaAriaLabel(row)}
                className="block min-w-0 truncate text-xs leading-snug text-muted-foreground"
            >
                <LiveExamPickerMetaSegment
                    icon={<ClockIcon aria-hidden className="size-3" />}
                    text={time}
                />
                <LiveExamPickerMetaSegment
                    icon={<BookOpenIcon aria-hidden className="size-3" />}
                    text={course}
                />
                <LiveExamPickerMetaSegment
                    icon={<SignatureIcon aria-hidden className="size-3" />}
                    text={owner}
                />
            </span>
        </div>
    )
}