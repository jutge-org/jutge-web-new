'use client'

import { useMemo } from 'react'

import { ExamSubmissionsView } from '@/components/instructor/exams/ExamSubmissionsView'
import { ExamSubmissionsWebStreamView } from '@/components/instructor/exams/ExamSubmissionsWebStreamView'
import MainBreadcrumbs from '@/components/general/MainBreadcrumbs'
import { LiveNotice, LivePage, LiveSpinner } from '@/components/live/LiveChrome'
import { LiveSignInRequiredCard } from '@/components/live/LiveSignInRequiredCard'
import { useLiveSession } from '@/components/live/LiveSessionProvider'
import { useSiteMode } from '@/components/SiteModeProvider'
import { liveExamSubmissionsApiBaseUrl } from '@/lib/data/liveExamSubmissionsDownload'
import { isLiveKind } from '@/lib/siteMode'

type LiveExamSubmissionsDownloadPageProps = {
    webstreamId?: string
}

export function LiveExamSubmissionsDownloadPage({ webstreamId }: LiveExamSubmissionsDownloadPageProps) {
    const site = useSiteMode()
    const session = useLiveSession()
    const live = useMemo(
        () =>
            session.role === 'tutor'
                ? {
                      examKey: session.examKey,
                      tutorStatus: session.tutorStatus,
                      tutorExam: session.exam,
                  }
                : undefined,
        [session.exam, session.examKey, session.role, session.tutorStatus],
    )

    if (!isLiveKind(site.kind)) {
        return (
            <LivePage>
                <LiveNotice>Submission download is only available during live exams and contests.</LiveNotice>
            </LivePage>
        )
    }

    if (session.loading) return <LiveSpinner />
    if (session.role !== 'tutor') {
        if (!session.authenticated) {
            return (
                <LivePage>
                    <LiveSignInRequiredCard />
                </LivePage>
            )
        }
        return (
            <LivePage>
                <LiveNotice>Only controllers can download submissions.</LiveNotice>
            </LivePage>
        )
    }

    const breadcrumbs = webstreamId
        ? [
              { title: 'Submissions', url: '/submissions' },
              { title: 'Download', url: '/submissions/download' },
              { title: 'Preparing', url: `/submissions/download/${webstreamId}` },
          ]
        : [
              { title: 'Submissions', url: '/submissions' },
              { title: 'Download', url: '/submissions/download' },
          ]

    return (
        <LivePage>
            <MainBreadcrumbs breadcrumbs={breadcrumbs} />
            {webstreamId ? (
                <ExamSubmissionsWebStreamView webstream_id={webstreamId} apiUrl={liveExamSubmissionsApiBaseUrl()} />
            ) : (
                <ExamSubmissionsView live={live} />
            )}
        </LivePage>
    )
}
