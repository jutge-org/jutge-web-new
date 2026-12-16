import type { JutgeApiClient, TradingCard, TradingCards } from '@/lib/jutge_api_client'

export type TradingCardRow = {
    earned_card_id: string
    card_id: string
    title: string
    problem_id: string | null
    submission_id: string | null
    imageUrl: string
    created_at: string
    updated_at: string
}

export function tradingCardImageUrl(card_id: string, size: 'sm' | '' = ''): string {
    if (size === '') {
        return `https://jutge.org/img/trading-cards/${card_id}.webp`
    } else {
        return `https://jutge.org/img/trading-cards/${card_id}.${size}.webp`
    }
}

export function buildTradingCardRow(card: TradingCard): TradingCardRow {
    return {
        earned_card_id: card.earned_card_id,
        card_id: card.card_id,
        title: card.title,
        problem_id: card.problem_id,
        submission_id: card.submission_id,
        imageUrl: tradingCardImageUrl(card.card_id),
        created_at: card.created_at,
        updated_at: card.updated_at,
    }
}

function sortTradingCards(cards: TradingCardRow[]): TradingCardRow[] {
    return [...cards].sort((a, b) => {
        const aTime = new Date(a.created_at).getTime()
        const bTime = new Date(b.created_at).getTime()
        if (Number.isFinite(aTime) && Number.isFinite(bTime) && aTime !== bTime) {
            return bTime - aTime
        }
        return a.earned_card_id.localeCompare(b.earned_card_id)
    })
}

export function mapTradingCards(cards: TradingCards): TradingCardRow[] {
    return sortTradingCards(cards.map(buildTradingCardRow))
}

export async function fetchTradingCards(client: JutgeApiClient): Promise<TradingCardRow[]> {
    const cards = await client.student.tradingCards.getAll()
    return mapTradingCards(cards)
}

export async function fetchTradingCardsForSubmission(
    client: JutgeApiClient,
    problem_id: string,
    submission_id: string,
): Promise<TradingCardRow[]> {
    const cards = await client.student.tradingCards
        .getForSubmission({ problem_id, submission_id })
        .catch(() => [] as TradingCards)
    return mapTradingCards(cards)
}