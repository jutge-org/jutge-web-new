'use client'

import { useAppearancePreferences } from '@/components/AppearancePreferencesProvider'
import {
    QuizReadingTypographySurface,
    useQuizReadingTypography,
} from '@/components/quiz/QuizReadingTypography'
import { useHljsThemeStyles } from '@/hooks/use-hljs-theme-styles'
import { highlightFillInCodeSegments } from '@/lib/fillInCodeHighlight'
import type { FillInSegment } from '@/lib/quizModel'
import { cn } from '@/lib/utils'
import { useTheme } from 'next-themes'
import { useEffect, useMemo, useState, type ReactNode } from 'react'

import '@/styles/submission-hljs.css'

type FillInCodeBlockProps = {
    language: string
    segments: FillInSegment[]
    renderBlank: (blankId: string) => ReactNode
}

export function FillInCodeBlock({ language, segments, renderBlank }: FillInCodeBlockProps) {
    const readingTypography = useQuizReadingTypography()
    const { hljsTheme } = useAppearancePreferences()
    const { resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useHljsThemeStyles(hljsTheme)

    useEffect(() => {
        setMounted(true)
    }, [])

    const usesAutoTheme = hljsTheme === 'auto'
    const hljsSurfaceTheme = mounted && resolvedTheme === 'dark' ? 'dark' : 'light'
    const lang = language || 'text'

    const highlighted = useMemo(
        () => highlightFillInCodeSegments(segments, lang),
        [lang, segments],
    )

    const codeBlock = (
        <div
            className="submission-source-code not-prose my-3 max-w-full overflow-x-auto text-foreground"
            data-hljs-theme={usesAutoTheme ? undefined : hljsTheme}
            data-theme={usesAutoTheme ? hljsSurfaceTheme : undefined}
            suppressHydrationWarning
        >
            <pre
                className={cn(
                    'max-h-[32rem] border-0 bg-transparent p-0 font-mono leading-relaxed shadow-none',
                    readingTypography ? 'text-[1em]' : 'text-[0.8125rem]',
                    !highlighted && 'whitespace-pre',
                )}
            >
                <code className={cn('hljs', lang && `language-${lang}`)}>
                    {highlighted ? (
                        highlighted.parts.map((part, index) => {
                            if (part.kind === 'html') {
                                return (
                                    <span
                                        key={`html-${index}`}
                                        dangerouslySetInnerHTML={{ __html: part.value }}
                                    />
                                )
                            }
                            const blankId = highlighted.blankIds[part.index]
                            if (!blankId) {
                                return null
                            }
                            return <span key={`blank-${blankId}`}>{renderBlank(blankId)}</span>
                        })
                    ) : (
                        segments.map((segment, index) => {
                            if (segment.kind === 'text') {
                                return <span key={`code-${index}`}>{segment.value}</span>
                            }
                            return <span key={segment.id}>{renderBlank(segment.id)}</span>
                        })
                    )}
                </code>
            </pre>
        </div>
    )

    return (
        <QuizReadingTypographySurface className="max-w-none">
            <div className="quiz-reading-prose">{codeBlock}</div>
        </QuizReadingTypographySurface>
    )
}