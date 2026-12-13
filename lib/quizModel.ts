import type {
    QuizAnswer,
    QuizAnswersIn,
    QuizAttempt,
    QuizQuestion,
    QuizQuestionBody,
} from '@/lib/jutge_api_client'

export function quizQuestionBody(question: QuizQuestion): QuizQuestionBody {
    return question.q
}

export function quizQuestionKind(body: QuizQuestionBody): string {
    if ('placeholder' in body) {
        return 'OpenQuestion'
    }
    if ('context' in body) {
        return 'FillIn'
    }
    if ('items' in body && 'label' in body) {
        return 'Ordering'
    }
    if ('left' in body && 'right' in body) {
        return 'Matching'
    }
    if ('choices' in body) {
        return body.type === 'MultipleChoice' ? 'MultipleChoice' : 'SingleChoice'
    }
    return 'SingleChoice'
}

export function defaultAnswerForBody(body: QuizQuestionBody): QuizAnswer {
    const kind = quizQuestionKind(body)
    switch (kind) {
        case 'OpenQuestion':
            return { type: 'OpenQuestion', text: '' }
        case 'MultipleChoice':
            return { type: 'MultipleChoice', choice_ids: [] }
        case 'FillIn': {
            const blanks: Record<string, string> = {}
            if ('blanks' in body) {
                for (const blank of body.blanks) {
                    blanks[blank.id] = ''
                }
            }
            return { type: 'FillIn', blanks }
        }
        case 'Ordering':
            return {
                type: 'Ordering',
                item_ids: 'items' in body ? body.items.map((item) => item.id) : [],
            }
        case 'Matching': {
            if (!('left' in body) || !('right' in body)) {
                return { type: 'Matching', pairs: [] }
            }
            const pairs = body.left.map((leftItem, index) => ({
                left_id: leftItem.id,
                right_id: body.right[index]?.id ?? leftItem.id,
            }))
            return { type: 'Matching', pairs }
        }
        default:
            return { type: 'SingleChoice', choice_id: null }
    }
}

export function answerFromDraft(question: QuizQuestion): QuizAnswer {
    if (question.draft) {
        return question.draft
    }
    return defaultAnswerForBody(question.q)
}

export function answersMapFromQuestions(questions: QuizQuestion[]): Record<string, QuizAnswer> {
    return Object.fromEntries(questions.map((question) => [question.id, answerFromDraft(question)]))
}

export function buildQuizAnswersIn(
    attempt: QuizAttempt,
    answers: Record<string, QuizAnswer>,
    annotation: string,
): QuizAnswersIn {
    return {
        problem_id: attempt.problem_id,
        submission_id: attempt.submission_id,
        annotation,
        answers: attempt.questions.map((question) => ({
            id: question.id,
            answer: answers[question.id] ?? answerFromDraft(question),
        })),
    }
}

export function formatQuizScoreLabel(maxScore: number | null): string | null {
    if (maxScore == null) {
        return null
    }
    return maxScore === 1 ? '1 point' : `${maxScore} points`
}

export type QuizEarnedBadge = {
    label: string
    positive: boolean
}

export function formatQuizEarnedBadge(earned: number | null, maxScore: number | null): QuizEarnedBadge | null {
    if (maxScore == null) {
        return null
    }
    const points = earned ?? 0
    const label = points === 1 ? '1 point' : `${points} points`
    return { label, positive: points > 0 }
}

export function quizAttemptScoringTotals(attempt: QuizAttempt): { obtained: number; total: number } | null {
    const totals = attempt.questions.reduce(
        (acc, question) => {
            if (question.max_score != null) {
                acc.total += question.max_score
                acc.obtained += question.earned ?? 0
            }
            return acc
        },
        { obtained: 0, total: 0 },
    )
    if (totals.total <= 0) {
        return null
    }
    return {
        obtained: attempt.score ?? totals.obtained,
        total: totals.total,
    }
}

export type FillInSegment = { kind: 'text'; value: string } | { kind: 'blank'; id: string }

/** Inline blank controls/answers amid quiz statement text. */
export const fillInInlineBlankClassName = 'mx-2 inline-flex -translate-y-[0.15em] align-middle'

/** Blanks inside fenced code blocks (monospace, baseline-aligned). */
export const fillInCodeBlankClassName = 'mx-1 inline-flex translate-y-[-0.05em] align-baseline font-mono text-[0.9em]'

export type FillInBlock =
    | { type: 'prose'; segments: FillInSegment[] }
    | { type: 'code'; language: string; segments: FillInSegment[] }

/** Split fill-in context on blank placeholder ids (literal keys in the context string). */
export function splitFillInContext(context: string, blankIds: string[]): FillInSegment[] {
    if (blankIds.length === 0) {
        return [{ kind: 'text', value: context }]
    }

    const markers: { index: number; id: string }[] = []
    for (const id of blankIds) {
        const index = context.indexOf(id)
        if (index !== -1) {
            markers.push({ index, id })
        }
    }

    markers.sort((a, b) => a.index - b.index)

    const segments: FillInSegment[] = []
    let cursor = 0

    for (const marker of markers) {
        if (marker.index < cursor) {
            continue
        }
        if (marker.index > cursor) {
            segments.push({ kind: 'text', value: context.slice(cursor, marker.index) })
        }
        segments.push({ kind: 'blank', id: marker.id })
        cursor = marker.index + marker.id.length
    }

    if (cursor < context.length) {
        segments.push({ kind: 'text', value: context.slice(cursor) })
    }

    return segments.length > 0 ? segments : [{ kind: 'text', value: context }]
}

function fillInSegmentsHaveContent(segments: FillInSegment[]): boolean {
    return segments.some(
        (segment) =>
            segment.kind === 'blank' || (segment.kind === 'text' && segment.value.trim().length > 0),
    )
}

const FILL_IN_FENCED_CODE = /^\s*```([^\n]*)\n([\s\S]*?)\n```\s*$/

/** One markdown fenced code block whose body may contain blank placeholder ids. */
export function parseFillInFencedCodeBlock(
    chunk: string,
    blankIds: string[],
): { language: string; segments: FillInSegment[] } | null {
    const match = FILL_IN_FENCED_CODE.exec(chunk)
    if (!match) {
        return null
    }

    const language = match[1]?.trim() ?? ''
    const codeBody = match[2] ?? ''
    const segments = splitFillInContext(codeBody, blankIds)
    if (!fillInSegmentsHaveContent(segments)) {
        return null
    }

    return { language, segments }
}

function fillInBlockFromChunk(chunk: string, blankIds: string[]): FillInBlock | null {
    const code = parseFillInFencedCodeBlock(chunk, blankIds)
    if (code) {
        return { type: 'code', language: code.language, segments: code.segments }
    }

    const segments = splitFillInContext(chunk, blankIds)
    if (!fillInSegmentsHaveContent(segments)) {
        return null
    }

    return { type: 'prose', segments }
}

/** Prose paragraphs or fenced code blocks, with blanks split only inside each chunk. */
export function splitFillInBlocks(context: string, blankIds: string[]): FillInBlock[] {
    const chunks = /\n\n+/.test(context) ? context.split(/\n\n+/) : [context]
    return chunks.map((chunk) => fillInBlockFromChunk(chunk, blankIds)).filter((block): block is FillInBlock => block != null)
}

/** @deprecated Prefer {@link splitFillInBlocks}. */
export function splitFillInContextParagraphs(context: string, blankIds: string[]): FillInSegment[][] {
    return splitFillInBlocks(context, blankIds)
        .filter((block): block is FillInBlock & { type: 'prose' } => block.type === 'prose')
        .map((block) => block.segments)
}