'use client'

import { WidgetSpinner } from '@/components/general/WidgetSpinner'
import { JutgeAIChatView, type JutgeAIFollowUpSuggestion } from '@/components/instructor/jutgeai/JutgeAIChatView'
import { INSTRUCTOR_PROBLEM_JUTGE_AI_MODEL } from '@/lib/data/instructorProblemJutgeAi'

const INSTRUCTOR_PROBLEM_JUTGE_AI_FOLLOW_UPS: readonly JutgeAIFollowUpSuggestion[] = [
    {
        id: 'cross-language',
        label: 'Deep cross-language check',
        displayText: 'Please do a detailed cross-language conformance review.',
        message:
            'Focus on cross-language conformance: build a compact table of requirements (I/O format, limits, scoring, edge cases) and mark whether each language variant states them clearly and equivalently. List only mismatches or gaps.',
    },
    {
        id: 'ambiguities',
        label: 'List ambiguities with fixes',
        displayText: 'Please list statement ambiguities with suggested wording fixes.',
        message:
            'Expand the statement ambiguities section: for each issue, quote the ambiguous phrase, explain the alternative readings, and suggest a minimal wording fix (one or two sentences per item). Do not rewrite full statements.',
    },
    {
        id: 'solution-review',
        label: 'Stress-test solutions',
        displayText: 'Please stress-test the official solutions against the statement.',
        message:
            'Review official solutions in depth: compare algorithms across programming languages, note divergence in complexity or edge-case handling, and list statement-implied cases that a solution might mishandle. No full code rewrites.',
    },
    {
        id: 'testcases',
        label: 'Improve public tests',
        displayText: 'Please suggest improvements to sample and public tests.',
        message:
            'Propose concrete improvements to sample and public tests: missing edge cases, redundant cases, inputs that do not teach the task, or outputs that are too revealing. Suggest new cases as input/output sketches only.',
    },
    {
        id: 'hard-testcases',
        label: 'Hard test inputs',
        displayText: 'Please propose hard test input cases for private tests.',
        message:
            'Propose hard test input cases suitable for private (hidden) tests: stress limits from the statement, corner cases under-specified in samples, adversarial patterns that catch naive solutions, and cases that break common wrong approaches. Give each case as an input sketch and briefly note what it is meant to catch; do not need expected outputs unless trivial from the statement.',
    },
    {
        id: 'executive-summary',
        label: 'Executive summary',
        displayText: 'Please write an executive summary of this conversation.',
        message:
            'Write a concise executive summary of your full previous analysis: overall quality, top risks, and the three highest-priority edits before publishing. Limit to one short paragraph.',
    },
]

type ProblemJutgeAiViewProps = {
    initialPrompt: string | null | undefined
    loadError?: string | null
    problemNm: string
}

export function ProblemJutgeAiView({ initialPrompt, loadError, problemNm }: ProblemJutgeAiViewProps) {
    if (loadError) {
        return (
            <p role="alert" className="px-4 py-8 text-center text-sm text-destructive">
                {loadError}
            </p>
        )
    }

    if (initialPrompt === undefined) {
        return <WidgetSpinner className="min-h-[calc(100dvh-12rem)]" label="Loading problem data" />
    }

    return (
        <JutgeAIChatView
            preferredModel={INSTRUCTOR_PROBLEM_JUTGE_AI_MODEL}
            initialPrompt={initialPrompt}
            initialPromptDisplay={<ProblemJutgeAiUserPromptDisplay problemNm={problemNm} />}
            followUpSuggestions={INSTRUCTOR_PROBLEM_JUTGE_AI_FOLLOW_UPS}
        />
    )
}

function ProblemJutgeAiUserPromptDisplay({ problemNm }: { problemNm: string }) {
    return (
        <div className="flex flex-col gap-1 text-left">
            <p className="text-sm font-medium leading-snug text-foreground">
                JutgeAI, please analyze problem {problemNm} for publication quality.
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
                Short statements in every language, official solutions, and sample/public tests are sent to the model.
                No personal instructor data is included.
                Tokens are billed to my instructor account.
            </p>
        </div>
    )
}