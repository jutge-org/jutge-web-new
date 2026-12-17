import { getCurrentClient, getPreferredLanguageId } from '@/lib/data/auth'
import { buildCourseRow, courseIconUrl, listTitleFromKey } from '@/lib/courses'
import { tutorExamCtlToRunningExam } from '@/lib/data/liveExam'
import { withExamControllerClient, withSupervisorClient } from '@/lib/supervisor/client'
import {
    ADMIN_SUPERVISION_ROUTE_KEY,
    adminSupervisionContext,
    buildSupervisionLastSubmissionsByProblemNm,
    supervisionApiCourseKey,
    type SupervisionContext,
    type SupervisionCourseOption,
    type SupervisionScope,
} from '@/lib/supervision'
import jutge from '@/lib/jutge'
import type { AbstractStatus, PublicProfile, TutorSubmission } from '@/lib/jutge_api_client'
import type { LastSubmissionInfo } from '@/lib/submissions'
import { fetchCourse, fetchCoursesData } from '@/lib/data/courses'
import { fetchCourseListsData, type CourseListData, type CourseListItemRow } from '@/lib/data/lists'
import {
    abstractProblemToRow,
    abstractProblemsToIconUrlMap,
    abstractProblemsToTitleMap,
    fetchAbstractProblemsDict,
    fetchAllAbstractProblems,
    fetchLanguages,
} from '@/lib/data/problems'
import { buildSupervisionSubmissionRows } from '@/lib/data/supervisionSubmissions'
import type { SubmissionRow } from '@/lib/submissions'

function compareSupervisionCourseOptions(a: SupervisionCourseOption, b: SupervisionCourseOption): number {
    if (a.archived !== b.archived) {
        return a.archived ? 1 : -1
    }

    return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
}

export async function fetchSupervisionCourseOptions(): Promise<SupervisionCourseOption[]> {
    const client = await getCurrentClient()
    const [courseKeys, coursesData] = await Promise.all([
        withSupervisorClient((supervisorClient) => supervisorClient.tutor.normalSupervision.courses.getCoursesKeys()),
        fetchCoursesData(client),
    ])

    const knownCourses = [...coursesData.enrolled, ...coursesData.archived]
    const knownByKey = new Map(knownCourses.map((course) => [course.course_key, course]))
    const knownByLowerKey = new Map(knownCourses.map((course) => [course.course_key.toLowerCase(), course]))
    const options: SupervisionCourseOption[] = []

    for (const courseKey of courseKeys) {
        const known = knownByKey.get(courseKey) ?? knownByLowerKey.get(courseKey.toLowerCase())
        if (known) {
            options.push({
                courseKey,
                title: known.title,
                iconUrl: known.iconUrl,
                archived: known.status === 'archived',
            })
            continue
        }

        const fetched = await fetchCourse(client, courseKey)
        if (fetched) {
            const row = buildCourseRow(fetched.course, fetched.status, fetched.courseKey)
            options.push({
                courseKey,
                title: row.title,
                iconUrl: row.iconUrl,
                archived: fetched.status === 'archived',
            })
            continue
        }

        options.push({
            courseKey,
            title: listTitleFromKey(courseKey),
            iconUrl: courseIconUrl(null),
            archived: false,
        })
    }

    return options.sort(compareSupervisionCourseOptions)
}

export type SupervisionStudentPageData = {
    profile: PublicProfile
    submissions: TutorSubmission[]
    courseKey: string
    courseTitle: string
    lists: CourseListData[]
    languages: Awaited<ReturnType<typeof fetchLanguages>>
    statuses: Record<string, AbstractStatus>
    lastSubmissions: Record<string, LastSubmissionInfo>
    supervisionContext: SupervisionContext
    /** Live exam supervision only: all submissions for the supervised student. */
    submissionRows?: SubmissionRow[]
    /** Administrator supervision only: abstract problems that have a status for the student. */
    statusProblemItems?: CourseListItemRow[]
}

