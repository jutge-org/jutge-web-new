import type { ModelPrices, ModelTokenPrices } from '@/lib/jutge_api_client'
import { memo } from 'radash'

const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models'

/** Jutge model id → OpenRouter id when the catalog uses a different slug. */
const openRouterModelAliases: Record<string, string> = {
    'google/gemini-2.5-pro': 'google/gemini-2.5-pro-preview',
}

type OpenRouterModelsResponse = {
    data: Array<{
        id: string
        pricing: { prompt: string; completion: string }
    }>
}

async function fetchOpenRouterPricesSlow(): Promise<ModelPrices> {
    const request = await fetch(OPENROUTER_MODELS_URL)
    if (!request.ok) {
        throw new Error(`OpenRouter models: HTTP ${request.status}`)
    }
    const body: OpenRouterModelsResponse = await request.json()
    const prices: ModelPrices = {}
    for (const model of body.data) {
        const input = parseFloat(model.pricing.prompt) * 1_000_000
        const output = parseFloat(model.pricing.completion) * 1_000_000
        if (!Number.isFinite(input) || !Number.isFinite(output)) continue
        prices[model.id] = { input, output }
    }
    for (const [jutgeId, openRouterId] of Object.entries(openRouterModelAliases)) {
        const aliasPrice = prices[openRouterId]
        if (aliasPrice && !prices[jutgeId]) {
            prices[jutgeId] = aliasPrice
        }
    }
    return prices
}

export const fetchOpenRouterPrices = memo(fetchOpenRouterPricesSlow)

function resolveTokenPrices(model: string, prices: ModelPrices): ModelTokenPrices {
    const direct = prices[model]
    if (direct) return direct
    const aliasId = openRouterModelAliases[model]
    if (aliasId && prices[aliasId]) return prices[aliasId]
    throw new Error(`Model not supported: ${model}`)
}

function calculateCost(inputTokens: number, outputTokens: number, model: string, prices: ModelPrices) {
    const price = resolveTokenPrices(model, prices)
    const inputCost = (inputTokens * price.input) / 1_000_000
    const outputCost = (outputTokens * price.output) / 1_000_000
    return inputCost + outputCost
}

async function dolarsToEurosSlow(amount: number) {
    try {
        const request = await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD')
        const data: { rates: { USD: number } } = await request.json()
        const rate = data.rates.USD
        return amount / rate
    } catch {
        return amount / 0.85
    }
}

export const dolarsToEuros = memo(dolarsToEurosSlow)

function eurosWithTax(amount: number) {
    return amount * 1.21
}

export type LlmEstimation = {
    inputTokens: number
    outputTokens: number
    model: string
    priceEurTax: number
    wattHours: number
    joules: number
    co2Grams: number
    carKm: number
    trees: number
    waterLiters: number
    brainHours: number
}

export async function llmEstimates(inputTokens: number, outputTokens: number, model: string): Promise<LlmEstimation> {
    const prices = await fetchOpenRouterPrices()
    const priceEurTax = eurosWithTax(await dolarsToEuros(calculateCost(inputTokens, outputTokens, model, prices)))

    const wattsPerToken = 0.000833
    const co2PerTreePerYear = 22000
    const totalTokens = inputTokens + outputTokens

    const wattHours = totalTokens * wattsPerToken
    const joules = wattHours * 3600

    const co2PerKwh = 445
    const co2Grams = (wattHours * co2PerKwh) / 1000

    const trees = co2Grams / co2PerTreePerYear
    const carKm = co2Grams / 170

    const directWaterPerKwh = 1.8
    const indirectWaterPerKwh = 4.5
    const totalWaterPerKwh = directWaterPerKwh + indirectWaterPerKwh
    const waterLiters = (wattHours * totalWaterPerKwh) / 1000

    const brainWatts = 20
    const brainSeconds = (wattHours * 3600) / brainWatts
    const brainHours = brainSeconds / 3600

    return {
        inputTokens,
        outputTokens,
        model,
        priceEurTax,
        wattHours,
        joules,
        co2Grams,
        carKm,
        trees,
        waterLiters,
        brainHours,
    }
}