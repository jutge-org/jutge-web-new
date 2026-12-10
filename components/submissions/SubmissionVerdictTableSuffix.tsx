import { VerdictLink } from '@/components/documentation/ReferenceLink'
import { submissionRowVerdictScore, type SubmissionRow } from '@/lib/submissions'
import { cn } from '@/lib/utils'

const infoSuffixClassName = 'min-w-0 truncate text-xs text-muted-foreground'

type SubmissionVerdictTableSuffixProps = {
    row: Pick<SubmissionRow, 'verdict_info'>
}

export function SubmissionVerdictTableSuffix({ row }: SubmissionVerdictTableSuffixProps) {
    if (!row.verdict_info) {
        return null
    }

    return <span className={infoSuffixClassName}>{row.verdict_info}</span>
}

type SubmissionTableVerdictPrimaryProps = {
    row: Pick<SubmissionRow, 'verdict' | 'score'>
    linked?: boolean
    className?: string
}

/** Verdict column label: SC with a score shows the score instead of the SC code. */
export function SubmissionTableVerdictPrimary({ row, linked = true, className }: SubmissionTableVerdictPrimaryProps) {
    const score = submissionRowVerdictScore(row)
    const verdictId = row.verdict
    const primaryClassName = cn('shrink-0 leading-none', score && 'tabular-nums', className)

    if (linked) {
        return (
            <VerdictLink verdictId={verdictId} className={primaryClassName}>
                {score ?? undefined}
            </VerdictLink>
        )
    }

    return <span className={primaryClassName}>{score ?? verdictId}</span>
}