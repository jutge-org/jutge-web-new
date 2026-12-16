'use client'

import { useState } from 'react'

import { TradingCardDialog, TradingCardThumbnail } from '@/components/tradingCards/TradingCardsList'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { TradingCardRow } from '@/lib/data/tradingCards'
import { tradingCardDisplayName } from '@/lib/tradingCards'
import { cn } from '@/lib/utils'

type CollectedCardsCardProps = {
    cards: TradingCardRow[]
    loading?: boolean
}

function WidgetSpinner() {
    return (
        <div className="flex items-center justify-center py-8">
            <Spinner className="size-8 text-muted-foreground" />
        </div>
    )
}

export function CollectedCardsCard({ cards, loading }: CollectedCardsCardProps) {
    const [selectedCard, setSelectedCard] = useState<TradingCardRow | null>(null)
    const [dialogOpen, setDialogOpen] = useState(false)

    function openCard(card: TradingCardRow) {
        setSelectedCard(card)
        setDialogOpen(true)
    }

    return (
        <>
            <Card className="gap-4 rounded-2xl border border-border shadow-sm">
                <CardHeader>
                    <CardTitle className="text-base font-semibold">Collected cards</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <WidgetSpinner />
                    ) : cards.length > 0 ? (
                        <TooltipProvider>
                            <div className="overflow-x-auto pb-2">
                                <div className="flex flex-nowrap items-center gap-4">
                                    {cards.map((card) => {
                                        const name = tradingCardDisplayName(card)
                                        return (
                                            <Tooltip key={card.earned_card_id}>
                                                <TooltipTrigger asChild>
                                                    <button
                                                        type="button"
                                                        onClick={() => openCard(card)}
                                                        className={cn(
                                                            'group w-28 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lg',
                                                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                                        )}
                                                        aria-label={`View ${name}`}
                                                    >
                                                        <TradingCardThumbnail src={card.imageUrl} />
                                                    </button>
                                                </TooltipTrigger>
                                                <TooltipContent side="bottom">
                                                    <p className="font-medium">{name}</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        )
                                    })}
                                </div>
                            </div>
                        </TooltipProvider>
                    ) : (
                        <p className="text-sm text-muted-foreground">No collected cards yet.</p>
                    )}
                </CardContent>
            </Card>

            <TradingCardDialog
                card={selectedCard}
                open={dialogOpen}
                onOpenChange={(open) => {
                    setDialogOpen(open)
                    if (!open) {
                        setSelectedCard(null)
                    }
                }}
            />
        </>
    )
}