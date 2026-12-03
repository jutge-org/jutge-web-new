'use client'

import SmoothButton from '@/components/smoothui/smooth-button'
import { HomeIcon } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'

type NotFoundViewProps = {
    description?: ReactNode
    children?: ReactNode
}

export function NotFoundView({
    description = 'The page you requested does not exist or you may not have access to it.',
    children,
}: NotFoundViewProps = {}) {
    return (
        <div className="flex flex-col items-center justify-center gap-6 py-12 text-center sm:py-16">
            <Image
                alt=""
                className="h-auto w-72 max-w-full sm:w-96"
                height={384}
                priority
                src="/jutge/404.png"
                width={384}
            />
            <div className="flex flex-col gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">Page not found</h1>
                <p className="text-muted-foreground">{description}</p>
            </div>
            <nav aria-label="Helpful links" className="flex flex-col items-center gap-3">
                <SmoothButton asChild className="w-56" color="blue" variant="candy">
                    <Link href="/">
                        <HomeIcon aria-hidden />
                        Home
                    </Link>
                </SmoothButton>
                {children}
            </nav>
        </div>
    )
}
