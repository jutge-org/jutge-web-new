'use client'

import Image from 'next/image'
import Link from 'next/link'
import { LogInIcon } from 'lucide-react'
import { useEffect } from 'react'

import SmoothButton from '@/components/smoothui/smooth-button'
import { usePublicPathname } from '@/hooks/usePublicPathname'
import { rememberLiveSignInReturnTo } from '@/lib/liveSignInReturn'

const imageLinkClassName =
    'rounded-md transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'

export function LiveSignInRequiredCard() {
    const pathname = usePublicPathname()

    useEffect(() => {
        rememberLiveSignInReturnTo(pathname)
    }, [pathname])

    function goToSignIn() {
        rememberLiveSignInReturnTo(pathname)
    }

    return (
        <div className="flex justify-center py-12 sm:py-16">
            <div className="flex flex-col items-center gap-6 text-center">
                <Link aria-label="Sign in" className={imageLinkClassName} href="/" onClick={goToSignIn}>
                    <Image
                        alt=""
                        className="h-auto w-80 max-w-full sm:w-96"
                        height={384}
                        priority
                        src="/jutge/sign-in.png"
                        width={384}
                    />
                </Link>
                <p className="text-lg text-foreground sm:text-xl">You need to sign in to access this page.</p>
                <SmoothButton asChild className="w-72 sm:w-80" color="blue" variant="candy">
                    <Link href="/" onClick={goToSignIn}>
                        <LogInIcon aria-hidden className="size-4" />
                        Sign in
                    </Link>
                </SmoothButton>
            </div>
        </div>
    )
}
