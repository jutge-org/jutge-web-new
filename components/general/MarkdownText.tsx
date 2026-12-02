'use client'

import { useAppearancePreferences } from '@/components/AppearancePreferencesProvider'
import { Prose } from '@/components/documentation/Prose'
import { useHljsThemeStyles } from '@/hooks/use-hljs-theme-styles'
import { highlightMarkdownCode } from '@/lib/highlightCode'
import { cn } from '@/lib/utils'
import { useTheme } from 'next-themes'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

import '@/styles/submission-hljs.css'

const PROSE_MARKDOWN_CLASS =
    'prose-sm text-sm leading-relaxed text-muted-foreground prose-p:my-0 [&_p:not(:last-child)]:mb-2 prose-headings:mb-0 prose-headings:mt-3 prose-headings:text-foreground prose-ul:my-0 prose-ol:my-0 prose-code:before:content-none prose-code:after:content-none prose-h1:text-lg prose-h2:text-base prose-h3:text-sm prose-h4:text-sm prose-h5:text-sm prose-h6:text-sm [&_h1:first-child]:mt-0 [&_h2:first-child]:mt-0 [&_h3:first-child]:mt-0 [&_h4:first-child]:mt-0 [&_h5:first-child]:mt-0 [&_h6:first-child]:mt-0'

type MarkdownTextProps = {
    children: string
    className?: string
}

export function MarkdownText({ children, className }: MarkdownTextProps) {
    const { hljsTheme } = useAppearancePreferences()
    const { resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useHljsThemeStyles(hljsTheme)

    useEffect(() => {
        setMounted(true)
    }, [])

    const usesAutoTheme = hljsTheme === 'auto'
    const hljsSurfaceTheme = mounted && resolvedTheme === 'dark' ? 'dark' : 'light'

    const components = useMemo<Components>(
        () => ({
            pre: ({ children }) => (
                <div
                    className="submission-source-code not-prose my-3 max-w-full overflow-x-auto"
                    data-hljs-theme={usesAutoTheme ? undefined : hljsTheme}
                    data-theme={usesAutoTheme ? hljsSurfaceTheme : undefined}
                    suppressHydrationWarning
                >
                    <pre className="max-h-[32rem] border-0 bg-transparent p-0 font-mono text-[0.8125rem] leading-relaxed shadow-none">
                        {children}
                    </pre>
                </div>
            ),
            code: ({ className: codeClassName, children }) => (
                <MarkdownCode className={codeClassName}>{children}</MarkdownCode>
            ),
        }),
        [hljsSurfaceTheme, hljsTheme, usesAutoTheme],
    )

    return (
        <Prose className={cn('markdown-prose', PROSE_MARKDOWN_CLASS, className)}>
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
                {children}
            </ReactMarkdown>
        </Prose>
    )
}

function MarkdownCode({ className, children }: { className?: string; children?: ReactNode }) {
    const text = flattenMarkdownCodeChildren(children).replace(/\n$/, '')
    const isInline = !className && !text.includes('\n')

    if (isInline) {
        return (
            <code className="font-mono text-[0.9em] font-normal text-foreground">
                {text}
            </code>
        )
    }

    const match = /language-([\w+#.+-]+)/i.exec(className ?? '')
    const lang = match?.[1]
    const highlighted = useMemo(() => highlightMarkdownCode(text, lang), [lang, text])

    return <code className={cn('hljs', className)} dangerouslySetInnerHTML={{ __html: highlighted }} />
}

function flattenMarkdownCodeChildren(children: ReactNode | undefined): string {
    if (children == null) {
        return ''
    }
    if (typeof children === 'string' || typeof children === 'number') {
        return String(children)
    }
    if (Array.isArray(children)) {
        return children.map((child) => flattenMarkdownCodeChildren(child)).join('')
    }
    return ''
}