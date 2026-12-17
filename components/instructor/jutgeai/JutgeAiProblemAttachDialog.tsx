'use client'

import { PageSpinner } from '@/components/ClientGates'
import { ProblemIconImage } from '@/components/problems/ProblemIconImage'
import SmoothButton from '@/components/smoothui/smooth-button'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { problemIconUrl } from '@/lib/problems'
import { fetchProblemsSearchCatalog } from '@/lib/data/problemsActions'
import { getPreferredLanguageId, tryGetCurrentUser } from '@/lib/data/auth'
import { fetchInstructorOwnProblems } from '@/lib/instructor/client'
import type { AbstractProblem } from '@/lib/jutge_api_client'
import {
    abstractProblemCatalogRows,
    abstractProblemLanguageVariants,
    canAttachProblemSolution,
    fetchJutgeAiAttachSolutionProglangs,
    JUTGE_AI_ATTACH_NO_SOLUTION,
    type JutgeAiProblemAttachSelection,
} from '@/lib/jutgeAi/jutgeAiProblemAttachments'
import { pickPreferredProblemSolutionProglang } from '@/lib/supervisionJutgeAi/jutgeAiOfficialSolution'
import {
    BracesIcon,
    ChevronLeftIcon,
    LanguagesIcon,
    Loader2Icon,
    PaperclipIcon,
    SignatureIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

type AttachStep = 'list' | 'configure'

type CatalogRow = ReturnType<typeof abstractProblemCatalogRows>[number]

export type JutgeAiProblemAttachDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    onConfirm: (selections: JutgeAiProblemAttachSelection[]) => void
}

