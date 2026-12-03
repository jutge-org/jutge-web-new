'use client'

import { CirclePlusIcon } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

import SmoothButton from '@/components/smoothui/smooth-button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { addStudentPasscodeAction } from '@/lib/data/passcodesActions'

export function AddPasscodeDialog({
    open,
    onOpenChange,
    onAdded,
    initialProblemNm,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    onAdded: (problemNm: string) => Promise<void>
    /** Pre-fills the problem field when the dialog opens. */
    initialProblemNm?: string
}) {
    const [problemNm, setProblemNm] = useState('')
    const [passcode, setPasscode] = useState('')
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [adding, setAdding] = useState(false)
    const passcodeInputRef = useRef<HTMLInputElement>(null)

    function reset() {
        setProblemNm('')
        setPasscode('')
        setErrorMessage(null)
        setAdding(false)
    }

    useEffect(() => {
        if (open && initialProblemNm) {
            setProblemNm(initialProblemNm)
        }
    }, [initialProblemNm, open])

    const trimmedProblem = problemNm.trim()
    const trimmedPasscode = passcode.trim()
    const canAdd = trimmedProblem.length > 0 && trimmedPasscode.length > 0 && !adding

    async function handleSubmit(event: FormEvent) {
        event.preventDefault()
        if (!canAdd) return

        setErrorMessage(null)
        setAdding(true)
        const result = await addStudentPasscodeAction({
            problem_nm: trimmedProblem,
            passcode: trimmedPasscode,
        })
        if (!result.ok) {
            setAdding(false)
            setErrorMessage(result.error)
            return
        }

        const addedProblem = trimmedProblem
        reset()
        onOpenChange(false)
        await onAdded(addedProblem)
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next) reset()
                onOpenChange(next)
            }}
        >
            <DialogContent
                onOpenAutoFocus={(event) => {
                    event.preventDefault()
                    passcodeInputRef.current?.focus()
                }}
            >
                <DialogHeader>
                    <DialogTitle>Add passcode</DialogTitle>
                    <DialogDescription>
                        Store a problem passcode for your account. The problem must exist and the passcode must match.
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="flex flex-col gap-4"
                    autoComplete="off"
                    data-form-type="other"
                    onSubmit={(event) => void handleSubmit(event)}
                >
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="problem-passcode-problem">Problem</Label>
                        <Input
                            id="problem-passcode-problem"
                            type="text"
                            value={problemNm}
                            onChange={(event) => setProblemNm(event.target.value)}
                            placeholder="P12345"
                            autoCapitalize="off"
                            autoComplete="off"
                            autoCorrect="off"
                            spellCheck={false}
                        />
                    </div>
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="problem-passcode-value">Passcode</Label>
                        <Input
                            ref={passcodeInputRef}
                            id="problem-passcode-value"
                            type="text"
                            value={passcode}
                            onChange={(event) => setPasscode(event.target.value)}
                            autoCapitalize="off"
                            autoComplete="one-time-code"
                            autoCorrect="off"
                            spellCheck={false}
                        />
                    </div>
                    {errorMessage ? (
                        <p className="text-sm text-destructive" role="alert">
                            {errorMessage}
                        </p>
                    ) : null}
                    <SmoothButton
                        className="w-full"
                        color="blue"
                        disabled={!canAdd}
                        loading={adding}
                        type="submit"
                        variant="candy"
                    >
                        <CirclePlusIcon aria-hidden />
                        Add passcode
                    </SmoothButton>
                </form>
            </DialogContent>
        </Dialog>
    )
}