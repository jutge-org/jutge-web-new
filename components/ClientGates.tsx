'use client'

import { useAuth } from '@/components/AuthProvider'
import { AccessDeniedGate } from '@/components/AccessDeniedGate'
import { LoginGate } from '@/components/LoginGate'
import { LiveSignInRequiredCard } from '@/components/live/LiveSignInRequiredCard'
import { useOptionalLiveSession } from '@/components/live/LiveSessionProvider'
import { canAccessSupervision, type SessionUser } from '@/lib/session'
import type { ReactNode } from 'react'

type GateProps = {
    children: ReactNode | ((user: SessionUser) => ReactNode)
}

export function AuthedGate({ children }: GateProps) {
    const { user, loading } = useAuth()
    if (loading) return null
    if (!user) return <LoginGate />
    return typeof children === 'function' ? children(user) : children
}

export function InstructorGate({ children }: GateProps) {
    const { user, loading } = useAuth()
    if (loading) return null
    if (!user) return <LoginGate />
    if (!user.instructor) return <AccessDeniedGate />
    return typeof children === 'function' ? children(user) : children
}

export function AdministratorGate({ children }: GateProps) {
    const { user, loading } = useAuth()
    if (loading) return null
    if (!user) return <LoginGate />
    if (!user.administrator) return <AccessDeniedGate />
    return typeof children === 'function' ? children(user) : children
}

function supervisorGateSessionUser(user: SessionUser | null, live: NonNullable<ReturnType<typeof useOptionalLiveSession>>): SessionUser {
    return (
        user ?? {
            id: live.email ?? '',
            name: live.name ?? live.email ?? '',
            nickname: null,
            username: live.username,
            email: live.email ?? '',
            instructor: live.instructor,
            administrator: live.administrator,
            tutor: true,
        }
    )
}

export function SupervisorGate({ children }: GateProps) {
    const { user, loading } = useAuth()
    const live = useOptionalLiveSession()
    if (loading || live?.loading) return null
    if (live) {
        if (!live.authenticated) return <LiveSignInRequiredCard />
        if (live.role !== 'tutor') return <AccessDeniedGate />
        if (typeof children !== 'function') return children
        return children(supervisorGateSessionUser(user, live))
    }
    if (!user) return <LoginGate />
    if (!canAccessSupervision(user)) return <AccessDeniedGate />
    return typeof children === 'function' ? children(user) : children
}

export function SupervisorInstructorGate({ children }: GateProps) {
    const { user, loading } = useAuth()
    const live = useOptionalLiveSession()
    if (loading || live?.loading) return null
    if (live) {
        if (!live.authenticated) return <LiveSignInRequiredCard />
        if (live.role !== 'tutor') return <AccessDeniedGate />
        if (!live.instructor) return <AccessDeniedGate />
        if (typeof children !== 'function') return children
        return children(supervisorGateSessionUser(user, live))
    }
    if (!user) return <LoginGate />
    if (!canAccessSupervision(user)) return <AccessDeniedGate />
    if (!user.instructor) return <AccessDeniedGate />
    return typeof children === 'function' ? children(user) : children
}

export function PageSpinner() {
    return <p className="py-16 text-center text-muted-foreground">Loading…</p>
}
