'use client'

import { useMemo } from 'react'
import { useParams } from 'next/navigation'

import { useSiteMode } from '@/components/SiteModeProvider'
import { normalizeCourseKeyParam } from '@/lib/courses'
import {
    ADMIN_SUPERVISION_ROUTE_KEY,
    normalizeSupervisionEmail,
    type SupervisionContext,
} from '@/lib/supervision'
import { isLiveKind } from '@/lib/siteMode'

export function useSupervisionParams(): SupervisionContext {
    const site = useSiteMode()
    const params = useParams<{ course_key?: string; email?: string }>()
    const live = isLiveKind(site.kind)
    const rawCourseKey = live ? '' : normalizeCourseKeyParam(params.course_key ?? '')
    const admin = !live && rawCourseKey === ADMIN_SUPERVISION_ROUTE_KEY
    const courseKey = admin ? ADMIN_SUPERVISION_ROUTE_KEY : rawCourseKey
    const email = params.email ? normalizeSupervisionEmail(params.email) : ''

    return useMemo(
        () => ({
            scope: live ? 'exam' : admin ? 'admin' : 'course',
            courseKey,
            email,
        }),
        [admin, courseKey, email, live],
    )
}
