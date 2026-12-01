'use client'

import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { PageSpinner } from '@/components/ClientGates'
import { useLiveProblemParticipantUi } from '@/hooks/useLiveProblemParticipantUi'

/** Blocks live exam/contest controllers from participant-only problem routes. */
export function LiveProblemParticipantGuard({ children }: { children: ReactNode }) {
    const { blocked, sessionReady } = useLiveProblemParticipantUi()

    if (!sessionReady) {
        return <PageSpinner />
    }

    if (blocked) {
        notFound()
    }

    return children
}
