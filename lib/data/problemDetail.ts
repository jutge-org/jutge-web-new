import { getCurrentClient, getPreferredLanguageId, getProblemsApiClient, tryGetCurrentUser } from '@/lib/data/auth'
import { isGraphicProblem, isQuizProblem, parseProblemKey, splitProblemId } from '@/lib/problems'
import { resolveProblemIdFromAbstract } from '@/lib/problemVariants'
import {
    type JutgeApiClient,
    type AbstractProblem,
    type AbstractStatus,
    type Compiler,
    type Language,
    type Problem,
    type ProblemSuppl,
    type Testcase,
} from '@/lib/jutge_api_client'

import { fetchLanguages } from './problems'
import { fetchCompilers } from './tables'

export type DecodedTestcase = {
    name: string
    input: string
    output: string
    outputImageSrc?: string
}

/** Strip input-file extension for UI labels; API keys and URLs keep the full name. */
export function formatTestcaseDisplayName(name: string): string {
    return name.endsWith('.inp') ? name.slice(0, -4) : name
}

export type LanguageVariant = {
    problem_id: string
    language_id: string
    title: string
}

export type ProblemDetailData = {
    problem: Problem
    shortHtmlStatement: string
    templates: string[]
    /** When set, replaces public test cases on the problem statement. */
    sampleSession: string | null
    publicTestcases: DecodedTestcase[]
    languageVariants: LanguageVariant[]
    officialSolutions: string[]
    brokenOfficialSolutions: string[]
    userSolutions: string[]
    languages: Record<string, Language>
    compilers: Compiler[]
}

export type ProblemDetailAssets = Pick<
    ProblemDetailData,
    'shortHtmlStatement' | 'templates' | 'sampleSession' | 'publicTestcases' | 'languages'
>

export type ProblemDetailEnrichment = Pick<
    ProblemDetailData,
    'compilers' | 'officialSolutions' | 'brokenOfficialSolutions' | 'userSolutions'
>

export type FetchProblemDetailOptions = {
    /**
     * When false, skip statement HTML, templates, and testcases.
     * Use on pages that hide those widgets (submission routes).
     */
    includeAssets?: boolean
    /**
     * When false, skip compilers and problemSuppl. The header can render without them.
     */
    includeEnrichment?: boolean
}

export function decodeTestcase(testcase: Testcase, outputAsImage: boolean): DecodedTestcase {
    const decoded: DecodedTestcase = {
        name: testcase.name,
        input: Buffer.from(testcase.input_b64, 'base64').toString('utf-8'),
        output: '',
    }

    if (outputAsImage) {
        decoded.outputImageSrc = `data:image/png;base64,${testcase.correct_b64}`
        return decoded
    }

    decoded.output = Buffer.from(testcase.correct_b64, 'base64').toString('utf-8')
    return decoded
}

export async function fetchAbstractProblem(problem_nm: string): Promise<AbstractProblem | null> {
    try {
        const client = await getProblemsApiClient()
        return await client.problems.getAbstractProblem(problem_nm)
    } catch {
        return null
    }
}

export async function resolveProblemId(key: string): Promise<string | null> {
    const parsed = parseProblemKey(key)

    if (parsed.kind === 'problem_id') {
        return parsed.problem_id
    }

    if (parsed.kind === 'problem_nm') {
        const abstractProblem = await fetchAbstractProblem(parsed.problem_nm)
        if (!abstractProblem) {
            return null
        }

        const preferredLanguageId = await getPreferredLanguageId()
        return resolveProblemIdFromAbstract(abstractProblem, preferredLanguageId)
    }

    return null
}

export async function fetchProblemStatus(client: JutgeApiClient, problem_nm: string): Promise<AbstractStatus | null> {
    try {
        return await client.student.statuses.getForAbstractProblem(problem_nm)
    } catch {
        return null
    }
}

async function fetchSampleSession(client: JutgeApiClient, problemId: string): Promise<string | null> {
    try {
        return await client.problems.getSampleSession(problemId)
    } catch {
        return null
    }
}

export async function fetchInstructorOwnsProblem(problem_nm: string): Promise<boolean> {
    const user = await tryGetCurrentUser()
    if (!user?.instructor) {
        return false
    }

    try {
        const client = await getCurrentClient()
        const ownProblems = await client.instructor.problems.getOwnProblems()
        return ownProblems.includes(problem_nm)
    } catch {
        return false
    }
}

