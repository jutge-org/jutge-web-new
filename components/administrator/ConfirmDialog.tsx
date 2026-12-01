'use client'

import { BanIcon, CircleCheckBigIcon } from 'lucide-react'
import { JSX, useState } from 'react'
import { SmoothDialogContent } from '@/components/smoothui/dialog/animated-content'
import SmoothButton from '@/components/smoothui/smooth-button'
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export type ConfirmDialogConfig = {
    title: string
    acceptIcon?: React.ReactNode
    acceptLabel?: string
    cancelIcon?: React.ReactNode
    cancelLabel?: string
}

export type ConfirmDialogResult = boolean

export const useConfirmDialog = (
    config: ConfirmDialogConfig,
): [(message: string) => Promise<ConfirmDialogResult>, () => JSX.Element] => {
    const [promise, setPromise] = useState<{
        resolve: (result: ConfirmDialogResult) => void
    } | null>(null)
    const [open, setOpen] = useState(false)
    const [message, setMessage] = useState('')

    function runConfirmDialog(message: string): Promise<ConfirmDialogResult> {
        setMessage(message)
        setOpen(true)
        return new Promise((resolve) => {
            setPromise({ resolve })
        })
    }

    function ConfirmDialogComponent() {
        function close() {
            promise?.resolve(false)
            setOpen(false)
        }

        function acceptAction() {
            promise?.resolve(true)
            close()
        }

        function cancelAction() {
            promise?.resolve(false)
            close()
        }

        const cancelIcon = config.cancelIcon || <BanIcon />
        const acceptIcon = config.acceptIcon || <CircleCheckBigIcon />

        return (
            <Dialog open={open} onOpenChange={setOpen}>
                <SmoothDialogContent
                    className="flex flex-col gap-6 rounded-xl p-8 sm:max-w-sm"
                    onCloseAutoFocus={cancelAction}
                >
                    <DialogHeader className="gap-4 space-y-0">
                        <DialogTitle>{config.title}</DialogTitle>
                        <DialogDescription>{message}</DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-2 pt-6">
                        <SmoothButton
                            type="button"
                            color="destructive"
                            variant="candy"
                            size="xs"
                            className="w-full"
                            onClick={cancelAction}
                        >
                            {cancelIcon}
                            {config.cancelLabel || 'Cancel'}
                        </SmoothButton>
                        <SmoothButton
                            type="button"
                            color="green"
                            variant="candy"
                            size="xs"
                            className="w-full"
                            onClick={acceptAction}
                        >
                            {acceptIcon}
                            {config.acceptLabel || 'Accept'}
                        </SmoothButton>
                    </div>
                </SmoothDialogContent>
            </Dialog>
        )
    }

    return [runConfirmDialog, ConfirmDialogComponent]
}
