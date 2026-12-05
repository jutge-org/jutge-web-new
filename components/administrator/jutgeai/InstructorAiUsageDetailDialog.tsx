'use client'

import { AgTableAutoHeight } from '@/components/administrator/AgTable'
import { fetchAdminInstructorAiUsage } from '@/lib/administrator/client'
import { adminInstructorAiUsageQueryFromPeriod, type JutgeaiUsagePeriod } from '@/lib/administrator/jutgeaiUsagePeriod'
import { EmailAddressText } from '@/components/general/EmailAddressText'
import type {
    InstructorAiUsageByLabel,
    InstructorAiUsageByModel,
    InstructorAiUsageRow,
    LlmUsageAuditEntry,
} from '@/lib/jutge_api_client'
import dayjs from 'dayjs'
import { XIcon } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import SmoothButton from '@/components/smoothui/smooth-button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { PageSpinner } from '@/components/ClientGates'
import { formatTokenCount } from '@/lib/formatTokenCount'
import { cn } from '@/lib/utils'

function tokenCellFormatter(p: { value: number }) {
    return formatTokenCount(p.value)
}

function formatUsd(value: number | null | undefined): string {
    if (value == null || Number.isNaN(value)) return '—'
    return `$${Number(value).toFixed(2)}`
}

function formatTimestamp(value: string | null | undefined): string {
    if (!value) return '—'
    return dayjs(value).format('YYYY-MM-DD HH:mm:ss')
}

const modelColDefs = [
    { field: 'model', flex: 2, filter: false },
    { field: 'requests', width: 110, type: 'rightAligned', filter: false },
    { field: 'input_tokens', headerName: 'Tokens in', width: 110, type: 'rightAligned', filter: false, valueFormatter: tokenCellFormatter },
    { field: 'output_tokens', headerName: 'Tokens out', width: 110, type: 'rightAligned', filter: false, valueFormatter: tokenCellFormatter },
    {
        field: 'estimated_text_cost_usd',
        headerName: 'Est. cost',
        width: 120,
        type: 'rightAligned',
        filter: false,
        valueFormatter: (p: { data: InstructorAiUsageByModel }) => formatUsd(p.data.estimated_text_cost_usd),
    },
]

const labelColDefs = [
    { field: 'label', flex: 2, filter: false },
    { field: 'requests', width: 110, type: 'rightAligned', filter: false },
    { field: 'input_tokens', headerName: 'Tokens in', width: 110, type: 'rightAligned', filter: false, valueFormatter: tokenCellFormatter },
    { field: 'output_tokens', headerName: 'Tokens out', width: 110, type: 'rightAligned', filter: false, valueFormatter: tokenCellFormatter },
    {
        field: 'estimated_text_cost_usd',
        headerName: 'Est. cost',
        width: 120,
        type: 'rightAligned',
        filter: false,
        valueFormatter: (p: { data: InstructorAiUsageByLabel }) => formatUsd(p.data.estimated_text_cost_usd),
    },
]

const entryColDefs = [
    { field: 'label', flex: 1, minWidth: 120, filter: false },
    {
        field: 'created_at',
        headerName: 'Created',
        width: 168,
        filter: false,
        valueGetter: (p: { data: LlmUsageAuditEntry }) => formatTimestamp(p.data.created_at),
    },
    { field: 'model', flex: 1, minWidth: 140, filter: false },
    {
        field: 'duration',
        width: 96,
        type: 'rightAligned',
        filter: false,
        valueFormatter: (p: { data: LlmUsageAuditEntry }) => `${Number(p.data.duration).toFixed(3)}`,
    },
    { field: 'input_tokens', headerName: 'In', width: 88, type: 'rightAligned', filter: false, valueFormatter: tokenCellFormatter },
    { field: 'output_tokens', headerName: 'Out', width: 88, type: 'rightAligned', filter: false, valueFormatter: tokenCellFormatter },
    { field: 'finish_reason', headerName: 'Finish', width: 96, filter: false },
]

