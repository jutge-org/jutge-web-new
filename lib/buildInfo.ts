/** Web client build metadata (inlined at build time via `next.config.ts`). */
export type GitRecentCommit = {
    hash: string
    subject: string
    date: string
}

export type WebBuildInfo = {
    packageVersion: string
    gitHash: string
    gitBranch: string
    gitDate: string
    gitSubject: string
    buildTime: string
    recentCommits: GitRecentCommit[]
}

function parseRecentCommits(raw: string | undefined): GitRecentCommit[] {
    if (!raw) return []
    try {
        const parsed = JSON.parse(raw) as GitRecentCommit[]
        if (!Array.isArray(parsed)) return []
        return parsed.filter((entry) => entry.hash && entry.subject)
    } catch {
        return []
    }
}

export const webBuildInfo: WebBuildInfo = {
    packageVersion: process.env.NEXT_PUBLIC_APP_VERSION?.trim() || 'unknown',
    gitHash: process.env.NEXT_PUBLIC_GIT_HASH?.trim() || '',
    gitBranch: process.env.NEXT_PUBLIC_GIT_BRANCH?.trim() || '',
    gitDate: process.env.NEXT_PUBLIC_GIT_DATE?.trim() || '',
    gitSubject: process.env.NEXT_PUBLIC_GIT_SUBJECT?.trim() || '',
    buildTime: process.env.NEXT_PUBLIC_BUILD_TIME?.trim() || '',
    recentCommits: parseRecentCommits(process.env.NEXT_PUBLIC_GIT_RECENT_COMMITS),
}