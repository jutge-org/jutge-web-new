'use client'

import type { ColDef } from 'ag-grid-community'
import { Clock3Icon, PauseIcon, RabbitIcon, RefreshCwIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { AgTableFull } from '@/components/administrator/AgTable'
import { EmailAddressText } from '@/components/general/EmailAddressText'
import { JutgeIllustratedEmptyState } from '@/components/general/JutgeIllustratedEmptyState'
import { LiveNotice, LivePage, LiveSpinner } from '@/components/live/LiveChrome'
import { LiveSignInRequiredCard } from '@/components/live/LiveSignInRequiredCard'
import { useLiveSession } from '@/components/live/LiveSessionProvider'
import {
    candySegmentTabClassName,
    candySegmentTabsListClassName,
    candyTabIndicatorClassName,
    smoothSegmentTabsPanelClassName,
} from '@/components/smoothui/tabs/candy-tab-classes'
import { TabsIndicator, TabsList, TabsPanel, TabsRoot, TabsTab } from '@/components/smoothui/tabs'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useLiveRankingRefreshPoll } from '@/hooks/useLiveRankingRefreshPoll'
import {
    fetchLiveLoginsPageData,
    formatLiveDateTimeSeconds,
    liveErrorMessage,
    type LiveMultipleIpRow,
    type LiveRosterEntry,
} from '@/lib/data/liveExam'
import { cn } from '@/lib/utils'

type LiveLoginsRefreshSpeed = '300' | '60' | '0'
type LiveLoginsView = 'multiple' | 'all' | 'plagiarism'

const LIVE_LOGINS_REFRESH_SPEED_STORAGE_KEY = 'jutge:live-logins-refresh-speed'
const LIVE_LOGINS_VIEW_STORAGE_KEY = 'jutge:live-logins-view'
const liveLoginsIpPanelClassName = cn(smoothSegmentTabsPanelClassName, 'flex flex-col gap-4')

const liveAllIpsDefaultColDef: ColDef<LiveRosterEntry> = {
    sortable: true,
    filter: true,
    resizable: false,
}

function formatIpListForFilter(ips: string[] | undefined): string {
    if (!ips?.length) return '—'
    return ips.join(' ')
}

function parseLiveLoginsRefreshSpeed(value: string | null | undefined): LiveLoginsRefreshSpeed {
    if (value === '300' || value === '60' || value === '0') return value
    return '300'
}

function readLiveLoginsRefreshSpeed(): LiveLoginsRefreshSpeed {
    if (typeof window === 'undefined') return '300'
    return parseLiveLoginsRefreshSpeed(localStorage.getItem(LIVE_LOGINS_REFRESH_SPEED_STORAGE_KEY))
}

function writeLiveLoginsRefreshSpeed(speed: LiveLoginsRefreshSpeed): void {
    try {
        localStorage.setItem(LIVE_LOGINS_REFRESH_SPEED_STORAGE_KEY, speed)
    } catch {
        // ignore quota / private mode
    }
}

function liveRosterEntryHasIps(entry: LiveRosterEntry): boolean {
    return entry.login_ips.length > 0 || entry.submission_ips.length > 0
}

function parseLiveLoginsView(value: string | null | undefined): LiveLoginsView {
    if (value === 'multiple' || value === 'all' || value === 'plagiarism') return value
    return 'multiple'
}

function readLiveLoginsView(): LiveLoginsView {
    if (typeof window === 'undefined') return 'multiple'
    return parseLiveLoginsView(localStorage.getItem(LIVE_LOGINS_VIEW_STORAGE_KEY))
}

function writeLiveLoginsView(view: LiveLoginsView): void {
    try {
        localStorage.setItem(LIVE_LOGINS_VIEW_STORAGE_KEY, view)
    } catch {
        // ignore quota / private mode
    }
}

function LiveLoginsIpViewBar({
    speed,
    onSpeedChange,
    onRefresh,
    refreshing,
    summary,
}: {
    speed: LiveLoginsRefreshSpeed
    onSpeedChange: (speed: LiveLoginsRefreshSpeed) => void
    onRefresh: () => void
    refreshing: boolean
    summary: string | null
}) {
    return (
        <div className="flex flex-row flex-wrap items-center gap-2">
            {summary ? <p className="min-w-0 text-sm text-muted-foreground">{summary}</p> : null}
            <div className="grow" />
            <div className="flex shrink-0 flex-row items-center gap-2">
                <Select
                    value={speed}
                    onValueChange={(value) => {
                        const next = parseLiveLoginsRefreshSpeed(value)
                        onSpeedChange(next)
                        writeLiveLoginsRefreshSpeed(next)
                    }}
                >
                    <SelectTrigger className="w-40" aria-label="Auto-refresh interval">
                        <SelectValue placeholder="Refresh" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="300">
                            <div className="flex flex-row items-center gap-2">
                                <Clock3Icon className="h-4 w-4" aria-hidden />5 minutes
                            </div>
                        </SelectItem>
                        <SelectItem value="60">
                            <div className="flex flex-row items-center gap-2">
                                <RabbitIcon className="h-4 w-4" aria-hidden />1 minute
                            </div>
                        </SelectItem>
                        <SelectItem value="0">
                            <div className="flex flex-row items-center gap-2">
                                <PauseIcon className="h-4 w-4" aria-hidden />
                                Pause
                            </div>
                        </SelectItem>
                    </SelectContent>
                </Select>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="shrink-0"
                                onClick={onRefresh}
                                disabled={refreshing}
                                aria-label="Refresh IPs"
                            >
                                <RefreshCwIcon className={cn('size-4', refreshing && 'animate-spin')} aria-hidden />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top">Refresh IPs</TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>
        </div>
    )
}

