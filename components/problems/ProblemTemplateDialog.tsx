'use client'

import { RefreshCwIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { SolutionSourceCodeToolbar } from '@/components/problems/SolutionSourceCodeToolbar'
import { HighlightedSourceCode } from '@/components/submissions/HighlightedSourceCode'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useFontScalePreference } from '@/hooks/use-font-scale-preference'
import { useHljsThemePreference } from '@/hooks/use-hljs-theme-preference'
import { SOURCE_CODE_FONT_SCALE_KEY } from '@/lib/fontScale'
import type { HljsThemeSelection } from '@/lib/hljsThemes'
import { offerDownloadFile } from '@/lib/instructor/utils'
import jutge from '@/lib/jutge'
import type { Download } from '@/lib/jutge_api_client'
import { decodeTemplateText, templateExtension } from '@/lib/problemTemplates'

type ProblemTemplateDialogProps = {
    problemId: string
    template: string
    /** The button that opens the dialog. */
    children: ReactNode
}

/** Shows a template such as `main.cc`, to read or copy it without downloading the file. */
export function ProblemTemplateDialog({ problemId, template, children }: ProblemTemplateDialogProps) {
    const [open, setOpen] = useState(false)
    const [file, setFile] = useState<Download | null>(null)
    const [failed, setFailed] = useState(false)
    const [fontScale, setFontScale] = useFontScalePreference(SOURCE_CODE_FONT_SCALE_KEY)
    const [highlightTheme, setHighlightTheme] = useHljsThemePreference()
    const [previewTheme, setPreviewTheme] = useState<HljsThemeSelection | null>(null)

    useEffect(() => {
        if (!open || file || failed) return

        let cancelled = false
        jutge.problems.getTemplate({ problem_id: problemId, template }).then(
            (next) => {
                if (!cancelled) setFile(next)
            },
            () => {
                if (!cancelled) setFailed(true)
            },
        )

        return () => {
            cancelled = true
        }
    }, [failed, file, open, problemId, template])

    function handleOpenChange(next: boolean) {
        if (next) setFailed(false)
        setOpen(next)
    }

    function downloadFile() {
        if (!file) return
        try {
            offerDownloadFile(file, template)
        } catch {
            toast.error('Download failed.')
        }
    }

    const code = file ? decodeTemplateText(file.data) : null

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent
                className="flex max-h-[85dvh] w-full min-w-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
                onOpenAutoFocus={(event) => {
                    // Focusing the first button would open its tooltip, which then takes the first Escape.
                    event.preventDefault()
                    if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
                }}
            >
                <DialogHeader className="min-h-12 shrink-0 flex-row items-center justify-between gap-2 border-b border-border py-2 pr-12 pl-4">
                    <DialogTitle className="min-w-0 truncate text-lg font-semibold">{template}</DialogTitle>
                    <DialogDescription className="sr-only">Content of the file {template}</DialogDescription>
                    {file && code !== null ? (
                        <SolutionSourceCodeToolbar
                            code={code}
                            codeFilename={template}
                            onDownload={downloadFile}
                            fontScale={fontScale}
                            setFontScale={setFontScale}
                            highlightTheme={highlightTheme}
                            setHighlightTheme={setHighlightTheme}
                            setPreviewTheme={setPreviewTheme}
                        />
                    ) : null}
                </DialogHeader>
                {failed ? (
                    <div role="alert" className="flex min-h-72 flex-col items-center justify-center gap-4 p-6">
                        <p className="text-muted-foreground">Could not load {template}.</p>
                        <Button type="button" variant="outline" onClick={() => setFailed(false)}>
                            <RefreshCwIcon aria-hidden />
                            Try again
                        </Button>
                    </div>
                ) : !file ? (
                    <Skeleton className="h-72 w-full rounded-none" aria-label={`Loading ${template}`} />
                ) : code === null ? (
                    <div className="flex min-h-72 flex-col items-center justify-center gap-4 p-6">
                        <p className="text-muted-foreground">This file cannot be shown as text.</p>
                        <Button type="button" variant="outline" onClick={downloadFile}>
                            Download
                        </Button>
                    </div>
                ) : (
                    <div className="min-h-72 min-w-0 animate-in duration-200 fade-in-0">
                        <HighlightedSourceCode
                            code={code}
                            codeExtension={templateExtension(template)}
                            fontScale={fontScale}
                            highlightTheme={previewTheme ?? highlightTheme}
                            className="max-h-[calc(85dvh-3.25rem)]"
                        />
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
