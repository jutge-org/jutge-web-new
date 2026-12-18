'use client'

import { LayoutGridIcon, Rows3Icon, TableIcon } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { LiveExamListLayout } from '@/lib/liveExamListLayout'
import { cn } from '@/lib/utils'

type LiveListLayoutToggleProps = {
    layout: LiveExamListLayout
    onLayoutChange: (layout: LiveExamListLayout) => void
}

const LAYOUT_OPTIONS: { value: LiveExamListLayout; label: string; Icon: LucideIcon }[] = [
    { value: 'rows', label: 'Vertical cards', Icon: Rows3Icon },
    { value: 'cards', label: 'Cards in columns', Icon: LayoutGridIcon },
    { value: 'table', label: 'Table', Icon: TableIcon },
]

export function LiveListLayoutToggle({ layout, onLayoutChange }: LiveListLayoutToggleProps) {
    return (
        <TooltipProvider>
            <ButtonGroup aria-label="List layout">
                {LAYOUT_OPTIONS.map(({ value, label, Icon }) => {
                    const active = layout === value
                    return (
                        <Tooltip key={value}>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label={label}
                                    aria-pressed={active}
                                    className={cn(
                                        active
                                            ? 'bg-secondary text-secondary-foreground hover:bg-secondary/80 hover:text-secondary-foreground'
                                            : 'text-muted-foreground/45 hover:bg-muted hover:text-foreground',
                                    )}
                                    onClick={() => onLayoutChange(value)}
                                >
                                    <Icon className="size-4" aria-hidden />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top">{label}</TooltipContent>
                        </Tooltip>
                    )
                })}
            </ButtonGroup>
        </TooltipProvider>
    )
}