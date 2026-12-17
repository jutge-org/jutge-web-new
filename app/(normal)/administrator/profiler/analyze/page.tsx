'use client'

import { useEffect, useState } from 'react'

import { AdministratorGate } from '@/components/ClientGates'
import { AdministratorPageShell } from '@/components/administrator/AdministratorPageShell'
import { ProfilerJutgeAiView } from '@/components/administrator/profiler/ProfilerJutgeAiView'
import {
    buildProfilerJutgeAiPrompt,
    formatProfilerJutgeAiPeriodLabel,
    readProfilerJutgeAiContext,
} from '@/lib/administrator/profilerJutgeAi'

const profilerHref = '/administrator/profiler'
const analyzeHref = '/administrator/profiler/analyze'

export default function AdministratorProfilerAnalyzePage() {
    return (
        <AdministratorGate>
            <AdministratorProfilerAnalyzePageContent />
        </AdministratorGate>
    )
}

function AdministratorProfilerAnalyzePageContent() {
    const [initialPrompt, setInitialPrompt] = useState<string | null | undefined>(undefined)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [periodLabel, setPeriodLabel] = useState('')

    useEffect(() => {
        const context = readProfilerJutgeAiContext()
        if (!context) {
            setLoadError(
                'No profiler table data is loaded. Open the profiler, adjust filters if needed, then choose Analyze with JutgeAI.',
            )
            setInitialPrompt(null)
            return
        }
        setPeriodLabel(formatProfilerJutgeAiPeriodLabel(context.year, context.month))
        setInitialPrompt(buildProfilerJutgeAiPrompt(context))
    }, [])

    return (
        <AdministratorPageShell
            breadcrumbs={[
                { title: 'Administrator', url: '/administrator' },
                { title: 'Profiler', url: profilerHref },
                { title: 'JutgeAI', url: analyzeHref },
            ]}
        >
            <ProfilerJutgeAiView
                initialPrompt={initialPrompt}
                loadError={loadError}
                periodLabel={periodLabel}
            />
        </AdministratorPageShell>
    )
}