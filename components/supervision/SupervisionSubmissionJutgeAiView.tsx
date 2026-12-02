'use client'

import { WidgetSpinner } from '@/components/general/WidgetSpinner'
import { JutgeAIChatView, type JutgeAIFollowUpSuggestion } from '@/components/instructor/jutgeai/JutgeAIChatView'
import { SUPERVISION_JUTGE_AI_MODEL } from '@/lib/data/supervisionJutgeAi'

const SUPERVISION_JUTGE_AI_FOLLOW_UPS: readonly JutgeAIFollowUpSuggestion[] = [
    {
        id: 'errors',
        label: 'More information on the errors',
        displayText: 'Please give more detail on the errors in your analysis.',
        message:
            'Please expand on the errors section: for each defect, add more technical detail, stronger evidence from the code and test analysis, and clearer links between symptom and root cause, including ways to fix them. Also include a discussion of the overall structure of the program and how it could be improved.',
    },
    {
        id: 'email',
        label: 'Draft an email for the student',
        displayText: 'Please draft an email to the student based on your analysis.',
        message:
            'Draft a constructive email to the student about this submission. Do not include a full corrected solution; focus on what went wrong and what to review. Use a professional, encouraging tone. Use markdown formatting. Skip subject line.',
    },
    {
        id: 'executive-summary',
        label: 'Write an executive summary',
        displayText: 'Please write an executive summary of your analysis.',
        message:
            'Write a concise executive summary of your full previous analysis. Highlight the main verdict, the most important errors, and the key recommendations for the student. Limit it to one or two paragraphs.',
    },
]

type SupervisionSubmissionJutgeAiViewProps = {
    initialPrompt: string | null | undefined
    loadError?: string | null
    submissionId: string
    problemId: string
    studentName: string
}

export function SupervisionSubmissionJutgeAiView({
    initialPrompt,
    loadError,
    submissionId,
    problemId,
    studentName,
}: SupervisionSubmissionJutgeAiViewProps) {
    if (loadError) {
        return (
            <p role="alert" className="px-4 py-8 text-center text-sm text-destructive">
                {loadError}
            </p>
        )
    }

    if (initialPrompt === undefined) {
        return <WidgetSpinner className="min-h-[calc(100dvh-12rem)]" label="Loading submission data" />
    }

    return (
        <JutgeAIChatView
            preferredModel={SUPERVISION_JUTGE_AI_MODEL}
            initialPrompt={initialPrompt}
            initialPromptDisplay={
                <SupervisionJutgeAiUserPromptDisplay
                    problemId={problemId}
                    studentName={studentName}
                    submissionId={submissionId}
                />
            }
            followUpSuggestions={SUPERVISION_JUTGE_AI_FOLLOW_UPS}
        />
    )
}

function SupervisionJutgeAiUserPromptDisplay({
    submissionId,
    studentName,
    problemId,
}: {
    submissionId: string
    studentName: string
    problemId: string
}) {
    return (
        <div className="flex flex-col gap-1 text-left">
            <p className="text-sm font-medium leading-snug text-foreground">
                JutgeAI, please analyze submission {submissionId} by {studentName} for problem {problemId}.
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
                Problem statement, source code, and test analysis sent to the model. No personal information sent. Tokens are billed to the instructor.
            </p>
        </div>
    )
}