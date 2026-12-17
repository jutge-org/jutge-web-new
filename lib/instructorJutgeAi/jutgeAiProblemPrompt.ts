import type { DecodedTestcase } from '@/lib/data/problemDetail'
import { formatJutgeAiPublicTestcasesMarkdown } from '@/lib/supervisionJutgeAi/jutgeAiPromptExtras'

export type InstructorProblemJutgeAiStatementVariant = {
    problem_id: string
    language_id: string
    title: string
    shortMarkdown: string
}

export type InstructorProblemJutgeAiOfficialSolution = {
    proglang: string
    code: string
    codeLanguage: string
}

const PROMPT_PREFIX = `

You are assisting a Jutge.org problem setter who is reviewing their own problem before publication or after an update. Your audience is technical: be concise, precise, and actionable.

The input has several parts, each under its own top-level heading below:

- **Problem metadata**: identifiers, driver, compilers, sharing flags, and deprecation.
- **Problem statements**: the short statement in every published language variant.
- **Official solutions** (when present): reference implementations in each available programming language.
- **Sample and public test cases** (when present): official inputs and expected outputs shown to students.

Any headings inside those parts belong to that part, not to this prompt.

Review the problem as a whole. Consider at least:

1. **Statement originality** — Does the statement read like a standard textbook or contest trope, or does it show a distinctive setting? Flag only if something seems copied, oddly generic, or mismatched with Jutge style (do not speculate about plagiarism without evidence in the text).
2. **Cross-language conformance** — Do all language variants describe the same task, limits, and I/O format? List concrete mismatches (missing constraint, different wording that changes meaning, wrong units).
3. **Statement ambiguities** — Wording that could yield multiple valid interpretations or confuse students about edge cases, ordering, or formatting.
4. **Official solutions** — Correctness relative to the statement, consistency of algorithms across languages, robustness on edge cases implied by the statement, and style appropriate for a reference solution.
5. **Public samples** — Whether sample/public tests are sufficient, representative, and well chosen to illustrate the task without giving away the full solution; note misleading or trivial samples.
6. **Foreseeable student mistakes** — Typical wrong approaches, misread I/O, off-by-one or edge-case bugs, and misconceptions the statement or samples might encourage.

If a topic has no issues, say so in one short sentence for that section. Do not invent problems.

# Output format

Write the answer in Markdown with exactly these sections, in this order:

## Statement originality
Brief assessment for the setter.

## Cross-language conformance
Per-language notes only where needed; otherwise state that variants align.

## Statement ambiguities
Bulleted ambiguities or "None identified."

## Official solutions
Per-language notes on correctness and consistency, or "Look correct and consistent." if appropriate.

## Sample and public tests
Fitness of the provided tests; note if a sample session replaces static samples.

## Foreseeable student mistakes
Likely wrong algorithms, misinterpretations of the statement, formatting or precision traps, and edge cases students often miss. Short bullets; if nothing stands out, say so briefly.

## Recommended changes
Concrete edits (statement wording, tests, solutions, limits) prioritized for the setter.

## Summary
Two or three sentences with the highest-priority takeaway.

# Rules

- Be succinct: short bullets, no filler.
- Do not paste full rewritten statements or entire corrected solutions. Code blocks only for small illustrative fragments.
- Base claims on the provided statements, solutions, and test cases only.
- Write your entire response in English (including section headers).

# Remarks

- It is usual in Jutge.org to expect reading data until EOF, do not mention this in the response.

# Problem metadata

`

function formatProblemMetadataMarkdown(metadata: {
    problem_nm: string
    driver_id: string | null
    type: string | null
    compilers: string | null
    official: number | null
    deprecation: string | null
    shared_solutions: number
    shared_testcases: number
    languageVariantIds: string[]
}): string {
    const lines = [
        `- Problem name: \`${metadata.problem_nm}\``,
        `- Driver: ${metadata.driver_id?.trim() || '(unknown)'}`,
        `- Type: ${metadata.type?.trim() || '(none)'}`,
        `- Allowed compilers (problem field): ${metadata.compilers?.trim() || '(default)'}`,
        `- Official flag: ${metadata.official ?? '(unknown)'}`,
        `- Language variants: ${metadata.languageVariantIds.map((id) => `\`${id}\``).join(', ') || '(none)'}`,
        `- Solutions shared with instructors: ${metadata.shared_solutions ? 'yes' : 'no'}`,
        `- Testcases shared with instructors: ${metadata.shared_testcases ? 'yes' : 'no'}`,
    ]

    if (metadata.deprecation?.trim()) {
        lines.push(`- Deprecation: ${metadata.deprecation.trim()}`)
    }

    return lines.join('\n')
}

function formatStatementsMarkdown(variants: readonly InstructorProblemJutgeAiStatementVariant[]): string {
    if (variants.length === 0) {
        return '(No statements available.)'
    }

    return variants
        .map((variant) => {
            const title = variant.title.trim()
            const heading = title
                ? `## ${title} (\`${variant.problem_id}\`, language \`${variant.language_id}\`)`
                : `## \`${variant.problem_id}\` (language \`${variant.language_id}\`)`
            const body = variant.shortMarkdown.trim() || '(Empty short statement.)'
            return `${heading}\n\n${body}`
        })
        .join('\n\n')
}

function formatOfficialSolutionsMarkdown(
    solutions: readonly InstructorProblemJutgeAiOfficialSolution[],
    solutionsAccessible: boolean,
): string {
    if (solutions.length > 0) {
        return solutions
            .map((solution) => {
                const lang = solution.codeLanguage.trim() || 'text'
                const code = solution.code.trim() || '(empty file)'
                return `### Official solution — \`${solution.proglang}\`

\`\`\`${lang}
${code}
\`\`\``
            })
            .join('\n\n')
    }

    if (!solutionsAccessible) {
        return 'Official solutions are not available (not the owner and not shared with instructors).'
    }

    return '(No official solutions could be loaded.)'
}

export function buildInstructorProblemJutgeAiPrompt({
    metadata,
    statements,
    officialSolutions,
    solutionsAccessible,
    publicTestcases,
    sampleSession,
}: {
    metadata: {
        problem_nm: string
        driver_id: string | null
        type: string | null
        compilers: string | null
        official: number | null
        deprecation: string | null
        shared_solutions: number
        shared_testcases: number
        languageVariantIds: string[]
    }
    statements: readonly InstructorProblemJutgeAiStatementVariant[]
    officialSolutions: readonly InstructorProblemJutgeAiOfficialSolution[]
    solutionsAccessible: boolean
    publicTestcases: readonly DecodedTestcase[]
    sampleSession: string | null
}): string {
    const metadataText = formatProblemMetadataMarkdown(metadata)
    const statementsText = formatStatementsMarkdown(statements)
    const solutionsText = formatOfficialSolutionsMarkdown(officialSolutions, solutionsAccessible)
    const publicTestcasesText = formatJutgeAiPublicTestcasesMarkdown(publicTestcases)

    const sections = [
        `${PROMPT_PREFIX}${metadataText}

# Problem statements

${statementsText}

# Official solutions

${solutionsText}`,
    ]

    if (sampleSession?.trim()) {
        sections.push(`# Sample session

This problem uses a sample session instead of static sample/public test cases on the statement.

\`\`\`
${sampleSession.trim()}
\`\`\``)
    } else if (publicTestcasesText) {
        sections.push(`# Sample and public test cases

${publicTestcasesText}`)
    } else {
        sections.push(`# Sample and public test cases

(No sample or public test cases are attached to this prompt.)`)
    }

    return sections.join('\n\n')
}
