import { buildWebAppManifest } from '@/lib/webAppInstall'
import { resolveSiteModeFromRequest } from '@/lib/siteMode'
import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
    const headerList = await headers()
    const site = resolveSiteModeFromRequest(headerList.get('host'), headerList.get('x-forwarded-host'))
    return buildWebAppManifest(site.kind)
}