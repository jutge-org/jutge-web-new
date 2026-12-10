'use client'

import Link from 'next/link'
import { LanguagesIcon, ListTodoIcon, ScrollIcon, SignatureIcon, TriangleAlertIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, type ReactNode } from 'react'

import { ExternalLink } from '@/components/ExternalLink'
import { useAppearancePreferences } from '@/components/AppearancePreferencesProvider'
import { useLiveProblemParticipantUi } from '@/hooks/useLiveProblemParticipantUi'
import { launchAcceptedConfetti } from '@/components/problems/celebrateAccepted'
import { ProblemIconImage } from '@/components/problems/ProblemIconImage'
import { ProblemInformation } from '@/components/problems/ProblemInformation'
import { ProblemStatusIcon } from '@/components/problems/ProblemStatusIcon'
import { ProblemQuizTakeButton } from '@/components/problems/ProblemQuizTakeButton'
import { ProblemSubmitButton } from '@/components/problems/ProblemSubmitButton'
import { useQuizOverview } from '@/hooks/useQuizOverview'
import { ProblemTypeIcon } from '@/components/problems/ProblemTypeIcon'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { AbstractStatus } from '@/lib/jutge_api_client'
import type { ProblemDetailData } from '@/lib/data/problemDetail'
import { isQuizProblem, problemIconUrl } from '@/lib/problems'
import { isMotionReduced } from '@/lib/reducedMotion'
import { isSoundEffectsEnabled } from '@/lib/soundEffects'
import {
    problemHeaderRoundIconClassName,
    problemHeaderRoundIconGlowClassName,
} from '@/components/problems/problemHeaderRoundIcon'
import { supervisionProblemHref, type SupervisionContext } from '@/lib/supervision'
import { cn } from '@/lib/utils'

type ProblemHeaderCardProps = {
    pageKey: string
    data: ProblemDetailData
    status?: AbstractStatus | null
    defaultCompilerId?: string | null
    showActions?: boolean
    showQuizActions?: boolean
    supervisionContext?: SupervisionContext
    /** Pull the card up into the sticky header, matching PageTitle. */
    overlapHeader?: boolean
}

function ProblemHeaderAction({ children }: { children: ReactNode }) {
    const { reducedMotion } = useAppearancePreferences()
    const motionReduced = isMotionReduced(reducedMotion)

    return (
        <motion.div
            className="group relative inline-flex"
            whileHover={motionReduced ? undefined : { scale: 1.08, y: -2 }}
            whileTap={motionReduced ? undefined : { scale: 0.96 }}
            transition={motionReduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 22 }}
        >
            <span aria-hidden className={problemHeaderRoundIconGlowClassName} />
            <div className="relative z-[1]">{children}</div>
        </motion.div>
    )
}

function ProblemHeaderNavButton({ href, label, children }: { href: string; label: string; children: ReactNode }) {
    return (
        <ProblemHeaderAction>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        asChild
                        variant="outline"
                        size="icon-lg"
                        className={problemHeaderRoundIconClassName}
                        aria-label={label}
                    >
                        <Link href={href}>{children}</Link>
                    </Button>
                </TooltipTrigger>
                <TooltipContent side="top">{label}</TooltipContent>
            </Tooltip>
        </ProblemHeaderAction>
    )
}

function ProblemHeaderIconImage({ iconUrl }: { iconUrl: string }) {
    const { reducedMotion } = useAppearancePreferences()
    const motionReduced = isMotionReduced(reducedMotion)

    return (
        <span data-problem-header-icon className="shrink-0">
            <ProblemIconImage
                iconUrl={iconUrl}
                size="lg"
                className={cn(!motionReduced && 'hover:animate-[spin_3s_linear_infinite]')}
            />
        </span>
    )
}

function ProblemAcceptedIcon({ iconUrl }: { iconUrl: string }) {
    const iconRef = useRef<HTMLButtonElement>(null)
    const { reducedMotion, soundEffects } = useAppearancePreferences()

    if (isMotionReduced(reducedMotion)) {
        return <ProblemHeaderIconImage iconUrl={iconUrl} />
    }

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button
                    ref={iconRef}
                    type="button"
                    className="shrink-0 cursor-pointer rounded-sm"
                    aria-label="Celebrate solving this problem"
                    onClick={() => {
                        if (iconRef.current) {
                            launchAcceptedConfetti(iconRef.current, isSoundEffectsEnabled(soundEffects))
                        }
                    }}
                >
                    <ProblemHeaderIconImage iconUrl={iconUrl} />
                </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Celebrate!</TooltipContent>
        </Tooltip>
    )
}

