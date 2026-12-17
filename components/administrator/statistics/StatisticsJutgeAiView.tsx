'use client'

import { WidgetSpinner } from '@/components/general/WidgetSpinner'
import { JutgeAIChatView, type JutgeAIFollowUpSuggestion } from '@/components/instructor/jutgeai/JutgeAIChatView'
import { ADMIN_STATISTICS_JUTGE_AI_MODEL } from '@/lib/administrator/statisticsJutgeAi'

const STATISTICS_JUTGE_AI_FOLLOW_UPS: readonly JutgeAIFollowUpSuggestion[] = [
    {
        id: 'growth-trends',
        label: 'Growth and engagement trends',
        displayText: 'Please analyze growth and user engagement trends in this data.',
        message:
            'From the statistics snapshot and your previous analysis, focus on growth and engagement: year-over-year submissions and registrations, shifts in active users vs submissions, and the users-by-submissions distribution. Highlight what is improving, stagnating, or concerning. Use tables where helpful.',
    },
    {
        id: 'submission-patterns',
        label: 'Submission timing patterns',
        displayText: 'Please explain submission patterns by time of day and weekday.',
        message:
            'Focus on temporal patterns: submissions by hour and by weekday, and how they might relate to capacity planning, support hours, or contest scheduling. Call out peaks, quiet periods, and anything unusual. Suggest practical follow-ups for the operations team.',
    },
    {
        id: 'executive-summary',
        label: 'Write an executive summary',
        displayText: 'Please write an executive summary of this conversation.',
        message:
            'Write a concise executive summary of your full previous conversation: overall platform health, the most important trends, and priority actions. Limit it to one or two paragraphs for a technical lead.',
    },
]

type StatisticsJutgeAiViewProps = {
    initialPrompt: string | null | undefined
    loadError?: string | null
    capturedLabel: string
}

export function StatisticsJutgeAiView({
    initialPrompt,
    loadError,
    capturedLabel,
}: StatisticsJutgeAiViewProps) {
    if (loadError) {
        return (
            <p role="alert" className="px-4 py-8 text-center text-sm text-destructive">
                {loadError}
            </p>
        )
    }

    if (initialPrompt === undefined) {
        return <WidgetSpinner className="min-h-[calc(100dvh-12rem)]" label="Loading statistics data" />
    }

    if (!initialPrompt) {
        return (
            <p role="alert" className="px-4 py-8 text-center text-sm text-destructive">
                Statistics data is missing. Return to statistics and open Analyze with JutgeAI again.
            </p>
        )
    }

    return (
        <JutgeAIChatView
            preferredModel={ADMIN_STATISTICS_JUTGE_AI_MODEL}
            initialPrompt={initialPrompt}
            initialPromptDisplay={<StatisticsJutgeAiUserPromptDisplay capturedLabel={capturedLabel} />}
            followUpSuggestions={STATISTICS_JUTGE_AI_FOLLOW_UPS}
        />
    )
}

function StatisticsJutgeAiUserPromptDisplay({ capturedLabel }: { capturedLabel: string }) {
    return (
        <div className="flex flex-col gap-1 text-left">
            <p className="text-sm font-medium leading-snug text-foreground">
                JutgeAI, please analyze the platform statistics snapshot from {capturedLabel}.
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
                The dashboard datasets (counters and distributions) are sent to the model. Tokens are billed to my
                administrator account.
            </p>
        </div>
    )
}