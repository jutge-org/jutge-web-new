'use client'

import { useMemo } from 'react'
import { useParams } from 'next/navigation'

import { useSiteMode } from '@/components/SiteModeProvider'
import { normalizeCourseKeyParam } from '@/lib/courses'
import { normalizeSupervisionEmail, type SupervisionContext } from '@/lib/supervision'
import { isLiveKind } from '@/lib/siteMode'

export function useSupervisionParams(): SupervisionContext {
    const site = useSiteMode()
    const params = useParams<{ course_key?: string; email?: string }>()
    const live = isLiveKind(site.kind)
    const courseKey = live ? '' : normalizeCourseKeyParam(params.course_key ?? '')
    const email = params.email ? normalizeSupervisionEmail(params.email) : ''

    return useMemo(
        () => ({
            scope: live ? 'exam' : 'course',
            courseKey,
            email,
        }),
        [courseKey, email, live],
    )
}