export function ProblemHeaderCard({
    pageKey,
    data,
    status,
    defaultCompilerId,
    showActions = false,
    showQuizActions = false,
    supervisionContext,
    overlapHeader = true,
}: ProblemHeaderCardProps) {
    const { problem } = data
    const { blocked: liveParticipantBlocked } = useLiveProblemParticipantUi()
    const { overview, overviewLoading, reloadOverview } = useQuizOverview(
        problem.problem_id,
        showQuizActions,
    )
    const iconUrl = problemIconUrl(problem.abstract_problem.icon)
    const isAccepted = status?.status === 'accepted'
    const isQuiz = isQuizProblem(problem.abstract_problem.driver_id)

    return (
        <div
            className={cn(
                'flex min-h-22 flex-col gap-3 rounded-2xl border border-border px-6 pt-5 pb-3.5 text-left shadow-sm',
                overlapHeader && '-mt-6',
            )}
        >
            <TooltipProvider>
                <div className="flex w-full items-center justify-between gap-4">
                    <div className="flex min-w-0 flex-1 items-center gap-5">
                        {iconUrl ? (
                            isAccepted ? (
                                <ProblemAcceptedIcon iconUrl={iconUrl} />
                            ) : (
                                <ProblemHeaderIconImage iconUrl={iconUrl} />
                            )
                        ) : null}
                        <div className="flex min-w-0 flex-1 flex-col gap-0">
                            <h1
                                className="mt-0 mb-1 flex min-w-0 items-center gap-2 text-2xl font-semibold tracking-tight text-foreground"
                                data-recent-problem-icon-url={iconUrl ?? undefined}
                            >
                                {showActions && status ? <ProblemStatusIcon status={status} /> : null}
                                <span className="min-w-0">{problem.title}</span>
                            </h1>
                            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                {problem.abstract_problem.driver_id ? (
                                    <ProblemTypeIcon
                                        type={problem.abstract_problem.driver_id}
                                        className="size-3 shrink-0"
                                    />
                                ) : null}
                                {problem.problem_nm}
                                {data.languageVariants.map((variant) => {
                                    const isCurrent = variant.problem_id === problem.problem_id
                                    return (
                                        <Tooltip key={variant.problem_id}>
                                            <TooltipTrigger asChild>
                                                <Badge
                                                    variant={isCurrent ? 'default' : 'outline'}
                                                    asChild={!isCurrent}
                                                    className={cn(!isCurrent && 'hover:bg-muted')}
                                                >
                                                    {isCurrent ? (
                                                        <span>{variant.language_id}</span>
                                                    ) : (
                                                        <Link
                                                            href={
                                                                supervisionContext
                                                                    ? supervisionProblemHref(
                                                                        supervisionContext,
                                                                        variant.problem_id,
                                                                    )
                                                                    : `/problems/${variant.problem_id}`
                                                            }
                                                        >
                                                            {variant.language_id}
                                                        </Link>
                                                    )}
                                                </Badge>
                                            </TooltipTrigger>
                                            <TooltipContent side="bottom">{variant.title}</TooltipContent>
                                        </Tooltip>
                                    )
                                })}
                                <ProblemInformation data={data} />
                            </p>
                            <p className="flex items-center gap-1 text-sm text-muted-foreground">
                                <SignatureIcon className="size-3 shrink-0" aria-hidden />
                                {problem.abstract_problem.author}
                            </p>
                            {problem.translator && problem.translator !== problem.abstract_problem.author ? (
                                <p className="flex items-center gap-1 text-sm text-muted-foreground">
                                    <LanguagesIcon className="size-3 shrink-0" aria-hidden />
                                    {problem.translator}
                                </p>
                            ) : null}
                        </div>
                    </div>
                    {showActions && !liveParticipantBlocked ? (
                        <div className="flex shrink-0 items-center gap-4">
                            <ProblemHeaderNavButton href={`/problems/${pageKey}`} label="Show statement">
                                <ScrollIcon className="size-8 stroke-[1.5] shrink-0" aria-hidden />
                            </ProblemHeaderNavButton>
                            <ProblemHeaderNavButton href={`/problems/${pageKey}/submissions`} label="List submissions">
                                <ListTodoIcon className="size-8 stroke-[1.5] shrink-0" aria-hidden />
                            </ProblemHeaderNavButton>
                            <ProblemHeaderAction>
                                <ProblemSubmitButton
                                    problemId={problem.problem_id}
                                    compilers={data.compilers}
                                    defaultCompilerId={defaultCompilerId}
                                />
                            </ProblemHeaderAction>
                        </div>
                    ) : null}
                    {showQuizActions && !liveParticipantBlocked ? (
                        <div className="flex shrink-0 items-center gap-4">
                            <ProblemHeaderNavButton href={`/problems/${pageKey}`} label="Show statement">
                                <ScrollIcon className="size-8 stroke-[1.5] shrink-0" aria-hidden />
                            </ProblemHeaderNavButton>
                            <ProblemHeaderNavButton href={`/problems/${pageKey}/submissions`} label="List submissions">
                                <ListTodoIcon className="size-8 stroke-[1.5] shrink-0" aria-hidden />
                            </ProblemHeaderNavButton>
                            <ProblemHeaderAction>
                                <ProblemQuizTakeButton
                                    pageKey={pageKey}
                                    problemId={problem.problem_id}
                                    overview={overview}
                                    overviewLoading={overviewLoading}
                                    onOverviewChange={reloadOverview}
                                />
                            </ProblemHeaderAction>
                        </div>
                    ) : null}
                </div>
                {isQuiz ? (
                    <Alert className="border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
                        <TriangleAlertIcon aria-hidden />
                        <AlertDescription>
                            Quiz support is not ready yet. Take this quiz on{' '}
                            <ExternalLink
                                href="https://jutge.org"
                                icon={false}
                                className="font-medium text-amber-950 underline underline-offset-2 hover:text-amber-900 dark:text-amber-100 dark:hover:text-amber-50"
                            >
                                jutge.org
                            </ExternalLink>
                            .
                        </AlertDescription>
                    </Alert>
                ) : null}
            </TooltipProvider>
        </div>
    )
}
