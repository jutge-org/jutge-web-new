'use client'

import { AgTableFull } from '@/components/administrator/AgTable'
import { InstructorAiUsageDetailDialog } from '@/components/administrator/jutgeai/InstructorAiUsageDetailDialog'
import { AdministratorJutgeaiPeriodDialog } from '@/components/administrator/jutgeai/AdministratorJutgeaiPeriodDialog'
import { PageSpinner } from '@/components/ClientGates'
import { fetchAdminInstructorAiUsage } from '@/lib/administrator/client'
import {
    adminInstructorAiUsageQueryFromPeriod,
    formatJutgeaiUsagePeriodLabel,
    type JutgeaiUsagePeriod,
} from '@/lib/administrator/jutgeaiUsagePeriod'
import { emailRenderer } from '@/lib/administrator/grid-renderers'
import type { InstructorAiUsageReport, InstructorAiUsageRow } from '@/lib/jutge_api_client'
import type { RowClickedEvent } from 'ag-grid-community'
import dayjs from 'dayjs'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { formatTokenCount } from '@/lib/formatTokenCount'
import { cn } from '@/lib/utils'

function formatUsd(value: number | null | undefined): string {
    if (value == null || Number.isNaN(value)) return '—'
    return `$${Number(value).toFixed(2)}`
}

function formatDate(value: string | null | undefined): string {
    if (!value) return '—'
    return dayjs(value).format('YYYY-MM-DD')
}

function formatTimestamp(value: string | null | undefined): string {
    if (!value) return '—'
    return dayjs(value).format('YYYY-MM-DD HH:mm')
}

function maybePricingWarningToast(data: InstructorAiUsageReport) {
    if (data.models_in_usage_without_pricing.length === 0) return
    toast.warning(
        `Missing OpenRouter pricing for models used in this report: ${data.models_in_usage_without_pricing.join(', ')}. Costs exclude those models. Prices as of ${formatTimestamp(data.prices_fetched_at)}.`,
    )
}

export default function AdministratorJutgeaiView() {
    const [report, setReport] = useState<InstructorAiUsageReport | null>(null)
    const [loading, setLoading] = useState(true)
    const [period, setPeriod] = useState<JutgeaiUsagePeriod>({})
    const [periodDialogOpen, setPeriodDialogOpen] = useState(false)
    const [selected, setSelected] = useState<InstructorAiUsageRow | null>(null)
    const [dialogOpen, setDialogOpen] = useState(false)

    const loadReport = useCallback(async (nextPeriod: JutgeaiUsagePeriod) => {
        setLoading(true)
        try {
            const data = await fetchAdminInstructorAiUsage(adminInstructorAiUsageQueryFromPeriod(nextPeriod))
            setReport(data)
            maybePricingWarningToast(data)
        } catch {
            toast.error('Could not load JutgeAI usage report.')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        void loadReport(period)
    }, [period, loadReport])

    const colDefs = useMemo(
        () => [
            { field: 'username', width: 180, filter: true },
            {
                field: 'email',
                flex: 1,
                filter: true,
                cellRenderer: emailRenderer('email'),
                valueGetter: (params: { data: InstructorAiUsageRow }) => params.data.email,
            },
            { field: 'requests', width: 110, type: 'rightAligned', filter: false },
            {
                field: 'input_tokens',
                headerName: 'Tokens in',
                width: 120,
                type: 'rightAligned',
                filter: false,
                valueFormatter: (p: { value: number }) => formatTokenCount(p.value),
            },
            {
                field: 'output_tokens',
                headerName: 'Tokens out',
                width: 120,
                type: 'rightAligned',
                filter: false,
                valueFormatter: (p: { value: number }) => formatTokenCount(p.value),
            },
            { field: 'image_requests', headerName: 'Images', width: 100, type: 'rightAligned', filter: false },
            {
                field: 'estimated_text_cost_usd',
                headerName: 'Est. cost (USD)',
                width: 130,
                type: 'rightAligned',
                filter: false,
                valueFormatter: (p: { data: InstructorAiUsageRow }) => formatUsd(p.data.estimated_text_cost_usd),
            },
            {
                field: 'first_request_at',
                headerName: 'First',
                width: 112,
                filter: false,
                valueGetter: (p: { data: InstructorAiUsageRow }) => formatDate(p.data.first_request_at),
            },
            {
                field: 'last_request_at',
                headerName: 'Last',
                width: 112,
                filter: false,
                valueGetter: (p: { data: InstructorAiUsageRow }) => formatDate(p.data.last_request_at),
            },
        ],
        [],
    )

    const onRowClicked = useCallback((event: RowClickedEvent<InstructorAiUsageRow>) => {
        const target = event.event?.target
        if (target instanceof HTMLElement && target.closest('a')) return
        if (!event.data) return
        setSelected(event.data)
        setDialogOpen(true)
    }, [])

    if (report === null && loading) {
        return <PageSpinner />
    }

    if (report === null) {
        return <p className="text-sm text-muted-foreground">Could not load JutgeAI usage report.</p>
    }

    const { totals, instructors, generated_at } = report

    return (
        <>
            <div className="mb-4 rounded-lg border p-3 text-sm">
                <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
                    <span>Period: {formatJutgeaiUsagePeriodLabel(period)}</span>
                    <span>
                        {totals.instructors_with_usage} of {totals.instructor_count} instructors with usage
                    </span>
                    <span>{totals.requests} requests</span>
                    <span>Est. total {formatUsd(totals.estimated_text_cost_usd)}</span>
                    <span className="sm:ml-auto">Report {formatTimestamp(generated_at)}</span>
                </div>
            </div>

            <div className={cn('min-w-0', loading && 'pointer-events-none opacity-60', '[&_.ag-row]:cursor-pointer')}>
                <AgTableFull
                    rowData={instructors}
                    columnDefs={colDefs}
                    getRowId={(params: { data: InstructorAiUsageRow }) => params.data.user_id}
                    onRowClicked={onRowClicked}
                />
            </div>

            <InstructorAiUsageDetailDialog
                instructor={selected}
                period={period}
                open={dialogOpen}
                onOpenChange={(open) => {
                    setDialogOpen(open)
                    if (!open) setSelected(null)
                }}
            />

            <AdministratorJutgeaiPeriodDialog
                open={periodDialogOpen}
                onOpenChange={setPeriodDialogOpen}
                period={period}
                onAccept={setPeriod}
            />
        </>
    )
}