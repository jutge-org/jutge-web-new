'use client'

import { useEffect, useState } from 'react'

import { getCurrentClient } from '@/lib/data/auth'
import { fetchCourse } from '@/lib/data/courses'
import { fetchSupervisionStudentProfile } from '@/lib/data/supervision'
import { buildCourseRow } from '@/lib/courses'
import jutge from '@/lib/jutge'
import type { SupervisionContext } from '@/lib/supervision'

export type SupervisionPageMeta = {
    studentName?: string
    courseTitle?: string
}

export function useSupervisionPageMeta(context: SupervisionContext): SupervisionPageMeta | undefined {
    const [meta, setMeta] = useState<SupervisionPageMeta | undefined>(undefined)

    useEffect(() => {
        let cancelled = false
        setMeta(undefined)

        void (async () => {
            if (context.scope === 'exam') {
                const [profile, ctl] = await Promise.all([
                    fetchSupervisionStudentProfile(context.courseKey, context.email, 'exam'),
                    jutge.tutor.examctl.get().catch(() => null),
                ])
                if (cancelled) return
                setMeta({
                    studentName: profile?.name ?? undefined,
                    courseTitle: ctl?.title,
                })
                return
            }

            if (context.scope === 'admin') {
                const profile = await fetchSupervisionStudentProfile(context.courseKey, context.email, 'admin')
                if (cancelled) return
                setMeta({
                    studentName: profile?.name ?? undefined,
                    courseTitle: 'Administrator supervision',
                })
                return
            }

            const client = await getCurrentClient()
            const [profile, courseResult] = await Promise.all([
                fetchSupervisionStudentProfile(context.courseKey, context.email),
                fetchCourse(client, context.courseKey),
            ])

            if (cancelled) return

            setMeta({
                studentName: profile?.name ?? undefined,
                courseTitle: courseResult
                    ? buildCourseRow(courseResult.course, courseResult.status, courseResult.courseKey).title
                    : undefined,
            })
        })()

        return () => {
            cancelled = true
        }
    }, [context.courseKey, context.email, context.scope])

    return meta
}

export function supervisionContextWithMeta(
    context: SupervisionContext,
    meta: SupervisionPageMeta | undefined,
): SupervisionContext {
    return {
        ...context,
        studentName: meta?.studentName ?? context.studentName,
    }
}
