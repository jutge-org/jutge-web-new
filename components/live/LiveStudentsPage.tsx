'use client'

import type { ColDef, RowClickedEvent } from 'ag-grid-community'
import { CheckIcon, CircleCheckIcon, ClockPlusIcon, EyeIcon } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { toast } from 'sonner'

import { AgTableFull } from '@/components/administrator/AgTable'
import { EmailAddressText } from '@/components/general/EmailAddressText'
import { LiveNotice, LivePage, LiveSpinner } from '@/components/live/LiveChrome'
import { LiveSignInRequiredCard } from '@/components/live/LiveSignInRequiredCard'
import { ProfileFormRow } from '@/components/profile/ProfileFormRow'
import { useLiveSession } from '@/components/live/LiveSessionProvider'
import { useSiteMode } from '@/components/SiteModeProvider'
import AnimatedToggle, { XS_BLUE_CANDY_MORPH_TOGGLE } from '@/components/smoothui/animated-toggle'
import SmoothButton from '@/components/smoothui/smooth-button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LiveParticipantStatBadges } from '@/components/live/LiveParticipantStatBadges'
import {
    fetchLiveRoster,
    formatLiveDateTime,
    liveErrorMessage,
    liveRosterParticipantStats,
    type LiveRosterEntry,
    type LiveRosterParticipantStats,
} from '@/lib/data/liveExam'
import jutge from '@/lib/jutge'
import { supervisionHref } from '@/lib/supervision'
import { cn } from '@/lib/utils'

const defaultColDef: ColDef<LiveRosterEntry> = {
    sortable: true,
    filter: true,
    resizable: false,
}

const yesNoFilterParams = {
    filterOptions: ['equals', 'notEqual'] as const,
    defaultOption: 'equals',
    maxNumConditions: 1,
}

function flagCell(value: number | null | undefined): string {
    return value ? 'Yes' : 'No'
}

/** Wide enough for header labels plus the column filter control (cells are only Yes/No). */
const ROSTER_FLAG_COLUMN_WIDTH = 116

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

type LiveStudentsToolbarProps = {
    pending: boolean
    stats: LiveRosterParticipantStats | null
    onApplyAll: (minutes: number) => Promise<boolean>
}

type LiveTimeUnit = 'minutes' | 'hours' | 'days'
type LiveTimeDirection = 'add' | 'remove'

const LIVE_TIME_UNIT_MINUTES: Record<LiveTimeUnit, number> = {
    minutes: 1,
    hours: 60,
    days: 24 * 60,
}

function liveSignedTimeMinutes(amount: number, unit: LiveTimeUnit, direction: LiveTimeDirection): number {
    const magnitude = Math.abs(amount) * LIVE_TIME_UNIT_MINUTES[unit]
    if (magnitude === 0) return 0
    return direction === 'remove' ? -magnitude : magnitude
}

function parseLiveTimeAmount(event: ChangeEvent<HTMLInputElement>): number {
    const next = Number(event.target.value)
    if (Number.isNaN(next)) return 0
    return Math.max(0, Math.abs(next))
}

type LiveAddTimeFieldProps = {
    amountId: string
    amount: number
    unit: LiveTimeUnit
    direction: LiveTimeDirection
    disabled?: boolean
    onAmountChange: (amount: number) => void
    onUnitChange: (unit: LiveTimeUnit) => void
    onDirectionChange: (direction: LiveTimeDirection) => void
}

