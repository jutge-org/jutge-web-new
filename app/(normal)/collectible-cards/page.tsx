'use client'

import { useCallback, useEffect, useState } from 'react'

import { AuthedGate, PageSpinner } from '@/components/ClientGates'
import MainBreadcrumbs from '@/components/general/MainBreadcrumbs'
import { TradingCardsList } from '@/components/tradingCards/TradingCardsList'
import { fetchTradingCards, type TradingCardRow } from '@/lib/data/tradingCards'
import jutge from '@/lib/jutge'

export default function CollectibleCardsPage() {
    return (
        <AuthedGate>
            <TradingCardsPageContent />
        </AuthedGate>
    )
}

function TradingCardsPageContent() {
    const [cards, setCards] = useState<TradingCardRow[] | null>(null)
    const [reloadToken, setReloadToken] = useState(0)
    const [refreshing, setRefreshing] = useState(false)

    const handleRefresh = useCallback(() => {
        if (refreshing) {
            return
        }
        setRefreshing(true)
        setReloadToken((token) => token + 1)
    }, [refreshing])

    useEffect(() => {
        let cancelled = false

        void (async () => {
            try {
                const nextCards = await fetchTradingCards(jutge)
                if (!cancelled) {
                    setCards(nextCards)
                }
            } finally {
                if (!cancelled) {
                    setRefreshing(false)
                }
            }
        })()

        return () => {
            cancelled = true
        }
    }, [reloadToken])

    if (!cards) {
        return <PageSpinner />
    }

    return (
        <div className="flex flex-col gap-6">
            <MainBreadcrumbs breadcrumbs={[{ title: 'Collectible cards', url: '/collectible-cards' }]} />
            <TradingCardsList cards={cards} onRefresh={handleRefresh} refreshing={refreshing} />
        </div>
    )
}
