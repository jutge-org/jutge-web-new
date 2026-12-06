'use client'

import { useEffect, useState } from 'react'

import { PageSpinner } from '@/components/ClientGates'
import { AboutInfoCard } from '@/components/about/AboutTimeline'
import { ExternalLink } from '@/components/ExternalLink'
import { useSiteMode } from '@/components/SiteModeProvider'
import {
    candySegmentTabsListClassName,
    candySegmentTabClassName,
    candyTabIndicatorClassName,
    smoothSegmentTabsPanelClassName,
} from '@/components/smoothui/tabs/candy-tab-classes'
import { TabsIndicator, TabsList, TabsPanel, TabsRoot, TabsTab } from '@/components/smoothui/tabs'
import { Badge } from '@/components/ui/badge'
import {
    apiConnectionStatusIndicator,
    apiConnectionStatusLabel,
    useApiEndpointStatuses,
} from '@/lib/apiEndpointProbe'
import { webBuildInfo } from '@/lib/buildInfo'
import { fetchApiVersion } from '@/lib/data/misc'
import { GITHUB_REPO_URL } from '@/lib/github'
import type { ApiVersion } from '@/lib/jutge_api_client'
import { CONTEST_API_URL, EXAM_API_URL, NORMAL_API_URL, type SiteKind } from '@/lib/siteMode'
import { cn } from '@/lib/utils'
import { AppWindowMacIcon, BoxIcon, FolderGit2Icon, GitBranchIcon, ServerIcon } from 'lucide-react'

type VersionTab = 'api' | 'client'

