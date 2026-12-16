'use client'

import { useMemo, useState } from 'react'
import { ArrowRightIcon, LayersIcon, SearchIcon, XIcon } from 'lucide-react'
import Link from 'next/link'

import SmoothButton from '@/components/smoothui/smooth-button'
import { TradingCardsListToolbar } from '@/components/tradingCards/TradingCardsListToolbar'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { TradingCardRow } from '@/lib/data/tradingCards'
import {
    collectTradingCardFamilies,
    filterAndSortTradingCards,
    tradingCardDisplayName,
    type TradingCardsFamilyFilter,
    type TradingCardsSortField,
} from '@/lib/tradingCards'
import { buildSubmissionHref } from '@/lib/submissions'
import { cn } from '@/lib/utils'

type TradingCardsListProps = {
    cards: TradingCardRow[]
    onRefresh?: () => void
    refreshing?: boolean
}

export function TradingCardThumbnail({ src }: { src: string }) {
    const [isLandscape, setIsLandscape] = useState(false)

    return (
        <div className="relative aspect-[2/3] w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={src}
                alt=""
                loading="lazy"
                onLoad={(event) => {
                    const { naturalWidth, naturalHeight } = event.currentTarget
                    setIsLandscape(naturalWidth > naturalHeight)
                }}
                className={cn(
                    'absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2 object-cover',
                    isLandscape ? 'h-[66.666%] w-[150%] rotate-90' : 'h-full w-full',
                )}
            />
        </div>
    )
}

export function TradingCardDialog({
    card,
    open,
    onOpenChange,
    showSubmissionLink = true,
}: {
    card: TradingCardRow | null
    open: boolean
    onOpenChange: (open: boolean) => void
    /** When false, omits “See submission” (e.g. dialog opened on the submission page). */
    showSubmissionLink?: boolean
}) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] w-full max-w-xl flex-col items-center gap-4 p-6">
                <DialogHeader className="w-full">
                    <DialogTitle>Collectible card</DialogTitle>
                </DialogHeader>
                {card && (
                    <>
                        <a href={card.imageUrl.replace('.sm', '')} target="_blank" rel="noopener noreferrer">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={card.imageUrl}
                                alt={tradingCardDisplayName(card)}
                                className="max-h-[80vh] w-full max-w-sm rounded-2xl object-contain"
                            />
                        </a>
                        <p className="text-center text-lg font-semibold text-foreground text-sm">
                            {tradingCardDisplayName(card)}
                        </p>
                        <div className="flex w-full flex-col gap-2">
                            {showSubmissionLink && card.submission_id && card.problem_id ? (
                                <SmoothButton asChild color="blue" variant="candy" className="w-full">
                                    <Link href={buildSubmissionHref(card.problem_id, card.submission_id)}>
                                        <ArrowRightIcon className="size-4" aria-hidden />
                                        See submission
                                    </Link>
                                </SmoothButton>
                            ) : null}
                            <SmoothButton
                                type="button"
                                color="blue"
                                variant="candy"
                                className="w-full"
                                prefix={<XIcon className="size-4" aria-hidden />}
                                onClick={() => onOpenChange(false)}
                            >
                                Close
                            </SmoothButton>
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    )
}

export function TradingCardsList({ cards, onRefresh, refreshing = false }: TradingCardsListProps) {
    const [selected, setSelected] = useState<TradingCardRow | null>(null)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [familyFilter, setFamilyFilter] = useState<TradingCardsFamilyFilter>('all')
    const [sortField, setSortField] = useState<TradingCardsSortField>('date')
    const [shuffleSeed, setShuffleSeed] = useState(0)

    const families = useMemo(() => collectTradingCardFamilies(cards), [cards])

    function handleSortFieldChange(value: TradingCardsSortField) {
        setSortField(value)
        if (value === 'shuffle') {
            setShuffleSeed((seed) => seed + 1)
        }
    }

    const visibleCards = useMemo(
        () => filterAndSortTradingCards(cards, searchQuery, familyFilter, sortField, shuffleSeed),
        [cards, familyFilter, searchQuery, shuffleSeed, sortField],
    )

    function openCard(card: TradingCardRow) {
        setSelected(card)
        setDialogOpen(true)
    }

    if (cards.length === 0) {
        return (
            <div className="flex flex-col gap-6">
                <TradingCardsListToolbar
                    searchQuery=""
                    onSearchQueryChange={() => {}}
                    familyFilter="all"
                    onFamilyFilterChange={() => {}}
                    families={[]}
                    sortField="date"
                    onSortFieldChange={() => {}}
                    showHelp
                    onRefresh={onRefresh}
                    refreshing={refreshing}
                />
                <Empty className="rounded-2xl border border-dashed">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <LayersIcon aria-hidden />
                        </EmptyMedia>
                        <EmptyTitle>No collectible cards yet</EmptyTitle>
                        <EmptyDescription>
                            Solve problems and complete challenges on Jutge.org to earn collectible cards.
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-6">
            <TradingCardsListToolbar
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                familyFilter={familyFilter}
                onFamilyFilterChange={setFamilyFilter}
                families={families}
                sortField={sortField}
                onSortFieldChange={handleSortFieldChange}
                visibleCount={visibleCards.length}
                totalCount={cards.length}
                showHelp
                onRefresh={onRefresh}
                refreshing={refreshing}
            />

            {visibleCards.length === 0 ? (
                <Empty className="border border-dashed border-border bg-muted/20 py-12">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <SearchIcon aria-hidden />
                        </EmptyMedia>
                        <EmptyTitle>No matching cards</EmptyTitle>
                        <EmptyDescription>
                            Try a different search term, adjust the family filter, or clear the search box.
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <TooltipProvider>
                    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                        {visibleCards.map((card) => {
                            const name = tradingCardDisplayName(card)
                            return (
                                <li key={card.earned_card_id}>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <button
                                                type="button"
                                                onClick={() => openCard(card)}
                                                className="group w-full cursor-pointer overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                                aria-label={`View ${name}`}
                                            >
                                                <TradingCardThumbnail src={card.imageUrl} />
                                            </button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{name}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </li>
                            )
                        })}
                    </ul>
                </TooltipProvider>
            )}

            <TradingCardDialog card={selected} open={dialogOpen} onOpenChange={setDialogOpen} />
        </div>
    )
}
