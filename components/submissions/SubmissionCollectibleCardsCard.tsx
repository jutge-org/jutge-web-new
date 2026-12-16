'use client'

import { LayersIcon } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { TradingCardDialog, TradingCardThumbnail } from '@/components/tradingCards/TradingCardsList'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { TradingCardRow } from '@/lib/data/tradingCards'
import { tradingCardDisplayName } from '@/lib/tradingCards'

type SubmissionCollectibleCardsCardProps = {
    cards: TradingCardRow[]
}

export function SubmissionCollectibleCardsCard({ cards }: SubmissionCollectibleCardsCardProps) {
    const [selected, setSelected] = useState<TradingCardRow | null>(null)
    const [dialogOpen, setDialogOpen] = useState(false)

    function openCard(card: TradingCardRow) {
        setSelected(card)
        setDialogOpen(true)
    }

    const sectionTitle = cards.length === 1 ? 'Earned submission card' : 'Earned submission cards'

    return (
        <>
            <Card className="gap-0 border border-border pt-2 pb-0 shadow-sm ring-0">
                <CardHeader className="border-b border-border px-4 py-2">
                    <CardTitle className="text-lg font-semibold">{sectionTitle}</CardTitle>
                    <CardAction>
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="outline" size="icon-sm" asChild>
                                        <Link href="/collectible-cards" aria-label="Collectible cards">
                                            <LayersIcon className="size-4" aria-hidden />
                                        </Link>
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="top">Collectible cards</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </CardAction>
                </CardHeader>
                <CardContent className="px-4 py-4">
                    <ul className="flex flex-wrap items-center gap-4">
                        {cards.map((card) => {
                            const name = tradingCardDisplayName(card)
                            return (
                                <li key={card.earned_card_id}>
                                    <button
                                        type="button"
                                        onClick={() => openCard(card)}
                                        className="group w-20 cursor-pointer overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                        aria-label={`View ${name}`}
                                    >
                                        <TradingCardThumbnail src={card.imageUrl} />
                                    </button>
                                </li>
                            )
                        })}
                    </ul>
                </CardContent>
            </Card>

            <TradingCardDialog
                card={selected}
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                showSubmissionLink={false}
            />
        </>
    )
}