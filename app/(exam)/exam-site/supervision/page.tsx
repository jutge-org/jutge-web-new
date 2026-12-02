'use client'

import { useEffect, useState } from 'react'

import { SupervisorGate } from '@/components/ClientGates'
import MainBreadcrumbs from '@/components/general/MainBreadcrumbs'
import { PageTitle } from '@/components/general/PageTitle'
import { ExamSupervisionForm } from '@/components/supervision/SupervisionForm'
import { useLiveSupervisionPickerStore } from '@/store/liveSupervisionPicker'
import { fetchLiveRoster } from '@/lib/data/liveExam'
import type { SupervisionStudentOption } from '@/lib/supervision'

export default function ExamSupervisionPage() {
    return <SupervisorGate>{(user) => <ExamSupervisionPageContent userId={user.id} />}</SupervisorGate>
}

function ExamSupervisionPageContent({ userId }: { userId: string }) {
    const participantEmail = useLiveSupervisionPickerStore((state) => state.participantEmail)
    const [students, setStudents] = useState<SupervisionStudentOption[] | null>(null)

    useEffect(() => {
        void fetchLiveRoster()
            .then((roster) =>
                roster
                    .map((entry) => ({ email: entry.email, name: entry.name }))
                    .sort(
                        (a, b) =>
                            a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) ||
                            a.email.localeCompare(b.email),
                    ),
            )
            .then(setStudents)
            .catch(() => setStudents([]))
    }, [])

    return (
        <div className="flex flex-col gap-6">
            <MainBreadcrumbs breadcrumbs={[{ title: 'Supervision', url: '/supervision' }]} />
            {participantEmail ? (
                <PageTitle
                    section="/supervision"
                    authenticated
                    hidden={false}
                    description="Supervise a participant in this exam"
                />
            ) : null}
            <ExamSupervisionForm userId={userId} students={students} />
        </div>
    )
}
