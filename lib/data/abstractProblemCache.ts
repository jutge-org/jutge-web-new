import jutge from '@/lib/jutge'
import type { AbstractProblem } from '@/lib/jutge_api_client'

const cache = new Map<string, AbstractProblem>()

export function peekCachedAbstractProblem(problem_nm: string): AbstractProblem | undefined {
    return cache.get(problem_nm)
}

/** Full abstract problem (includes per-variant summaries). Bulk catalog endpoints omit summaries. */
export async function fetchCachedAbstractProblem(problem_nm: string): Promise<AbstractProblem> {
    const cached = cache.get(problem_nm)
    if (cached) {
        return cached
    }
    const problem = await jutge.problems.getAbstractProblem(problem_nm)
    cache.set(problem_nm, problem)
    return problem
}