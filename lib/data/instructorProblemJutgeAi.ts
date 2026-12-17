import {
    fetchAbstractProblem,
    fetchProblemPublicTestcases,
} from '@/lib/data/problemDetail'
import { instructorCanAccessProblemSolutions } from '@/lib/data/instructorSharedResources'
import { fetchProblemSolutionContent, fetchProblemSolutionProglangs } from '@/lib/data/problemSolutions'
import { tryGetCurrentUser, getPreferredLanguageId } from '@/lib/data/auth'
import { fetchInstructorOwnProblems, fetchShortMarkdownStatement } from '@/lib/instructor/client'
import {
    buildInstructorProblemJutgeAiPrompt,
    type InstructorProblemJutgeAiOfficialSolution,
    type InstructorProblemJutgeAiStatementVariant,
} from '@/lib/instructorJutgeAi/jutgeAiProblemPrompt'
import jutge from '@/lib/jutge'
import { isGameProblem, isQuizProblem } from '@/lib/problems'
import { resolveProblemIdFromAbstract } from '@/lib/problemVariants'
import type { AbstractProblem } from '@/lib/jutge_api_client'

export const INSTRUCTOR_PROBLEM_JUTGE_AI_MODEL = 'openai/gpt-6-luna'

export type InstructorProblemJutgeAiPromptLoad =
    | { status: 'ready'; prompt: string }
    | { status: 'not_found' }
    | { status: 'unsupported' }

function sortedLanguageVariants(abstractProblem: AbstractProblem): InstructorProblemJutgeAiStatementVariant[] {
    return Object.entries(abstractProblem.problems)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([problem_id, problem]) => ({
            problem_id,
            language_id: problem.language_id,
            title: problem.title,
            shortMarkdown: '',
        }))
}

async function fetchSampleSession(problem_id: string): Promise<string | null> {
    try {
        return await jutge.problems.getSampleSession(problem_id)
    } catch {
        return null
    }
}

async function resolveInstructorProblemResourceAccess(
    problem_nm: string,
): Promise<{ access: { isAdministrator: boolean; isInstructorOwner: boolean } } | null> {
    const user = await tryGetCurrentUser()
    if (!user) {
        return null
    }

    const isAdministrator = Boolean(user.administrator)
    let isInstructorOwner = false
    if (user.instructor) {
        try {
            const ownProblems = await fetchInstructorOwnProblems()
            isInstructorOwner = ownProblems.includes(problem_nm)
        } catch {
            isInstructorOwner = false
        }
    }

    return { access: { isAdministrator, isInstructorOwner } }
}

async function fetchAllOfficialSolutions(
    problem_id: string,
    problem_nm: string,
    shared_solutions: number,
    access: { isAdministrator: boolean; isInstructorOwner: boolean },
): Promise<InstructorProblemJutgeAiOfficialSolution[]> {
    if (!instructorCanAccessProblemSolutions(access, shared_solutions)) {
        return []
    }

    const proglangsResult = await fetchProblemSolutionProglangs(jutge, problem_id, access, shared_solutions)
    if (proglangsResult.status !== 'ok' || proglangsResult.data.length === 0) {
        return []
    }

    const contents = await Promise.all(
        proglangsResult.data.map(async (proglang) => {
            const contentResult = await fetchProblemSolutionContent(
                jutge,
                problem_id,
                problem_nm,
                proglang,
                access,
                shared_solutions,
            )
            if (contentResult.status !== 'ok' || !contentResult.data.code.trim()) {
                return null
            }
            return {
                proglang,
                code: contentResult.data.code,
                codeLanguage: contentResult.data.codeExtension?.trim() || 'text',
            } satisfies InstructorProblemJutgeAiOfficialSolution
        }),
    )

    return contents.filter((entry): entry is InstructorProblemJutgeAiOfficialSolution => entry !== null)
}

export async function fetchInstructorProblemJutgeAiInitialPrompt(
    problem_nm: string,
): Promise<InstructorProblemJutgeAiPromptLoad> {
    const abstractProblem = await fetchAbstractProblem(problem_nm)
    if (!abstractProblem) {
        return { status: 'not_found' }
    }

    const driverId = abstractProblem.driver_id
    if (isGameProblem(driverId) || isQuizProblem(driverId)) {
        return { status: 'unsupported' }
    }

    const variants = sortedLanguageVariants(abstractProblem)
    if (variants.length === 0) {
        return { status: 'not_found' }
    }

    const preferredLanguageId = await getPreferredLanguageId()
    const canonicalProblemId =
        resolveProblemIdFromAbstract(abstractProblem, preferredLanguageId) ?? variants[0]!.problem_id

    const resourceAccess = await resolveInstructorProblemResourceAccess(problem_nm)
    if (!resourceAccess) {
        return { status: 'not_found' }
    }

    const { access } = resourceAccess
    const solutionsAccessible = instructorCanAccessProblemSolutions(access, abstractProblem.shared_solutions)

    const statementsWithMarkdown = await Promise.all(
        variants.map(async (variant) => {
            const shortMarkdown = await fetchShortMarkdownStatement(variant.problem_id).catch(() => '')
            return { ...variant, shortMarkdown }
        }),
    )

    const [publicTestcases, sampleSession, officialSolutions] = await Promise.all([
        fetchProblemPublicTestcases(canonicalProblemId),
        fetchSampleSession(canonicalProblemId),
        fetchAllOfficialSolutions(
            canonicalProblemId,
            problem_nm,
            abstractProblem.shared_solutions,
            access,
        ),
    ])

    return {
        status: 'ready',
        prompt: buildInstructorProblemJutgeAiPrompt({
            metadata: {
                problem_nm: abstractProblem.problem_nm,
                driver_id: abstractProblem.driver_id,
                type: abstractProblem.type,
                compilers: abstractProblem.compilers,
                official: abstractProblem.official,
                deprecation: abstractProblem.deprecation,
                shared_solutions: abstractProblem.shared_solutions,
                shared_testcases: abstractProblem.shared_testcases,
                languageVariantIds: statementsWithMarkdown.map((variant) => variant.problem_id),
            },
            statements: statementsWithMarkdown,
            officialSolutions,
            solutionsAccessible,
            publicTestcases,
            sampleSession,
        }),
    }
}