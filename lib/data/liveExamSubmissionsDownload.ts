import type { LiveTutorStatus } from '@/lib/data/liveExam'
import { liveExamNmFromKey } from '@/lib/data/liveExamStatisticsView'
import jutge from '@/lib/jutge'
import type { InstructorExam, InstructorExamSubmissionsOptions, RunningExam } from '@/lib/jutge_api_client'
import { withExamControllerClient } from '@/lib/supervisor/client'

export type LiveExamSubmissionsViewSource = {
    examKey: string | null
    tutorStatus: LiveTutorStatus | null
    tutorExam: RunningExam | null
}

function runningExamToInstructorExam(
    exam_nm: string,
    tutorExam: RunningExam,
    tutorStatus: LiveTutorStatus | null,
): InstructorExam {
    const exp_time_start = tutorExam.exp_time_start
    return {
        exam_nm,
        title: tutorExam.title,
        place: null,
        description: tutorExam.description ?? null,
        code: null,
        time_start: tutorStatus?.time_start ?? tutorExam.time_start ?? null,
        exp_time_start,
        running_time: tutorExam.running_time,
        visible_submissions: 0,
        started_by: null,
        contest: tutorExam.contest,
        instructions: tutorExam.instructions ?? null,
        avatars: null,
        anonymous: 0,
        course: { course_nm: '', title: tutorExam.course_name },
        created_at: exp_time_start,
        updated_at: exp_time_start,
        documents: [],
        compilers: [],
        problems: tutorExam.problems,
        students: [],
    }
}

export function liveExamSubmissionsViewExam(input: LiveExamSubmissionsViewSource): InstructorExam | null {
    const exam_nm = liveExamNmFromKey(input.examKey)
    if (!exam_nm || !input.tutorExam) return null
    return runningExamToInstructorExam(exam_nm, input.tutorExam, input.tutorStatus)
}

export async function liveExamGetSubmissions(options: InstructorExamSubmissionsOptions) {
    return withExamControllerClient((client) => client.tutor.examctl.getSubmissions(options))
}

export function liveExamSubmissionsApiBaseUrl(): string {
    return jutge.JUTGE_API_URL.replace(/\/+$/, '')
}
