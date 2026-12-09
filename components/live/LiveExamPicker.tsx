'use client'

import { CrownIcon, GraduationCapIcon, UserIcon } from 'lucide-react'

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
    return `${course} (${instructor})`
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
    return (
        <div className="flex min-w-0 flex-col gap-1 text-left">
            <span className="flex min-w-0 items-center gap-1.5 leading-snug">
                <span className="min-w-0 truncate font-medium">{row.title}</span>
                {roleIcon}
            </span>
            <span className="min-w-0 truncate text-xs leading-snug text-muted-foreground">
                {formatLiveDateTime(row.exp_time_start)}
                <span className="text-muted-foreground ml-2">{liveExamPickerCourseLine(row)}</span>
            </span>
        </div>
    )
}