function LiveAddTimeField({
    amountId,
    amount,
    unit,
    direction,
    disabled,
    onAmountChange,
    onUnitChange,
    onDirectionChange,
}: LiveAddTimeFieldProps) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            <Select
                value={direction}
                disabled={disabled}
                onValueChange={(value) => onDirectionChange(value as LiveTimeDirection)}
            >
                <SelectTrigger className="w-[6.5rem]" aria-label="Add or remove time">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="add">Add</SelectItem>
                    <SelectItem value="remove">Remove</SelectItem>
                </SelectContent>
            </Select>
            <Input
                id={amountId}
                type="number"
                className="w-24 tabular-nums"
                min={0}
                step={1}
                value={amount}
                disabled={disabled}
                onChange={(event) => onAmountChange(parseLiveTimeAmount(event))}
            />
            <Select value={unit} disabled={disabled} onValueChange={(value) => onUnitChange(value as LiveTimeUnit)}>
                <SelectTrigger className="w-[7.5rem]" aria-label="Time unit">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="minutes">Minutes</SelectItem>
                    <SelectItem value="hours">Hours</SelectItem>
                    <SelectItem value="days">Days</SelectItem>
                </SelectContent>
            </Select>
        </div>
    )
}

function LiveStudentsToolbar({ pending, stats, onApplyAll }: LiveStudentsToolbarProps) {
    const [open, setOpen] = useState(false)
    const [timeAmount, setTimeAmount] = useState(5)
    const [timeUnit, setTimeUnit] = useState<LiveTimeUnit>('minutes')
    const [timeDirection, setTimeDirection] = useState<LiveTimeDirection>('add')
    const [confirmed, setConfirmed] = useState(false)

    useEffect(() => {
        if (!open) setConfirmed(false)
    }, [open])

    useEffect(() => {
        setConfirmed(false)
    }, [timeAmount, timeUnit, timeDirection])

    async function submit(event: FormEvent) {
        event.preventDefault()
        if (!confirmed) {
            setConfirmed(true)
            return
        }
        const ok = await onApplyAll(liveSignedTimeMinutes(timeAmount, timeUnit, timeDirection))
        if (!ok) return
        toast.success('Exam time updated for all participants.')
        setOpen(false)
        setTimeAmount(5)
        setTimeUnit('minutes')
        setTimeDirection('add')
        setConfirmed(false)
    }

    return (
        <div className="flex flex-row flex-wrap items-center gap-2">
            <SmoothButton
                color="blue"
                size="xs"
                type="button"
                variant="candy"
                disabled={pending}
                onClick={() => setOpen(true)}
                className="w-36"
            >
                <ClockPlusIcon className="size-4" aria-hidden />
                Change time to all
            </SmoothButton>
            <div className="flex-grow" />
            {stats ? <LiveParticipantStatBadges stats={stats} /> : null}
            <Dialog
                open={open}
                onOpenChange={(next) => {
                    setOpen(next)
                    if (!next) {
                        setTimeAmount(5)
                        setTimeUnit('minutes')
                        setTimeDirection('add')
                        setConfirmed(false)
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
                        <DialogHeader>
                            <DialogTitle>Change time to all participants</DialogTitle>
                        </DialogHeader>
                        <div className="flex flex-col gap-2 mt-4">
                            <Label htmlFor="all-time-amount">Adjust time</Label>
                            <LiveAddTimeField
                                amountId="all-time-amount"
                                amount={timeAmount}
                                unit={timeUnit}
                                direction={timeDirection}
                                disabled={pending}
                                onAmountChange={setTimeAmount}
                                onUnitChange={setTimeUnit}
                                onDirectionChange={setTimeDirection}
                            />
                        </div>
                        <SmoothButton
                            className="w-full mt-4"
                            color={confirmed ? 'green' : 'blue'}
                            disabled={pending}
                            loading={pending}
                            type="submit"
                            variant="candy"
                            aria-live="polite"
                        >
                            {confirmed ? (
                                <CircleCheckIcon className="size-4" aria-hidden />
                            ) : (
                                <ClockPlusIcon className="size-4" aria-hidden />
                            )}
                            {pending
                                ? 'Updating…'
                                : confirmed
                                  ? 'Yes, change time for all'
                                  : 'Change time to all participants'}
                        </SmoothButton>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    )
}

type LiveStudentManageDialogProps = {
    student: LiveRosterEntry | null
    open: boolean
    onOpenChange: (open: boolean) => void
    contest: boolean
    pending: boolean
    onRun: (action: () => Promise<void>) => Promise<boolean>
}

function LiveStudentManageDialog({
    student,
    open,
    onOpenChange,
    contest,
    pending,
    onRun,
}: LiveStudentManageDialogProps) {
    const [finished, setFinished] = useState(false)
    const [banned, setBanned] = useState(false)
    const [invited, setInvited] = useState(false)
    const [timeAmount, setTimeAmount] = useState(0)
    const [timeUnit, setTimeUnit] = useState<LiveTimeUnit>('minutes')
    const [timeDirection, setTimeDirection] = useState<LiveTimeDirection>('add')
    const [confirmed, setConfirmed] = useState(false)

    const minutesDelta = liveSignedTimeMinutes(timeAmount, timeUnit, timeDirection)

    useEffect(() => {
        if (!open || !student) return
        setFinished(!!student.finished)
        setBanned(!!student.banned)
        setInvited(!!student.invited)
        setTimeAmount(0)
        setTimeUnit('minutes')
        setTimeDirection('add')
        setConfirmed(false)
    }, [open, student])

    useEffect(() => {
        if (!open) setConfirmed(false)
    }, [open])

    useEffect(() => {
        setConfirmed(false)
    }, [finished, banned, invited, timeAmount, timeUnit, timeDirection])

    if (!student) return null

    const rosterEntry = student

    const dirty =
        finished !== !!student.finished ||
        banned !== !!student.banned ||
        (contest && invited !== !!student.invited) ||
        minutesDelta !== 0

    async function applyChanges(event: FormEvent) {
        event.preventDefault()
        if (!dirty) return
        if (!confirmed) {
            setConfirmed(true)
            return
        }
        const email = rosterEntry.email
        const wasFinished = !!rosterEntry.finished
        const wasBanned = !!rosterEntry.banned
        const wasInvited = !!rosterEntry.invited
        const ok = await onRun(async () => {
            if (finished !== wasFinished) {
                if (finished) await jutge.tutor.examctl.finish({ email })
                else await jutge.tutor.examctl.unfinish({ email })
            }
            if (banned !== wasBanned) {
                if (banned) await jutge.tutor.examctl.ban({ email, reason_ban: '' })
                else await jutge.tutor.examctl.unban({ email })
            }
            if (contest && invited !== wasInvited) {
                if (invited) await jutge.tutor.examctl.invite({ email })
                else await jutge.tutor.examctl.uninvite({ email })
            }
            if (minutesDelta !== 0) {
                await jutge.tutor.examctl.addStudentMinutes({
                    email,
                    minutes: minutesDelta,
                    reason_inc: '',
                })
            }
        })
        if (!ok) return
        toast.success('Participant properties updated.')
        onOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                <form className="flex flex-col gap-4" onSubmit={(event) => void applyChanges(event)}>
                    <DialogHeader>
                        <DialogTitle>Participant properties</DialogTitle>
                    </DialogHeader>
                    <dl className="divide-y divide-border overflow-hidden rounded-lg border border-border [&>*]:px-3">
                        <ProfileFormRow label="Name">
                            <p className="text-sm">{student.name || '—'}</p>
                        </ProfileFormRow>
                        <ProfileFormRow label="Email">
                            <p className="text-sm">
                                <EmailAddressText email={student.email} />
                            </p>
                        </ProfileFormRow>
                        <ProfileFormRow label="Start time">
                            <p className="text-sm tabular-nums">
                                {student.start_time ? formatLiveDateTime(student.start_time) : '—'}
                            </p>
                        </ProfileFormRow>
                        <ProfileFormRow label="End time">
                            <p className="text-sm tabular-nums">
                                {student.end_time ? formatLiveDateTime(student.end_time) : '—'}
                            </p>
                        </ProfileFormRow>
                        <ProfileFormRow label="Submission IPs" alignStart>
                            <LiveParticipantIpList ips={student.submission_ips} />
                        </ProfileFormRow>
                        <ProfileFormRow label="Login IPs" alignStart>
                            <LiveParticipantIpList ips={student.login_ips} />
                        </ProfileFormRow>
                        <ProfileFormRow label="Entered">
                            <div className="flex items-center gap-2">
                                <AnimatedToggle
                                    {...XS_BLUE_CANDY_MORPH_TOGGLE}
                                    checked={!!student.entered}
                                    disabled
                                    label="Entered"
                                />
                                <span className="text-sm text-muted-foreground">{student.entered ? 'Yes' : 'No'}</span>
                            </div>
                        </ProfileFormRow>
                        <ProfileFormRow label="Finished">
                            <div className="flex items-center gap-2">
                                <AnimatedToggle
                                    {...XS_BLUE_CANDY_MORPH_TOGGLE}
                                    checked={finished}
                                    disabled={pending}
                                    label="Finished"
                                    onChange={setFinished}
                                />
                                <span className="text-sm text-muted-foreground">{finished ? 'Yes' : 'No'}</span>
                            </div>
                        </ProfileFormRow>
                        <ProfileFormRow label="Banned">
                            <div className="flex items-center gap-2">
                                <AnimatedToggle
                                    {...XS_BLUE_CANDY_MORPH_TOGGLE}
                                    checked={banned}
                                    disabled={pending}
                                    label="Banned"
                                    onChange={setBanned}
                                />
                                <span className="text-sm text-muted-foreground">{banned ? 'Yes' : 'No'}</span>
                            </div>
                        </ProfileFormRow>
                        {contest ? (
                            <ProfileFormRow label="Invited">
                                <div className="flex items-center gap-2">
                                    <AnimatedToggle
                                        {...XS_BLUE_CANDY_MORPH_TOGGLE}
                                        checked={invited}
                                        disabled={pending}
                                        label="Invited"
                                        onChange={setInvited}
                                    />
                                    <span className="text-sm text-muted-foreground">{invited ? 'Yes' : 'No'}</span>
                                </div>
                            </ProfileFormRow>
                        ) : null}
                        <ProfileFormRow label="Adjust time" htmlFor="student-time-amount">
                            <LiveAddTimeField
                                amountId="student-time-amount"
                                amount={timeAmount}
                                unit={timeUnit}
                                direction={timeDirection}
                                disabled={pending}
                                onAmountChange={setTimeAmount}
                                onUnitChange={setTimeUnit}
                                onDirectionChange={setTimeDirection}
                            />
                        </ProfileFormRow>
                    </dl>
                    <SmoothButton
                        className="w-full"
                        color={confirmed ? 'green' : 'blue'}
                        disabled={pending || !dirty}
                        loading={pending}
                        type="submit"
                        variant="candy"
                        aria-live="polite"
                    >
                        {confirmed ? (
                            <CircleCheckIcon className="size-4" aria-hidden />
                        ) : (
                            <CheckIcon className="size-4" aria-hidden />
                        )}
                        {pending ? 'Applying…' : confirmed ? 'Yes, apply changes' : 'Apply'}
                    </SmoothButton>
                    <SmoothButton asChild color="accent" variant="candy" className="w-full gap-2">
                        <Link href={supervisionHref('', student.email, 'exam')}>
                            <EyeIcon className="size-4" aria-hidden />
                            Supervision
                        </Link>
                    </SmoothButton>
                </form>
            </DialogContent>
        </Dialog>
    )
}

type LiveStudentsTableProps = {
    rows: LiveRosterEntry[]
    contest: boolean
    onRowOpen: (row: LiveRosterEntry) => void
}

function LiveStudentsTable({ rows, contest, onRowOpen }: LiveStudentsTableProps) {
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
                field: 'end_time',
                headerName: 'End',
                width: 168,
                valueGetter: (params) => {
                    const value = params.data?.end_time
                    if (!value) return '—'
                    return formatLiveDateTime(value)
                },
                cellClass: 'tabular-nums',
            },
            {
                field: 'entered',
                width: ROSTER_FLAG_COLUMN_WIDTH,
                valueGetter: (params) => flagCell(params.data?.entered),
                filter: 'agTextColumnFilter',
                filterParams: yesNoFilterParams,
            },
            {
                field: 'finished',
                width: ROSTER_FLAG_COLUMN_WIDTH,
                valueGetter: (params) => flagCell(params.data?.finished),
                filter: 'agTextColumnFilter',
                filterParams: yesNoFilterParams,
            },
            {
                field: 'banned',
                width: ROSTER_FLAG_COLUMN_WIDTH,
                valueGetter: (params) => flagCell(params.data?.banned),
                filter: 'agTextColumnFilter',
                filterParams: yesNoFilterParams,
            },
            {
                field: 'invited',
                width: ROSTER_FLAG_COLUMN_WIDTH,
                hide: !contest,
                valueGetter: (params) => flagCell(params.data?.invited),
                filter: 'agTextColumnFilter',
                filterParams: yesNoFilterParams,
            },
        ],
        [contest],
    )

    const onRowClicked = useCallback(
        (event: RowClickedEvent<LiveRosterEntry>) => {
            if (event.data) onRowOpen(event.data)
        },
        [onRowOpen],
    )

    return (
        <div className={cn('min-w-0', '[&_.ag-cell]:overflow-visible', '[&_.ag-row]:cursor-pointer')}>
            <AgTableFull
                rowData={rows}
                columnDefs={colDefs}
                defaultColDef={defaultColDef}
                getRowId={(params: { data: LiveRosterEntry }) => params.data.email}
                onRowClicked={onRowClicked}
            />
        </div>
    )
}

