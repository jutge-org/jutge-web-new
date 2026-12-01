import { tryGetCurrentUser } from '@/lib/data/auth'
import { fetchProblemDetail, fetchInstructorOwnsProblem } from '@/lib/data/problemDetail'
import { fetchProblemSolutionContent, fetchProblemSolutionProglangs } from '@/lib/data/problemSolutions'
import { fetchShortMarkdownStatement } from '@/lib/instructor/client'
import {
    fetchSupervisionSubmissionDetailCore,
    fetchSupervisionSubmissionSections,
    fetchSupervisionSubmissionSource,
    fetchSupervisionSubmissionTestcaseAnalysis,
} from '@/lib/data/supervisionSubmissions'
import type { SubmissionTestcaseAnalysisData } from '@/lib/data/submissions'
import jutge from '@/lib/jutge'
import { parseProblemKey } from '@/lib/problems'
import { analysisRowsNeedingDetails } from '@/lib/supervisionJutgeAi/jutgeAiAnalysisText'
import { pickOfficialSolutionProglang } from '@/lib/supervisionJutgeAi/jutgeAiOfficialSolution'
import {
    buildSupervisionJutgeAiSubmissionMetadata,
    type SupervisionJutgeAiReferenceSolution,
} from '@/lib/supervisionJutgeAi/jutgeAiPromptExtras'
import { buildSupervisionJutgeAiSubmissionPrompt } from '@/lib/supervisionJutgeAi/jutgeAiSubmissionPrompt'
import type { SupervisionContext } from '@/lib/supervision'

export const SUPERVISION_JUTGE_AI_MODEL = 'openai/gpt-6-luna'

export type SupervisionJutgeAiPromptLoad =
    { status: 'ready'; prompt: string } | { status: 'not_found' } | { status: 'pending' }

async function fetchSupervisionJutgeAiReferenceSolution(
    problem_id: string,
    problem_nm: string,
    shared_solutions: number,
    submissionCompilerLanguage: string | null,
): Promise<SupervisionJutgeAiReferenceSolution | null> {
    const user = await tryGetCurrentUser()
    if (!user) {
        return null
    }

    const isAdministrator = Boolean(user.administrator)
    const isInstructorOwner = isAdministrator ? false : await fetchInstructorOwnsProblem(problem_nm)
    const access = { isAdministrator, isInstructorOwner }

    const proglangsResult = await fetchProblemSolutionProglangs(jutge, problem_id, access, shared_solutions)
    if (proglangsResult.status !== 'ok' || proglangsResult.data.length === 0) {
        return null
    }

    const proglang = pickOfficialSolutionProglang(proglangsResult.data, submissionCompilerLanguage)
    if (!proglang) {
        return null
    }

    const contentResult = await fetchProblemSolutionContent(
        jutge,
        problem_id,
        problem_nm,
        proglang,
        access,
        shared_solutions,
    )
    if (contentResult.status !== 'ok') {
        return null
    }

    const { code, codeExtension } = contentResult.data
    if (!code.trim()) {
        return null
    }

    return {
        proglang,
        code,
        codeLanguage: codeExtension?.trim() || 'text',
    }
}

export async function fetchSupervisionJutgeAiInitialPrompt(
    ctx: SupervisionContext,
    key: string,
    submission_id: string,
): Promise<SupervisionJutgeAiPromptLoad> {
    const resolved = await fetchSupervisionSubmissionDetailCore(ctx, key, submission_id)
    if (!resolved) {
        return { status: 'not_found' }
    }

    const { core, tables } = resolved
    const { submission } = core
    if (submission.state !== 'done') {
        return { status: 'pending' }
    }

    const parsed = parseProblemKey(submission.problem_id)
    const problem_nm = parsed.kind === 'problem_id' ? parsed.problem_nm : submission.problem_id
    const compilerMeta = tables.compilers[submission.compiler_id]

    const [sections, source, problemStatementMarkdown, problemDetail] = await Promise.all([
        fetchSupervisionSubmissionSections(ctx, submission, tables),
        fetchSupervisionSubmissionSource(ctx, submission, tables),
        fetchShortMarkdownStatement(submission.problem_id).catch(() => ''),
        fetchProblemDetail(submission.problem_id, { includeAssets: false, includeEnrichment: false }).catch(() => null),
    ])

    const allowedProblemCompilers = problemDetail?.problem.abstract_problem.compilers ?? null
    const shared_solutions = problemDetail?.problem.abstract_problem.shared_solutions ?? 0

    const [referenceSolution, detailEntries] = await Promise.all([
        fetchSupervisionJutgeAiReferenceSolution(
            submission.problem_id,
            problem_nm,
            shared_solutions,
            compilerMeta?.language ?? null,
        ),
        (async () => {
            const detailTestcases = analysisRowsNeedingDetails(sections.analysis)
            const entries = await Promise.all(
                detailTestcases.map(async (testcase) => {
                    const detail = await fetchSupervisionSubmissionTestcaseAnalysis(ctx, key, submission_id, testcase)
                    return detail ? ([testcase, detail] as const) : null
                }),
            )
            return entries
        })(),
    ])

    const testcaseDetails = new Map<string, SubmissionTestcaseAnalysisData>(
        detailEntries.filter((entry): entry is readonly [string, SubmissionTestcaseAnalysisData] => entry !== null),
    )

    const code = source?.code ?? ''
    const codeLanguage =
        source?.codeExtension?.trim() || tables.compilers[submission.compiler_id]?.extension?.trim() || 'text'

    const metadata = buildSupervisionJutgeAiSubmissionMetadata(
        submission,
        core.verdict,
        core.verdictFullName,
        core.time_in,
        compilerMeta,
        allowedProblemCompilers,
    )

    return {
        status: 'ready',
        prompt: buildSupervisionJutgeAiSubmissionPrompt({
            problem_id: submission.problem_id,
            metadata,
            problemStatementMarkdown,
            code,
            codeLanguage,
            compilationErrors: sections.compilationErrors,
            analysis: sections.analysis,
            testcaseDetails,
            referenceSolution,
        }),
    }
}
