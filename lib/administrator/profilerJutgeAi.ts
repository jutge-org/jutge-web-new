export const PROFILER_JUTGE_AI_CONTEXT_STORAGE_KEY = 'jutge.administrator.profilerJutgeAi.context'

export const ADMIN_PROFILER_JUTGE_AI_MODEL = 'openai/gpt-6-luna'

export type ProfilerJutgeAiAppliedFilters = {
    showPercentages: boolean
    excludeEndpointPatterns: string[]
    endpointColumnFilter: string | null
}

export type ProfilerJutgeAiContext = {
    year: number
    month: number
    csv: string
    appliedFilters?: ProfilerJutgeAiAppliedFilters
}

const TEXT_FILTER_TYPE_LABELS: Record<string, string> = {
    equals: 'equals',
    notEqual: 'does not equal',
    contains: 'contains',
    notContains: 'does not contain',
    startsWith: 'starts with',
    endsWith: 'ends with',
    blank: 'is blank',
    notBlank: 'is not blank',
}

type TextFilterLike = {
    type?: string | null
    filter?: string | null
    filterTo?: string | null
    operator?: string | null
    conditions?: TextFilterLike[]
}

export function saveProfilerJutgeAiContext(context: ProfilerJutgeAiContext): void {
    sessionStorage.setItem(PROFILER_JUTGE_AI_CONTEXT_STORAGE_KEY, JSON.stringify(context))
}

export function readProfilerJutgeAiContext(): ProfilerJutgeAiContext | null {
    try {
        const raw = sessionStorage.getItem(PROFILER_JUTGE_AI_CONTEXT_STORAGE_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw) as ProfilerJutgeAiContext
        if (
            typeof parsed.year !== 'number' ||
            typeof parsed.month !== 'number' ||
            typeof parsed.csv !== 'string' ||
            !parsed.csv.trim()
        ) {
            return null
        }
        return parsed
    } catch {
        return null
    }
}

export function collectProfilerJutgeAiAppliedFilters(args: {
    excludePatternsText: string
    showPercentages: boolean
    gridFilterModel: Record<string, unknown>
}): ProfilerJutgeAiAppliedFilters {
    const excludeEndpointPatterns = args.excludePatternsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)

    return {
        showPercentages: args.showPercentages,
        excludeEndpointPatterns,
        endpointColumnFilter: describeProfilerEndpointGridFilter(args.gridFilterModel),
    }
}

export function profilerAppliedFiltersAreActive(filters: ProfilerJutgeAiAppliedFilters): boolean {
    return filters.excludeEndpointPatterns.length > 0 || filters.endpointColumnFilter !== null
}

function describeProfilerEndpointGridFilter(filterModel: Record<string, unknown>): string | null {
    const raw = filterModel.endpoint
    if (!raw || typeof raw !== 'object') return null

    const endpointFilter = raw as TextFilterLike
    if (Array.isArray(endpointFilter.conditions) && endpointFilter.conditions.length > 0) {
        const parts = endpointFilter.conditions
            .map((condition) => describeProfilerTextFilterCondition(condition))
            .filter((part): part is string => part !== null)
        if (parts.length === 0) return null
        const join = endpointFilter.operator === 'OR' ? ' OR ' : ' AND '
        return `Endpoint column filter (${parts.join(join)})`
    }

    const single = describeProfilerTextFilterCondition(endpointFilter)
    return single ? `Endpoint column filter: ${single}` : null
}

function describeProfilerTextFilterCondition(condition: TextFilterLike): string | null {
    const type = condition.type ?? 'contains'
    if (type === 'blank' || type === 'notBlank') {
        return TEXT_FILTER_TYPE_LABELS[type] ?? type
    }
    const value = condition.filter?.trim()
    if (!value) return null
    const label = TEXT_FILTER_TYPE_LABELS[type] ?? type
    if (type === 'inRange' && condition.filterTo?.trim()) {
        return `${label} "${value}" and "${condition.filterTo.trim()}"`
    }
    return `${label} "${value}"`
}

function formatProfilerAppliedFiltersSection(filters: ProfilerJutgeAiAppliedFilters): string {
    const lines: string[] = ['Applied filters:']
    for (const pattern of filters.excludeEndpointPatterns) {
        lines.push(`- Endpoints excluded by regular expression: ${pattern}`)
    }
    if (filters.endpointColumnFilter) {
        lines.push(`- ${filters.endpointColumnFilter}`)
    }
    if (filters.showPercentages) {
        lines.push(
            '- Display mode: queries and total time are percentages over the remaining rows (after the filters above).',
        )
    } else {
        lines.push('- Display mode: queries and total time are absolute counts and milliseconds.')
    }
    return lines.join('\n')
}

export function formatProfilerJutgeAiPeriodLabel(year: number, month: number): string {
    const monthPart = String(month).padStart(2, '0')
    return `${year}-${monthPart}`
}

export function buildProfilerJutgeAiPrompt(context: ProfilerJutgeAiContext): string {
    const period = formatProfilerJutgeAiPeriodLabel(context.year, context.month)
    const filters = context.appliedFilters
    const filtersSection =
        filters && profilerAppliedFiltersAreActive(filters)
            ? `

${formatProfilerAppliedFiltersSection(filters)}`
            : ''
    const displayNote =
        filters && !profilerAppliedFiltersAreActive(filters)
            ? filters.showPercentages
                ? ' Queries and total time in the CSV are percentages.'
                : ' Queries and total time in the CSV are absolute counts and milliseconds.'
            : ''
    return `You are helping a Jutge.org platform administrator review API endpoint profiler statistics.

Period: ${period}${filtersSection}

The following CSV export reflects the current profiler table view (respecting the filters above, current sort, and column display). Columns include endpoint, queries, min, avg, max, and total time (tot).${displayNote}

Analyze this data: identify hotspots, endpoints with disproportionate query volume or latency, outliers, and reasonable optimization priorities. Flag patterns that may indicate misconfiguration, abuse, or endpoints worth deprioritizing in logs.

\`\`\`csv
${context.csv.trim()}
\`\`\`
`
}