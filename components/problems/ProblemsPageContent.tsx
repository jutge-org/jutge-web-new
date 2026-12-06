'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'

import MainBreadcrumbs from '@/components/general/MainBreadcrumbs'
import { PageTitle } from '@/components/general/PageTitle'
import { ProblemsList } from '@/components/problems/ProblemsList'
import jutge from '@/lib/jutge'
import { getPreferredLanguageId } from '@/lib/data/auth'
import {
    fetchAllAbstractProblems,
    fetchLanguages,
    fetchStudentProblemStatuses,
    type ProblemRow,
} from '@/lib/data/problems'
import type { AbstractStatus, Language, RunningExamProblem } from '@/lib/jutge_api_client'

const PROBLEMS_BREADCRUMBS = [{ title: 'Problems', url: '/problems' }] as const

function ProblemsPageChrome({ children }: { children: ReactNode }) {
    return (
        <div className="flex flex-col gap-6">
            <MainBreadcrumbs breadcrumbs={PROBLEMS_BREADCRUMBS} />
            <PageTitle section="/problems" authenticated />
            {children}
        </div>
    )
}

type ProblemsListLayoutOptions = {
    layout?: 'table' | 'cards'
    examProblemsByNm?: ReadonlyMap<string, RunningExamProblem>
    problemOrder?: readonly string[]
}

export function ProblemsPageLoading({
    showPasscodes,
    layout,
}: {
    showPasscodes?: boolean
} & ProblemsListLayoutOptions) {
    return (
        <ProblemsPageChrome>
            <ProblemsList
                problems={[]}
                languages={{}}
                showAdvancedSearch
                showHelp
                showPasscodes={showPasscodes}
                loading
                layout={layout}
            />
        </ProblemsPageChrome>
    )
}

type ProblemsPageContentProps = {
    showPasscodes?: boolean
} & ProblemsListLayoutOptions

export function ProblemsPageContent({
    showPasscodes,
    layout = 'table',
    examProblemsByNm,
    problemOrder,
}: ProblemsPageContentProps) {
    const [problems, setProblems] = useState<ProblemRow[] | null>(null)
    const [languages, setLanguages] = useState<Record<string, Language>>({})
    const [statuses, setStatuses] = useState<Record<string, AbstractStatus> | undefined>(undefined)
    const [preferredLanguageId, setPreferredLanguageId] = useState<string | null>(null)
    const [reloadToken, setReloadToken] = useState(0)
    const [refreshing, setRefreshing] = useState(false)

    const handleRefresh = useCallback(() => {
        if (refreshing) {
            return
        }
        setRefreshing(true)
        setReloadToken((token) => token + 1)
    }, [refreshing])

    useEffect(() => {
        let cancelled = false

        void (async () => {
            try {
                const [nextPreferredLanguageId, nextLanguages, nextStatuses] = await Promise.all([
                    getPreferredLanguageId(),
                    fetchLanguages(),
                    fetchStudentProblemStatuses(jutge),
                ])
                if (cancelled) {
                    return
                }

                setPreferredLanguageId(nextPreferredLanguageId)
                setLanguages(nextLanguages)
                setStatuses(nextStatuses)

                const nextProblems = await fetchAllAbstractProblems(nextPreferredLanguageId)
                if (!cancelled) {
                    setProblems(nextProblems)
                }
            } finally {
                if (!cancelled) {
                    setRefreshing(false)
                }
            }
        })()

        return () => {
            cancelled = true
        }
    }, [reloadToken])

    const loading = problems === null || statuses === undefined

    return (
        <ProblemsPageChrome>
            {loading ? (
                <ProblemsList
                    problems={[]}
                    languages={languages}
                    showAdvancedSearch
                    showHelp
                    showPasscodes={showPasscodes}
                    showListFilter
                    loading
                    layout={layout}
                    examProblemsByNm={examProblemsByNm}
                    problemOrder={problemOrder}
                    onRefresh={handleRefresh}
                    refreshing={refreshing}
                />
            ) : problems.length === 0 ? (
                <p className="text-muted-foreground">Could not load problems. Please try again later.</p>
            ) : (
                <ProblemsList
                    problems={problems}
                    languages={languages}
                    statuses={statuses}
                    showAdvancedSearch
                    showHelp
                    showPasscodes={showPasscodes}
                    showListFilter
                    preferredLanguageId={preferredLanguageId}
                    layout={layout}
                    examProblemsByNm={examProblemsByNm}
                    problemOrder={problemOrder}
                    onRefresh={handleRefresh}
                    refreshing={refreshing}
                />
            )}
        </ProblemsPageChrome>
    )
}
