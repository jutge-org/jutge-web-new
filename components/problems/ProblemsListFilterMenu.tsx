'use client'

import { FilterIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
    isProblemsListFilter,
    PROBLEMS_LIST_FILTER_LABELS,
    PROBLEMS_LIST_FILTERS,
    type ProblemsListFilter,
    type ProblemsListFilterCounts,
} from '@/lib/problems'

type ProblemsListFilterMenuProps = {
    value: ProblemsListFilter
    onValueChange: (value: ProblemsListFilter) => void
    filterCounts: ProblemsListFilterCounts
}

export function ProblemsListFilterMenu({ value, onValueChange, filterCounts }: ProblemsListFilterMenuProps) {
    return (
        <DropdownMenu>
            <Tooltip>
                <TooltipTrigger asChild>
                    <DropdownMenuTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`Filter problems: ${PROBLEMS_LIST_FILTER_LABELS[value]}`}
                        >
                            <FilterIcon aria-hidden />
                        </Button>
                    </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="top">Filter problems</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>Filter</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                    value={value}
                    onValueChange={(next) => {
                        if (isProblemsListFilter(next)) {
                            onValueChange(next)
                        }
                    }}
                >
                    {PROBLEMS_LIST_FILTERS.map((filter) => (
                        <DropdownMenuRadioItem key={filter} value={filter} className="pr-8">
                            <span className="grid w-full grid-cols-[3rem_1fr] items-center gap-x-2">
                                <span className="flex justify-end">
                                    <Badge variant="secondary" className="tabular-nums">
                                        {filterCounts[filter]}
                                    </Badge>
                                </span>
                                <span>{PROBLEMS_LIST_FILTER_LABELS[filter]}</span>
                            </span>
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}