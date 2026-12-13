import { highlightMarkdownCode } from '@/lib/highlightCode'
import type { FillInSegment } from '@/lib/quizModel'

const BLANK_MARKER = /__JUTGE_BLANK_(\d+)__/g

function blankMarker(index: number): string {
    return `__JUTGE_BLANK_${index}__`
}

export function buildFillInHighlightSource(segments: FillInSegment[]): { source: string; blankIds: string[] } {
    const blankIds: string[] = []
    let source = ''

    for (const segment of segments) {
        if (segment.kind === 'text') {
            source += segment.value
            continue
        }
        source += blankMarker(blankIds.length)
        blankIds.push(segment.id)
    }

    return { source, blankIds }
}

export type FillInHighlightedPart = { kind: 'html'; value: string } | { kind: 'blank'; index: number }

export function splitHighlightedFillInCode(html: string): FillInHighlightedPart[] {
    const parts: FillInHighlightedPart[] = []
    let lastIndex = 0

    for (const match of html.matchAll(BLANK_MARKER)) {
        const index = Number(match[1])
        const start = match.index ?? 0
        if (start > lastIndex) {
            parts.push({ kind: 'html', value: html.slice(lastIndex, start) })
        }
        parts.push({ kind: 'blank', index })
        lastIndex = start + match[0].length
    }

    if (lastIndex < html.length) {
        parts.push({ kind: 'html', value: html.slice(lastIndex) })
    }

    return parts
}

export function highlightFillInCodeSegments(
    segments: FillInSegment[],
    language: string,
): { parts: FillInHighlightedPart[]; blankIds: string[] } | null {
    const { source, blankIds } = buildFillInHighlightSource(segments)

    const html = highlightMarkdownCode(source, language)
    if (blankIds.length === 0) {
        return { parts: [{ kind: 'html', value: html }], blankIds }
    }

    const parts = splitHighlightedFillInCode(html)
    if (!parts.some((part) => part.kind === 'blank')) {
        return null
    }

    return { parts, blankIds }
}