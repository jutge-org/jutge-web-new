'use client'

import { LiveExamDocumentCard } from '@/components/live/LiveExamDocumentCard'
import type { LiveExamListLayout } from '@/lib/liveExamListLayout'
import type { RunningExamDocument } from '@/lib/jutge_api_client'
import { cn } from '@/lib/utils'

type LiveExamDocumentsGridProps = {
    documents: RunningExamDocument[]
    onError: (message: string | null) => void
    /** Multi-column card grid or one full-width card per row. */
    cardLayout?: Extract<LiveExamListLayout, 'cards' | 'rows'>
}

export function LiveExamDocumentsGrid({
    documents,
    onError,
    cardLayout = 'cards',
}: LiveExamDocumentsGridProps) {
    const rows = cardLayout === 'rows'

    return (
        <ul
            className={cn(
                'grid list-none grid-cols-1 gap-4 p-0',
                !rows && 'sm:grid-cols-2 lg:grid-cols-3',
            )}
            aria-label="Exam documents"
        >
            {documents.map((document) => (
                <li key={document.document_nm} className={cn('min-w-0', rows && 'w-full')}>
                    <LiveExamDocumentCard document={document} onError={onError} showDescription={rows} />
                </li>
            ))}
        </ul>
    )
}