function LiveMultipleIpsEmptyCard() {
    return (
        <JutgeIllustratedEmptyState
            imageSrc="/jutge/thumbs-up.png"
            title="No multi-IP sign-ins"
            description="Every participant has signed in from a single IP address so far. This list updates when someone uses more than one IP during the exam."
        />
    )
}

function LiveAllIpsEmptyCard() {
    return (
        <JutgeIllustratedEmptyState
            imageSrc="/jutge/thumbs-up.png"
            title="No participants yet"
            description="The live roster is empty. Participant login and submission IPs will appear here once students join the exam."
        />
    )
}

function LiveParticipantIpList({ ips }: { ips: string[] }) {
    if (ips.length === 0) {
        return <p className="text-sm text-muted-foreground">—</p>
    }
    return (
        <ul className="flex list-none flex-col gap-1 p-0 text-sm">
            {ips.map((ip) => (
                <li key={ip}>{ip}</li>
            ))}
        </ul>
    )
}

function LiveMultipleIpStudentCard({ row }: { row: LiveMultipleIpRow }) {
    return (
        <Card className="w-full gap-0 border border-border py-0 shadow-sm">
            <CardContent className="grid gap-4 py-4 sm:grid-cols-2 sm:items-start">
                <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-base font-medium">{row.name}</p>
                    <p className="text-sm">
                        <EmailAddressText email={row.email} />
                    </p>
                </div>
                <ul className="flex min-w-0 flex-col gap-2">
                    {row.ips.map((entry) => (
                        <li
                            key={`${entry.ip}-${entry.at}`}
                            className="flex flex-col gap-0.5 rounded-lg border border-border/70 bg-muted/40 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
                        >
                            <span className="font-medium text-foreground">{entry.ip}</span>
                            <time className="text-muted-foreground tabular-nums" dateTime={entry.at}>
                                {formatLiveDateTimeSeconds(entry.at)}
                            </time>
                        </li>
                    ))}
                </ul>
            </CardContent>
        </Card>
    )
}

function LiveAllIpsTable({ rows }: { rows: LiveRosterEntry[] }) {
    const colDefs = useMemo<ColDef<LiveRosterEntry>[]>(
        () => [
            { field: 'name', flex: 1, minWidth: 120 },
            {
                field: 'email',
                flex: 1.4,
                minWidth: 160,
                cellRenderer: (params: { data: LiveRosterEntry }) => <EmailAddressText email={params.data.email} />,
            },
            {
                field: 'login_ips',
                headerName: 'Login IPs',
                flex: 1,
                minWidth: 140,
                autoHeight: true,
                wrapText: true,
                cellClass: 'leading-normal py-2',
                valueGetter: (params) => formatIpListForFilter(params.data?.login_ips),
                cellRenderer: (params: { data: LiveRosterEntry }) => (
                    <LiveParticipantIpList ips={params.data.login_ips} />
                ),
            },
            {
                field: 'submission_ips',
                headerName: 'Submission IPs',
                flex: 1,
                minWidth: 140,
                autoHeight: true,
                wrapText: true,
                cellClass: 'leading-normal py-2',
                valueGetter: (params) => formatIpListForFilter(params.data?.submission_ips),
                cellRenderer: (params: { data: LiveRosterEntry }) => (
                    <LiveParticipantIpList ips={params.data.submission_ips} />
                ),
            },
        ],
        [],
    )

    return (
        <div className={cn('min-w-0', '[&_.ag-cell]:overflow-visible', '[&_.ag-row]:items-start')}>
            <AgTableFull
                rowData={rows}
                columnDefs={colDefs}
                defaultColDef={liveAllIpsDefaultColDef}
                getRowId={(params: { data: LiveRosterEntry }) => params.data.email}
            />
        </div>
    )
}

