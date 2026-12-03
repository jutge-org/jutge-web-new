const LEGACY_JUTGE_ORIGIN = 'https://jutge.org'
const NEW_JUTGE_ORIGIN = 'https://new.jutge.org'

const INLINE_SVG_DATA_URL_PATTERN =
    /data:image\/svg\+xml(?:;charset=utf-8)?;base64,([A-Za-z0-9+/=]+)|data:image\/svg\+xml(?:;charset=utf-8)?,([^\s"'<>]+)/gi

const DARK_MODE_SVG_BACKGROUND_MARKER = 'data-jutge-statement-dark-bg'

export type RewriteStatementHtmlOptions = {
    /** When true, inlined SVG images get an opaque white background for dark UI. */
    darkMode?: boolean
}

/** Rewrites legacy site links in API statement HTML before it is rendered. */
export function rewriteStatementHtmlForDisplay(html: string, options?: RewriteStatementHtmlOptions): string {
    let result = html.replaceAll(LEGACY_JUTGE_ORIGIN, NEW_JUTGE_ORIGIN)
    if (options?.darkMode) {
        result = rewriteInlineSvgImagesForDarkMode(result)
    }
    return result
}

function decodeBase64Utf8(base64: string): string {
    const binary = atob(base64)
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    return new TextDecoder().decode(bytes)
}

function encodeBase64Utf8(text: string): string {
    const bytes = new TextEncoder().encode(text)
    let binary = ''
    for (const byte of bytes) {
        binary += String.fromCharCode(byte)
    }
    return btoa(binary)
}

function addWhiteBackgroundToSvg(svg: string): string {
    if (svg.includes(DARK_MODE_SVG_BACKGROUND_MARKER)) {
        return svg
    }

    const backgroundRect = `<rect ${DARK_MODE_SVG_BACKGROUND_MARKER}="" width="100%" height="100%" fill="#ffffff"/>`
    const withBackground = svg.replace(/<svg(\s[^>]*)?>/i, (openingTag) => `${openingTag}${backgroundRect}`)
    return withBackground === svg ? svg : withBackground
}

function rewriteSvgDataUrl(dataUrl: string): string {
    const base64Match = /^data:image\/svg\+xml(?:;charset=utf-8)?;base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl)
    if (base64Match) {
        const svg = decodeBase64Utf8(base64Match[1])
        const updated = addWhiteBackgroundToSvg(svg)
        if (updated === svg) {
            return dataUrl
        }
        return `data:image/svg+xml;base64,${encodeBase64Utf8(updated)}`
    }

    const encodedMatch = /^data:image\/svg\+xml(?:;charset=utf-8)?,(.+)$/i.exec(dataUrl)
    if (encodedMatch) {
        const svg = decodeURIComponent(encodedMatch[1])
        const updated = addWhiteBackgroundToSvg(svg)
        if (updated === svg) {
            return dataUrl
        }
        return `data:image/svg+xml,${encodeURIComponent(updated)}`
    }

    return dataUrl
}

/** Adds a white backdrop to inlined SVG data URLs in problem statement HTML. */
export function rewriteInlineSvgImagesForDarkMode(html: string): string {
    return html.replace(INLINE_SVG_DATA_URL_PATTERN, (match) => {
        try {
            return rewriteSvgDataUrl(match)
        } catch {
            return match
        }
    })
}