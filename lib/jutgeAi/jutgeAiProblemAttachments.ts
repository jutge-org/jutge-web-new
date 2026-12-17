import { tryGetCurrentUser } from '@/lib/data/auth'
import {
    canAccessInstructorSharedResources,
    instructorCanAccessProblemSolutions,
    type InstructorProblemResourceAccess,
} from '@/lib/data/instructorSharedResources'
import { fetchProblemSolutionContent, fetchProblemSolutionProglangs } from '@/lib/data/problemSolutions'
import { fetchProblemSearchShortMarkdownStatement } from '@/lib/data/problemsActions'
import { fetchInstructorOwnProblems } from '@/lib/instructor/client'
import type { AbstractProblem } from '@/lib/jutge_api_client'
import jutge from '@/lib/jutge'
import { problemSupportsSolutionsAndTestcases } from '@/lib/problems'
import { getPreferredProblemVariant } from '@/lib/problemVariants'
import { pickPreferredProblemSolutionProglang } from '@/lib/supervisionJutgeAi/jutgeAiOfficialSolution'

/** Select value when no official solution is attached. */
export const JUTGE_AI_ATTACH_NO_SOLUTION = '__none__'

export type JutgeAiProblemAttachSelection = {
    id: string
    problem_nm: string
    problem_id: string
    title: string
    shared_solutions: number
    includeStatement: boolean
    solutionProglang: string | null
}

export function jutgeAiProblemAttachChipName(selection: JutgeAiProblemAttachSelection): string {
    const parts: string[] = [selection.problem_nm]
    if (selection.includeStatement) {
        parts.push('statement')
    }
    if (selection.solutionProglang) {
        parts.push(`solution (${selection.solutionProglang})`)
    }
    return parts.join(' · ')
}

export function orderSolutionProglangsForAttach(proglangs: readonly string[]): string[] {
    const preferred = pickPreferredProblemSolutionProglang(proglangs)
    const rest = proglangs
        .filter((entry) => entry !== preferred)
        .sort((a, b) => a.localeCompare(b))
    return preferred ? [preferred, ...rest] : [...proglangs].sort((a, b) => a.localeCompare(b))
}

export async function fetchJutgeAiAttachSolutionProglangs(
    problem_id: string,
    access: InstructorProblemResourceAccess,
    shared_solutions: number,
): Promise<string[]> {
    if (!(await canAccessInstructorSharedResources())) {
        return []
    }
    if (!instructorCanAccessProblemSolutions(access, shared_solutions)) {
        return []
    }
    const result = await fetchProblemSolutionProglangs(jutge, problem_id, access, shared_solutions)
    if (result.status !== 'ok') {
        return []
    }
    return orderSolutionProglangsForAttach(result.data)
}

export function canAttachProblemSolution(
    abstract: AbstractProblem,
    access: InstructorProblemResourceAccess,
): boolean {
    return instructorCanAccessProblemSolutions(access, abstract.shared_solutions)
}

export function abstractProblemLanguageVariants(
    abstract: AbstractProblem,
): { problem_id: string; language_id: string; title: string }[] {
    return Object.values(abstract.problems)
        .map((variant) => ({
            problem_id: variant.problem_id,
            language_id: variant.language_id,
            title: variant.title.trim() || abstract.problem_nm,
        }))
        .sort((a, b) => a.language_id.localeCompare(b.language_id))
}

export function abstractProblemCatalogRows(
    catalog: Record<string, AbstractProblem>,
    preferredLanguageId: string | null,
): { problem_nm: string; problem_id: string; title: string; abstract: AbstractProblem }[] {
    const rows = Object.values(catalog)
        .filter((abstract) => problemSupportsSolutionsAndTestcases(abstract.driver_id))
        .map((abstract) => {
            const variant = getPreferredProblemVariant(abstract, preferredLanguageId)
            const problem_id = variant?.problem_id ?? `${abstract.problem_nm}_en`
            const title = variant?.title?.trim() || abstract.problem_nm
            return { problem_nm: abstract.problem_nm, problem_id, title, abstract }
        })
    rows.sort((a, b) => a.problem_nm.localeCompare(b.problem_nm))
    return rows
}

async function loadAccessByProblem(problem_nms: string[]): Promise<Map<string, InstructorProblemResourceAccess>> {
    const user = await tryGetCurrentUser()
    const isAdministrator = Boolean(user?.administrator)
    let ownProblems = new Set<string>()
    if (user?.instructor) {
        try {
            ownProblems = new Set(await fetchInstructorOwnProblems())
        } catch {
            ownProblems = new Set()
        }
    }

    const accessByProblem = new Map<string, InstructorProblemResourceAccess>()
    for (const problem_nm of problem_nms) {
        accessByProblem.set(problem_nm, {
            isAdministrator,
            isInstructorOwner: ownProblems.has(problem_nm),
        })
    }
    return accessByProblem
}

export async function buildJutgeAiProblemAttachmentsPrompt(
    selections: readonly JutgeAiProblemAttachSelection[],
): Promise<string> {
    if (selections.length === 0) {
        return ''
    }

    const problem_nms = [...new Set(selections.map((entry) => entry.problem_nm))]
    const [sharedResources, accessByProblem] = await Promise.all([
        canAccessInstructorSharedResources(),
        loadAccessByProblem(problem_nms),
    ])

    const blocks: string[] = []

    for (const selection of selections) {
        const heading = `# Attached problem ${selection.problem_nm}${selection.title !== selection.problem_nm ? ` — ${selection.title}` : ''}`
        const sections: string[] = [heading]

        if (selection.includeStatement) {
            let statement = ''
            try {
                statement = (await fetchProblemSearchShortMarkdownStatement(selection.problem_id)).trim()
            } catch {
                statement = ''
            }
            sections.push(
                `## Statement (${selection.problem_id})\n\n${statement || '(Statement unavailable.)'}`,
            )
        }

        const solutionProglang = selection.solutionProglang?.trim()
        if (solutionProglang) {
            const access = accessByProblem.get(selection.problem_nm)
            if (!sharedResources || !access || !instructorCanAccessProblemSolutions(access, selection.shared_solutions)) {
                sections.push('## Official solution\n\n(Solution unavailable or not shared.)')
            } else {
                const contentResult = await fetchProblemSolutionContent(
                    jutge,
                    selection.problem_id,
                    selection.problem_nm,
                    solutionProglang,
                    access,
                    selection.shared_solutions,
                )

                if (contentResult.status !== 'ok' || !contentResult.data.code.trim()) {
                    sections.push('## Official solution\n\n(Solution unavailable or not shared.)')
                } else {
                    const lang = contentResult.data.codeExtension?.trim() || 'text'
                    sections.push(
                        `## Official solution (${solutionProglang})\n\n\`\`\`${lang}\n${contentResult.data.code.trim()}\n\`\`\``,
                    )
                }
            }
        }

        blocks.push(sections.join('\n\n'))
    }

    return blocks.join('\n\n---\n\n')
}