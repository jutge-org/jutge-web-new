'use client'

import { useEffect, useState } from 'react'
import { notFound } from 'next/navigation'

import { SupervisorGate } from '@/components/ClientGates'
import { SupervisionPageShell } from '@/components/supervision/SupervisionPageShell'
import { SupervisionStudentView, SupervisionStudentViewLoading } from '@/components/supervision/SupervisionStudentView'
import {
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
    const routeContext = useSupervisionParams()
    const [data, setData] = useState<SupervisionStudentPageData | null | undefined>(undefined)

    useEffect(() => {
        const request =
            routeContext.scope === 'exam'
                ? fetchExamSupervisionStudentPageData(routeContext.email)
                : fetchSupervisionStudentPageData(routeContext.courseKey, routeContext.email)
        void request.then(setData)
    }, [routeContext.courseKey, routeContext.email, routeContext.scope])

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
            {data === undefined ? <SupervisionStudentViewLoading /> : <SupervisionStudentView data={data} />}
        </SupervisionPageShell>
    )
}
