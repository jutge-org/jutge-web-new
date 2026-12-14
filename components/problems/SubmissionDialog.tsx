'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, useTransition } from 'react'
import Dropzone from 'shadcn-dropzone'
import { filesize } from 'filesize'
import { CheckIcon, CloudUploadIcon, SendIcon, TrashIcon, TriangleAlertIcon } from 'lucide-react'
import { toast } from 'sonner'

import { PageSpinner } from '@/components/ClientGates'
import { fetchPlatformStatus } from '@/lib/data/misc'
import {
    FORCE_DISPLAY_SUBMISSION_DISABLED,
    FORCE_DISPLAY_SUBMISSION_DISABLED_MESSAGE,
    resolveSubmissionsDisabledMessage,
} from '@/lib/submissionGate'
import { fetchSubmissionCompilers } from '@/lib/data/problemDetail'
import { submitSolutionAction } from '@/lib/data/submissionsActions'
import { ProblemIdLabel } from '@/components/problems/ProblemIdLabel'
import SmoothButton from '@/components/smoothui/smooth-button'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getCompilerStatus } from '@/lib/documentation'
import { pickPreferredId } from '@/lib/problems'
import {
    buildSubmissionHref,
    fileExtensionMatchesCompiler,
    submissionExtensionMismatchMessage,
} from '@/lib/submissions'
import type { Compiler } from '@/lib/jutge_api_client'

type SubmissionDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    problemId: string
    compilers: Compiler[]
    defaultCompilerId?: string | null
}

function CompilerSelectOption({ compiler }: { compiler: Compiler }) {
    return (
        <span className="flex min-w-0 flex-col items-start gap-0.5 py-0.5 leading-snug">
            <span className="font-semibold">{compiler.compiler_id}</span>
            <span className="text-xs font-normal text-muted-foreground">{compiler.name}</span>
        </span>
    )
}

