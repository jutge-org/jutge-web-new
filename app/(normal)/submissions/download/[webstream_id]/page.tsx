'use client'

import { useParams } from 'next/navigation'

import { LiveExamSubmissionsDownloadPage } from '@/components/live/LiveExamSubmissionsDownloadPage'

export default function SubmissionsDownloadWebStreamPage() {
    const { webstream_id } = useParams<{ webstream_id: string }>()
    return <LiveExamSubmissionsDownloadPage webstreamId={webstream_id} />
}
