'use client'

import { notFound } from 'next/navigation'

import { LiveWatchIndexPage } from '@/components/live/LiveWatchPage'
import { useSiteMode } from '@/components/SiteModeProvider'

export default function LiveRankingIndexPage() {
    const site = useSiteMode()
    if (site.kind !== 'contest') notFound()
    return <LiveWatchIndexPage />
}