import type { AdminInstructorAiUsageQuery } from '@/lib/administrator/client'
import dayjs from 'dayjs'

export type JutgeaiUsagePeriod = {
    from?: Date
    to?: Date
}

export function adminInstructorAiUsageQueryFromPeriod(period: JutgeaiUsagePeriod): AdminInstructorAiUsageQuery {
    const query: AdminInstructorAiUsageQuery = {}
    if (period.from) {
        query.from = dayjs(period.from).startOf('day').toISOString()
    }
    if (period.to) {
        query.to = dayjs(period.to).add(1, 'day').startOf('day').toISOString()
    }
    return query
}

export function formatJutgeaiUsagePeriodLabel(period: JutgeaiUsagePeriod): string {
    if (!period.from && !period.to) return 'All time'
    const from = period.from ? dayjs(period.from).format('YYYY-MM-DD') : '…'
    const to = period.to ? dayjs(period.to).format('YYYY-MM-DD') : '…'
    return `${from} – ${to}`
}