export function LiveLoginsPage() {
    const session = useLiveSession()
    const [roster, setRoster] = useState<LiveRosterEntry[] | null>(null)
    const [multipleIpByEmail, setMultipleIpByEmail] = useState<Map<string, LiveMultipleIpRow> | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [speed, setSpeed] = useState<LiveLoginsRefreshSpeed>(() => readLiveLoginsRefreshSpeed())
    const [view, setView] = useState<LiveLoginsView>(() => readLiveLoginsView())

    const canLoad = !session.loading && session.role === 'tutor'

    const multipleIpRows = useMemo(
        () => (multipleIpByEmail ? [...multipleIpByEmail.values()] : null),
        [multipleIpByEmail],
    )

    const rosterWithIps = useMemo(() => (roster ? roster.filter(liveRosterEntryHasIps) : null), [roster])

    const multipleIpSummary = useMemo(() => {
        if (multipleIpRows === null || multipleIpRows.length === 0) return null
        return `${multipleIpRows.length} access${multipleIpRows.length === 1 ? '' : 'es'} with multiple IPs.`
    }, [multipleIpRows])

    const allIpsSummary = useMemo(() => {
        if (rosterWithIps === null || rosterWithIps.length === 0) return null
        return `${rosterWithIps.length} login${rosterWithIps.length === 1 ? '' : 's'}.`
    }, [rosterWithIps])

    const reload = useCallback(async () => {
        const next = await fetchLiveLoginsPageData()
        setRoster(next.roster)
        setMultipleIpByEmail(next.multipleIpByEmail)
    }, [])

    useEffect(() => {
        if (!canLoad) return
        let cancelled = false
        setLoading(true)
        void reload()
            .catch((loadError: unknown) => {
                if (!cancelled) setError(liveErrorMessage(loadError, 'Could not load IP control data.'))
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [canLoad, reload])

    const pollLogins = useCallback(() => {
        void reload().catch((loadError: unknown) =>
            setError(liveErrorMessage(loadError, 'Could not load IP control data.')),
        )
    }, [reload])

    useLiveRankingRefreshPoll(canLoad && roster !== null, speed, pollLogins)

    function refreshNow() {
        setError(null)
        setRefreshing(true)
        void reload()
            .catch((loadError: unknown) => setError(liveErrorMessage(loadError, 'Could not load IP control data.')))
            .finally(() => setRefreshing(false))
    }

    if (session.loading) return <LiveSpinner />
    if (session.role !== 'tutor') {
        if (!session.authenticated) {
            return (
                <LivePage>
                    <LiveSignInRequiredCard />
                </LivePage>
            )
        }
        return (
            <LivePage>
                <LiveNotice>Control is for tutors.</LiveNotice>
            </LivePage>
        )
    }

    return (
        <LivePage>
            <TabsRoot
                value={view}
                onValueChange={(value) => {
                    const next = parseLiveLoginsView(value)
                    setView(next)
                    writeLiveLoginsView(next)
                }}
                className="w-full gap-4"
            >
                <TabsList variant="segment" className={candySegmentTabsListClassName}>
                    <TabsTab value="multiple" className={candySegmentTabClassName}>
                        Multiple IPs
                    </TabsTab>
                    <TabsTab value="all" className={candySegmentTabClassName}>
                        All IPs
                    </TabsTab>
                    <TabsTab value="plagiarism" className={candySegmentTabClassName}>
                        Plagiarism
                    </TabsTab>
                    <TabsIndicator className={candyTabIndicatorClassName} />
                </TabsList>
                <TabsPanel value="multiple" className={liveLoginsIpPanelClassName}>
                    <LiveLoginsIpViewBar
                        speed={speed}
                        onSpeedChange={setSpeed}
                        onRefresh={refreshNow}
                        refreshing={refreshing}
                        summary={multipleIpSummary}
                    />
                    {error ? <LiveNotice>{error}</LiveNotice> : null}
                    {loading && roster === null ? <LiveSpinner /> : null}
                    {multipleIpRows && multipleIpRows.length > 0 ? (
                        <ul className="flex list-none flex-col gap-4">
                            {multipleIpRows.map((row) => (
                                <li key={row.email}>
                                    <LiveMultipleIpStudentCard row={row} />
                                </li>
                            ))}
                        </ul>
                    ) : null}
                    {multipleIpRows !== null && multipleIpRows.length === 0 ? <LiveMultipleIpsEmptyCard /> : null}
                </TabsPanel>
                <TabsPanel value="all" className={liveLoginsIpPanelClassName}>
                    <LiveLoginsIpViewBar
                        speed={speed}
                        onSpeedChange={setSpeed}
                        onRefresh={refreshNow}
                        refreshing={refreshing}
                        summary={allIpsSummary}
                    />
                    {error ? <LiveNotice>{error}</LiveNotice> : null}
                    {loading && roster === null ? <LiveSpinner /> : null}
                    {rosterWithIps && rosterWithIps.length > 0 ? <LiveAllIpsTable rows={rosterWithIps} /> : null}
                    {rosterWithIps !== null && rosterWithIps.length === 0 ? <LiveAllIpsEmptyCard /> : null}
                </TabsPanel>
                <TabsPanel value="plagiarism" className={smoothSegmentTabsPanelClassName}>
                    <p className="text-sm text-muted-foreground">To be done</p>
                </TabsPanel>
            </TabsRoot>
        </LivePage>
    )
}
