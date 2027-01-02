import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type { NextConfig } from 'next'

const configDir = path.dirname(fileURLToPath(import.meta.url))

function shellOutput(command: string): string {
    try {
        return execSync(command, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    } catch {
        return ''
    }
}

function resolveRecentCommitsJson(): string {
    const fromEnv = process.env.NEXT_PUBLIC_GIT_RECENT_COMMITS?.trim()
    if (fromEnv) return fromEnv

    const raw = shellOutput('git log -6 --format=%h%x1f%s%x1f%cI')
    if (!raw) return '[]'

    const commits = raw
        .split('\n')
        .filter(Boolean)
        .map((line) => {
            const [hash = '', subject = '', date = ''] = line.split('\x1f')
            return { hash, subject, date }
        })

    return JSON.stringify(commits)
}

function resolveWebBuildMetadata(): Record<string, string> {
    const fromEnv = (key: string) => process.env[key]?.trim() ?? ''

    const pkg = JSON.parse(readFileSync(path.join(configDir, 'package.json'), 'utf8')) as { version?: string }

    return {
        NEXT_PUBLIC_APP_VERSION: fromEnv('NEXT_PUBLIC_APP_VERSION') || pkg.version || '',
        NEXT_PUBLIC_GIT_HASH: fromEnv('NEXT_PUBLIC_GIT_HASH') || shellOutput('git rev-parse --short HEAD'),
        NEXT_PUBLIC_GIT_BRANCH: fromEnv('NEXT_PUBLIC_GIT_BRANCH') || shellOutput('git rev-parse --abbrev-ref HEAD'),
        NEXT_PUBLIC_GIT_DATE: fromEnv('NEXT_PUBLIC_GIT_DATE') || shellOutput('git log -1 --format=%cI'),
        NEXT_PUBLIC_GIT_SUBJECT: fromEnv('NEXT_PUBLIC_GIT_SUBJECT') || shellOutput('git log -1 --format=%s'),
        NEXT_PUBLIC_GIT_RECENT_COMMITS: resolveRecentCommitsJson(),
        NEXT_PUBLIC_BUILD_TIME: fromEnv('NEXT_PUBLIC_BUILD_TIME') || new Date().toISOString(),
    }
}

const webBuildMetadata = resolveWebBuildMetadata()

const nextConfig: NextConfig = {
    // Only use standalone when building for Docker
    output: process.env.DOCKER_BUILD === 'true' ? 'standalone' : undefined,

    // Server-only JUTGE_DEV_HOST is mirrored for client bundles (site mode on localhost).
    env: {
        NEXT_PUBLIC_JUTGE_DEV_HOST: process.env.JUTGE_DEV_HOST ?? process.env.NEXT_PUBLIC_JUTGE_DEV_HOST ?? '',
        ...webBuildMetadata,
    },

    allowedDevOrigins: process.env.ALLOWED_DEV_ORIGINS?.split(',') || [],

    async headers() {
        return [
            {
                source: '/sw.js',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'no-cache, no-store, must-revalidate',
                    },
                ],
            },
        ]
    },

    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'jutge.org',
                port: '',
                pathname: '/**',
                search: '',
            },
            {
                protocol: 'https',
                hostname: 'exam.jutge.org',
                port: '',
                pathname: '/**',
                search: '',
            },
            {
                protocol: 'https',
                hostname: 'contest.jutge.org',
                port: '',
                pathname: '/**',
                search: '',
            },
        ],
    },
}

export default nextConfig
