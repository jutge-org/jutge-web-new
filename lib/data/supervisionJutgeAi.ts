import { fetchShortMarkdownStatement } from '@/lib/instructor/client'
import {
    fetchSupervisionSubmissionDetailCore,
    fetchSupervisionSubmissionSections,
    fetchSupervisionSubmissionSource,
    fetchSupervisionSubmissionTestcaseAnalysis,
} from '@/lib/data/supervisionSubmissions'
import type { SubmissionTestcaseAnalysisData } from '@/lib/data/submissions'
import { analysisRowsNeedingDetails } from '@/lib/supervisionJutgeAi/jutgeAiAnalysisText'
import { buildSupervisionJutgeAiSubmissionPrompt } from '@/lib/supervisionJutgeAi/jutgeAiSubmissionPrompt'
import type { SupervisionContext } from '@/lib/supervision'

export const SUPERVISION_JUTGE_AI_MODEL = 'deepseek/deepseek-v4.1-flash-1017'

export type SupervisionJutgeAiPromptLoad =
    | { status: 'ready'; prompt: string }
    | { status: 'not_found' }
    | { status: 'pending' }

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

    const [sections, source, problemStatementMarkdown] = await Promise.all([
        fetchSupervisionSubmissionSections(ctx, submission, tables),
        fetchSupervisionSubmissionSource(ctx, submission, tables),
        fetchShortMarkdownStatement(submission.problem_id).catch(() => ''),
    ])

    const code = source?.code ?? ''
    const codeLanguage =
        source?.codeExtension?.trim() ||
        tables.compilers[submission.compiler_id]?.extension?.trim() ||
        'text'

    const detailTestcases = analysisRowsNeedingDetails(sections.analysis)
    const detailEntries = await Promise.all(
        detailTestcases.map(async (testcase) => {
            const detail = await fetchSupervisionSubmissionTestcaseAnalysis(ctx, key, submission_id, testcase)
            return detail ? ([testcase, detail] as const) : null
        }),
    )
    const testcaseDetails = new Map<string, SubmissionTestcaseAnalysisData>(
        detailEntries.filter((entry): entry is readonly [string, SubmissionTestcaseAnalysisData] => entry !== null),
    )

    return {
        status: 'ready',
        prompt: buildSupervisionJutgeAiSubmissionPrompt({
            problem_id: submission.problem_id,
            problemStatementMarkdown,
            code,
            codeLanguage,
            analysis: sections.analysis,
            testcaseDetails,
        }),
    }
}