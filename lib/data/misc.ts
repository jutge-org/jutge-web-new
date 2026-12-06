import jutge from '@/lib/jutge'
import { type ApiVersion, type HomepageStats } from '@/lib/jutge_api_client'

export async function fetchApiVersion(): Promise<ApiVersion | null> {
    try {
        return await jutge.misc.getApiVersion()
    } catch {
        return null
    }
}

export async function fetchHomepageStats(): Promise<HomepageStats | null> {
    try {
        const client = jutge
        return await client.misc.getHomepageStats()
    } catch {
        return null
    }
}
