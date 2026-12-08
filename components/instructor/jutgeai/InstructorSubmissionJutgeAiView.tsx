'use client'

import { WidgetSpinner } from '@/components/general/WidgetSpinner'
import { JutgeAIChatView, type JutgeAIFollowUpSuggestion } from '@/components/instructor/jutgeai/JutgeAIChatView'
import { INSTRUCTOR_SUBMISSION_JUTGE_AI_MODEL } from '@/lib/data/instructorSubmissionJutgeAi'

const INSTRUCTOR_SUBMISSION_JUTGE_AI_FOLLOW_UPS: readonly JutgeAIFollowUpSuggestion[] = [
    {
        id: 'diagnosis',
        label: 'Expand the diagnosis',
        displayText: 'Please expand on the diagnosis with more technical detail.',
        message:
            'Please expand on the diagnosis section: for each issue, add more technical detail, stronger evidence from the code and test analysis, and clearer links between symptom and root cause.',
    },
    {
        id: 'statement',
        label: 'Check statement clarity',
        displayText: 'Please review whether the problem statement is clear enough.',
        message:
            'Focus on the problem statement: list any ambiguities, missing constraints, or examples that could mislead students, and suggest concrete wording improvements without rewriting the whole statement.',
    },
    {
        id: 'testcases',
        label: 'Suggest testcase improvements',
        displayText: 'Please suggest improvements to test coverage.',
        message:
            'Based on this submission and the analysis, suggest specific additional or revised test cases (inputs and expected outcomes) that would better validate the problem. Do not include full solution code.',
    },
    {
        id: 'executive-summary',
        label: 'Write an executive summary',
        displayText: 'Please write an executive summary of this conversation.',
        message:
            'Write a concise executive summary of your full previous conversation: verdict, main diagnosis, problem/test insights, and priority next steps. Limit it to one or two paragraphs.',
    },
]

type InstructorSubmissionJutgeAiViewProps = {
    initialPrompt: string | null | undefined
    loadError?: string | null
    submissionId: string
    problemId: string
}

export function InstructorSubmissionJutgeAiView({
    initialPrompt,
    loadError,
    submissionId,
    problemId,
}: InstructorSubmissionJutgeAiViewProps) {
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
            preferredModel={INSTRUCTOR_SUBMISSION_JUTGE_AI_MODEL}
            initialPrompt={initialPrompt}
            initialPromptDisplay={
                <InstructorSubmissionJutgeAiUserPromptDisplay problemId={problemId} submissionId={submissionId} />
            }
            followUpSuggestions={INSTRUCTOR_SUBMISSION_JUTGE_AI_FOLLOW_UPS}
        />
    )
}

function InstructorSubmissionJutgeAiUserPromptDisplay({
    submissionId,
    problemId,
}: {
    submissionId: string
    problemId: string
}) {
    return (
        <div className="flex flex-col gap-1 text-left">
            <p className="text-sm font-medium leading-snug text-foreground">
                JutgeAI, please analyse my submission {submissionId} for problem {problemId}.
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
                Problem statement, my submitted code, and test analysis are sent to the model.
                No personal information is sent to the model.
                Tokens are billed to my instructor account.
            </p>
        </div>
    )
}