export async function fetchSupervisionStudentAllSubmissions(ctx: SupervisionContext): Promise<TutorSubmission[]> {
    if (ctx.scope === 'exam') {
        return withExamControllerClient((client) =>
            client.tutor.examSupervision.submissions.getAll({ email: ctx.email }),
        )
    }

    return withSupervisorClient((client) =>
        client.tutor.normalSupervision.submissions.getAll({
            course_key: supervisionApiCourseKey(ctx),
            email: ctx.email,
        }),
    )
}

export async function fetchSupervisionStudentPageData(
    courseKey: string,
    email: string,
): Promise<SupervisionStudentPageData | null> {
    const client = await getCurrentClient()
    const courseResult = await fetchCourse(client, courseKey)
    if (!courseResult) {
        return null
    }

    const supervisionContext: SupervisionContext = {
        courseKey: courseResult.courseKey,
        email,
        scope: 'course',
    }
    const [profile, submissions, statuses, languages, preferredLanguageId, userProfile] = await Promise.all([
        withSupervisorClient((supervisorClient) => supervisorClient.tutor.normalSupervision.profile.get(email)),
        fetchSupervisionStudentAllSubmissions(supervisionContext),
        withSupervisorClient((supervisorClient) =>
            supervisorClient.tutor.normalSupervision.statuses.getAll({
                course_key: supervisionContext.courseKey,
                email,
            }),
        ),
        fetchLanguages(),
        getPreferredLanguageId(),
        client.student.profile.get(),
    ])

    const problems = await fetchAllAbstractProblems(preferredLanguageId)
    const lists = await fetchCourseListsData(client, courseResult.course.lists, problems, userProfile)
    const courseTitle = buildCourseRow(courseResult.course, courseResult.status, courseResult.courseKey).title

    return {
        profile,
        submissions,
        courseKey: courseResult.courseKey,
        courseTitle,
        lists,
        languages,
        statuses,
        lastSubmissions: buildSupervisionLastSubmissionsByProblemNm(submissions, supervisionContext),
        supervisionContext: { ...supervisionContext, studentName: profile.name },
    }
}

export async function fetchSupervisionStudentProfile(
    courseKey: string,
    email: string,
    scope: SupervisionScope = 'course',
): Promise<PublicProfile | null> {
    try {
        if (scope === 'exam') {
            return await withExamControllerClient((client) => client.tutor.examSupervision.profile.get(email))
        }
        return await withSupervisorClient((client) => client.tutor.normalSupervision.profile.get(email))
    } catch {
        return null
    }
}

/** Data URL suitable for `<img src={...} />`, or `null` when the student has no avatar or fetch fails. */
export async function fetchSupervisionStudentAvatarDataUrl(
    email: string,
    scope: SupervisionScope = 'course',
): Promise<string | null> {
    try {
        const avatar =
            scope === 'exam'
                ? await withExamControllerClient((client) => client.tutor.examSupervision.profile.getAvatar(email))
                : await withSupervisorClient((client) => client.tutor.normalSupervision.profile.getAvatar(email))
        if (avatar.data.length === 0) {
            return null
        }
        const b64 = Buffer.from(avatar.data).toString('base64')
        const mime = avatar.type || 'image/png'
        return `data:${mime};base64,${b64}`
    } catch {
        return null
    }
}

