'use client'

import { notFound } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

import { AccessDeniedGate } from '@/components/AccessDeniedGate'
import { useAuth } from '@/components/AuthProvider'
import { PageSpinner, SupervisorGate } from '@/components/ClientGates'
import { SupervisedStudentPublicProfileView } from '@/components/supervision/SupervisedStudentPublicProfileView'
import { SupervisionPageShell } from '@/components/supervision/SupervisionPageShell'
import { supervisionContextWithMeta, useSupervisionPageMeta } from '@/hooks/use-supervision-page-meta'
import { useSupervisionParams } from '@/hooks/use-supervision-params'
import {
    fetchSupervisionStudentAvatarDataUrl,
    fetchSupervisionStudentProfile,
} from '@/lib/data/supervision'
import type { PublicProfile } from '@/lib/jutge_api_client'
import { supervisionBaseBreadcrumbs, supervisionProfileHref } from '@/lib/supervision'

type SupervisionStudentProfilePageData = {
    profile: PublicProfile
    avatarDataUrl: string | null
}

export default function SupervisionStudentProfilePage() {
    return (
        <SupervisorGate>
            <SupervisionStudentProfilePageContent />
        </SupervisorGate>
    )
}

function SupervisionStudentProfilePageContent() {
    const { user, loading: authLoading } = useAuth()
    const routeContext = useSupervisionParams()
    const meta = useSupervisionPageMeta(routeContext)
    const context = useMemo(() => supervisionContextWithMeta(routeContext, meta), [routeContext, meta])
    const scope = context.scope ?? 'course'
    const [data, setData] = useState<SupervisionStudentProfilePageData | null | undefined>(undefined)
    const adminDenied = routeContext.scope === 'admin' && !authLoading && !user?.administrator

    useEffect(() => {
        if (adminDenied) {
            return
        }

        let cancelled = false
        setData(undefined)

        void Promise.all([
            fetchSupervisionStudentProfile(context.courseKey, context.email, scope),
            fetchSupervisionStudentAvatarDataUrl(context.email, scope),
        ]).then(([profile, avatarDataUrl]) => {
            if (cancelled) {
                return
            }
            if (!profile) {
                setData(null)
                return
            }
            setData({ profile, avatarDataUrl })
        })

        return () => {
            cancelled = true
        }
    }, [adminDenied, context.courseKey, context.email, scope])

    if (adminDenied) {
        return <AccessDeniedGate />
    }

    if (data === null) {
        notFound()
    }

    const breadcrumbs = [
        ...supervisionBaseBreadcrumbs(context, meta?.courseTitle),
        { title: 'Profile', url: supervisionProfileHref(context) },
    ]

    return (
        <SupervisionPageShell
            context={context}
            courseTitle={meta?.courseTitle}
            breadcrumbs={breadcrumbs}
            profile={data?.profile}
        >
            {data === undefined ? (
                <PageSpinner />
            ) : (
                <SupervisedStudentPublicProfileView profile={data.profile} avatarDataUrl={data.avatarDataUrl} />
            )}
        </SupervisionPageShell>
    )
}