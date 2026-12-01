import type { CompilationErrors } from '@/lib/jutge_api_client'
import type { SubmissionAnalysisRow, SubmissionTestcaseAnalysisData } from '@/lib/data/submissions'
import { parseProblemKey } from '@/lib/problems'

import { formatSupervisionSubmissionAnalysisMarkdown } from '@/lib/supervisionJutgeAi/jutgeAiAnalysisText'
import {
    formatSupervisionJutgeAiCompilationErrorsMarkdown,
    formatSupervisionJutgeAiReferenceSolutionMarkdown,
    formatSupervisionJutgeAiSubmissionMetadataMarkdown,
    type SupervisionJutgeAiReferenceSolution,
    type SupervisionJutgeAiSubmissionMetadata,
} from '@/lib/supervisionJutgeAi/jutgeAiPromptExtras'

const PROMPT_PREFIX = `

You are assisting a programming instructor reviewing a student's submission. Explain why the program fails for the given problem. Your audience is the instructor, so be concise, precise and technical.

The input has several parts, each under its own top-level heading below:

- **Submission metadata**: overall verdict, compiler, submission time, and related limits or notes.
- **Problem statement**: the problem the student had to solve.
- **Proposed solution**: the student's code.
- **Compilation errors** (when present): compiler or linker output.
- **Analysis**: results of running the code on test cases (failing cases, verdicts, outputs, etc.).
- **Reference solution** (when present): the official correct solution for instructor context only.

Any headings inside those parts belong to that part, not to this prompt.

Work out the root cause of each failure by reading the code against the problem statement, and use the analysis as evidence. When a reference solution is provided, use it to validate your reasoning about the expected approach, but do not treat differences from it as errors unless they explain the failing tests. Do not just restate the test results. If several failures share a cause, say so. If the evidence is not enough to be sure, give the most likely hypotheses, ordered by plausibility, and say what extra test would tell them apart.

# Output format

Write the answer in Markdown with exactly these sections, in this order:

## Errors
The defects that cause wrong answers, runtime errors or time-limit failures. For each one, say what is wrong, where (quote the relevant line or fragment in a code block), why it breaks the program, and, when useful, a minimal input that triggers it.

## Strong points
What the student did right (sound idea, correct partial logic, good structure, correct handling of some cases).

## Weak points
Weaknesses that don't necessarily cause the failure, such as misleading naming, unnecessary complexity, fragile assumptions, bad practices, or inefficiency.

## Suggested improvements
Conceptual or methodological advice for the student (what to review, what edge cases to consider, how to test or reason about this kind of problem).

## Summary
Two or three sentences with the main reason the submission fails and the most important lesson for the student.

# Rules

- Be concise: use short bullet points, one or two sentences each, and no filler or repeated information.
- Never write or suggest code for a correct or fixed solution, not even partial fixes, patches or pseudocode. Code blocks are only for quoting the student's code or showing small counterexample inputs.
- Do not quote or reproduce the reference solution in your answer.
- Describe problems and what to reconsider, not how to rewrite the code.
- Don't invent problems. If a section has nothing relevant, write "None."
- Base every claim on the code, the problem statement, the analysis, compilation errors, or the reference solution.

# Submission metadata

`

function problemLanguageInstruction(problem_id: string): string {
    const parsed = parseProblemKey(problem_id)
    if (parsed.kind === 'problem_id') {
        return `The problem id is \`${parsed.problem_id}\` (language code \`${parsed.language_id}\`). Write your entire response in that language (including sections headers). In this conversation, always reply in the same language as that problem variant.`
    }
    return `The problem id is \`${problem_id}\`. Infer the statement language from the problem statement above. Write your entire response in that language. In this conversation, always reply in the same language as the problem statement.`
}

export function buildSupervisionJutgeAiSubmissionPrompt({
    problem_id,
    metadata,
    problemStatementMarkdown,
    code,
    codeLanguage,
    compilationErrors,
    analysis,
    testcaseDetails,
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
    referenceSolution: SupervisionJutgeAiReferenceSolution | null
}): string {
    const metadataText = formatSupervisionJutgeAiSubmissionMetadataMarkdown(metadata)
    const statement = problemStatementMarkdown.trim() || '(No problem statement available.)'
    const lang = codeLanguage.trim() || 'text'
    const solution = code.trim() || '(No source code available.)'
    const compilationErrorsText = formatSupervisionJutgeAiCompilationErrorsMarkdown(compilationErrors)
    const analysisText = formatSupervisionSubmissionAnalysisMarkdown(analysis, testcaseDetails)
    const referenceSolutionText = formatSupervisionJutgeAiReferenceSolutionMarkdown(referenceSolution)

    const sections = [
        `${PROMPT_PREFIX}${metadataText}

# Problem statement

${statement}

# Proposed solution

\`\`\`${lang}
${solution}
\`\`\``,
    ]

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
