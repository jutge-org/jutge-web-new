'use client'

import { useTheme } from 'next-themes'
import { useEffect, useMemo, useState } from 'react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useHljsThemePreference } from '@/hooks/use-hljs-theme-preference'
import { useHljsThemeStyles } from '@/hooks/use-hljs-theme-styles'
import { highlightYaml, objectToYaml } from '@/lib/highlightYaml'

import '@/styles/submission-hljs.css'

type QuizSupervisionGetQuizDebugCardProps = {
    apiMethod: string
    data: unknown
}

export function QuizSupervisionGetQuizDebugCard({ apiMethod, data }: QuizSupervisionGetQuizDebugCardProps) {
    const yaml = useMemo(() => objectToYaml(data), [data])
    const [highlightTheme] = useHljsThemePreference()
    const { resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    useHljsThemeStyles(highlightTheme)

    const highlightedYaml = useMemo(() => highlightYaml(yaml), [yaml])
    const usesAutoTheme = highlightTheme === 'auto'
    const theme = mounted && resolvedTheme === 'dark' ? 'dark' : 'light'

    return (
        <Card className="ring-0 border border-border shadow-sm">
            <CardHeader className="border-b border-border">
                <CardTitle className="font-mono text-sm font-medium">{apiMethod}</CardTitle>
            </CardHeader>
            <CardContent className="px-4 py-2">
                <div
                    className="submission-source-code overflow-hidden rounded-lg"
                    data-theme={usesAutoTheme ? theme : undefined}
                    data-hljs-theme={usesAutoTheme ? undefined : highlightTheme}
                    suppressHydrationWarning
                >
                    <pre
                        className="max-h-[32rem] overflow-auto p-4 font-mono text-xs leading-relaxed whitespace-pre text-foreground"
                        aria-label={`${apiMethod} response`}
                    >
                        <code className="hljs language-yaml" dangerouslySetInnerHTML={{ __html: highlightedYaml }} />
                    </pre>
                </div>
            </CardContent>
        </Card>
    )
}