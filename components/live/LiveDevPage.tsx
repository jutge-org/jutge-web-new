'use client'

import { useCallback, useEffect, useState } from 'react'

import { LiveErrorNotice, LiveNotice, LivePage, LiveSpinner } from '@/components/live/LiveChrome'
import { LiveSessionGate } from '@/components/live/LiveSessionGate'
import { LiveStudentExamYamlCard } from '@/components/live/LiveStudentExamYamlCard'
import { useLiveSession } from '@/components/live/LiveSessionProvider'
import jutge from '@/lib/jutge'
import { liveErrorMessage } from '@/lib/data/liveExam'

function LiveDevPageContent() {
    const session = useLiveSession()
    const [loading, setLoading] = useState(true)
    const [data, setData] = useState<unknown>(null)
    const [ariaLabel, setAriaLabel] = useState('')
    const [error, setError] = useState<string | null>(null)

    const load = useCallback(async () => {
        if (session.role !== 'tutor' && session.role !== 'student') {
            setLoading(false)
            setData(null)
            setAriaLabel('')
            setError(null)
            return
        }

        setLoading(true)
        setError(null)
        try {
            if (session.role === 'tutor') {
                const ctl = await jutge.tutor.examctl.get()
                setData(ctl)
                setAriaLabel('tutor.examctl.get')
            } else {
                const exam = await jutge.student.exam.get()
                setData(exam)
                setAriaLabel('student.exam.get')
            }
        } catch (loadError) {
            setData(null)
            setAriaLabel('')
            const fallback =
                session.role === 'tutor' ? 'Could not load tutor.examctl.get.' : 'Could not load student.exam.get.'
            setError(liveErrorMessage(loadError, fallback))
        } finally {
            setLoading(false)
        }
    }, [session.role])

    useEffect(() => {
        void load()
    }, [load])

    if (loading) {
        return (
            <LivePage title="Dev">
                <LiveSpinner />
            </LivePage>
        )
    }

    if (session.role !== 'tutor' && session.role !== 'student') {
        return (
            <LivePage title="Dev">
                <LiveNotice>No live exam session role.</LiveNotice>
            </LivePage>
        )
    }

    if (error) {
        return (
            <LivePage title="Dev">
                <LiveErrorNotice>{error}</LiveErrorNotice>
            </LivePage>
        )
    }

    if (data == null) {
        return (
            <LivePage title="Dev">
                <LiveNotice>No exam data.</LiveNotice>
            </LivePage>
        )
    }

    return (
        <LivePage title="Dev">
            <LiveStudentExamYamlCard data={data} ariaLabel={ariaLabel} expand />
        </LivePage>
    )
}

export function LiveDevPage() {
    return (
        <LiveSessionGate>
            <LiveDevPageContent />
        </LiveSessionGate>
    )
}