export const PROFILER_FIRST_YEAR = 2025

const PROFILER_TOOLBAR_PREFS_STORAGE_KEY = 'jutge.administrator.profiler.toolbar'

export type ProfilerToolbarPrefs = {
    year: number
    month: number
    showPercentages: boolean
    excludePatternsText: string
}

function currentCalendarParts() {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

function clampProfilerYear(year: number, currentYear: number): number {
    if (!Number.isFinite(year)) return currentYear
    if (year < PROFILER_FIRST_YEAR || year > currentYear) return currentYear
    return year
}

function parseProfilerMonth(month: unknown, fallback: number): number {
    if (typeof month !== 'number' || !Number.isInteger(month) || month < 1 || month > 12) {
        return fallback
    }
    return month
}

export function defaultProfilerToolbarPrefs(currentYear: number): ProfilerToolbarPrefs {
    const calendar = currentCalendarParts()
    return {
        year: clampProfilerYear(calendar.year, currentYear),
        month: calendar.month,
        showPercentages: true,
        excludePatternsText: '',
    }
}

export function readProfilerToolbarPrefs(currentYear: number): ProfilerToolbarPrefs {
    const defaults = defaultProfilerToolbarPrefs(currentYear)
    if (typeof window === 'undefined') return defaults

    try {
        const raw = localStorage.getItem(PROFILER_TOOLBAR_PREFS_STORAGE_KEY)
        if (!raw) return defaults
        const parsed = JSON.parse(raw) as Partial<ProfilerToolbarPrefs>
        return {
            year:
                typeof parsed.year === 'number'
                    ? clampProfilerYear(parsed.year, currentYear)
                    : defaults.year,
            month: parseProfilerMonth(parsed.month, defaults.month),
            showPercentages:
                typeof parsed.showPercentages === 'boolean'
                    ? parsed.showPercentages
                    : defaults.showPercentages,
            excludePatternsText:
                typeof parsed.excludePatternsText === 'string'
                    ? parsed.excludePatternsText
                    : defaults.excludePatternsText,
        }
    } catch {
        return defaults
    }
}

export function writeProfilerToolbarPrefs(prefs: ProfilerToolbarPrefs): void {
    if (typeof window === 'undefined') return
    try {
        localStorage.setItem(PROFILER_TOOLBAR_PREFS_STORAGE_KEY, JSON.stringify(prefs))
    } catch {
        // ignore quota / private mode
    }
}

export function profilerYearOptions(currentYear: number): number[] {
    const years: number[] = []
    for (let y = PROFILER_FIRST_YEAR; y <= currentYear; y++) {
        years.push(y)
    }
    return years
}