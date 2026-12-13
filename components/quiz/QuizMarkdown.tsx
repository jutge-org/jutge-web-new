'use client'

import { useAppearancePreferences } from '@/components/AppearancePreferencesProvider'
import { Prose } from '@/components/documentation/Prose'
import {
    useQuizReadingTypography,
    useQuizReadingTypographySurface,
} from '@/components/quiz/QuizReadingTypography'
import { useHljsThemeStyles } from '@/hooks/use-hljs-theme-styles'
import { highlightMarkdownCode } from '@/lib/highlightCode'
import { dedentMarkdown } from '@/lib/markdown'
import jutge from '@/lib/jutge'
import { cn } from '@/lib/utils'
import { useTheme } from 'next-themes'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

import '@/styles/submission-hljs.css'

const QUIZ_FIGURE_PREFIX = 'jutge-quiz-figure:'

const PROSE_MARKDOWN_BASE_CLASS =
    'leading-relaxed text-muted-foreground prose-p:my-0 [&_p:not(:last-child)]:mb-2 prose-headings:mb-0 prose-headings:mt-3 prose-headings:text-foreground prose-ul:my-0 prose-ol:my-0 prose-code:before:content-none prose-code:after:content-none [&_h1:first-child]:mt-0 [&_h2:first-child]:mt-0 [&_h3:first-child]:mt-0 [&_h4:first-child]:mt-0 [&_h5:first-child]:mt-0 [&_h6:first-child]:mt-0'

const PROSE_MARKDOWN_CLASS = cn(
    'prose-sm text-sm',
    'prose-h1:text-lg prose-h2:text-base prose-h3:text-sm prose-h4:text-sm prose-h5:text-sm prose-h6:text-sm',
    PROSE_MARKDOWN_BASE_CLASS,
)

const PROSE_QUIZ_READING_CLASS = cn('text-foreground', PROSE_MARKDOWN_BASE_CLASS)

const figureUrlCache = new Map<string, string>()

type QuizMarkdownProps = {
    problemId: string
    children: string
    className?: string
    inline?: boolean
}

export function QuizMarkdown({ problemId, children, className, inline = false }: QuizMarkdownProps) {
    const readingTypography = useQuizReadingTypography()
    const insideReadingSurface = useQuizReadingTypographySurface()
    const { hljsTheme } = useAppearancePreferences()
    const { resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useHljsThemeStyles(hljsTheme)

    useEffect(() => {
        setMounted(true)
    }, [])

    const markdownSource = useMemo(() => dedentMarkdown(children), [children])

    const usesAutoTheme = hljsTheme === 'auto'
    const hljsSurfaceTheme = mounted && resolvedTheme === 'dark' ? 'dark' : 'light'

    const components = useMemo<Components>(
        () => ({
            ...(inline
                ? {
                      p: ({ children: paragraphChildren }) => (
                          <span className="inline">{paragraphChildren}</span>
                      ),
                  }
                : {}),
            pre: ({ children }) => (
                <div
                    className="submission-source-code not-prose my-3 max-w-full overflow-x-auto"
                    data-hljs-theme={usesAutoTheme ? undefined : hljsTheme}
                    data-theme={usesAutoTheme ? hljsSurfaceTheme : undefined}
                    suppressHydrationWarning
                >
                    <pre
                        className={cn(
                            'max-h-[32rem] border-0 bg-transparent p-0 font-mono leading-relaxed shadow-none',
                            readingTypography ? 'text-[1em]' : 'text-[0.8125rem]',
                        )}
                    >
                        {children}
                    </pre>
                </div>
            ),
            code: ({ className: codeClassName, children: codeChildren }) => (
                <QuizMarkdownCode className={codeClassName}>{codeChildren}</QuizMarkdownCode>
            ),
            img: ({ src, alt }) => {
                const srcString = typeof src === 'string' ? src : undefined
                const figureName = parseQuizFigureName(srcString)
                if (!figureName) {
                    return (
                        <img
                            src={srcString}
                            alt={alt ?? ''}
                            className="my-3 max-w-full rounded-md border border-border"
                        />
                    )
                }
                return <QuizFigureImage problemId={problemId} name={figureName} alt={alt ?? ''} />
            },
        }),
        [hljsSurfaceTheme, hljsTheme, inline, problemId, readingTypography, usesAutoTheme],
    )

    const markdown = (
        <Prose
            className={cn(
                'markdown-prose',
                readingTypography ? PROSE_QUIZ_READING_CLASS : PROSE_MARKDOWN_CLASS,
                readingTypography && 'quiz-reading-prose',
                className,
            )}
        >
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
                {markdownSource}
            </ReactMarkdown>
        </Prose>
    )

    const wrapped =
        readingTypography && !insideReadingSurface ? (
            <div
                className={cn(readingTypography.sectionClassName, inline && 'inline max-w-none')}
                style={readingTypography.sectionStyle}
            >
                {markdown}
            </div>
        ) : (
            markdown
        )

    if (inline) {
        return (
            <span className="inline [&_.markdown-prose]:inline [&_.markdown-prose_p]:inline [&_.statement-section]:inline">
                {wrapped}
            </span>
        )
    }

    return wrapped
}

function QuizMarkdownCode({ className, children }: { className?: string; children?: ReactNode }) {
    const text = flattenMarkdownCodeChildren(children).replace(/\n$/, '')
    const isInline = !className && !text.includes('\n')

    if (isInline) {
        return <code className="font-mono text-[0.9em] font-normal text-foreground">{text}</code>
    }

    const match = /language-([\w+#.+-]+)/i.exec(className ?? '')
    const lang = match?.[1]
    const highlighted = lang ? highlightMarkdownCode(text, lang) : text

    return (
        <code className={cn('hljs', className)} dangerouslySetInnerHTML={{ __html: highlighted }} />
    )
}

function flattenMarkdownCodeChildren(children: ReactNode): string {
    if (children == null) {
        return ''
    }
    if (typeof children === 'string' || typeof children === 'number') {
        return String(children)
    }
    if (Array.isArray(children)) {
        return children.map((child) => flattenMarkdownCodeChildren(child)).join('')
    }
    if (typeof children === 'object' && 'props' in children) {
        const props = children.props as { children?: ReactNode }
        return flattenMarkdownCodeChildren(props.children)
    }
    return ''
}

function parseQuizFigureName(src: string | undefined): string | null {
    if (!src) {
        return null
    }
    if (src.startsWith(QUIZ_FIGURE_PREFIX)) {
        return src.slice(QUIZ_FIGURE_PREFIX.length)
    }
    return null
}

function QuizFigureImage({ problemId, name, alt }: { problemId: string; name: string; alt: string }) {
    const cacheKey = `${problemId}:${name}`
    const [url, setUrl] = useState<string | null>(() => figureUrlCache.get(cacheKey) ?? null)

    useEffect(() => {
        if (figureUrlCache.has(cacheKey)) {
            setUrl(figureUrlCache.get(cacheKey)!)
            return
        }

        let cancelled = false

        void jutge.problems.getQuizFigure({ problem_id: problemId, name }).then((file) => {
            if (cancelled) {
                return
            }
            const objectUrl = URL.createObjectURL(new Blob([new Uint8Array(file.data)], { type: file.type }))
            figureUrlCache.set(cacheKey, objectUrl)
            setUrl(objectUrl)
        })

        return () => {
            cancelled = true
        }
    }, [cacheKey, name, problemId])

    if (!url) {
        return <span className="text-xs text-muted-foreground">Loading figure…</span>
    }

    return <img src={url} alt={alt} className="my-3 max-w-full rounded-md border border-border" />
}