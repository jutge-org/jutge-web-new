'use client'

import { useMemo } from 'react'

import { useAuth } from '@/components/AuthProvider'
import { ExamStatisticsView } from '@/components/instructor/exams/ExamStatisticsView'
import { LiveNotice, LivePage, LiveSpinner } from '@/components/live/LiveChrome'
import { LiveSignInRequiredCard } from '@/components/live/LiveSignInRequiredCard'
import { useLiveSession } from '@/components/live/LiveSessionProvider'

export function LiveStatisticsPage() {
    const session = useLiveSession()
    const { profile } = useAuth()
    const live = useMemo(
        () =>
            session.role === 'tutor'
                ? {
                      examKey: session.examKey,
                      instructor: session.instructor,
                      tutorStatus: session.tutorStatus,
                      tutorExam: session.exam,
                  }
                : undefined,
        [session.exam, session.examKey, session.instructor, session.role, session.tutorStatus],
    )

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
                <LiveNotice>Statistics are for tutors.</LiveNotice>
            </LivePage>
        )
    }
    if (!profile) return <LiveSpinner />

    return (
        <LivePage>
            <ExamStatisticsView profile={profile} live={live} />
        </LivePage>
    )
}
