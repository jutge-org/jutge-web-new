'use client'

import { useEffect, useState } from 'react'

export type ApiConnectionStatus = 'pending' | 'ok' | 'error'

export function dirProbeUrl(apiBaseUrl: string): string {
    return `${apiBaseUrl.replace(/\/$/, '')}/dir`
}

export async function probeApiConnection(apiBaseUrl: string, signal: AbortSignal): Promise<boolean> {
    try {
        const response = await fetch(dirProbeUrl(apiBaseUrl), { method: 'GET', signal })
        return response.ok
    } catch {
        return false
    }
}

export function apiConnectionStatusIndicator(status: ApiConnectionStatus): string {
    if (status === 'ok') return '🟢'
    if (status === 'error') return '🔴'
    return '⚪'
}

export function apiConnectionStatusLabel(status: ApiConnectionStatus): string {
    if (status === 'ok') return 'Connection granted'
    if (status === 'error') return 'Connection not granted'
    return 'Checking connection'
}

export function useApiEndpointStatuses(baseUrls: readonly string[]): Record<string, ApiConnectionStatus> {
    const [statusByUrl, setStatusByUrl] = useState<Record<string, ApiConnectionStatus>>(() =>
        Object.fromEntries(baseUrls.map((url) => [url, 'pending'])),
    )

    useEffect(() => {
        const controller = new AbortController()

        void (async () => {
            const results = await Promise.all(
                baseUrls.map(async (baseUrl) => {
                    const ok = await probeApiConnection(baseUrl, controller.signal)
                    return [baseUrl, ok ? 'ok' : 'error'] as const
                }),
            )
            if (controller.signal.aborted) return
            setStatusByUrl(Object.fromEntries(results))
        })()

        return () => controller.abort()
    }, [baseUrls.join('\0')])

    return statusByUrl
}