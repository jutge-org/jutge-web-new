'use client'

import { useOptionalLiveSession } from '@/components/live/LiveSessionProvider'
import { useSiteMode } from '@/components/SiteModeProvider'
import { liveProblemParticipantUiBlocked } from '@/lib/data/liveExam'

/** Whether live controllers should not see or use participant problem submissions UI. */
export function useLiveProblemParticipantUi(): {
    blocked: boolean
    sessionReady: boolean
} {
    const site = useSiteMode()
    const session = useOptionalLiveSession()
    if (site.kind === 'normal' || !session) {
        return { blocked: false, sessionReady: true }
    }

    const sessionReady = !session.loading && session.role !== null
    const blocked = liveProblemParticipantUiBlocked(site.kind, session.role, sessionReady)
    return { blocked, sessionReady }
}
