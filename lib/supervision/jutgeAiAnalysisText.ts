import type { SubmissionAnalysisRow, SubmissionTestcaseAnalysisData } from '@/lib/data/submissions'
import { getSubmissionTestcaseType, sortSubmissionAnalysisRows } from '@/lib/submissions'

function isPrivateTestcase(testcase: string): boolean {
    return getSubmissionTestcaseType(testcase) === 'private'
}

function isFailingAnalysisRow(row: SubmissionAnalysisRow): boolean {
    return row.execution !== 'OK' || row.verdict !== 'AC'
}

function formatTestcaseDetailBlock(detail: SubmissionTestcaseAnalysisData): string {
    const lines = [
        '#### Input',
        '```',
        detail.input.trimEnd() || '(empty)',
        '```',
    ]

    if (detail.outputImageSrc || detail.expectedImageSrc) {
        if (detail.outputImageSrc) {
            lines.push('', '#### Output', `(image output, ${detail.verdict})`)
        }
        if (detail.expectedImageSrc) {
            lines.push('', '#### Expected', '(image expected)')
        }
        return lines.join('\n')
    }

    lines.push(
        '',
        '#### Output',
        '```',
        detail.output.trimEnd() || '(empty)',
        '```',
        '',
        '#### Expected',
        '```',
        detail.expected.trimEnd() || '(empty)',
        '```',
    )
    return lines.join('\n')
}

export function formatSupervisionSubmissionAnalysisMarkdown(
    analysis: SubmissionAnalysisRow[],
    testcaseDetails: ReadonlyMap<string, SubmissionTestcaseAnalysisData>,
): string {
    const sorted = sortSubmissionAnalysisRows(analysis)
    if (sorted.length === 0) {
        return 'No test case analysis available.'
    }

    const blocks: string[] = []

    for (const row of sorted) {
        const header = `### ${row.testcase} (${getSubmissionTestcaseType(row.testcase)})`
        const summary = `- Execution: ${row.execution}\n- Verdict: ${row.verdictFullName} (${row.verdict})`
        const detail = testcaseDetails.get(row.testcase)
        const includeIo = detail && isFailingAnalysisRow(row) && !isPrivateTestcase(row.testcase)
        if (includeIo) {
            blocks.push(`${header}\n\n${summary}\n\n${formatTestcaseDetailBlock(detail)}`)
        } else {
            blocks.push(`${header}\n\n${summary}`)
        }
    }

    return blocks.join('\n\n')
}

export function analysisRowsNeedingDetails(analysis: SubmissionAnalysisRow[]): string[] {
    return sortSubmissionAnalysisRows(analysis)
        .filter((row) => isFailingAnalysisRow(row) && !isPrivateTestcase(row.testcase))
        .map((row) => row.testcase)
}