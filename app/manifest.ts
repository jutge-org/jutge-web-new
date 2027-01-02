import { buildWebAppManifest } from '@/lib/webAppInstall'
import { publicRequestOrigin, resolveSiteModeFromRequest } from '@/lib/siteMode'
import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
    const headerList = await headers()
    const host = headerList.get('host')
    const forwardedHost = headerList.get('x-forwarded-host')
    const site = resolveSiteModeFromRequest(host, forwardedHost)
    const origin = publicRequestOrigin(host, forwardedHost)
    return buildWebAppManifest(site.kind, origin)
}