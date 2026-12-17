'use client'

import SmoothButton from '@/components/smoothui/smooth-button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
    fetchStatisticsJutgeAiSnapshot,
    saveStatisticsJutgeAiContext,
} from '@/lib/administrator/statisticsJutgeAi'
import { BotIcon, Loader2Icon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

const analyzeHref = '/administrator/statistics/analyze'

export function StatisticsAnalyzeButton() {
    const router = useRouter()
    const [loading, setLoading] = useState(false)

    const openAnalyze = useCallback(async () => {
        if (loading) return
        setLoading(true)
        try {
            const snapshot = await fetchStatisticsJutgeAiSnapshot()
            saveStatisticsJutgeAiContext({ snapshot })
            router.push(analyzeHref)
        } catch {
            toast.error('Could not load statistics for analysis.')
        } finally {
            setLoading(false)
        }
    }, [loading, router])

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
                        disabled={loading}
                        onClick={() => void openAnalyze()}
                    >
                        {loading ? (
                            <Loader2Icon className="animate-spin" aria-hidden />
                        ) : (
                            <BotIcon aria-hidden />
                        )}
                        {loading ? 'Loading…' : 'Analyze'}
                    </SmoothButton>
                </TooltipTrigger>
                <TooltipContent side="top">
                    Send the current platform statistics to JutgeAI for analysis
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    )
}