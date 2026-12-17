import { isMakeSolutionProglang } from '@/lib/solutions'

const PREFERRED_FALLBACKS = ['Python', 'C++'] as const

function normalizeProglang(value: string): string {
    return value.trim().toLowerCase()
}

function matchesCppProglang(proglang: string): boolean {
    const normalized = normalizeProglang(proglang)
    return normalized === 'c++' || normalized === 'cpp' || normalized.includes('g++')
}

function matchesPythonProglang(proglang: string): boolean {
    const normalized = normalizeProglang(proglang)
    return normalized === 'python' || normalized.startsWith('python') || normalized.includes('pypy')
}

/**
 * Pick an official solution language: match the submission compiler language when possible,
 * otherwise Python or C++ if available.
 */
export function pickOfficialSolutionProglang(
    available: readonly string[],
    submissionCompilerLanguage: string | null | undefined,
): string | null {
    const proglangs = available.filter((entry) => !isMakeSolutionProglang(entry))
    if (proglangs.length === 0) {
        return null
    }

    const compilerLanguage = submissionCompilerLanguage?.trim()
    if (compilerLanguage) {
        const exact = proglangs.find((entry) => entry === compilerLanguage)
        if (exact) {
            return exact
        }
        const normalizedCompiler = normalizeProglang(compilerLanguage)
        const caseInsensitive = proglangs.find((entry) => normalizeProglang(entry) === normalizedCompiler)
        if (caseInsensitive) {
            return caseInsensitive
        }
    }

    for (const preferred of PREFERRED_FALLBACKS) {
        const exact = proglangs.find((entry) => entry === preferred)
        if (exact) {
            return exact
        }
        const normalizedPreferred = normalizeProglang(preferred)
        const caseInsensitive = proglangs.find((entry) => normalizeProglang(entry) === normalizedPreferred)
        if (caseInsensitive) {
            return caseInsensitive
        }
    }

    const python = proglangs.find(matchesPythonProglang)
    if (python) {
        return python
    }

    const cpp = proglangs.find(matchesCppProglang)
    if (cpp) {
        return cpp
    }

    return null
}

/** Prefer Python, then C++, then any other official solution language. */
export function pickPreferredProblemSolutionProglang(available: readonly string[]): string | null {
    const preferred = pickOfficialSolutionProglang(available, null)
    if (preferred) {
        return preferred
    }
    const proglangs = available.filter((entry) => !isMakeSolutionProglang(entry))
    return proglangs[0] ?? null
}