export function LiveStudentsPage() {
    const site = useSiteMode()
    const session = useLiveSession()
    const [rows, setRows] = useState<LiveRosterEntry[] | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [manageStudent, setManageStudent] = useState<LiveRosterEntry | null>(null)
    const [manageOpen, setManageOpen] = useState(false)
    const [pending, setPending] = useState(false)
    const contest = site.kind === 'contest'
    const participantStats = useMemo(
        () => (rows === null ? null : liveRosterParticipantStats(rows)),
        [rows],
    )

    async function reload() {
        const roster = await fetchLiveRoster()
        setRows(roster)
        if (manageStudent) {
            const updated = roster.find((row) => row.email === manageStudent.email)
            if (updated) setManageStudent(updated)
        }
    }

    useEffect(() => {
        if (session.loading || session.role !== 'tutor') return
        let cancelled = false
        void reload().catch((loadError: unknown) => {
            if (!cancelled) setError(liveErrorMessage(loadError, 'Could not load the roster.'))
        })
        return () => {
            cancelled = true
        }
    }, [session.loading, session.role])

    async function run(action: () => Promise<void>): Promise<boolean> {
        setPending(true)
        setError(null)
        try {
            await action()
            await reload()
            return true
        } catch (actionError) {
            setError(liveErrorMessage(actionError, 'The action failed.'))
            return false
        } finally {
            setPending(false)
        }
    }

    const openRow = useCallback((row: LiveRosterEntry) => {
        setManageStudent(row)
        setManageOpen(true)
    }, [])

    const applyAllMinutes = useCallback(
        (minutes: number) =>
            run(() =>
                jutge.tutor.examctl.addMinutes({
                    minutes,
                    reason_inc: '',
                }),
            ),
        [],
    )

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
                <LiveNotice>The roster is for tutors.</LiveNotice>
            </LivePage>
        )
    }

    return (
        <LivePage>
            <LiveStudentsToolbar pending={pending} stats={participantStats} onApplyAll={applyAllMinutes} />
            {error ? <LiveNotice>{error}</LiveNotice> : null}
            {rows === null ? <LiveSpinner /> : null}
            {rows ? <LiveStudentsTable rows={rows} contest={contest} onRowOpen={openRow} /> : null}
            <LiveStudentManageDialog
                student={manageStudent}
                open={manageOpen}
                onOpenChange={setManageOpen}
                contest={contest}
                pending={pending}
                onRun={(action) => run(action)}
            />
        </LivePage>
    )
}