function formatTimestamp(iso: string): string {
    if (!iso) return '—'
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return iso
    const pad = (value: number) => String(value).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function siteKindLabel(kind: SiteKind): string {
    switch (kind) {
        case 'normal':
            return 'Normal site'
        case 'exam':
            return 'Exam site'
        case 'contest':
            return 'Contest site'
    }
}

const configuredApiEndpoints = [
    { label: 'Normal', url: NORMAL_API_URL },
    { label: 'Exam', url: EXAM_API_URL },
    { label: 'Contest', url: CONTEST_API_URL },
] as const

const configuredApiBaseUrls = configuredApiEndpoints.map(({ url }) => url)

function ConfiguredApiEndpoints() {
    const statusByUrl = useApiEndpointStatuses(configuredApiBaseUrls)

    return (
        <ul className="mt-3 space-y-2">
            {configuredApiEndpoints.map(({ label, url }) => {
                const status = statusByUrl[url] ?? 'pending'
                const indicator = apiConnectionStatusIndicator(status)

                return (
                    <li key={label} className="flex gap-3 text-sm leading-snug">
                        <span className="w-16 shrink-0 font-medium text-foreground">{label}</span>
                        <span className="flex min-w-0 items-start gap-1.5 text-foreground">
                            <span aria-hidden className="shrink-0 leading-snug">
                                {indicator}
                            </span>
                            <span className="wrap-anywhere">
                                <span className="sr-only">{apiConnectionStatusLabel(status)}: </span>
                                {url}
                            </span>
                        </span>
                    </li>
                )
            })}
        </ul>
    )
}

function VersionFacts({ facts }: { facts: { label: string; value: string; mono?: boolean }[] }) {
    return (
        <dl className="grid gap-3 sm:grid-cols-2">
            {facts.map(({ label, value, mono }) => (
                <div
                    key={label}
                    className="rounded-xl border border-border/80 bg-muted/30 px-4 py-3 shadow-sm"
                >
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
                    <dd
                        className={cn(
                            'mt-1 text-sm leading-snug text-foreground wrap-anywhere',
                            mono && 'font-mono text-[0.8125rem]',
                        )}
                    >
                        {value || '—'}
                    </dd>
                </div>
            ))}
        </dl>
    )
}

function VersionHero({ label, version, badge }: { label: string; version: string; badge?: string }) {
    return (
        <article className="overflow-hidden rounded-2xl border border-violet-500/25 bg-linear-to-br from-violet-500/10 via-card to-card px-6 py-6 shadow-md">
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <p className="mt-1 text-4xl font-bold tracking-tight text-violet-600 tabular-nums dark:text-violet-400">
                {version}
            </p>
            {badge ? (
                <div className="mt-3 flex flex-wrap gap-2">
                    <Badge variant="secondary" className="rounded-sm font-normal">
                        {badge}
                    </Badge>
                </div>
            ) : null}
        </article>
    )
}

function RecentCommitsList() {
    const commits = webBuildInfo.recentCommits

    if (commits.length === 0) {
        return <p className="text-sm text-muted-foreground">No recent commits recorded at build time.</p>
    }

    return (
        <ol className="mt-3 flex flex-col gap-2">
            {commits.map((commit) => (
                <li
                    key={commit.hash}
                    className="ms-5 rounded-lg border border-border/70 bg-muted/20 px-3 py-2.5 text-sm leading-snug sm:ms-6"
                >
                    <ExternalLink
                        href={`${GITHUB_REPO_URL}/commit/${commit.hash}`}
                        icon={false}
                        className="font-normal text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                        {commit.subject}
                    </ExternalLink>
                    <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        {commit.hash}
                        {commit.date ? ` · ${formatTimestamp(commit.date)}` : ''}
                    </p>
                </li>
            ))}
        </ol>
    )
}

export function AboutVersion() {
    const site = useSiteMode()
    const [tab, setTab] = useState<VersionTab>('client')
    const [apiVersion, setApiVersion] = useState<ApiVersion | null | undefined>(undefined)

    useEffect(() => {
        void fetchApiVersion().then(setApiVersion)
    }, [])

    const apiUrl = site.apiUrl ?? NORMAL_API_URL
    const nodeEnv = process.env.NODE_ENV ?? 'development'

    return (
        <TabsRoot value={tab} onValueChange={(value) => setTab(value as VersionTab)} className="mt-2 w-full gap-4">
            <TabsList variant="segment" className={candySegmentTabsListClassName}>
                <TabsTab value="client" className={candySegmentTabClassName}>
                    <AppWindowMacIcon className="size-4 shrink-0" aria-hidden />
                    Web client
                </TabsTab>
                <TabsTab value="api" className={candySegmentTabClassName}>
                    <BoxIcon className="size-4 shrink-0" aria-hidden />
                    API
                </TabsTab>
                <TabsIndicator className={candyTabIndicatorClassName} />
            </TabsList>

            <TabsPanel value="client" className={cn(smoothSegmentTabsPanelClassName, 'flex flex-col gap-4')}>
                <VersionHero
                    label="Jutge Web Client"
                    version={webBuildInfo.packageVersion}
                    badge={siteKindLabel(site.kind)}
                />
                <VersionFacts
                    facts={[
                        { label: 'Built at', value: formatTimestamp(webBuildInfo.buildTime) },
                        { label: 'Node environment', value: nodeEnv },
                        { label: 'Git branch at build', value: webBuildInfo.gitBranch, mono: true },
                        { label: 'Head commit at build', value: webBuildInfo.gitHash, mono: true },
                    ]}
                />
                <AboutInfoCard
                    icon={FolderGit2Icon}
                    iconAlign="top"
                    title="GitHub repository"
                    href={GITHUB_REPO_URL}
                    externalLinkIcon={false}
                    description="jutge-org/jutge-open-web"
                />
                <AboutInfoCard icon={GitBranchIcon} iconAlign="top" title="Recent commits (at build time)">
                    <RecentCommitsList />
                </AboutInfoCard>
            </TabsPanel>

            <TabsPanel value="api" className={cn(smoothSegmentTabsPanelClassName, 'flex flex-col gap-4')}>
                {apiVersion === undefined ? (
                    <PageSpinner />
                ) : apiVersion === null ? (
                    <p className="text-muted-foreground">Could not load API version. Please try again later.</p>
                ) : (
                    <VersionHero label="Jutge API" version={apiVersion.version} badge={apiVersion.mode} />
                )}
                {apiVersion ? (
                    <>
                        <VersionFacts
                            facts={[
                                { label: 'Deployment mode', value: apiVersion.mode },
                                { label: 'Git branch', value: apiVersion.gitBranch, mono: true },
                                { label: 'Git commit', value: apiVersion.gitHash, mono: true },
                                { label: 'Git date', value: formatTimestamp(apiVersion.gitDate) },
                            ]}
                        />
                        <AboutInfoCard
                            icon={ServerIcon}
                            title="API endpoint for this visit"
                            description={
                                <span className="font-mono text-[0.8125rem] text-foreground">{apiUrl}</span>
                            }
                        />
                    </>
                ) : null}
                <AboutInfoCard
                    icon={ServerIcon}
                    iconClassName="-scale-x-100"
                    iconAlign="top"
                    title="API endpoints"
                >
                    <ConfiguredApiEndpoints />
                </AboutInfoCard>
            </TabsPanel>
        </TabsRoot>
    )
}