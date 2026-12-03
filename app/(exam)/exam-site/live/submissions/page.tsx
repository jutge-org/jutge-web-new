'use client'

import { notFound } from 'next/navigation'

import { LiveQueueIndexPage } from '@/components/live/LiveQueuePage'
import { useSiteMode } from '@/components/SiteModeProvider'

export default function LiveSubmissionsIndexPage() {
    const site = useSiteMode()
    if (site.kind !== 'contest') notFound()
    return <LiveQueueIndexPage />
}