export function SubmissionDialog({
    open,
    onOpenChange,
    problemId,
    compilers,
    defaultCompilerId,
}: SubmissionDialogProps) {
    const router = useRouter()
    const [file, setFile] = useState<File | null>(null)
    const [annotation, setAnnotation] = useState('')
    const [compilerId, setCompilerId] = useState('')
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [submissionCompilers, setSubmissionCompilers] = useState<Compiler[] | null>(null)
    const [submissionsDisabledMessage, setSubmissionsDisabledMessage] = useState<string | null>(() =>
        FORCE_DISPLAY_SUBMISSION_DISABLED ? FORCE_DISPLAY_SUBMISSION_DISABLED_MESSAGE : null,
    )
    const [pending, startTransition] = useTransition()

    useEffect(() => {
        if (!open) {
            setSubmissionCompilers(null)
            setSubmissionsDisabledMessage(
                FORCE_DISPLAY_SUBMISSION_DISABLED ? FORCE_DISPLAY_SUBMISSION_DISABLED_MESSAGE : null,
            )
            return
        }

        let cancelled = false
        void Promise.all([fetchSubmissionCompilers(problemId), fetchPlatformStatus()]).then(
            ([loaded, platformStatus]) => {
                if (cancelled) {
                    return
                }
                setSubmissionCompilers(loaded)
                setSubmissionsDisabledMessage(resolveSubmissionsDisabledMessage(platformStatus))
            },
        )

        return () => {
            cancelled = true
        }
    }, [open, problemId])

    const compilersLoading = open && submissionCompilers === null
    const compilerList = submissionCompilers ?? (compilersLoading ? [] : compilers)
    const activeCompilers = useMemo(
        () => compilerList.filter((compiler) => !getCompilerStatus(compiler).defunct),
        [compilerList],
    )
    const compilerIds = useMemo(() => activeCompilers.map((compiler) => compiler.compiler_id), [activeCompilers])
    const selectedCompiler = useMemo(
        () => activeCompilers.find((compiler) => compiler.compiler_id === compilerId),
        [activeCompilers, compilerId],
    )
    const extensionMismatchMessage = useMemo(() => {
        if (!file || !selectedCompiler || fileExtensionMatchesCompiler(file.name, selectedCompiler)) {
            return null
        }
        return submissionExtensionMismatchMessage(file.name, selectedCompiler)
    }, [file, selectedCompiler])
    const hasExtensionMismatch = extensionMismatchMessage !== null

    useEffect(() => {
        if (open && activeCompilers.length > 0) {
            setCompilerId(pickPreferredId(compilerIds, defaultCompilerId))
        }
    }, [open, activeCompilers.length, compilerIds, defaultCompilerId])

    function resetForm() {
        setFile(null)
        setAnnotation('')
        setCompilerId(pickPreferredId(compilerIds, defaultCompilerId))
        setErrorMessage(null)
    }

    function handleOpenChange(next: boolean) {
        onOpenChange(next)
        if (!next) {
            resetForm()
        }
    }

    function handleSubmit() {
        setErrorMessage(null)

        if (!file) {
            setErrorMessage('Please select a source file.')
            return
        }

        if (!compilerId) {
            setErrorMessage('Please select a compiler.')
            return
        }

        startTransition(async () => {
            const result = await submitSolutionAction({
                problem_id: problemId,
                compiler_id: compilerId,
                annotation,
                file,
            })

            if (!result.ok) {
                setErrorMessage(result.error)
                return
            }

            toast.success(`Submission ${result.submission_id} queued.`)
            handleOpenChange(false)
            router.push(buildSubmissionHref(problemId, result.submission_id))
        })
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="w-full min-w-0 overflow-hidden p-6 sm:max-w-md">
                <DialogHeader className="min-w-0">
                    <DialogTitle>New submission</DialogTitle>
                    <DialogDescription>
                        Submit a solution for{' '}
                        <ProblemIdLabel
                            problemId={problemId}
                            className="font-semibold text-foreground"
                            suffixClassName="font-normal"
                        />
                        .
                    </DialogDescription>
                </DialogHeader>

                <div className="flex min-w-0 flex-col gap-4">
                    {submissionsDisabledMessage ? (
                        <Alert
                            variant="default"
                            className="border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100"
                            role="status"
                        >
                            <TriangleAlertIcon aria-hidden />
                            <AlertTitle>Submissions are currently disabled</AlertTitle>
                            <AlertDescription>{submissionsDisabledMessage}</AlertDescription>
                        </Alert>
                    ) : null}

                    <div className="grid min-w-0 gap-1.5">
                        <Label>Source file</Label>
                        <Dropzone
                            onDrop={(addedFiles: File[]) => {
                                if (addedFiles.length >= 1) {
                                    setFile(addedFiles[addedFiles.length - 1])
                                    setErrorMessage(null)
                                }
                            }}
                        >
                            {() => (
                                <div className="flex h-28 w-full flex-col items-center justify-center rounded-lg px-4 text-xs text-muted-foreground">
                                    <CloudUploadIcon className="size-8 stroke-[1.5]" aria-hidden />
                                    <div className="pt-2 text-center">
                                        Drag and drop your source file here <b>or</b> click to select.
                                    </div>
                                </div>
                            )}
                        </Dropzone>
                        {file ? (
                            <div className="mt-1 flex min-w-0 flex-row items-center gap-2 overflow-hidden rounded border p-1 text-sm">
                                <Badge variant="secondary" className="min-w-0 truncate">
                                    {file.name}
                                </Badge>
                                <Badge variant="secondary">{file.type || 'unknown'}</Badge>
                                <Badge variant="secondary">{filesize(file.size, { standard: 'jedec' })}</Badge>
                                <div className="flex-grow" />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => setFile(null)}
                                    aria-label="Remove file"
                                >
                                    <TrashIcon />
                                </Button>
                            </div>
                        ) : null}
                    </div>

                    <div className="grid min-w-0 gap-1.5">
                        <Label htmlFor="submission-compiler">Compiler</Label>
                        {compilersLoading ? (
                            <div className="flex h-9 items-center justify-center rounded-md border border-input">
                                <PageSpinner />
                            </div>
                        ) : (
                            <Select value={compilerId} onValueChange={setCompilerId} disabled={activeCompilers.length === 0}>
                                <SelectTrigger
                                    id="submission-compiler"
                                    className="min-h-8 w-full min-w-0 whitespace-normal data-[size=default]:h-auto items-start py-1.5 [&>svg]:self-center [&_[data-slot=select-value]]:h-auto [&_[data-slot=select-value]]:min-w-0 [&_[data-slot=select-value]]:line-clamp-none [&_[data-slot=select-value]]:items-start [&_[data-slot=select-value]]:whitespace-normal"
                                >
                                    <SelectValue placeholder="Select a compiler" />
                                </SelectTrigger>
                                <SelectContent
                                    position="popper"
                                    className="max-h-[min(24rem,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] [&_[data-radix-select-viewport]]:h-auto"
                                >
                                    {activeCompilers.map((compiler) => (
                                        <SelectItem
                                            key={compiler.compiler_id}
                                            value={compiler.compiler_id}
                                            textValue={compiler.compiler_id}
                                            className="items-start py-1.5"
                                        >
                                            <CompilerSelectOption compiler={compiler} />
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    </div>

                    <div className="grid min-w-0 gap-1.5">
                        <Label htmlFor="submission-annotation">Annotation</Label>
                        <Input
                            id="submission-annotation"
                            value={annotation}
                            onChange={(e) => setAnnotation(e.target.value)}
                            placeholder="Optional annotation for this submission"
                            maxLength={80}
                        />
                    </div>

                    {errorMessage ? <p className="text-sm text-destructive">{errorMessage}</p> : null}

                    <div className="flex min-w-0 flex-col gap-2">
                        <div
                            className="h-10 shrink-0 text-sm leading-5 text-amber-700 dark:text-amber-300"
                            aria-live="polite"
                        >
                            {hasExtensionMismatch ? (
                                <p role="alert" className="line-clamp-2">
                                    {extensionMismatchMessage}
                                </p>
                            ) : null}
                        </div>
                        <SmoothButton
                            type="button"
                            variant="candy"
                            color={hasExtensionMismatch ? 'green' : 'blue'}
                            onClick={handleSubmit}
                            disabled={pending || !file || submissionsDisabledMessage !== null}
                            className="w-full min-w-0"
                        >
                            {hasExtensionMismatch ? (
                                <CheckIcon className="size-4" aria-hidden />
                            ) : (
                                <SendIcon className="size-4" aria-hidden />
                            )}
                            {pending ? 'Submitting…' : hasExtensionMismatch ? 'Submit anyway' : 'Submit'}
                        </SmoothButton>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
