function compactScaled(value: number): string {
    if (value >= 100) return String(Math.round(value))
    const oneDecimal = (Math.round(value * 10) / 10).toFixed(1)
    return oneDecimal.replace(/\.0$/, '')
}

/** Format token counts with k / M suffixes for table display. */
export function formatTokenCount(value: number | null | undefined): string {
    if (value == null || Number.isNaN(Number(value))) return '—'
    const n = Number(value)
    const abs = Math.abs(n)
    const sign = n < 0 ? '-' : ''
    if (abs >= 1_000_000) {
        return `${sign}${compactScaled(abs / 1_000_000)}M`
    }
    if (abs >= 1_000) {
        return `${sign}${compactScaled(abs / 1_000)}k`
    }
    return String(n)
}