/** Header and nav data only — skips statement, templates, testcases, compilers, and suppl. */
export async function fetchProblemShell(problemId: string): Promise<ProblemDetailData | null> {
    return fetchProblemDetail(problemId, { includeAssets: false, includeEnrichment: false })
}

function emptyEnrichment(): ProblemDetailEnrichment {
    return {
        compilers: [],
        officialSolutions: [],
        brokenOfficialSolutions: [],
        userSolutions: [],
    }
}

function problemNmFromProblemId(problemId: string): string {
    const parsed = parseProblemKey(problemId)
    if (parsed.kind === 'problem_id' || parsed.kind === 'problem_nm') {
        return parsed.problem_nm
    }
    return splitProblemId(problemId).main
}

export function compilersForIds(allCompilers: Compiler[], compilerIds: string[]): Compiler[] {
    const filtered =
        compilerIds.length > 0
            ? allCompilers.filter((compiler) => compilerIds.includes(compiler.compiler_id))
            : allCompilers
    return filtered.sort((a, b) => a.compiler_id.localeCompare(b.compiler_id))
}

function enrichmentFromSuppl(
    problemSuppl: ProblemSuppl,
    compilers: Compiler[],
    allowedCompilerIds: string[],
): ProblemDetailEnrichment {
    return {
        compilers: compilersForIds(compilers, allowedCompilerIds),
        officialSolutions: Object.entries(problemSuppl.official_solution_checks)
            .filter(([, checked]) => checked)
            .map(([proglang]) => proglang)
            .sort(),
        brokenOfficialSolutions: Object.entries(problemSuppl.official_solution_checks)
            .filter(([, checked]) => !checked)
            .map(([proglang]) => proglang)
            .sort(),
        userSolutions: [...problemSuppl.proglangs_with_ac].sort(),
    }
}

export async function fetchProblemEnrichment(problemId: string): Promise<ProblemDetailEnrichment | null> {
    try {
        const client = await getProblemsApiClient()
        const problemNm = problemNmFromProblemId(problemId)
        const [problemSuppl, allCompilers, available] = await Promise.all([
            client.problems.getProblemSuppl(problemId),
            fetchCompilers(),
            client.problems.getAvailableCompilers(problemNm),
        ])
        return enrichmentFromSuppl(problemSuppl, allCompilers, available.compiler_ids)
    } catch {
        return null
    }
}

/** Compilers accepted for new submissions on this problem variant. */
export async function fetchSubmissionCompilers(problemId: string): Promise<Compiler[]> {
    try {
        const client = await getProblemsApiClient()
        const problemNm = problemNmFromProblemId(problemId)
        const [available, allCompilers] = await Promise.all([
            client.problems.getAvailableCompilers(problemNm),
            fetchCompilers(),
        ])
        return compilersForIds(allCompilers, available.compiler_ids)
    } catch {
        return []
    }
}

/** Sample and public test cases shown on the problem statement (empty when the problem uses a sample session). */
export async function fetchProblemPublicTestcases(problemId: string): Promise<DecodedTestcase[]> {
    try {
        const client = await getProblemsApiClient()
        const sampleSession = await fetchSampleSession(client, problemId)
        if (sampleSession !== null) {
            return []
        }

        const [problem, sampleTestcases, publicTestcases] = await Promise.all([
            client.problems.getProblem(problemId),
            client.problems.getSampleTestcases(problemId),
            client.problems.getPublicTestcases(problemId),
        ])

        const outputAsImage = isGraphicProblem(problem.abstract_problem.driver_id)
        return [...sampleTestcases, ...publicTestcases].map((testcase) => decodeTestcase(testcase, outputAsImage))
    } catch {
        return []
    }
}

