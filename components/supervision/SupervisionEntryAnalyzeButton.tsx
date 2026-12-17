'use client'

import SmoothButton from '@/components/smoothui/smooth-button'
import {
    fetchExamSupervisionStudentPageData,
    fetchSupervisionStudentPageData,
} from '@/lib/data/supervision'
import type { SupervisionContext } from '@/lib/supervision'
import {
    buildSupervisionStudentJutgeAiSnapshot,
    saveSupervisionStudentJutgeAiContext,
    supervisionStudentAnalyzeHref,
    supervisionStudentJutgeAiContextKey,
} from '@/lib/supervision/supervisionStudentJutgeAi'
import { BotIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

type SupervisionEntryAnalyzeButtonProps = {
    context: SupervisionContext | null
}

async function fetchSupervisionPageDataForAnalyze(context: SupervisionContext) {
    if (context.scope === 'exam') {
        return fetchExamSupervisionStudentPageData(context.email)
    }
    return fetchSupervisionStudentPageData(context.courseKey, context.email)
}

export function SupervisionEntryAnalyzeButton({ context }: SupervisionEntryAnalyzeButtonProps) {
    const router = useRouter()
    const [loading, setLoading] = useState(false)

    const openAnalyze = useCallback(async () => {
        if (!context || loading) {
            return
        }

        setLoading(true)
        try {
            const data = await fetchSupervisionPageDataForAnalyze(context)
            if (!data) {
                toast.error('Could not load student data for analysis.')
                return
            }

            const supervisionContext = data.supervisionContext
            const contextKey = supervisionStudentJutgeAiContextKey(supervisionContext)
            saveSupervisionStudentJutgeAiContext({
                contextKey,
                snapshot: buildSupervisionStudentJutgeAiSnapshot(data),
            })
            router.push(supervisionStudentAnalyzeHref(supervisionContext))
        } catch {
            toast.error('Could not load student data for analysis.')
        } finally {
            setLoading(false)
        }
    }, [context, loading, router])

    return (
        <SmoothButton
            type="button"
            color="blue"
            variant="candy"
            disabled={!context}
            loading={loading}
            className="w-full gap-2"
            prefix={<BotIcon className="size-4" aria-hidden />}
            onClick={() => void openAnalyze()}
        >
            Analyze
        </SmoothButton>
    )
}