import { toPublicPathname } from '@/lib/siteMode'

const STORAGE_KEY = 'jutge.live.sign-in-return-to'

/** Relative in-app path safe to use in `router.replace` after live sign-in. */
export function isSafeLiveSignInReturnPath(path: string): boolean {
    if (!path.startsWith('/') || path.startsWith('//')) return false
    if (path.includes('://')) return false
    return path !== '/'
}

/** Remember the page the user tried to open before going to live home to sign in. */
export function rememberLiveSignInReturnTo(pathname: string): void {
    const path = toPublicPathname(pathname)
    if (!isSafeLiveSignInReturnPath(path)) return
    try {
        sessionStorage.setItem(STORAGE_KEY, path)
    } catch {
        /* storage unavailable */
    }
}

/** Read and clear the stored return path, if any. */
export function consumeLiveSignInReturnTo(): string | null {
    try {
        const path = sessionStorage.getItem(STORAGE_KEY)
        sessionStorage.removeItem(STORAGE_KEY)
        if (path && isSafeLiveSignInReturnPath(path)) return path
    } catch {
        /* storage unavailable */
    }
    return null
}
