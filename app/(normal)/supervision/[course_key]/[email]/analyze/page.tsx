'use client'

import { useEffect, useState } from 'react'
import { notFound } from 'next/navigation'

import { AccessDeniedGate } from '@/components/AccessDeniedGate'
import { useAuth } from '@/components/AuthProvider'
import { SupervisorGate } from '@/components/ClientGates'
import { SupervisionPageShell } from '@/components/supervision/SupervisionPageShell'
import { SupervisionStudentJutgeAiView } from '@/components/supervision/SupervisionStudentJutgeAiView'
import { useSupervisionParams } from '@/hooks/use-supervision-params'
import { supervisionBaseBreadcrumbs } from '@/lib/supervision'
import { fetchSupervisionStudentAllSubmissions } from '@/lib/data/supervision'
import {
    buildSupervisionStudentJutgeAiPrompt,
    buildSupervisionStudentJutgeAiSubmissionSnapshots,
    formatSupervisionStudentJutgeAiCapturedLabel,
    readSupervisionStudentJutgeAiContext,
    supervisionStudentAnalyzeHref,
    supervisionStudentJutgeAiContextKey,
} from '@/lib/supervision/supervisionStudentJutgeAi'

export default function SupervisionStudentAnalyzePage() {
    return (
        <SupervisorGate>
            <SupervisionStudentAnalyzePageContent />
        </SupervisorGate>
    )
}

function SupervisionStudentAnalyzePageContent() {
    const { user, loading: authLoading } = useAuth()
    const routeContext = useSupervisionParams()
    const adminDenied = routeContext.scope === 'admin' && !authLoading && !user?.administrator
    const [initialPrompt, setInitialPrompt] = useState<string | null | undefined>(undefined)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [capturedLabel, setCapturedLabel] = useState('')
    const [courseTitle, setCourseTitle] = useState('')

    const analyzeHref = supervisionStudentAnalyzeHref(routeContext)

    useEffect(() => {
        if (adminDenied) {
            return
        }

        if (!routeContext.email) {
            setLoadError(null)
            setInitialPrompt(null)
            return
        }

        const contextKey = supervisionStudentJutgeAiContextKey(routeContext)
        const stored = readSupervisionStudentJutgeAiContext(contextKey)
        if (!stored) {
            setLoadError(
                'No supervision data is loaded. Open the student overview page, then choose Analyze with JutgeAI.',
            )
            setInitialPrompt(null)
            return
        }

        let cancelled = false
        setLoadError(null)
        setInitialPrompt(undefined)
        setCourseTitle(stored.snapshot.courseTitle)
        setCapturedLabel(formatSupervisionStudentJutgeAiCapturedLabel(stored.snapshot.capturedAt))

        void fetchSupervisionStudentAllSubmissions(routeContext)
            .then((submissions) => {
                if (cancelled) return
                const submissionSnapshots = buildSupervisionStudentJutgeAiSubmissionSnapshots(
                    submissions,
                    routeContext,
                )
                setInitialPrompt(
                    buildSupervisionStudentJutgeAiPrompt({
                        contextKey,
                        snapshot: { ...stored.snapshot, submissions: submissionSnapshots },
                    }),
                )
            })
            .catch(() => {
                if (cancelled) return
                setLoadError('Could not load submissions for analysis.')
                setInitialPrompt(null)
            })

        return () => {
            cancelled = true
        }
    }, [adminDenied, routeContext])

    if (adminDenied) {
        return <AccessDeniedGate />
    }

    if (!routeContext.email) {
        notFound()
    }

    const breadcrumbs = [
        ...supervisionBaseBreadcrumbs(routeContext),
        { title: 'JutgeAI', url: analyzeHref },
    ]

    return (
        <SupervisionPageShell context={routeContext} breadcrumbs={breadcrumbs}>
            <SupervisionStudentJutgeAiView
                initialPrompt={initialPrompt}
                loadError={loadError}
                capturedLabel={capturedLabel}
                courseTitle={courseTitle}
            />
        </SupervisionPageShell>
    )
}