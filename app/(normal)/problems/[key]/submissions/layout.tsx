'use client'

import { LiveProblemParticipantGuard } from '@/components/problems/LiveProblemParticipantGuard'
import type { ReactNode } from 'react'

export default function ProblemSubmissionsLayout({ children }: { children: ReactNode }) {
    return <LiveProblemParticipantGuard>{children}</LiveProblemParticipantGuard>
}
