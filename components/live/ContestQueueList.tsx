'use client'

import { CompilerLink, VerdictLink } from '@/components/documentation/ReferenceLink'
import type { PublicContestQueueItem } from '@/lib/data/contestWatch'
import { parseSubmissionTime } from '@/lib/submissions'
import type { InstructorExamProblem } from '@/lib/jutge_api_client'
import { cn } from '@/lib/utils'

function formatContestQueueTime(time_in: PublicContestQueueItem['time_in']): string {
    const date = parseSubmissionTime(time_in)
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    const h = String(date.getHours()).padStart(2, '0')
    const min = String(date.getMinutes()).padStart(2, '0')
    const s = String(date.getSeconds()).padStart(2, '0')
    return `${y}-${m}-${d} ${h}:${min}:${s}`
}

function queueFieldClassName(extra?: string) {
    return cn(
        'inline-flex shrink-0 items-center justify-center text-center text-xs font-normal leading-none tabular-nums sm:text-sm',
        extra,
    )
}

type ContestQueueListProps = {
    items: PublicContestQueueItem[]
    problemsByNm: Map<string, InstructorExamProblem>
}

export function ContestQueueList({ items, problemsByNm }: ContestQueueListProps) {
    if (items.length === 0) return <p className="text-muted-foreground">No submissions in the queue yet.</p>

    return (
        <ul className="flex w-full max-w-6xl flex-col gap-2">
            {items.map((item, index) => {
                const problem = problemsByNm.get(item.problem_nm)
                const caption = item.caption?.trim() || problem?.caption?.trim() || null
                const isAccepted = item.verdict === 'AC'
                const verdict = item.verdict?.trim() || 'Pending'
                const rowKey = `${item.exam_submission_id}-${item.time_in}-${index}`

                return (
                    <li key={rowKey}>
                        <div className="flex flex-col gap-1 rounded-xl border border-border bg-card px-2 py-1 shadow-sm sm:flex-row sm:items-center sm:gap-2">
                            <div className="flex min-w-0 flex-1 items-center gap-2">
                                <QueueLeadIcon isAccepted={isAccepted} name={item.name} />
                                <p className="min-w-0 truncate text-sm font-normal sm:text-base" title={item.name}>
                                    {item.name}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 sm:justify-end sm:gap-4">
                                {caption ? (
                                    <span className={queueFieldClassName('min-w-10')}>{caption}</span>
                                ) : null}
                                <span className={queueFieldClassName('min-w-14')}>{item.problem_nm}</span>
                                <span className={queueFieldClassName()}>{item.exam_submission_id}</span>
                                <span className={queueFieldClassName('min-w-12')}>
                                    <VerdictLink verdictId={verdict} className="font-normal no-underline hover:underline">
                                        {verdict}
                                    </VerdictLink>
                                </span>
                                <span className={queueFieldClassName('max-w-28 truncate sm:max-w-none')}>
                                    <CompilerLink compilerId={item.compiler_id} className="no-underline hover:underline">
                                        {item.compiler_id}
                                    </CompilerLink>
                                </span>
                                <span className={queueFieldClassName('min-w-[10.5rem]')}>
                                    <time dateTime={String(item.time_in)}>{formatContestQueueTime(item.time_in)}</time>
                                </span>
                            </div>
                        </div>
                    </li>
                )
            })}
        </ul>
    )
}

function QueueLeadIcon({ isAccepted, name }: { isAccepted: boolean; name: string }) {
    return (
        <span className="flex size-8 shrink-0 items-center justify-center">
            {isAccepted ? (
                <span role="img" aria-label={`Submission by ${name} was accepted`} className="text-2xl leading-none">
                    🎈
                </span>
            ) : (
                <span role="img" aria-label={`Submission by ${name} was not accepted`} className="text-2xl leading-none">
                    🐷
                </span>
            )}
        </span>
    )
}