export function JutgeAiProblemAttachDialog({ open, onOpenChange, onConfirm }: JutgeAiProblemAttachDialogProps) {
    const [loading, setLoading] = useState(false)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [rows, setRows] = useState<CatalogRow[]>([])
    const [query, setQuery] = useState('')
    const [step, setStep] = useState<AttachStep>('list')
    const [selectedRow, setSelectedRow] = useState<CatalogRow | null>(null)
    const [selectedProblemId, setSelectedProblemId] = useState<string | null>(null)
    const [solutionProglang, setSolutionProglang] = useState<string | null>(null)
    const [accessByProblem, setAccessByProblem] = useState<
        Map<string, { isAdministrator: boolean; isInstructorOwner: boolean }>
    >(new Map())

    useEffect(() => {
        if (!open) {
            return
        }

        let cancelled = false

        async function load() {
            setLoading(true)
            setLoadError(null)
            setQuery('')
            setStep('list')
            setSelectedRow(null)
            setSelectedProblemId(null)
            setSolutionProglang(null)

            try {
                const [catalog, preferredLanguageId, user] = await Promise.all([
                    fetchProblemsSearchCatalog(),
                    getPreferredLanguageId(),
                    tryGetCurrentUser(),
                ])

                let ownProblems = new Set<string>()
                if (user?.instructor) {
                    try {
                        ownProblems = new Set(await fetchInstructorOwnProblems())
                    } catch {
                        ownProblems = new Set()
                    }
                }

                const access = new Map<string, { isAdministrator: boolean; isInstructorOwner: boolean }>()
                for (const abstract of Object.values(catalog)) {
                    access.set(abstract.problem_nm, {
                        isAdministrator: Boolean(user?.administrator),
                        isInstructorOwner: ownProblems.has(abstract.problem_nm),
                    })
                }

                if (cancelled) {
                    return
                }

                setAccessByProblem(access)
                setRows(abstractProblemCatalogRows(catalog, preferredLanguageId))
            } catch (error) {
                if (cancelled) {
                    return
                }
                const message = error instanceof Error ? error.message : 'Failed to load problems'
                setLoadError(message)
                setRows([])
            } finally {
                if (!cancelled) {
                    setLoading(false)
                }
            }
        }

        void load()
        return () => {
            cancelled = true
        }
    }, [open])

    const filteredRows = useMemo(() => {
        const needle = query.trim().toLowerCase()
        if (!needle) {
            return rows
        }
        return rows.filter(
            (row) =>
                row.problem_nm.toLowerCase().includes(needle) || row.title.toLowerCase().includes(needle),
        )
    }, [query, rows])

    const selectProblem = useCallback((row: CatalogRow) => {
        setSelectedRow(row)
        setSelectedProblemId(row.problem_id)
        setSolutionProglang(null)
        setStep('configure')
    }, [])

    const backToList = useCallback(() => {
        setStep('list')
        setSelectedRow(null)
        setSelectedProblemId(null)
        setSolutionProglang(null)
    }, [])

    const selectedAccess = selectedRow ? accessByProblem.get(selectedRow.problem_nm) : undefined
    const languageVariants = useMemo(
        () => (selectedRow ? abstractProblemLanguageVariants(selectedRow.abstract) : []),
        [selectedRow],
    )

    const selectedVariant = useMemo(() => {
        if (!selectedProblemId) {
            return null
        }
        return languageVariants.find((variant) => variant.problem_id === selectedProblemId) ?? null
    }, [languageVariants, selectedProblemId])

    function handleConfirm() {
        if (!selectedRow || !selectedProblemId || !selectedVariant) {
            return
        }

        const selection: JutgeAiProblemAttachSelection = {
            id: `attach-${selectedRow.problem_nm}-1`,
            problem_nm: selectedRow.problem_nm,
            problem_id: selectedProblemId,
            title: selectedVariant.title,
            shared_solutions: selectedRow.abstract.shared_solutions,
            includeStatement: true,
            solutionProglang,
        }

        onConfirm([selection])
        onOpenChange(false)
    }

    const resourceAccess = useMemo(() => {
        if (!selectedAccess) {
            return null
        }
        return {
            isAdministrator: selectedAccess.isAdministrator,
            isInstructorOwner: selectedAccess.isInstructorOwner,
        }
    }, [selectedAccess])
    const solutionAllowed =
        selectedRow && resourceAccess
            ? canAttachProblemSolution(selectedRow.abstract, resourceAccess)
            : false
    const selectedIconUrl = selectedRow ? problemIconUrl(selectedRow.abstract.icon) : null

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex h-[min(85dvh,40rem)] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
                <DialogHeader className="shrink-0 space-y-2 px-6 pt-6 pr-12">
                    {step === 'configure' ? (
                        <Button
                            className="-ml-2 h-8 w-fit gap-1 px-2 text-muted-foreground"
                            type="button"
                            variant="ghost"
                            onClick={backToList}
                        >
                            <ChevronLeftIcon aria-hidden className="size-4" />
                            All problems
                        </Button>
                    ) : null}
                    {step === 'list' ? (
                        <>
                            <DialogTitle>Attach problem data</DialogTitle>
                            <DialogDescription>
                                Choose a problem, then pick the statement language and an official solution.
                            </DialogDescription>
                        </>
                    ) : (
                        <DialogTitle className="sr-only">
                            {selectedRow
                                ? `Attach problem data for ${selectedRow.problem_nm}`
                                : 'Attach problem data'}
                        </DialogTitle>
                    )}
                </DialogHeader>

                {step === 'list' ? (
                    <>
                        <div className="shrink-0 px-6 pb-4">
                            <Input
                                aria-label="Filter problems"
                                autoComplete="off"
                                placeholder="Filter by id or title…"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                            />
                        </div>

                        {loading ? (
                            <div className="flex min-h-0 flex-1 basis-0 items-center justify-center">
                                <PageSpinner />
                            </div>
                        ) : loadError ? (
                            <p className="min-h-0 flex-1 basis-0 overflow-y-auto px-6 py-4 text-sm text-destructive">
                                {loadError}
                            </p>
                        ) : (
                            <div className="min-h-0 flex-1 basis-0 overflow-y-auto border-y">
                                <Table>
                                    <TableHeader className="sticky top-0 z-10 bg-popover">
                                        <TableRow>
                                            <TableHead className="pl-6">Problem</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredRows.length === 0 ? (
                                            <TableRow>
                                                <TableCell
                                                    colSpan={1}
                                                    className="text-center text-muted-foreground"
                                                >
                                                    No problems match your filter.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredRows.map((row) => (
                                                <TableRow
                                                    className="cursor-pointer"
                                                    key={row.problem_nm}
                                                    tabIndex={0}
                                                    onClick={() => selectProblem(row)}
                                                    onKeyDown={(event) => {
                                                        if (event.key === 'Enter' || event.key === ' ') {
                                                            event.preventDefault()
                                                            selectProblem(row)
                                                        }
                                                    }}
                                                >
                                                    <TableCell className="pl-6">
                                                        <div className="font-medium">{row.problem_nm}</div>
                                                        <div className="text-xs text-muted-foreground">{row.title}</div>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </>
                ) : selectedRow && selectedProblemId ? (
                    <>
                        <div className="min-h-0 flex-1 basis-0 space-y-5 overflow-y-auto px-6 py-5">
                            <div className="flex gap-4 rounded-lg border border-border bg-muted/30 p-4">
                                {selectedIconUrl ? (
                                    <ProblemIconImage iconUrl={selectedIconUrl} size="lg" className="rounded-md" />
                                ) : (
                                    <div
                                        aria-hidden
                                        className="flex size-28 shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-background text-muted-foreground"
                                    >
                                        <BracesIcon className="size-10" />
                                    </div>
                                )}
                                <div className="min-w-0 flex-1 space-y-1">
                                    <p className="font-semibold tabular-nums">{selectedRow.problem_nm}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {selectedVariant?.title ?? selectedRow.title}
                                    </p>
                                    {selectedRow.abstract.author ? (
                                        <p className="flex items-center gap-1.5 pt-0.5 text-sm text-muted-foreground">
                                            <SignatureIcon aria-hidden className="size-4 shrink-0" />
                                            <span className="min-w-0 truncate">{selectedRow.abstract.author}</span>
                                        </p>
                                    ) : null}
                                </div>
                            </div>

                            <ProblemAttachConfigureFields
                                abstract={selectedRow.abstract}
                                languageVariants={languageVariants}
                                problem_nm={selectedRow.problem_nm}
                                problem_id={selectedProblemId}
                                resourceAccess={resourceAccess}
                                solutionAllowed={solutionAllowed}
                                solutionProglang={solutionProglang}
                                onProblemIdChange={setSelectedProblemId}
                                onSolutionProglangChange={setSolutionProglang}
                            />

                            <SmoothButton
                                type="button"
                                color="blue"
                                variant="candy"
                                className="w-full"
                                disabled={loading}
                                onClick={handleConfirm}
                            >
                                <PaperclipIcon aria-hidden className="size-4" />
                                Attach to message
                            </SmoothButton>
                        </div>
                    </>
                ) : null}
            </DialogContent>
        </Dialog>
    )
}

function ProblemAttachConfigureFields({
    problem_nm,
    problem_id,
    abstract,
    languageVariants,
    resourceAccess,
    solutionAllowed,
    solutionProglang,
    onProblemIdChange,
    onSolutionProglangChange,
}: {
    problem_nm: string
    problem_id: string
    abstract: AbstractProblem
    languageVariants: { problem_id: string; language_id: string; title: string }[]
    resourceAccess: { isAdministrator: boolean; isInstructorOwner: boolean } | null
    solutionAllowed: boolean
    solutionProglang: string | null
    onProblemIdChange: (problem_id: string) => void
    onSolutionProglangChange: (solutionProglang: string | null) => void
}) {
    const statementSelectId = `${problem_nm}-statement-language`
    const solutionSelectId = `${problem_nm}-solution-proglang`

    const [proglangs, setProglangs] = useState<string[] | null>(null)
    const [proglangsError, setProglangsError] = useState(false)

    useEffect(() => {
        onSolutionProglangChange(null)
        if (!solutionAllowed || !resourceAccess) {
            setProglangs([])
            return
        }

        let cancelled = false
        setProglangs(null)
        setProglangsError(false)

        void fetchJutgeAiAttachSolutionProglangs(problem_id, resourceAccess, abstract.shared_solutions)
            .then((list) => {
                if (cancelled) {
                    return
                }
                setProglangs(list)
                if (list.length > 0) {
                    onSolutionProglangChange(pickPreferredProblemSolutionProglang(list))
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setProglangsError(true)
                    setProglangs([])
                }
            })

        return () => {
            cancelled = true
        }
    }, [
        abstract.shared_solutions,
        onSolutionProglangChange,
        problem_id,
        resourceAccess,
        solutionAllowed,
    ])

    const showSolutionSelect =
        Boolean(solutionAllowed) && proglangs !== null && proglangs.length > 0 && !proglangsError
    const solutionSelectValue = solutionProglang ?? JUTGE_AI_ATTACH_NO_SOLUTION

    return (
        <div className="space-y-4 rounded-lg border border-border bg-card p-4">
            <AttachOptionField
                icon={<LanguagesIcon aria-hidden className="size-4" />}
                id={statementSelectId}
                label="Statement language"
            >
                <Select onValueChange={onProblemIdChange} value={problem_id}>
                    <SelectTrigger aria-label="Statement language" className="w-full" id={statementSelectId}>
                        <SelectValue placeholder="Choose language" />
                    </SelectTrigger>
                    <SelectContent>
                        {languageVariants.map((variant) => (
                            <SelectItem key={variant.problem_id} value={variant.problem_id}>
                                {variant.language_id}
                                {variant.title !== problem_nm ? ` — ${variant.title}` : ''}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </AttachOptionField>

            <AttachOptionField
                icon={<BracesIcon aria-hidden className="size-4" />}
                id={solutionSelectId}
                label="Official solution"
            >
                {showSolutionSelect ? (
                    <Select
                        onValueChange={(value) =>
                            onSolutionProglangChange(
                                value === JUTGE_AI_ATTACH_NO_SOLUTION ? null : value,
                            )
                        }
                        value={solutionSelectValue}
                    >
                        <SelectTrigger aria-label="Official solution language" className="w-full" id={solutionSelectId}>
                            <SelectValue placeholder="None" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={JUTGE_AI_ATTACH_NO_SOLUTION}>None</SelectItem>
                            {proglangs!.map((proglang) => (
                                <SelectItem key={proglang} value={proglang}>
                                    {proglang}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                ) : proglangs === null && solutionAllowed ? (
                    <div
                        className="flex h-9 items-center gap-2 rounded-md border border-input bg-muted/30 px-3 text-sm text-muted-foreground"
                        id={solutionSelectId}
                        role="status"
                    >
                        <Loader2Icon aria-hidden className="size-4 animate-spin" />
                        Loading solution languages…
                    </div>
                ) : (
                    <p
                        className="rounded-md border border-dashed border-border bg-muted/20 px-3 py-2.5 text-sm text-muted-foreground"
                        id={solutionSelectId}
                    >
                        No official solution is available for this problem with your access.
                    </p>
                )}
            </AttachOptionField>
        </div>
    )
}

function AttachOptionField({
    id,
    label,
    icon,
    children,
}: {
    id: string
    label: string
    icon: ReactNode
    children: ReactNode
}) {
    return (
        <div className="space-y-2">
            <div className="flex items-center gap-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    {icon}
                </span>
                <Label className="text-sm font-medium" htmlFor={id}>
                    {label}
                </Label>
            </div>
            <div className="pl-10">{children}</div>
        </div>
    )
}