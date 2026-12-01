'use client'

import { JutgeAIChatView } from '@/components/instructor/jutgeai/JutgeAIChatView'
import { SUPERVISION_JUTGE_AI_MODEL } from '@/lib/data/supervisionJutgeAi'

type SupervisionSubmissionJutgeAiViewProps = {
    initialPrompt: string | null | undefined
    loadError?: string | null
}

export function SupervisionSubmissionJutgeAiView({ initialPrompt, loadError }: SupervisionSubmissionJutgeAiViewProps) {
    if (loadError) {
        return (
            <p role="alert" className="px-4 py-8 text-center text-sm text-destructive">
                {loadError}
            </p>
        )
    }

    return (
        <JutgeAIChatView
            preferredModel={SUPERVISION_JUTGE_AI_MODEL}
            lockModel
            initialPrompt={initialPrompt ?? null}
            preparingInitialPrompt={initialPrompt === undefined}
            preparingLabel="Loading submission data"
        />
    )
}