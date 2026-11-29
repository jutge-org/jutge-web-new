'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

import { LiveSignInRequiredCard } from '@/components/live/LiveSignInRequiredCard'
import { usePublicPathname } from '@/hooks/usePublicPathname'
import { SignInDialog } from '@/components/SignInDialog'
import { useSiteMode } from '@/components/SiteModeProvider'

export function LoginGate() {
    const site = useSiteMode()
    if (site.kind !== 'normal') {
        return <LiveSignInRequiredCard />
    }
    return <NormalLoginGate />
}

function NormalLoginGate() {
    const router = useRouter()
    const pathname = usePublicPathname()
    const [open, setOpen] = useState(true)

    return (
        <>
            <p className="py-16 text-center text-muted-foreground">Sign in to view this page.</p>
            <SignInDialog
                open={open}
                onOpenChange={setOpen}
                onDismiss={() => {
                    toast.info('Sign in required to view this page')
                    router.push('/')
                }}
                onSignedIn={() => {
                    window.location.assign(pathname)
                }}
            />
        </>
    )
}
