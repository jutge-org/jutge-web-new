import type { Compiler } from '@/lib/jutge_api_client'

export const MAKE_SOLUTION_PROGLANG = 'Make'

export function isMakeSolutionProglang(proglang: string): boolean {
    return proglang === MAKE_SOLUTION_PROGLANG
}

/** When several compilers share a language, pick this one for downloads and editor filenames. */
const PREFERRED_COMPILER_BY_LANGUAGE: Record<string, string> = {
    Java: 'JDK',
    Python: 'Python3',
}

function isDefunctCompiler(compiler: Compiler): boolean {
    return compiler.status === 'Defunct'
}

export function extensionForProglang(proglang: string, compilers: Compiler[]): string | null {
    const matching = compilers.filter((entry) => entry.language === proglang)
    if (matching.length === 0) {
        return null
    }
    if (matching.length === 1) {
        return matching[0].extension
    }

    const active = matching.filter((compiler) => !isDefunctCompiler(compiler))
    const pool = active.length > 0 ? active : matching

    const preferredId = PREFERRED_COMPILER_BY_LANGUAGE[proglang]
    if (preferredId) {
        const preferred = pool.find((compiler) => compiler.compiler_id === preferredId)
        if (preferred) {
            return preferred.extension
        }
    }

    const extensionCounts = new Map<string, number>()
    for (const compiler of pool) {
        extensionCounts.set(compiler.extension, (extensionCounts.get(compiler.extension) ?? 0) + 1)
    }

    let bestExtension = pool[0].extension
    let bestCount = 0
    for (const [extension, count] of extensionCounts) {
        if (count > bestCount) {
            bestCount = count
            bestExtension = extension
        }
    }
    return bestExtension
}

export function solutionFilename(problem_nm: string, proglang: string, extension: string | null): string {
    const suffix = extension ? `.${extension}` : '.txt'
    const safeProglang = proglang.replace(/[^\w+-]+/g, '_')
    return `${problem_nm}-${safeProglang}${suffix}`
}

export function decodeSolutionB64(contentB64: string): string {
    return Buffer.from(contentB64, 'base64').toString('utf-8')
}

export function solutionProglangPathSegment(proglang: string): string {
    return encodeURIComponent(proglang)
}

export function solutionViewHref(pageKey: string, proglang: string): string {
    return `/problems/${pageKey}/solutions/${solutionProglangPathSegment(proglang)}/view`
}

const PROBLEM_SOLUTION_CODE_VIEW_PATH = /^\/problems\/[^/]+\/solutions\/[^/]+\/view$/
const SUPERVISION_PROBLEM_SOLUTION_CODE_VIEW_PATH =
    /^\/supervision\/(?:[^/]+\/)?[^/]+\/problems\/[^/]+\/solutions\/[^/]+\/view$/

export function isFullscreenSolutionEditorPath(pathname: string): boolean {
    return PROBLEM_SOLUTION_CODE_VIEW_PATH.test(pathname) || SUPERVISION_PROBLEM_SOLUTION_CODE_VIEW_PATH.test(pathname)
}

export function solutionDownloadHref(pageKey: string, proglang: string): string {
    return `/problems/${pageKey}/solutions/${solutionProglangPathSegment(proglang)}`
}

export function formatProglangName(proglang: string): string {
    return proglang.replace(/_/g, ' ')
}
