'use client'

import { useEffect, useState } from 'react'
import { notFound } from 'next/navigation'

import { AccessDeniedGate } from '@/components/AccessDeniedGate'
import { useAuth } from '@/components/AuthProvider'
import { SupervisorGate } from '@/components/ClientGates'
import { SupervisionPageShell } from '@/components/supervision/SupervisionPageShell'
import { SupervisionStudentAnalyzeButton } from '@/components/supervision/SupervisionStudentAnalyzeButton'
import { SupervisionStudentView, SupervisionStudentViewLoading } from '@/components/supervision/SupervisionStudentView'
import {
    fetchAdminSupervisionStudentPageData,
    fetchExamSupervisionStudentPageData,
    fetchSupervisionStudentPageData,
    type SupervisionStudentPageData,
} from '@/lib/data/supervision'
import { useSupervisionParams } from '@/hooks/use-supervision-params'
import { supervisionBaseBreadcrumbs } from '@/lib/supervision'

export default function SupervisionStudentPage() {
    return (
        <SupervisorGate>
            <SupervisionStudentPageContent />
        </SupervisorGate>
    )
}

function SupervisionStudentPageContent() {
    const { user, loading: authLoading } = useAuth()
    const routeContext = useSupervisionParams()
    const [data, setData] = useState<SupervisionStudentPageData | null | undefined>(undefined)
    const adminDenied = routeContext.scope === 'admin' && !authLoading && !user?.administrator

    useEffect(() => {
        if (adminDenied) {
            return
        }

        const request =
            routeContext.scope === 'exam'
                ? fetchExamSupervisionStudentPageData(routeContext.email)
                : routeContext.scope === 'admin'
                  ? fetchAdminSupervisionStudentPageData(routeContext.email)
                  : fetchSupervisionStudentPageData(routeContext.courseKey, routeContext.email)
        void request.then(setData)
    }, [adminDenied, routeContext.courseKey, routeContext.email, routeContext.scope])

    if (adminDenied) {
        return <AccessDeniedGate />
    }

    if (data === null) {
        notFound()
    }

    const context = data?.supervisionContext ?? routeContext
    const breadcrumbs = supervisionBaseBreadcrumbs(context, data?.courseTitle)

    return (
        <SupervisionPageShell
            context={context}
            courseTitle={data?.courseTitle}
            breadcrumbs={breadcrumbs}
            profile={data?.profile}
        >
            {data === undefined ? (
                <SupervisionStudentViewLoading />
            ) : (
                <div className="flex flex-col gap-3">
                    <div className="flex justify-end">
                        <SupervisionStudentAnalyzeButton data={data} />
                    </div>
                    <SupervisionStudentView key={context.email} data={data} />
                </div>
            )}
        </SupervisionPageShell>
    )
}