type InstructorAiUsageDetailDialogProps = {
    instructor: InstructorAiUsageRow | null
    period: JutgeaiUsagePeriod
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function InstructorAiUsageDetailDialog({
    instructor,
    period,
    open,
    onOpenChange,
}: InstructorAiUsageDetailDialogProps) {
    const [detailed, setDetailed] = useState<InstructorAiUsageRow | null>(null)
    const [entriesLoading, setEntriesLoading] = useState(false)

    useEffect(() => {
        if (!open || !instructor) {
            setDetailed(null)
            setEntriesLoading(false)
            return
        }

        setDetailed(instructor)
        let cancelled = false
        setEntriesLoading(true)

        void fetchAdminInstructorAiUsage({
            ...adminInstructorAiUsageQueryFromPeriod(period),
            user_id: instructor.user_id,
            include_entries: true,
        })
            .then((report) => {
                if (cancelled) return
                const match = report.instructors.find((row) => row.user_id === instructor.user_id) ?? report.instructors[0]
                if (match) setDetailed(match)
            })
            .catch(() => {
                if (!cancelled) toast.error('Could not load audit entries for this instructor.')
            })
            .finally(() => {
                if (!cancelled) setEntriesLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [open, instructor, period])

    const row = detailed ?? instructor
    const entries = useMemo(() => row?.entries ?? [], [row?.entries])

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[60rem]" onCloseAutoFocus={() => onOpenChange(false)}>
                <DialogHeader>
                    <DialogTitle>{row?.name ?? 'Instructor'}</DialogTitle>
                    <DialogDescription className="sr-only">JutgeAI usage for {row?.email}</DialogDescription>
                </DialogHeader>

                {row ? (
                    <ScrollArea className="max-h-[min(70vh,36rem)] pr-3">
                        <div className="flex flex-col gap-6 pb-2">
                            <dl className="grid gap-2 text-sm sm:grid-cols-2">
                                <DetailItem label="Username" value={row.username} />
                                <DetailItem
                                    label="Email"
                                    value={<EmailAddressText email={row.email} />}
                                />
                                <DetailItem label="User id" value={row.user_id} />
                                <DetailItem label="Requests" value={row.requests} />
                                <DetailItem label="Image requests" value={row.image_requests} />
                                <DetailItem label="Tokens in" value={formatTokenCount(row.input_tokens)} />
                                <DetailItem label="Tokens out" value={formatTokenCount(row.output_tokens)} />
                                <DetailItem
                                    label="Est. text cost"
                                    value={formatUsd(row.estimated_text_cost_usd)}
                                />
                                <DetailItem label="First request" value={formatTimestamp(row.first_request_at)} />
                                <DetailItem label="Last request" value={formatTimestamp(row.last_request_at)} />
                            </dl>

                            <Section title="By model">
                                <AgTableAutoHeight rowData={row.by_model} columnDefs={modelColDefs} />
                            </Section>

                            <Section title="By label">
                                <AgTableAutoHeight rowData={row.by_label} columnDefs={labelColDefs} />
                            </Section>

                            <Section title="Audit log">
                                {entriesLoading ? (
                                    <div className="flex justify-center py-8">
                                        <PageSpinner />
                                    </div>
                                ) : entries.length > 0 ? (
                                    <AgTableAutoHeight rowData={entries} columnDefs={entryColDefs} />
                                ) : (
                                    <p className="text-sm text-muted-foreground">No audit entries in this report.</p>
                                )}
                            </Section>
                        </div>
                    </ScrollArea>
                ) : null}

                <SmoothButton
                    type="button"
                    color="blue"
                    variant="candy"
                    size="xs"
                    className="w-full"
                    onClick={() => onOpenChange(false)}
                >
                    <XIcon />
                    Close
                </SmoothButton>
            </DialogContent>
        </Dialog>
    )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section>
            <h3 className="mb-2 text-sm font-semibold">{title}</h3>
            {children}
        </section>
    )
}

function DetailItem({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className={cn(typeof value === 'number' && 'tabular-nums')}>{value ?? '—'}</dd>
        </div>
    )
}