/** Statement, templates, testcases, and language table — loaded after the shell on detail pages. */
export async function fetchProblemAssets(
    problemId: string,
    driverId: string | null,
): Promise<ProblemDetailAssets | null> {
    try {
        const client = await getProblemsApiClient()

        if (isQuizProblem(driverId)) {
            const [shortHtmlStatement, languages] = await Promise.all([
                client.problems.getShortHtmlStatement(problemId),
                fetchLanguages(),
            ])

            return {
                shortHtmlStatement,
                templates: [],
                sampleSession: null,
                publicTestcases: [],
                languages,
            }
        }

        const sampleSession = await fetchSampleSession(client, problemId)

        if (sampleSession !== null) {
            const [shortHtmlStatement, templates, languages] = await Promise.all([
                client.problems.getShortHtmlStatement(problemId),
                client.problems.getTemplates(problemId),
                fetchLanguages(),
            ])

            return {
                shortHtmlStatement,
                templates,
                sampleSession,
                publicTestcases: [],
                languages,
            }
        }

        const [shortHtmlStatement, templates, sampleTestcases, publicTestcases, languages] = await Promise.all([
            client.problems.getShortHtmlStatement(problemId),
            client.problems.getTemplates(problemId),
            client.problems.getSampleTestcases(problemId),
            client.problems.getPublicTestcases(problemId),
            fetchLanguages(),
        ])

        return {
            shortHtmlStatement,
            templates,
            sampleSession: null,
            publicTestcases: [...sampleTestcases, ...publicTestcases].map((testcase) =>
                decodeTestcase(testcase, isGraphicProblem(driverId)),
            ),
            languages,
        }
    } catch {
        return null
    }
}

export async function fetchProblemDetail(
    problemId: string,
    options?: FetchProblemDetailOptions,
): Promise<ProblemDetailData | null> {
    const includeAssets = options?.includeAssets ?? true
    const includeEnrichment = options?.includeEnrichment ?? true

    try {
        const client = await getProblemsApiClient()
        const parsed = parseProblemKey(problemId)
        const problemNm = parsed.kind !== 'invalid' ? parsed.problem_nm : splitProblemId(problemId).main

        const sampleSessionPromise = includeAssets
            ? fetchSampleSession(client, problemId)
            : Promise.resolve(null as string | null)

        const [
            problem,
            shortHtmlStatement,
            templates,
            sampleSession,
            sampleTestcases,
            publicTestcases,
            problemSuppl,
            abstractProblem,
            languages,
            allCompilers,
            availableCompilerIds,
        ] = await Promise.all([
            client.problems.getProblem(problemId),
            includeAssets ? client.problems.getShortHtmlStatement(problemId) : Promise.resolve(''),
            includeAssets ? client.problems.getTemplates(problemId) : Promise.resolve([] as string[]),
            sampleSessionPromise,
            includeAssets
                ? sampleSessionPromise.then((session) =>
                      session !== null ? ([] as Testcase[]) : client.problems.getSampleTestcases(problemId),
                  )
                : Promise.resolve([] as Testcase[]),
            includeAssets
                ? sampleSessionPromise.then((session) =>
                      session !== null ? ([] as Testcase[]) : client.problems.getPublicTestcases(problemId),
                  )
                : Promise.resolve([] as Testcase[]),
            includeEnrichment ? client.problems.getProblemSuppl(problemId) : Promise.resolve(null),
            fetchAbstractProblem(problemNm),
            includeAssets ? fetchLanguages() : Promise.resolve({} as Record<string, Language>),
            includeEnrichment ? fetchCompilers() : Promise.resolve([] as Compiler[]),
            includeEnrichment
                ? client.problems.getAvailableCompilers(problemNm).then((result) => result.compiler_ids)
                : Promise.resolve([] as string[]),
        ])

        if (!abstractProblem) {
            return null
        }

        const languageVariants = Object.values(abstractProblem.problems)
            .map((variant) => ({
                problem_id: variant.problem_id,
                language_id: variant.language_id,
                title: variant.title,
            }))
            .sort((a, b) => a.language_id.localeCompare(b.language_id))

        const enrichment =
            includeEnrichment && problemSuppl
                ? enrichmentFromSuppl(problemSuppl, allCompilers, availableCompilerIds)
                : emptyEnrichment()

        return {
            problem,
            shortHtmlStatement,
            templates,
            sampleSession: includeAssets ? sampleSession : null,
            publicTestcases: [...sampleTestcases, ...publicTestcases].map((testcase) =>
                decodeTestcase(testcase, isGraphicProblem(problem.abstract_problem.driver_id)),
            ),
            languageVariants,
            languages,
            ...enrichment,
        }
    } catch {
        return null
    }
}
