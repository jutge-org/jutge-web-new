'use client'

import {
    ChevronDownIcon,
    CrownIcon,
    DoorOpenIcon,
    EyeIcon,
    GraduationCapIcon,
    LogInIcon,
    LogOutIcon,
    RefreshCwIcon,
    SwordsIcon,
    UserIcon,
} from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Fragment, type ReactNode, useEffect, useMemo, useState } from 'react'

import { LiveDashboard } from '@/components/live/LiveDashboard'
import { ApiStatusCard } from '@/components/live/ApiStatusCard'
import { ContestWatchForm } from '@/components/live/ContestWatchForm'
import { LiveErrorNotice, LivePage, LiveSpinner } from '@/components/live/LiveChrome'
import { useLiveSession } from '@/components/live/LiveSessionProvider'
import { SmoothDropdownMenuContent } from '@/components/smoothui/dropdown-menu/animated-content'
import SmoothButton from '@/components/smoothui/smooth-button'
import {
    candySegmentTabClassName,
    candySegmentTabsListClassName,
    candyTabIndicatorClassName,
    smoothSegmentTabsPanelClassName,
} from '@/components/smoothui/tabs/candy-tab-classes'
import { TabsIndicator, TabsList, TabsPanel, TabsRoot, TabsTab } from '@/components/smoothui/tabs'
import { useAppearancePreferences } from '@/components/AppearancePreferencesProvider'
import { useSiteMode } from '@/components/SiteModeProvider'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
    ComboboxSeparator,
} from '@/components/ui/combobox'
import {
    DropdownMenu,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { formatLiveDateTime } from '@/lib/data/liveExam'
import { consumeLiveSignInReturnTo } from '@/lib/liveSignInReturn'
import type { ReadyExam } from '@/lib/jutge_api_client'
import { isMotionReduced } from '@/lib/reducedMotion'
import { cn } from '@/lib/utils'

type ContestTabId = 'arena' | 'lounge'

type AdminExamScope = 'default' | 'recent' | 'all'

const ADMIN_EXAM_SCOPE_LABELS: Record<AdminExamScope, string> = {
    default: 'Default',
    recent: 'Recent',
    all: 'All',
}

const ONE_YEAR_MS = 365.25 * 24 * 60 * 60 * 1000

function parseReadyExamUsername(examKey: string): string | null {
    const colon = examKey.indexOf(':')
    if (colon <= 0) return null
    return examKey.slice(0, colon)
}

function isReadyExamRecent(expTimeStart: string, now = Date.now()): boolean {
    const start = Date.parse(expTimeStart)
    if (Number.isNaN(start)) return false
    return Math.abs(start - now) < ONE_YEAR_MS
}

function filterReadyExamsForAdminScope(
    exams: ReadyExam[],
    scope: AdminExamScope,
    username: string | null,
): ReadyExam[] {
    switch (scope) {
        case 'all':
            return exams
        case 'recent':
            return exams.filter((exam) => isReadyExamRecent(exam.exp_time_start))
        case 'default':
            if (!username) return []
            return exams.filter((exam) => parseReadyExamUsername(exam.exam_key) === username)
    }
}

function firstReadyExamKeyForAdminScope(
    exams: ReadyExam[],
    administrator: boolean,
    scope: AdminExamScope,
    username: string | null,
): string {
    const list = administrator ? filterReadyExamsForAdminScope(exams, scope, username) : exams
    return list[0]?.exam_key ?? ''
}

const contestHomeTabClassName = cn(
    candySegmentTabClassName,
    'gap-1.5 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
)

export function LiveHome() {
    const site = useSiteMode()
    const session = useLiveSession()
    const router = useRouter()
    const contest = site.kind === 'contest'

    if (session.loading) return <LiveSpinner />
    if (session.authenticated) return <LiveDashboard />
    if (contest) return <ContestHome />

    return <ExamHome />
}

function ExamHome() {
    const session = useLiveSession()
    const inPreExam = session.phase === 'pre-exam'

    return (
        <LivePage className={cn('min-h-0 flex-1', inPreExam && 'pt-24')}>
            {inPreExam ? null : <LiveArenaHeroImage contest={false} />}
            <LiveSignInCardShell contest={false} inPreExam={inPreExam}>
                <LiveSignIn contest={false} polished className="w-full text-left" />
            </LiveSignInCardShell>
            <ApiStatusCard className="mt-auto shrink-0" />
        </LivePage>
    )
}

function ContestHome() {
    const [tab, setTab] = useState<ContestTabId>('arena')
    const session = useLiveSession()
    const inPreExam = session.phase === 'pre-exam'
    const { reducedMotion } = useAppearancePreferences()
    const motionReduced = isMotionReduced(reducedMotion)

    if (inPreExam) {
        return (
            <LivePage className="min-h-0 flex-1 pt-24">
                <LiveSignInCardShell contest inPreExam>
                    <LiveSignIn contest polished className="w-full text-left" />
                </LiveSignInCardShell>
                <ApiStatusCard className="mt-auto shrink-0" />
            </LivePage>
        )
    }

    return (
        <LivePage className="min-h-0 flex-1">
            <LiveArenaHeroImage contest motionReduced={motionReduced} />
            <TabsRoot
                value={tab}
                onValueChange={(value) => setTab(value as ContestTabId)}
                className="w-full gap-4"
            >
                <TabsList variant="segment" className={candySegmentTabsListClassName}>
                    <TabsTab value="arena" className={contestHomeTabClassName}>
                        <SwordsIcon aria-hidden />
                        Player arena
                    </TabsTab>
                    <TabsTab value="lounge" className={contestHomeTabClassName}>
                        <EyeIcon aria-hidden />
                        Spectator lounge
                    </TabsTab>
                    <TabsIndicator className={candyTabIndicatorClassName} />
                </TabsList>
                <TabsPanel value="arena" className={smoothSegmentTabsPanelClassName}>
                    <LiveSignInCardShell contest cardClassName="flex h-64 flex-col" inPreExam={false}>
                        <LiveSignIn contest polished className="w-full text-left" />
                    </LiveSignInCardShell>
                </TabsPanel>
                <TabsPanel value="lounge" className={smoothSegmentTabsPanelClassName}>
                    <Card className="flex h-64 w-full flex-col border border-border shadow-sm ring-0">
                        <CardContent className="flex min-h-0 flex-1 items-center justify-center p-5">
                            <ContestWatchForm className="w-full max-w-md" />
                        </CardContent>
                    </Card>
                </TabsPanel>
            </TabsRoot>
            <ApiStatusCard className="mt-auto shrink-0" />
        </LivePage>
    )
}

function LiveArenaHeroImage({
    contest,
    motionReduced = false,
}: {
    contest: boolean
    motionReduced?: boolean
}) {
    return (
        <div className="flex justify-center">
            <Image
                alt={contest ? 'Contest on Jutge.org' : 'Exam on Jutge.org'}
                className={cn(
                    'h-auto w-96 max-w-full',
                    contest && !motionReduced && 'hover:animate-pulse',
                )}
                height={384}
                priority
                src={contest ? '/jutge/contest.png' : '/jutge/exam.png'}
                width={384}
            />
        </div>
    )
}

function LiveSignInCardShell({
    contest,
    inPreExam,
    children,
    cardClassName,
}: {
    contest: boolean
    inPreExam: boolean
    children: ReactNode
    cardClassName?: string
}) {
    const card = (
        <Card className={cn('w-full border border-border shadow-sm ring-0', cardClassName)}>
            {inPreExam ? (
                <CardHeader className="border-b">
                    <CardTitle className="w-full justify-center text-center">
                        {contest ? 'Select contest' : 'Select exam'}
                    </CardTitle>
                </CardHeader>
            ) : null}
            <CardContent
                className={cn('flex justify-center p-5', cardClassName && !inPreExam && 'min-h-0 flex-1 items-center')}
            >
                <div className="flex w-full max-w-md flex-col gap-4">{children}</div>
            </CardContent>
        </Card>
    )

    if (!inPreExam) return card

    return (
        <div className="flex w-full flex-col items-center gap-6 md:flex-row md:items-start md:justify-center">
            <div className="flex shrink-0 justify-center">
                <Image
                    alt="Select an exam or contest on Jutge.org"
                    className="h-auto w-96 max-w-full"
                    height={384}
                    priority
                    src="/jutge/select-exam.png"
                    width={384}
                />
            </div>
            <div className="w-full md:max-w-md">{card}</div>
        </div>
    )
}

function LiveSignIn({
    contest,
    polished = false,
    className,
}: {
    contest: boolean
    polished?: boolean
    className?: string
}) {
    const arenaStyle = contest || polished
    const enterLabel = contest ? 'Enter contest' : 'Enter exam'
    const session = useLiveSession()
    const router = useRouter()
    const inPreExam = session.phase === 'pre-exam'
    const readyExams = inPreExam ? session.readyExams : null

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [examKey, setExamKey] = useState('')
    const [examPassword, setExamPassword] = useState('0000')
    const [error, setError] = useState<string | null>(null)
    const [pending, setPending] = useState(false)
    const [examPickerOpen, setExamPickerOpen] = useState(false)
    const [examPickerSearch, setExamPickerSearch] = useState<string | null>(null)
    const [adminExamScope, setAdminExamScope] = useState<AdminExamScope>('default')

    useEffect(() => {
        if (session.email && inPreExam) {
            setEmail(session.email)
        }
    }, [session.email, inPreExam])

    const adminExamPicker = session.administrator && inPreExam

    const visibleReadyExams = useMemo(() => {
        if (!readyExams?.length) return []
        if (!adminExamPicker) return readyExams
        return filterReadyExamsForAdminScope(readyExams, adminExamScope, session.username)
    }, [adminExamPicker, adminExamScope, readyExams, session.username])

    useEffect(() => {
        if (!visibleReadyExams.length) return
        setExamKey((current) => {
            if (current && visibleReadyExams.some((exam) => exam.exam_key === current)) return current
            return visibleReadyExams[0]?.exam_key ?? ''
        })
    }, [visibleReadyExams])

    const readyExamItems = useMemo(
        () => visibleReadyExams.map(toReadyExamItem),
        [visibleReadyExams],
    )
    const selectedReadyExamItem = useMemo(
        () => readyExamItems.find((item) => item.value === examKey) ?? null,
        [readyExamItems, examKey],
    )
    const selectedReadyExam = selectedReadyExamItem?.exam ?? null
    const selectedExamSearchLabel = selectedReadyExam?.title ?? ''
    const examPickerIsFiltering =
        examPickerSearch !== null &&
        examPickerSearch !== '' &&
        examPickerSearch !== selectedExamSearchLabel
    const showExamPickerSummary =
        selectedReadyExamItem != null && (examPickerOpen ? !examPickerIsFiltering : true)
    const controllerEntry = selectedReadyExam?.role === 'controller'
    const participantEntry = selectedReadyExam?.role === 'participant'

    useEffect(() => {
        if (!inPreExam) return
        setExamPassword(controllerEntry ? '' : '0000')
    }, [controllerEntry, inPreExam])

    async function continueToExams() {
        setError(null)
        setPending(true)
        const result = await session.continueSignIn({ email: email.trim(), password }, contest)
        setPending(false)
        if (!result.ok) {
            setError(result.error)
            return
        }
        setExamKey(
            firstReadyExamKeyForAdminScope(
                result.exams,
                result.administrator,
                'default',
                result.username,
            ),
        )
        setAdminExamScope('default')
        setPassword('')
    }

    async function enterExam() {
        setError(null)
        setPending(true)
        const result = await session.enterExam({
            exam: examKey,
            exam_password: controllerEntry ? '' : examPassword,
        })
        setPending(false)
        if (!result.ok) {
            setError(result.error)
            return
        }
        const returnTo = consumeLiveSignInReturnTo()
        router.replace(returnTo ?? '/')
    }

    async function reloadExams() {
        setError(null)
        setPending(true)
        const result = await session.reloadReadyExams(contest)
        setPending(false)
        if (!result.ok) {
            setError(result.error)
            return
        }
        setExamKey(
            firstReadyExamKeyForAdminScope(
                result.exams,
                session.administrator,
                adminExamScope,
                session.username,
            ),
        )
    }

    function handleBack() {
        session.cancelPreExam()
        setAdminExamScope('default')
        setExamPassword('')
        setError(null)
    }

    return (
        <>
            {error ? <LiveErrorNotice>{error}</LiveErrorNotice> : null}
            {session.error ? <LiveErrorNotice>{session.error}</LiveErrorNotice> : null}
            <form
                className={cn('flex flex-col gap-4', className)}
                onSubmit={(event) => {
                    event.preventDefault()
                    if (inPreExam) void enterExam()
                    else void continueToExams()
                }}
            >
                <div className="flex flex-col gap-2">
                    {inPreExam ? (
                        <>
                            <p className="text-sm" id="live-greeting">
                                Welcome, &nbsp;
                                <span className="font-bold">{session.name ?? email}</span>.
                                <span className="ml-2 inline-flex items-center gap-0.5 text-muted-foreground">
                                    <LiveAccountRoleIcons
                                        administrator={session.administrator}
                                        instructor={session.instructor}
                                    />
                                </span>
                            </p>
                            <p className="text-sm" id="live-select-arena-hint">
                                Select your {contest ? 'contest' : 'exam'}
                                {participantEntry ? ' and enter its password' : ''}.
                            </p>
                        </>
                    ) : (
                        <>
                            <Label htmlFor="live-email">Email</Label>
                            <Input
                                id="live-email"
                                type="email"
                                autoComplete="username"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                required
                                disabled={pending}
                            />
                        </>
                    )}
                </div>
                {!inPreExam ? (
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="live-password">Password</Label>
                        <Input
                            id="live-password"
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            required
                            disabled={pending}
                        />
                    </div>
                ) : null}
                {inPreExam && readyExams ? (
                    <>
                        {adminExamPicker ? (
                            <div className="mt-2 flex flex-col gap-2">
                                <Label id="live-admin-scope-label">Admin</Label>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="w-full justify-between font-normal"
                                            disabled={pending}
                                            aria-labelledby="live-admin-scope-label"
                                        >
                                            {ADMIN_EXAM_SCOPE_LABELS[adminExamScope]}
                                            <ChevronDownIcon aria-hidden className="size-4 opacity-50" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <SmoothDropdownMenuContent
                                        align="start"
                                        className="w-[var(--radix-dropdown-menu-trigger-width)] **:data-[slot=dropdown-menu-item]:py-1.5"
                                    >
                                        <DropdownMenuRadioGroup
                                            value={adminExamScope}
                                            onValueChange={(value) =>
                                                setAdminExamScope(value as AdminExamScope)
                                            }
                                        >
                                            <DropdownMenuRadioItem value="default">
                                                Default
                                            </DropdownMenuRadioItem>
                                            <DropdownMenuRadioItem value="recent">
                                                Recent
                                            </DropdownMenuRadioItem>
                                            <DropdownMenuRadioItem value="all">All</DropdownMenuRadioItem>
                                        </DropdownMenuRadioGroup>
                                    </SmoothDropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        ) : null}
                        <div className="mt-2 flex flex-col gap-2">
                            <div className="relative pr-8">
                                <Label htmlFor="live-exam">
                                    {contest ? 'Contest' : 'Exam'}
                                </Label>
                                <div className="absolute top-1/2 right-0 -translate-y-1/2">
                                    <ReloadReadyExamsButton
                                        contest={contest}
                                        disabled={pending}
                                        onReload={() => void reloadExams()}
                                    />
                                </div>
                            </div>
                            <Combobox
                                isItemEqualToValue={(a, b) => a.value === b.value}
                                itemToStringLabel={(item) => item.exam.title}
                                items={readyExamItems}
                                onInputValueChange={(value) => setExamPickerSearch(value)}
                                onOpenChange={(open) => {
                                    setExamPickerOpen(open)
                                    if (open) setExamPickerSearch(null)
                                }}
                                onValueChange={(item) => setExamKey(item?.value ?? '')}
                                value={selectedReadyExamItem}
                            >
                                <ComboboxInput
                                    className={cn(
                                        'w-full',
                                        showExamPickerSummary &&
                                            'h-auto [&_[data-slot=input-group-addon]]:self-center [&_[data-slot=input-group-control]]:h-auto [&_[data-slot=input-group-control]]:min-h-12 [&_[data-slot=input-group-control]]:py-2.5 [&_[data-slot=input-group-control]]:text-transparent [&_[data-slot=input-group-control]]:caret-transparent',
                                    )}
                                    disabled={pending}
                                    id="live-exam"
                                    placeholder={`Search ${contest ? 'contests' : 'exams'}…`}
                                >
                                    {showExamPickerSummary && selectedReadyExam ? (
                                        <div className="pointer-events-none absolute inset-y-0 right-9 left-0 z-10 flex items-center px-2.5 py-2">
                                            <ReadyExamSelectOption exam={selectedReadyExam} />
                                        </div>
                                    ) : null}
                                </ComboboxInput>
                                <ComboboxContent className="p-0">
                                    <ComboboxEmpty>
                                        No {contest ? 'contests' : 'exams'} found.
                                    </ComboboxEmpty>
                                    <ComboboxList className="p-0">
                                        {(item: ReadyExamItem, index: number) => (
                                            <Fragment key={item.value}>
                                                {index > 0 ? (
                                                    <ComboboxSeparator className="mx-0 my-0" />
                                                ) : null}
                                                <ComboboxItem
                                                    className="items-start rounded-none py-3 pr-8 pl-2.5"
                                                    value={item}
                                                >
                                                    <ReadyExamSelectOption exam={item.exam} />
                                                </ComboboxItem>
                                            </Fragment>
                                        )}
                                    </ComboboxList>
                                </ComboboxContent>
                            </Combobox>
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label
                                className={cn(controllerEntry && 'text-muted-foreground')}
                                htmlFor="live-exam-password"
                            >
                                {contest ? 'Contest' : 'Exam'} password
                            </Label>
                            <Input
                                id="live-exam-password"
                                type="text"
                                autoComplete="off"
                                placeholder={
                                    controllerEntry
                                        ? 'Not required for controllers'
                                        : 'Exam password'
                                }
                                value={examPassword}
                                onChange={(event) => setExamPassword(event.target.value)}
                                disabled={pending || controllerEntry}
                            />
                        </div>
                    </>
                ) : null}
                <div
                    className={cn(
                        inPreExam ? 'flex w-full flex-col gap-2' : 'flex gap-2',
                        arenaStyle && 'mt-2',
                        !inPreExam && arenaStyle && 'w-full',
                        !inPreExam && !arenaStyle && 'justify-center',
                    )}
                >
                    {arenaStyle ? (
                        <SmoothButton
                            aria-label={inPreExam ? enterLabel : 'Sign in'}
                            className="w-full mt-2 mb-2"
                            color="blue"
                            loading={pending}
                            type="submit"
                            variant="candy"
                        >
                            {inPreExam ? (
                                <>
                                    <DoorOpenIcon aria-hidden className="size-5" />
                                    {enterLabel}
                                </>
                            ) : (
                                <>
                                    <LogInIcon aria-hidden className="size-4" />
                                    Sign in
                                </>
                            )}
                        </SmoothButton>
                    ) : (
                        <Button
                            aria-label={inPreExam ? enterLabel : undefined}
                            className={inPreExam ? 'w-full' : undefined}
                            type="submit"
                            disabled={pending}
                        >
                            {pending ? (
                                'Please wait…'
                            ) : inPreExam ? (
                                <DoorOpenIcon aria-hidden className="size-5" />
                            ) : (
                                <>
                                    <LogInIcon aria-hidden className="size-4" />
                                    Sign in
                                </>
                            )}
                        </Button>
                    )}
                    {inPreExam ? (
                        arenaStyle ? (
                            <SmoothButton
                                className="w-full mb-2"
                                color="destructive"
                                disabled={pending}
                                type="button"
                                variant="candy"
                                onClick={handleBack}
                            >
                                <LogOutIcon aria-hidden className="size-4" />
                                Sign out
                            </SmoothButton>
                        ) : (
                            <Button
                                className="w-full"
                                type="button"
                                variant="destructive"
                                disabled={pending}
                                onClick={handleBack}
                            >
                                <LogOutIcon aria-hidden className="size-4" />
                                Sign out
                            </Button>
                        )
                    ) : null}
                </div>
            </form>
        </>
    )
}

type ReadyExamItem = {
    value: string
    label: string
    exam: ReadyExam
}

function toReadyExamItem(exam: ReadyExam): ReadyExamItem {
    const label = exam.course_name ? `${exam.title} ${exam.course_name}` : exam.title
    return { value: exam.exam_key, label, exam }
}

function ReadyExamRoleIcon({ role }: { role: string }) {
    switch (role) {
        case 'controller':
            return (
                <span className="inline-flex shrink-0 text-foreground" role="img" aria-label="Instructor">
                    <GraduationCapIcon aria-hidden className="size-3.5" />
                </span>
            )
        case 'administrator':
            return (
                <span className="inline-flex shrink-0 text-foreground" role="img" aria-label="Administrator">
                    <CrownIcon aria-hidden className="size-3.5" />
                </span>
            )
        case 'participant':
            return (
                <span className="inline-flex shrink-0 text-foreground" role="img" aria-label="Participant">
                    <UserIcon aria-hidden className="size-3.5" />
                </span>
            )
        default:
            return null
    }
}

function ReadyExamSelectOption({ exam }: { exam: ReadyExam }) {
    return (
        <div className="flex min-w-0 flex-col gap-1 text-left">
            <span className="flex min-w-0 items-center gap-1.5 leading-snug">
                <span className="min-w-0 truncate font-medium">{exam.title}</span>
                <ReadyExamRoleIcon role={exam.role} />
            </span>
            <span className="min-w-0 truncate text-xs leading-snug text-muted-foreground">
                {formatLiveDateTime(exam.exp_time_start)}
                {exam.course_name ? (
                    <span className="text-muted-foreground ml-2">
                        {exam.course_name}
                    </span>
                ) : null}
            </span>
        </div>
    )
}

function LiveAccountRoleIcons({
    instructor,
    administrator,
}: {
    instructor: boolean
    administrator: boolean
}) {
    if (!instructor && !administrator) return null

    return (
        <TooltipProvider>
            <span className="ml-0.5 inline-flex items-center gap-0.5">
                {instructor ? (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <span
                                className="inline-flex text-foreground"
                                role="img"
                                aria-label="Instructor"
                                tabIndex={0}
                            >
                                <GraduationCapIcon aria-hidden className="size-3.5" />
                            </span>
                        </TooltipTrigger>
                        <TooltipContent>Instructor</TooltipContent>
                    </Tooltip>
                ) : null}
                {administrator ? (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <span
                                className="inline-flex text-foreground"
                                role="img"
                                aria-label="Administrator"
                                tabIndex={0}
                            >
                                <CrownIcon aria-hidden className="size-3.5" />
                            </span>
                        </TooltipTrigger>
                        <TooltipContent>Administrator</TooltipContent>
                    </Tooltip>
                ) : null}
            </span>
        </TooltipProvider>
    )
}

function ReloadReadyExamsButton({
    contest,
    disabled,
    onReload,
}: {
    contest: boolean
    disabled: boolean
    onReload: () => void
}) {
    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        className="text-muted-foreground"
                        disabled={disabled}
                        aria-label={`Reload ${contest ? 'contests' : 'exams'}`}
                        onClick={onReload}
                    >
                        <RefreshCwIcon aria-hidden className="size-3" />
                    </Button>
                </TooltipTrigger>
                <TooltipContent>Reload list</TooltipContent>
            </Tooltip>
        </TooltipProvider>
    )
}