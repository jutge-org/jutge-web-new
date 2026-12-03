'use client'

import { useEffect, useMemo, useState } from 'react'
import { useTheme } from 'next-themes'

import { rewriteStatementHtmlForDisplay } from '@/lib/statementHtml'

type UseStatementHtmlForDisplayOptions = {
    /** Extract inner HTML from a legacy full-document game statement. */
    extractBody?: boolean
}

/** Statement HTML with legacy link rewrites and theme-aware inlined SVG fixes. */
export function useStatementHtmlForDisplay(html: string, options?: UseStatementHtmlForDisplayOptions) {
    const { resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    return useMemo(() => {
        let result = rewriteStatementHtmlForDisplay(html, {
            darkMode: mounted && resolvedTheme === 'dark',
        })
        if (options?.extractBody) {
            result = result.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? result
        }
        return result
    }, [html, mounted, options?.extractBody, resolvedTheme])
}