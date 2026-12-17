import {
    fetchAdminStatsCounters,
    fetchAdminStatsDistributionOfCompilers,
    fetchAdminStatsDistributionOfDomains,
    fetchAdminStatsDistributionOfProglangs,
    fetchAdminStatsDistributionOfSubmissionsByHour,
    fetchAdminStatsDistributionOfSubmissionsByWeekday,
    fetchAdminStatsDistributionOfSubmissionsByYear,
    fetchAdminStatsDistributionOfUsersByCountry,
    fetchAdminStatsDistributionOfUsersBySubmissions,
    fetchAdminStatsDistributionOfUsersByYear,
    fetchAdminStatsDistributionOfVerdicts,
    fetchProblemPopularityBuckets,
} from '@/lib/administrator/client'
import type { Distribution, ProblemPopularityBucketEntry } from '@/lib/jutge_api_client'

export const STATISTICS_JUTGE_AI_CONTEXT_STORAGE_KEY = 'jutge.administrator.statisticsJutgeAi.context'

export const ADMIN_STATISTICS_JUTGE_AI_MODEL = 'openai/gpt-6-luna'

export type StatisticsJutgeAiSnapshot = {
    capturedAt: string
    counters: Distribution
    compilers: Distribution
    verdicts: Distribution
    proglangs: Distribution
    usersByCountry: Distribution
    submissionsByYear: Distribution
    registeredUsersByYear: Distribution
    submissionsByWeekday: Distribution
    submissionsByHour: Distribution
    usersBySubmissions: Distribution
    domains: Distribution
    problemPopularity: ProblemPopularityBucketEntry[]
}

export type StatisticsJutgeAiContext = {
    snapshot: StatisticsJutgeAiSnapshot
}

export async function fetchStatisticsJutgeAiSnapshot(): Promise<StatisticsJutgeAiSnapshot> {
    const [
        counters,
        compilers,
        verdicts,
        proglangs,
        usersByCountry,
        submissionsByYear,
        registeredUsersByYear,
        submissionsByWeekday,
        submissionsByHour,
        usersBySubmissions,
        domains,
        problemPopularity,
    ] = await Promise.all([
        fetchAdminStatsCounters(),
        fetchAdminStatsDistributionOfCompilers(),
        fetchAdminStatsDistributionOfVerdicts(),
        fetchAdminStatsDistributionOfProglangs(),
        fetchAdminStatsDistributionOfUsersByCountry(),
        fetchAdminStatsDistributionOfSubmissionsByYear(),
        fetchAdminStatsDistributionOfUsersByYear(),
        fetchAdminStatsDistributionOfSubmissionsByWeekday(),
        fetchAdminStatsDistributionOfSubmissionsByHour(),
        fetchAdminStatsDistributionOfUsersBySubmissions(100),
        fetchAdminStatsDistributionOfDomains(),
        fetchProblemPopularityBuckets(),
    ])

    return {
        capturedAt: new Date().toISOString(),
        counters,
        compilers,
        verdicts,
        proglangs,
        usersByCountry,
        submissionsByYear,
        registeredUsersByYear,
        submissionsByWeekday,
        submissionsByHour,
        usersBySubmissions,
        domains,
        problemPopularity,
    }
}

export function saveStatisticsJutgeAiContext(context: StatisticsJutgeAiContext): void {
    sessionStorage.setItem(STATISTICS_JUTGE_AI_CONTEXT_STORAGE_KEY, JSON.stringify(context))
}

export function readStatisticsJutgeAiContext(): StatisticsJutgeAiContext | null {
    try {
        const raw = sessionStorage.getItem(STATISTICS_JUTGE_AI_CONTEXT_STORAGE_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw) as StatisticsJutgeAiContext
        if (!parsed.snapshot || typeof parsed.snapshot.capturedAt !== 'string') {
            return null
        }
        return parsed
    } catch {
        return null
    }
}

export function formatStatisticsJutgeAiCapturedLabel(iso: string): string {
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return iso
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date)
}

function escapeCsvCell(value: string | number): string {
    const text = String(value)
    if (/[",\n\r]/.test(text)) {
        return `"${text.replaceAll('"', '""')}"`
    }
    return text
}

function formatDistributionCsv(title: string, data: Distribution): string {
    const rows = Object.entries(data).sort((a, b) => b[1] - a[1])
    const lines = [title, '```csv', 'key,count']
    for (const [key, value] of rows) {
        lines.push(`${escapeCsvCell(key)},${escapeCsvCell(value)}`)
    }
    lines.push('```')
    return `${lines.join('\n')}\n`
}

function formatProblemPopularityCsv(buckets: ProblemPopularityBucketEntry[]): string {
    const sorted = [...buckets].sort((a, b) => a.log2_bucket - b.log2_bucket)
    const lines = [
        'Problem popularity (submission count buckets; range is [bucket_min, bucket_max))',
        '```csv',
        'bucket,log2_bucket,bucket_min,bucket_max,problem_count',
    ]
    for (const entry of sorted) {
        lines.push(
            [
                escapeCsvCell(`2^${entry.log2_bucket}`),
                entry.log2_bucket,
                entry.bucket_min,
                entry.bucket_max,
                entry.problem_count,
            ].join(','),
        )
    }
    lines.push('```')
    return `${lines.join('\n')}\n`
}

export function buildStatisticsJutgeAiPrompt(context: StatisticsJutgeAiContext): string {
    const { snapshot } = context
    const captured = formatStatisticsJutgeAiCapturedLabel(snapshot.capturedAt)

    const sections = [
        formatDistributionCsv('Counters', snapshot.counters),
        formatDistributionCsv('Compilers distribution', snapshot.compilers),
        formatDistributionCsv('Verdicts distribution', snapshot.verdicts),
        formatDistributionCsv('Programming languages distribution', snapshot.proglangs),
        formatDistributionCsv('Users by country', snapshot.usersByCountry),
        formatDistributionCsv('Submissions by year', snapshot.submissionsByYear),
        formatDistributionCsv('Registered users by year', snapshot.registeredUsersByYear),
        formatDistributionCsv('Submissions by weekday', snapshot.submissionsByWeekday),
        formatDistributionCsv('Submissions by hour', snapshot.submissionsByHour),
        formatDistributionCsv('Users by submission count (top buckets)', snapshot.usersBySubmissions),
        formatDistributionCsv('Users by email domain', snapshot.domains),
        formatProblemPopularityCsv(snapshot.problemPopularity),
    ]

    return `You are helping a Jutge.org platform administrator review aggregate platform statistics (same datasets as the administrator statistics dashboard).

Data snapshot captured: ${captured}

The following CSV exports reflect the administrator statistics dashboard. Each block is labeled with its dataset name.

Analyze this data: summarize platform scale and health, growth and registration trends, submission patterns (time of day, weekday, year), language and compiler mix, verdict outcomes, geographic and domain spread, user engagement (submissions per user), and problem popularity distribution. Flag anomalies, skew, or metrics that deserve follow-up monitoring or operational attention.

${sections.join('\n')}
`
}