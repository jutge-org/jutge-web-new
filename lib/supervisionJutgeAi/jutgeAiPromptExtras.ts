import type { DecodedTestcase } from '@/lib/data/problemDetail'
import type { CompilationErrors, Compiler } from '@/lib/jutge_api_client'

export type SupervisionJutgeAiSubmissionMetadata = {
    submission_id: string
    problem_id: string
    verdict: string
    verdictFullName: string
    verdictInfo: string | null
    verdictPublics: string | null
    okPublicsButWrong: number
    compiler_id: string
    compilerFullName: string
    compilerLanguage: string | null
    compilerVersion: string | null
    compilerWarning: string | null
    compilerDescription: string | null
    time_in: string
    annotation: string | null
    allowedProblemCompilers: string | null
}

export type SupervisionJutgeAiReferenceSolution = {
    proglang: string
    code: string
    codeLanguage: string
}

const COMPILATION_ERROR_LABELS: { key: keyof CompilationErrors; title: string }[] = [
    { key: 'compilation1', title: 'Compilation' },
    { key: 'compilation2', title: 'Secondary compilation' },
    { key: 'linkage', title: 'Linkage' },
    { key: 'interface', title: 'Interface' },
]

export function buildSupervisionJutgeAiSubmissionMetadata(
    submission: {
        submission_id: string
        problem_id: string
        compiler_id: string
        annotation: string | null
        veredict_info: string | null
        veredict_publics: string | null
        ok_publics_but_wrong: number
    },
    verdict: string,
    verdictFullName: string,
    time_in: string,
    compilerMeta: Compiler | undefined,
    allowedProblemCompilers: string | null,
): SupervisionJutgeAiSubmissionMetadata {
    return {
        submission_id: submission.submission_id,
        problem_id: submission.problem_id,
        verdict,
        verdictFullName,
        verdictInfo: submission.veredict_info,
        verdictPublics: submission.veredict_publics,
        okPublicsButWrong: submission.ok_publics_but_wrong,
        compiler_id: submission.compiler_id,
        compilerFullName: compilerMeta?.name ?? submission.compiler_id,
        compilerLanguage: compilerMeta?.language ?? null,
        compilerVersion: compilerMeta?.version ?? null,
        compilerWarning: compilerMeta?.warning ?? null,
        compilerDescription: compilerMeta?.description ?? null,
        time_in,
        annotation: submission.annotation,
        allowedProblemCompilers,
    }
}

export function formatSupervisionJutgeAiSubmissionMetadataMarkdown(
    metadata: SupervisionJutgeAiSubmissionMetadata,
): string {
    const lines = [
        `- Submission id: \`${metadata.submission_id}\``,
        `- Problem id: \`${metadata.problem_id}\``,
        `- Verdict: ${metadata.verdictFullName} (\`${metadata.verdict}\`)`,
    ]

    if (metadata.verdictInfo?.trim()) {
        lines.push(`- Verdict detail: ${metadata.verdictInfo.trim()}`)
    }

    if (metadata.verdictPublics?.trim()) {
        lines.push(`- Public testcases verdict: ${metadata.verdictPublics.trim()}`)
    }

    if (metadata.okPublicsButWrong !== 0) {
        lines.push(`- Public tests passed with wrong output flag: ${metadata.okPublicsButWrong}`)
    }

    lines.push(`- Compiler: ${metadata.compilerFullName} (\`${metadata.compiler_id}\`)`)

    if (metadata.compilerLanguage?.trim()) {
        lines.push(`- Compiler language (proglang): ${metadata.compilerLanguage.trim()}`)
    }

    if (metadata.compilerVersion?.trim()) {
        lines.push(`- Compiler version: ${metadata.compilerVersion.trim()}`)
    }

    if (metadata.compilerDescription?.trim()) {
        lines.push(`- Compiler notes: ${metadata.compilerDescription.trim()}`)
    }

    if (metadata.compilerWarning?.trim()) {
        lines.push(`- Compiler limits / warnings: ${metadata.compilerWarning.trim()}`)
    }

    if (metadata.allowedProblemCompilers?.trim()) {
        lines.push(`- Allowed compilers for this problem: ${metadata.allowedProblemCompilers.trim()}`)
    }

    lines.push(`- Submitted at: ${metadata.time_in}`)

    if (metadata.annotation?.trim()) {
        lines.push(`- Annotation: ${metadata.annotation.trim()}`)
    }

    return lines.map((line) => `${line}`).join('\n')
}

export function formatSupervisionJutgeAiCompilationErrorsMarkdown(
    errors: CompilationErrors | null | undefined,
): string | null {
    if (!errors) {
        return null
    }

    const blocks: string[] = []
    for (const { key, title } of COMPILATION_ERROR_LABELS) {
        const text = errors[key]?.trim()
        if (!text) {
            continue
        }
        blocks.push(`### ${title}\n\n\`\`\`\n${text}\n\`\`\``)
    }

    if (blocks.length === 0) {
        return null
    }

    return blocks.join('\n\n')
}

export function formatJutgeAiPublicTestcasesMarkdown(
    testcases: readonly DecodedTestcase[],
): string | null {
    if (testcases.length === 0) {
        return null
    }

    const blocks = testcases.map((testcase) => {
        const inputBlock = [
            '#### Input',
            '```',
            testcase.input.trimEnd() || '(empty)',
            '```',
        ].join('\n')

        if (testcase.outputImageSrc) {
            return `### ${testcase.name}\n\n${inputBlock}\n\n#### Expected output\n(image output)`
        }

        const outputBlock = [
            '#### Expected output',
            '```',
            testcase.output.trimEnd() || '(empty)',
            '```',
        ].join('\n')

        return `### ${testcase.name}\n\n${inputBlock}\n\n${outputBlock}`
    })

    return blocks.join('\n\n')
}

export function formatSupervisionJutgeAiReferenceSolutionMarkdown(
    reference: SupervisionJutgeAiReferenceSolution | null | undefined,
): string | null {
    if (!reference?.code.trim()) {
        return null
    }

    const lang = reference.codeLanguage.trim() || 'text'
    return `Official reference solution (\`${reference.proglang}\`):

\`\`\`${lang}
${reference.code.trim()}
\`\`\``
}