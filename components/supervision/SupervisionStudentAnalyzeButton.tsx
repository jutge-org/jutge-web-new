'use client'

import SmoothButton from '@/components/smoothui/smooth-button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { SupervisionStudentPageData } from '@/lib/data/supervision'
import {
    buildSupervisionStudentJutgeAiSnapshot,
    saveSupervisionStudentJutgeAiContext,
    supervisionStudentAnalyzeHref,
    supervisionStudentJutgeAiContextKey,
} from '@/lib/supervision/supervisionStudentJutgeAi'
import { BotIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback } from 'react'

type SupervisionStudentAnalyzeButtonProps = {
    data: SupervisionStudentPageData
}

export function SupervisionStudentAnalyzeButton({ data }: SupervisionStudentAnalyzeButtonProps) {
    const router = useRouter()
    const analyzeHref = supervisionStudentAnalyzeHref(data.supervisionContext)

    const openAnalyze = useCallback(() => {
        const contextKey = supervisionStudentJutgeAiContextKey(data.supervisionContext)
        saveSupervisionStudentJutgeAiContext({
            contextKey,
            snapshot: buildSupervisionStudentJutgeAiSnapshot(data),
        })
        router.push(analyzeHref)
    }, [analyzeHref, data, router])

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <SmoothButton
                        type="button"
                        color="blue"
                        variant="candy"
                        size="xs"
                        className="w-36"
                        onClick={openAnalyze}
                    >
                        <BotIcon aria-hidden />
                        Analyze
                    </SmoothButton>
                </TooltipTrigger>
                <TooltipContent side="top">
                    Send the student&apos;s course progress to JutgeAI for analysis
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    )
}