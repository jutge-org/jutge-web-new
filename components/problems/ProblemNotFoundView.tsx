'use client'

import { KeyRoundIcon } from 'lucide-react'
import { useState } from 'react'

import { AddPasscodeDialog } from '@/components/problems/AddPasscodeDialog'
import { NotFoundView } from '@/components/general/NotFoundView'
import SmoothButton from '@/components/smoothui/smooth-button'

type ProblemNotFoundViewProps = {
    problemNm: string
    onPasscodeAdded: (problemNm: string) => void | Promise<void>
}

export function ProblemNotFoundView({ problemNm, onPasscodeAdded }: ProblemNotFoundViewProps) {
    const [addOpen, setAddOpen] = useState(false)

    return (
        <>
            <NotFoundView
                description={
                    <>
                        The problem <span className="font-medium text-foreground">{problemNm}</span> does not exist or
                        you may need a passcode to access it.
                    </>
                }
            >
                <SmoothButton
                    type="button"
                    className="w-56"
                    color="blue"
                    variant="candy"
                    onClick={() => setAddOpen(true)}
                >
                    <KeyRoundIcon aria-hidden />
                    Add passcode
                </SmoothButton>
            </NotFoundView>
            <AddPasscodeDialog
                open={addOpen}
                onOpenChange={setAddOpen}
                initialProblemNm={problemNm}
                onAdded={async (nm) => {
                    await onPasscodeAdded(nm)
                }}
            />
        </>
    )
}