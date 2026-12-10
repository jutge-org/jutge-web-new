import { GameProblemCompetitionsCard } from '@/components/problems/GameProblemCompetitionsCard'
import { ProblemHeaderCard } from '@/components/problems/ProblemHeaderCard'
import { ProblemHealthCard } from '@/components/problems/ProblemHealthCard'
import { ProblemNav } from '@/components/problems/ProblemNav'
import { ProblemStatement, ProblemStatementSkeleton } from '@/components/problems/ProblemStatement'
import { PublicTestcases, PublicTestcasesSkeleton } from '@/components/problems/PublicTestcases'
import { SampleSession } from '@/components/problems/SampleSession'
import { WidgetSpinner } from '@/components/general/WidgetSpinner'
import { isGameProblem, isQuizProblem } from '@/lib/problems'
import { cn } from '@/lib/utils'
import type { AbstractStatus } from '@/lib/jutge_api_client'
import type { ProblemDetailData } from '@/lib/data/problemDetail'
import type { SupervisionContext } from '@/lib/supervision'

import type { ReactNode } from 'react'

type ProblemDetailBaseProps = {
    pageKey: string
    showStatement?: boolean
    showTestcases?: boolean
    showNav?: boolean
    /** Pull the header card into the sticky navbar (PageTitle-style). Disable when a PageTitle sits above. */
    overlapHeader?: boolean
    children?: ReactNode
}

type ProblemDetailLoadingProps = ProblemDetailBaseProps & {
    loading: true
}

type ProblemDetailLoadedProps = ProblemDetailBaseProps & {
    loading?: false
    data: ProblemDetailData
    /** When true, statement and testcase widgets show placeholders while assets load. */
    assetsLoading?: boolean
    status?: AbstractStatus | null
    defaultCompilerId?: string | null
    isInstructorOwner?: boolean
    isAdministrator?: boolean
    readOnly?: boolean
    supervisionContext?: SupervisionContext
}

type ProblemDetailProps = ProblemDetailLoadingProps | ProblemDetailLoadedProps

function ProblemHeaderCardLoading({ overlapHeader }: { overlapHeader: boolean }) {
    return (
        <div
            className={cn(
                'flex min-h-22 items-center justify-center rounded-2xl border border-border px-6 py-5 shadow-sm',
                overlapHeader && '-mt-6',
            )}
        >
            <WidgetSpinner label="Loading problem" />
        </div>
    )
}

export function ProblemDetail(props: ProblemDetailProps) {
    const {
        pageKey,
        showStatement = true,
        showTestcases = true,
        showNav = true,
        overlapHeader = true,
        children,
    } = props

    if (props.loading) {
        return (
            <div className="flex flex-col gap-6">
                <ProblemHeaderCardLoading overlapHeader={overlapHeader} />
                {showNav ? <ProblemNav pageKey={pageKey} /> : null}
                {children}
                {showStatement ? <ProblemStatementSkeleton /> : null}
                {showTestcases ? <PublicTestcasesSkeleton /> : null}
            </div>
        )
    }

    const {
        data,
        assetsLoading = false,
        status,
        defaultCompilerId,
        isInstructorOwner,
        isAdministrator = false,
        readOnly = false,
        supervisionContext,
    } = props
    const { problem } = data
    const driverId = problem.abstract_problem.driver_id
    const isGame = isGameProblem(driverId)
    const isQuiz = isQuizProblem(driverId)
    const showProgrammingActions = !readOnly && status !== undefined && !isGame && !isQuiz
    const showQuizActions = !readOnly && isQuiz
    // Game banner sits above the header; only the first card should overlap the navbar.
    const headerOverlap = overlapHeader && !isGame

    return (
        <div className="flex flex-col gap-6">
            {isGame ? <GameProblemCompetitionsCard /> : null}

            <ProblemHeaderCard
                pageKey={pageKey}
                data={data}
                status={status}
                defaultCompilerId={defaultCompilerId}
                showActions={showProgrammingActions}
                showQuizActions={showQuizActions}
                supervisionContext={supervisionContext}
                overlapHeader={headerOverlap}
            />

            {showNav ? (
                <ProblemNav
                    pageKey={pageKey}
                    problem_nm={problem.problem_nm}
                    driverId={problem.abstract_problem.driver_id}
                    shared_solutions={problem.abstract_problem.shared_solutions}
                    shared_testcases={problem.abstract_problem.shared_testcases}
                    isInstructorOwner={isInstructorOwner}
                />
            ) : null}

            {children}

            <ProblemHealthCard problem={problem} />

            {showStatement ? (
                assetsLoading ? (
                    <ProblemStatementSkeleton />
                ) : (
                    <ProblemStatement
                        pageKey={pageKey}
                        problemId={problem.problem_id}
                        shortHtmlStatement={data.shortHtmlStatement}
                        templates={data.templates}
                        showDownloads={!isQuiz}
                    />
                )
            ) : null}

            {showTestcases && !isQuiz ? (
                assetsLoading ? null : data.sampleSession ? (
                    <SampleSession session={data.sampleSession} />
                ) : data.publicTestcases.length > 0 ? (
                    <PublicTestcases testcases={data.publicTestcases} />
                ) : null
            ) : null}
        </div>
    )
}
