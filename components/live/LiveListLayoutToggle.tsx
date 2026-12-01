'use client'

import { LayoutGridIcon, Rows3Icon, TableIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
    getNextLiveExamListLayout,
    type LiveExamListLayout,
    type LiveExamListLayoutScope,
} from '@/lib/liveExamListLayout'

type LiveListLayoutToggleProps = {
    layout: LiveExamListLayout
    scope: LiveExamListLayoutScope
    onToggle: () => void
}

function layoutToggleLabel(next: LiveExamListLayout): string {
    if (next === 'rows') return 'Show rows'
    if (next === 'table') return 'Show table'
    return 'Show cards'
}

function LayoutToggleTargetIcon({ layout }: { layout: LiveExamListLayout }) {
    if (layout === 'rows') return <Rows3Icon className="size-4" aria-hidden />
    if (layout === 'table') return <TableIcon className="size-4" aria-hidden />
    return <LayoutGridIcon className="size-4" aria-hidden />
}

export function LiveListLayoutToggle({ layout, scope, onToggle }: LiveListLayoutToggleProps) {
    const nextLayout = getNextLiveExamListLayout(layout, scope)
    const layoutToggleLabelText = layoutToggleLabel(nextLayout)

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:text-foreground"
                        aria-label={layoutToggleLabelText}
                        onClick={onToggle}
                    >
                        <LayoutToggleTargetIcon layout={nextLayout} />
                    </Button>
                </TooltipTrigger>
                <TooltipContent side="left">{layoutToggleLabelText}</TooltipContent>
            </Tooltip>
        </TooltipProvider>
    )
}
