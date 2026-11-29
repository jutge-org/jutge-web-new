'use client'

import type { ReactNode } from 'react'

import { LiveSpinner } from '@/components/live/LiveChrome'
import { LiveSignInRequiredCard } from '@/components/live/LiveSignInRequiredCard'
import { useLiveSession } from '@/components/live/LiveSessionProvider'

export function LiveSessionGate({
    children,
    loadingFallback,
    signedOut,
}: {
    children: ReactNode
    loadingFallback?: ReactNode
    signedOut?: ReactNode
}) {
    const session = useLiveSession()
    if (session.loading) return loadingFallback ?? <LiveSpinner />
    if (!session.authenticated) {
        return signedOut ?? <LiveSignInRequiredCard />
    }
    return children
}
