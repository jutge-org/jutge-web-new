'use client'

import ArcadePixel from '@/components/smoothui/arcade-pixel'
import { JUTGE } from '@/lib/wrapped/colors'

export const SUBMISSION_SCORE_ARCADE_PIXEL_SIZE = 6
export const SUBMISSION_SCORE_ARCADE_GAP = 1

/** Phosphor color from red (0%) through to green (100% of max points). */
export function submissionScoreArcadePhosphorColor(obtained: number, total: number): string {
    if (total <= 0) {
        return JUTGE.red
    }
    const ratio = Math.max(0, Math.min(1, obtained / total))
    const parse = (hex: string) => ({
        r: Number.parseInt(hex.slice(1, 3), 16),
        g: Number.parseInt(hex.slice(3, 5), 16),
        b: Number.parseInt(hex.slice(5, 7), 16),
    })
    const from = parse(JUTGE.red)
    const to = parse(JUTGE.green)
    const mix = (start: number, end: number) => Math.round(start + (end - start) * ratio)
    return `rgb(${mix(from.r, to.r)}, ${mix(from.g, to.g)}, ${mix(from.b, to.b)})`
}

type SubmissionScoreArcadeProps = {
    obtained: number
    total: number
}

export function SubmissionScoreArcade({ obtained, total }: SubmissionScoreArcadeProps) {
    const color = submissionScoreArcadePhosphorColor(obtained, total)

    return (
        <div
            className="flex size-[110px] shrink-0 items-center justify-center rounded-md border border-border bg-muted/20"
            role="img"
            aria-label={`${obtained} of ${total} points`}
        >
            <ArcadePixel
                animate="none"
                text={String(obtained)}
                pixelSize={SUBMISSION_SCORE_ARCADE_PIXEL_SIZE}
                gap={SUBMISSION_SCORE_ARCADE_GAP}
                glow={0.5}
                palette={['transparent', color]}
            />
        </div>
    )
}