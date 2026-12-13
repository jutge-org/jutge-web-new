'use client'

import { Card, CardContent } from '@/components/ui/card'
import {
    apiConnectionStatusIndicator,
    apiConnectionStatusLabel,
    useApiEndpointStatuses,
} from '@/lib/apiEndpointProbe'
import { CONTEST_API_URL, EXAM_API_URL, NORMAL_API_URL } from '@/lib/siteMode'
import { cn } from '@/lib/utils'

/** Signed-out exam/contest home: API probe card labeled “Dev”. */
export const SHOW_LIVE_GUEST_DEV_CARD = false

/** Signed-in student dashboard: collapsible YAML dump labeled “Dev”. */
export const SHOW_LIVE_STUDENT_DASHBOARD_DEV = false

const JUTGE_API_ENDPOINTS = [
    { baseUrl: NORMAL_API_URL },
    { baseUrl: EXAM_API_URL },
    { baseUrl: CONTEST_API_URL },
] as const

const JUTGE_API_BASE_URLS = JUTGE_API_ENDPOINTS.map(({ baseUrl }) => baseUrl)

function apiEndpointHostname(baseUrl: string): string {
    try {
        return new URL(baseUrl).hostname
    } catch {
        return baseUrl
    }
}

export function ApiStatusCard({ className }: { className?: string }) {
    const statusByUrl = useApiEndpointStatuses(JUTGE_API_BASE_URLS)

    return (
        <Card className={cn('w-full border border-border py-0 shadow-sm ring-0', className)}>
            <CardContent className="px-4 py-2">
                <div className="flex items-center gap-3">
                    <ul className="flex min-w-0 flex-1 flex-nowrap items-center justify-evenly gap-3 overflow-x-auto text-sm">
                        {JUTGE_API_ENDPOINTS.map(({ baseUrl }) => {
                            const name = apiEndpointHostname(baseUrl)
                            const status = statusByUrl[baseUrl] ?? 'pending'
                            const indicator = apiConnectionStatusIndicator(status)
                            const statusLabel = apiConnectionStatusLabel(status)

                            return (
                                <li key={name} className="flex items-center gap-2">
                                    <span aria-hidden>{indicator}</span>
                                    <span>
                                        <span className="sr-only">{statusLabel}: </span>
                                        {name}
                                    </span>
                                </li>
                            )
                        })}
                    </ul>
                    <span className="shrink-0 text-sm text-muted-foreground">Dev</span>
                </div>
            </CardContent>
        </Card>
    )
}