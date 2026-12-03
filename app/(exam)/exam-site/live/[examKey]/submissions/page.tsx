'use client'

import { notFound } from 'next/navigation'

import { LiveQueuePage } from '@/components/live/LiveQueuePage'
import { useSiteMode } from '@/components/SiteModeProvider'

export default function LiveContestSubmissionsPage() {
    const site = useSiteMode()
    if (site.kind !== 'contest') notFound()
    return <LiveQueuePage />
}