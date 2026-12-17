'use client'

import { useEffect, useState } from 'react'

import { AdministratorGate } from '@/components/ClientGates'
import { AdministratorPageShell } from '@/components/administrator/AdministratorPageShell'
import { StatisticsJutgeAiView } from '@/components/administrator/statistics/StatisticsJutgeAiView'
import {
    buildStatisticsJutgeAiPrompt,
    formatStatisticsJutgeAiCapturedLabel,
    readStatisticsJutgeAiContext,
} from '@/lib/administrator/statisticsJutgeAi'

const statisticsHref = '/administrator/statistics'
const analyzeHref = '/administrator/statistics/analyze'

export default function AdministratorStatisticsAnalyzePage() {
    return (
        <AdministratorGate>
            <AdministratorStatisticsAnalyzePageContent />
        </AdministratorGate>
    )
}

function AdministratorStatisticsAnalyzePageContent() {
    const [initialPrompt, setInitialPrompt] = useState<string | null | undefined>(undefined)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [capturedLabel, setCapturedLabel] = useState('')

    useEffect(() => {
        const context = readStatisticsJutgeAiContext()
        if (!context) {
            setLoadError(
                'No statistics data is loaded. Open the statistics page, then choose Analyze with JutgeAI.',
            )
            setInitialPrompt(null)
            return
        }
        setCapturedLabel(formatStatisticsJutgeAiCapturedLabel(context.snapshot.capturedAt))
        setInitialPrompt(buildStatisticsJutgeAiPrompt(context))
    }, [])

    return (
        <AdministratorPageShell
            breadcrumbs={[
                { title: 'Administrator', url: '/administrator' },
                { title: 'Statistics', url: statisticsHref },
                { title: 'JutgeAI', url: analyzeHref },
            ]}
        >
            <StatisticsJutgeAiView
                initialPrompt={initialPrompt}
                loadError={loadError}
                capturedLabel={capturedLabel}
            />
        </AdministratorPageShell>
    )
}