export async function fetchAdminSupervisionStudentPageData(email: string): Promise<SupervisionStudentPageData | null> {
    const supervisionContext = adminSupervisionContext(email)
    let profile: PublicProfile
    let submissions: TutorSubmission[]
    let statuses: Record<string, AbstractStatus>
    try {
        ;[profile, submissions, statuses] = await Promise.all([
            withSupervisorClient((client) => client.tutor.normalSupervision.profile.get(email)),
            fetchSupervisionStudentAllSubmissions(supervisionContext),
            withSupervisorClient((client) =>
                client.tutor.normalSupervision.statuses.getAll({
                    course_key: supervisionApiCourseKey(supervisionContext),
                    email,
                }),
            ),
        ])
    } catch {
        return null
    }

    const [languages, preferredLanguageId, abstractProblems, tables] = await Promise.all([
        fetchLanguages(),
        getPreferredLanguageId(),
        fetchAbstractProblemsDict(),
        jutge.tables.get(),
    ])
    const problemTitles = abstractProblemsToTitleMap(abstractProblems, preferredLanguageId)
    const problemIconUrls = abstractProblemsToIconUrlMap(abstractProblems)
    supervisionContext.studentName = profile.name
    const byNm = new Map(Object.values(abstractProblems).map((problem) => [problem.problem_nm, problem]))
    const statusProblemNms = Object.keys(statuses).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
    const statusProblemItems: CourseListItemRow[] = statusProblemNms.map((problem_nm) => {
        const abstractProblem = byNm.get(problem_nm)
        if (abstractProblem) {
            return { kind: 'problem', ...abstractProblemToRow(abstractProblem, preferredLanguageId) }
        }
        return {
            kind: 'problem',
            problem_nm,
            title: problemTitles.get(problem_nm) ?? problem_nm,
            iconUrl: problemIconUrls.get(problem_nm) ?? null,
            language_ids: [],
            driver_id: null,
            author: null,
            created_at: '',
            updated_at: '',
        }
    })

    return {
        profile,
        submissions,
        courseKey: ADMIN_SUPERVISION_ROUTE_KEY,
        courseTitle: 'Administrator supervision',
        lists: [],
        languages,
        statuses,
        lastSubmissions: buildSupervisionLastSubmissionsByProblemNm(submissions, supervisionContext),
        supervisionContext: { ...supervisionContext, studentName: profile.name },
        submissionRows: buildSupervisionSubmissionRows(
            submissions,
            tables,
            problemTitles,
            problemIconUrls,
            supervisionContext,
        ),
        statusProblemItems,
    }
}

export async function fetchExamSupervisionStudentPageData(email: string): Promise<SupervisionStudentPageData | null> {
    const supervisionContext: SupervisionContext = {
        scope: 'exam',
        courseKey: 'exam',
        email,
    }
    let profile: PublicProfile
    let submissions: TutorSubmission[]
    let statuses: Record<string, AbstractStatus>
    try {
        ;[profile, submissions, statuses] = await Promise.all([
            withExamControllerClient((client) => client.tutor.examSupervision.profile.get(email)),
            fetchSupervisionStudentAllSubmissions(supervisionContext),
            withExamControllerClient((client) => client.tutor.examSupervision.statuses.getAll({ email })),
        ])
    } catch {
        return null
    }

    const [languages, preferredLanguageId, ctl, abstractProblems, tables] = await Promise.all([
        fetchLanguages(),
        getPreferredLanguageId(),
        jutge.tutor.examctl.get(),
        fetchAbstractProblemsDict(),
        jutge.tables.get(),
    ])
    const problemTitles = abstractProblemsToTitleMap(abstractProblems, preferredLanguageId)
    const problemIconUrls = abstractProblemsToIconUrlMap(abstractProblems)
    const exam = tutorExamCtlToRunningExam(ctl)
    const byNm = new Map(Object.values(abstractProblems).map((problem) => [problem.problem_nm, problem]))
    const items: CourseListItemRow[] = exam.problems.map((problem) => {
        const abstractProblem = byNm.get(problem.problem_nm)
        if (abstractProblem) {
            return { kind: 'problem', ...abstractProblemToRow(abstractProblem, preferredLanguageId) }
        }
        return {
            kind: 'problem',
            problem_nm: problem.problem_nm,
            title: problem.caption?.trim() || problem.problem_nm,
            iconUrl: null,
            language_ids: [],
            driver_id: null,
            author: null,
            created_at: '',
            updated_at: '',
        }
    })
    const lists: CourseListData[] = [
        {
            list_nm: 'exam',
            title: 'Problems',
            items,
            isOwner: false,
        },
    ]
    supervisionContext.studentName = profile.name

    return {
        profile,
        submissions,
        courseKey: 'exam',
        courseTitle: exam.title,
        lists,
        languages,
        statuses,
        lastSubmissions: buildSupervisionLastSubmissionsByProblemNm(submissions, supervisionContext),
        supervisionContext,
        submissionRows: buildSupervisionSubmissionRows(
            submissions,
            tables,
            problemTitles,
            problemIconUrls,
            supervisionContext,
        ),
    }
}
