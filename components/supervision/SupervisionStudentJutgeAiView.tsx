'use client'

import { WidgetSpinner } from '@/components/general/WidgetSpinner'
import { JutgeAIChatView, type JutgeAIFollowUpSuggestion } from '@/components/instructor/jutgeai/JutgeAIChatView'
import { SUPERVISION_JUTGE_AI_MODEL } from '@/lib/data/supervisionJutgeAi'

const SUPERVISION_STUDENT_JUTGE_AI_FOLLOW_UPS: readonly JutgeAIFollowUpSuggestion[] = [
    {
        id: 'stuck-problems',
        label: 'Where are they stuck?',
        displayText: 'Which problems look stuck or need the most attention?',
        message:
            'From the supervision tables and your previous analysis, identify problems with no last submission, persistent rejected status, or missing acceptance. Group them by list and problem type. Suggest what each sticking point might indicate technically and what to check first in a tutoring session.',
    },
    {
        id: 'pacing-plan',
        label: 'Suggest a pacing plan',
        displayText: 'Please suggest a reasonable pacing plan for the remaining work.',
        message:
            'Based on list order and current statuses, propose a practical pacing plan for the rest of the course work: what to tackle next, what can wait, and how to balance harder problem types. Use a short prioritized list or table.',
    },
    {
        id: 'tutoring-brief',
        label: 'Tutoring session brief',
        displayText: 'Please prepare a brief for my next tutoring session.',
        message:
            'Write a concise tutoring session brief grounded in your full analysis: 3–5 focus topics, one sentence each on why they matter, and 2–3 questions to ask the student to diagnose gaps. Do not include personal data or a full solution walkthrough.',
    },
    {
        id: 'executive-summary',
        label: 'Write an executive summary',
        displayText: 'Please write an executive summary of this conversation.',
        message:
            'Write a concise executive summary of your full previous conversation: overall progress, main risks, and top tutoring priorities. Limit it to one or two paragraphs for a busy course tutor.',
    },
]

type SupervisionStudentJutgeAiViewProps = {
    initialPrompt: string | null | undefined
    loadError?: string | null
    capturedLabel: string
    courseTitle: string
}

export function SupervisionStudentJutgeAiView({
    initialPrompt,
    loadError,
    capturedLabel,
    courseTitle,
}: SupervisionStudentJutgeAiViewProps) {
    if (loadError) {
        return (
            <p role="alert" className="px-4 py-8 text-center text-sm text-destructive">
                {loadError}
            </p>
        )
    }

    if (initialPrompt === undefined) {
        return <WidgetSpinner className="min-h-[calc(100dvh-12rem)]" label="Loading supervision data" />
    }

    if (!initialPrompt) {
        return (
            <p role="alert" className="px-4 py-8 text-center text-sm text-destructive">
                Supervision data is missing. Return to the student overview and open Analyze again.
            </p>
        )
    }

    return (
        <JutgeAIChatView
            preferredModel={SUPERVISION_JUTGE_AI_MODEL}
            initialPrompt={initialPrompt}
            initialPromptDisplay={
                <SupervisionStudentJutgeAiUserPromptDisplay capturedLabel={capturedLabel} courseTitle={courseTitle} />
            }
            followUpSuggestions={SUPERVISION_STUDENT_JUTGE_AI_FOLLOW_UPS}
        />
    )
}

function SupervisionStudentJutgeAiUserPromptDisplay({
    capturedLabel,
    courseTitle,
}: {
    capturedLabel: string
    courseTitle: string
}) {
    return (
        <div className="flex flex-col gap-1 text-left">
            <p className="text-sm font-medium leading-snug text-foreground">
                JutgeAI, please analyze anonymous student progress in {courseTitle} (snapshot from {capturedLabel}).
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
                Course list and submission progress as CSV exports (metadata only, no source code) are sent to the model. No
                personal information is sent. Tokens are billed to your account.
            </p>
        </div>
    )
}