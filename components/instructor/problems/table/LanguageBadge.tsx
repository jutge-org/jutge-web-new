'use client'

import { BotIcon, BotMessageSquareIcon } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { fetchCachedAbstractProblem, peekCachedAbstractProblem } from '@/lib/data/abstractProblemCache'
import type { ProblemSummary } from '@/lib/jutge_api_client'
import { ProblemRow } from './types'

function formatKeywords(summary: ProblemSummary | null | undefined): string | null {
    if (!summary?.keywords) {
        return null
    }
    return summary.keywords.replaceAll(',', ', ')
}

export const LanguageBadge = ({ language, problem }: { language: string; problem: ProblemRow }) => {
    const abstractProblem = problem.abstractProblems[problem.problem_nm]
    const { problem_nm } = problem
    const problem_id = `${problem_nm}_${language}`

    const [summary, setSummary] = useState<ProblemSummary | null>(() => {
        const cached = peekCachedAbstractProblem(problem_nm)
        return cached?.problems[problem_id]?.summary ?? null
    })
    const [loading, setLoading] = useState(false)
    const fetchingRef = useRef(false)

    const solution_tags = abstractProblem?.solution_tags ?? null

    const loadSummaries = useCallback(async () => {
        const cached = peekCachedAbstractProblem(problem_nm)
        if (cached) {
            setSummary(cached.problems[problem_id]?.summary ?? null)
            return
        }
        if (fetchingRef.current) {
            return
        }
        fetchingRef.current = true
        setLoading(true)
        try {
            const full = await fetchCachedAbstractProblem(problem_nm)
            setSummary(full.problems[problem_id]?.summary ?? null)
        } finally {
            setLoading(false)
            fetchingRef.current = false
        }
    }, [problem_id, problem_nm])

    if (!abstractProblem) {
        return (
            <Badge variant="secondary" className="mr-1 px-2">
                {language}
            </Badge>
        )
    }

    const keywords = formatKeywords(summary)

    return (
        <TooltipProvider>
            <Tooltip
                onOpenChange={(open) => {
                    if (open) {
                        void loadSummaries()
                    }
                }}
            >
                <TooltipTrigger asChild>
                    <Badge variant="secondary" className="mr-1 px-2">
                        {language} <BotMessageSquareIcon size={12} className="ml-1" />
                    </Badge>
                </TooltipTrigger>
                <TooltipContent className="flex w-64 flex-col gap-2 items-start">
                    {loading && !summary ? (
                        <p className="text-muted-foreground">Loading…</p>
                    ) : (
                        <>
                            <p className="font-semibold">{summary?.summary_1s}</p>
                            <p>{summary?.summary_1p}</p>
                            <p>{keywords}</p>
                            <p className="flex gap-1">
                                <BotIcon size={14} className="" /> {summary?.model}
                            </p>
                        </>
                    )}
                    <hr />
                    <p>{solution_tags?.tags.replaceAll(',', ', ')}</p>
                    <p className="flex gap-1 justify-start">
                        <BotIcon size={14} className="" /> {solution_tags?.model}
                    </p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    )
}