'use client'

import { WidgetSpinner } from '@/components/general/WidgetSpinner'
import { JutgeAIChatView, type JutgeAIFollowUpSuggestion } from '@/components/instructor/jutgeai/JutgeAIChatView'
import { ADMIN_PROFILER_JUTGE_AI_MODEL } from '@/lib/administrator/profilerJutgeAi'

const PROFILER_JUTGE_AI_FOLLOW_UPS: readonly JutgeAIFollowUpSuggestion[] = [
    {
        id: 'priorities',
        label: 'Rank optimization priorities',
        displayText: 'Please rank the top optimization priorities from this data.',
        message:
            'From the profiler data and your previous analysis, rank the top optimization priorities (top 5–10 endpoints or patterns). For each item, give estimated impact, risk, and a concrete next step for the engineering team.',
    },
    {
        id: 'outliers',
        label: 'Explain latency outliers',
        displayText: 'Please explain the worst latency and query-volume outliers.',
        message:
            'Focus on outliers: endpoints with unusually high max or average latency, or high query share with poor time share (or the opposite). Explain plausible causes and what to verify in logs or code. Use tables where helpful.',
    },
    {
        id: 'executive-summary',
        label: 'Write an executive summary',
        displayText: 'Please write an executive summary of this conversation.',
        message:
            'Write a concise executive summary of your full previous conversation: overall health of the API surface, main hotspots, and priority actions. Limit it to one or two paragraphs for a technical lead.',
    },
]

type ProfilerJutgeAiViewProps = {
    initialPrompt: string | null | undefined
    loadError?: string | null
    periodLabel: string
}

export function ProfilerJutgeAiView({ initialPrompt, loadError, periodLabel }: ProfilerJutgeAiViewProps) {
    if (loadError) {
        return (
            <p role="alert" className="px-4 py-8 text-center text-sm text-destructive">
                {loadError}
            </p>
        )
    }

    if (initialPrompt === undefined) {
        return <WidgetSpinner className="min-h-[calc(100dvh-12rem)]" label="Loading profiler data" />
    }

    if (!initialPrompt) {
        return (
            <p role="alert" className="px-4 py-8 text-center text-sm text-destructive">
                Profiler data is missing. Return to the profiler and open Analyze with JutgeAI again.
            </p>
        )
    }

    return (
        <JutgeAIChatView
            preferredModel={ADMIN_PROFILER_JUTGE_AI_MODEL}
            initialPrompt={initialPrompt}
            initialPromptDisplay={<ProfilerJutgeAiUserPromptDisplay periodLabel={periodLabel} />}
            followUpSuggestions={PROFILER_JUTGE_AI_FOLLOW_UPS}
        />
    )
}

function ProfilerJutgeAiUserPromptDisplay({ periodLabel }: { periodLabel: string }) {
    return (
        <div className="flex flex-col gap-1 text-left">
            <p className="text-sm font-medium leading-snug text-foreground">
                JutgeAI, please analyze the endpoint profiler data for {periodLabel}.
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
                The current table export (CSV) is sent to the model. Tokens are
                billed to my administrator account.
            </p>
        </div>
    )
}