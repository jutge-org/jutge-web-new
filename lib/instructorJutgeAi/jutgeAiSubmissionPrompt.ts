import type { CompilationErrors } from '@/lib/jutge_api_client'
import type { SubmissionAnalysisRow, SubmissionTestcaseAnalysisData } from '@/lib/data/submissions'
import { parseProblemKey } from '@/lib/problems'

import { formatSupervisionSubmissionAnalysisMarkdown } from '@/lib/supervisionJutgeAi/jutgeAiAnalysisText'
import type { DecodedTestcase } from '@/lib/data/problemDetail'
import {
    formatJutgeAiPublicTestcasesMarkdown,
    formatSupervisionJutgeAiCompilationErrorsMarkdown,
    formatSupervisionJutgeAiReferenceSolutionMarkdown,
    formatSupervisionJutgeAiSubmissionMetadataMarkdown,
    type SupervisionJutgeAiReferenceSolution,
    type SupervisionJutgeAiSubmissionMetadata,
} from '@/lib/supervisionJutgeAi/jutgeAiPromptExtras'

const PROMPT_PREFIX = `

You are assisting a programming instructor who is reviewing their own submission on Jutge.org. Your audience is the instructor: be concise, precise and technical.

If the verdict is AC, explain possible ways to improve the submission. Analyze its readability, correctness, modularity and efficiency. Inspect the usage of comments, speecification, usage of constants and variables, and selection of identifiers.

If the verdict is not AC, explain why this attempt fails or whether the evidence suggests it should be accepted. 

The input has several parts, each under its own top-level heading below:

- **Submission metadata**: overall verdict, compiler, submission time, and related limits or notes.
- **Problem statement**: the problem as shown to students.
- **Public test cases** (when present): official sample and public inputs with their expected outputs.
- **Submitted code**: the instructor's own trial solution for this problem.
- **Compilation errors** (when present): compiler or linker output.
- **Analysis**: results of running the code on test cases (failing cases, verdicts, outputs, etc.).
- **Reference solution** (when present): the official correct solution for this problem.

Any headings inside those parts belong to that part, not to this prompt.

Work out the root cause of each failure by reading the code against the problem statement, and use the analysis as evidence. When a reference solution is provided, compare approaches and use it to sanity-check tests and expectations. Do not just restate the test results. If several failures share a cause, say so. If the evidence is not enough to be sure, give the most likely hypotheses, ordered by plausibility.

# Output format

Write the answer in Markdown with exactly these sections, in this order:

## Diagnosis
The defects or misunderstandings that explain wrong answers, runtime errors, time-limit failures, or a surprising accept. For each one, say what is wrong, where (quote the relevant line or fragment in a code block), why it breaks the program, and, when useful, a minimal input that triggers it.

## Reference comparison
When a reference solution is present, how this attempt relates to the official approach (same idea, missing case, different algorithm, likely accepted alternative, etc.). If no reference solution was provided, write "Not available."

## Problem and testcase insights
Whether the failures point to an ambiguous statement, missing or weak test coverage, overly strict limits, or a possible issue in the official solution—not only bugs in the submitted code.

## Recommended next steps
Concrete actions for the instructor (clarify statement, add or fix test cases, adjust compiler limits, revisit the reference solution, try another compiler, etc.).

## Summary
Two or three sentences with the main conclusion and the highest-priority follow-up.

# Rules

- Be concise: use short bullet points, one or two sentences each, and no filler or repeated information.
- Do not paste a full corrected program or a complete official solution. Code blocks are only for quoting the submitted code, small counterexample inputs, or brief fragments illustrating a point.
- Do not reproduce the full reference solution in your answer.
- Do not invent issues. If a section has nothing relevant, write "None."
- Base every claim on the code, the problem statement, the public test cases, the analysis, compilation errors, or the reference solution.

# Submission metadata

`

function problemLanguageInstruction(problem_id: string): string {
    const parsed = parseProblemKey(problem_id)
    if (parsed.kind === 'problem_id') {
        return `The problem id is \`${parsed.problem_id}\` (language code \`${parsed.language_id}\`). Write your entire response in that language (including section headers). In this conversation, always reply in the same language as that problem variant.`
    }
    return `The problem id is \`${problem_id}\`. Infer the statement language from the problem statement above. Write your entire response in that language. In this conversation, always reply in the same language as the problem statement.`
}

export function buildInstructorOwnSubmissionJutgeAiPrompt({
    problem_id,
    metadata,
    problemStatementMarkdown,
    code,
    codeLanguage,
    compilationErrors,
    analysis,
    testcaseDetails,
    publicTestcases,
    referenceSolution,
}: {
    problem_id: string
    metadata: SupervisionJutgeAiSubmissionMetadata
    problemStatementMarkdown: string
    code: string
    codeLanguage: string
    compilationErrors: CompilationErrors | null
    analysis: SubmissionAnalysisRow[]
    testcaseDetails: ReadonlyMap<string, SubmissionTestcaseAnalysisData>
    publicTestcases: readonly DecodedTestcase[]
    referenceSolution: SupervisionJutgeAiReferenceSolution | null
}): string {
    const metadataText = formatSupervisionJutgeAiSubmissionMetadataMarkdown(metadata)
    const statement = problemStatementMarkdown.trim() || '(No problem statement available.)'
    const lang = codeLanguage.trim() || 'text'
    const solution = code.trim() || '(No source code available.)'
    const compilationErrorsText = formatSupervisionJutgeAiCompilationErrorsMarkdown(compilationErrors)
    const analysisText = formatSupervisionSubmissionAnalysisMarkdown(analysis, testcaseDetails)
    const publicTestcasesText = formatJutgeAiPublicTestcasesMarkdown(publicTestcases)
    const referenceSolutionText = formatSupervisionJutgeAiReferenceSolutionMarkdown(referenceSolution)

    const sections = [
        `${PROMPT_PREFIX}${metadataText}

# Problem statement

${statement}`,
    ]

    if (publicTestcasesText) {
        sections.push(`# Public test cases

${publicTestcasesText}`)
    }

    sections.push(`# Submitted code

\`\`\`${lang}
${solution}
\`\`\``)

    if (compilationErrorsText) {
        sections.push(`# Compilation errors

${compilationErrorsText}`)
    }

    sections.push(`# Analysis

${analysisText}`)

    if (referenceSolutionText) {
        sections.push(`# Reference solution

${referenceSolutionText}`)
    }

    sections.push(`# Language

${problemLanguageInstruction(problem_id)}`)

    return sections.join('\n\n')
}