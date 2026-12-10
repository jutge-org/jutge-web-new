'use client'

import { BookOpenIcon, ClipboardIcon, EyeIcon, MailIcon } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

import { useAppearancePreferences } from '@/components/AppearancePreferencesProvider'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { usePublicPathname } from '@/hooks/usePublicPathname'
import {
    contextualChromeBackgroundClassName,
    contextualChromeOpaqueBorderClassName,
} from '@/lib/contextualChromeGradients'
import { isContextualHeaderGradientsEnabled } from '@/lib/contextualHeaderGradients'
import type { PublicProfile } from '@/lib/jutge_api_client'
import type { SupervisionCourseOption } from '@/lib/supervision'
import { cn } from '@/lib/utils'

type SupervisionStudentProfileCardProps = {
    profile: PublicProfile
    course: Pick<SupervisionCourseOption, 'title'>
    profileHref: string
}

function formatOptional(value: string | null | undefined): string {
    const trimmed = value?.trim()
    return trimmed ? trimmed : '—'
}

function useSupervisionHeaderClassName() {
    const pathname = usePublicPathname()
    const { contextualHeaderGradients } = useAppearancePreferences()
    const gradientsEnabled = isContextualHeaderGradientsEnabled(contextualHeaderGradients)

    return cn(
        '-mt-4 flex w-full items-center justify-between gap-4 rounded-b-2xl px-6 py-2 text-left shadow-sm sm:gap-5',
        contextualChromeOpaqueBorderClassName,
        contextualChromeBackgroundClassName(pathname, gradientsEnabled),
    )
}

/** PageTitle-style header: overlaps the sticky bar and uses the supervision contextual gradient. */
export function SupervisionStudentProfileCard({ profile, course, profileHref }: SupervisionStudentProfileCardProps) {
    const className = useSupervisionHeaderClassName()
    const pathname = usePublicPathname()
    const onProfilePage = pathname === profileHref || pathname.endsWith('/profile')

    function copyEmail() {
        void navigator.clipboard.writeText(profile.email).then(
            () => toast.success('Copied to clipboard'),
            () => toast.error('Could not copy to clipboard'),
        )
    }

    return (
        <div className={className}>
            <div className="flex min-w-0 flex-1 items-center gap-2">
                <EyeIcon className="size-4 shrink-0 text-foreground" aria-hidden />
                <h1 className="my-0 min-w-0 truncate text-lg font-semibold tracking-tight">
                    {onProfilePage ? (
                        <span className="text-foreground">{formatOptional(profile.name)}</span>
                    ) : (
                        <Link
                            href={profileHref}
                            className="text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
                        >
                            {formatOptional(profile.name)}
                        </Link>
                    )}
                </h1>
                <p className="my-0 ml-2 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
                    <BookOpenIcon className="size-3 shrink-0" aria-hidden />
                    <span className="min-w-0 truncate">{course.title}</span>
                </p>
            </div>
            <p className="my-0 flex shrink-0 items-center justify-end gap-1 text-sm text-muted-foreground">
                <MailIcon className="size-3 shrink-0" aria-hidden />
                <span className="group/email flex min-w-0 items-center gap-0 group-hover/email:gap-0.5">
                    <button
                        type="button"
                        className="min-w-0 truncate rounded-sm text-left hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        aria-label={`Copy ${profile.email} to clipboard`}
                        onClick={copyEmail}
                    >
                        {profile.email}
                    </button>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    className="h-5 w-0 min-w-0 shrink-0 overflow-hidden p-0 text-muted-foreground opacity-0 pointer-events-none transition-[width,opacity] group-hover/email:w-5 group-hover/email:pointer-events-auto group-hover/email:opacity-100 focus-visible:w-5 focus-visible:pointer-events-auto focus-visible:opacity-100"
                                    aria-label="Copy email to clipboard"
                                    onClick={copyEmail}
                                >
                                    <ClipboardIcon className="size-3" aria-hidden />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top">Copy to clipboard</TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </span>
            </p>
        </div>
    )
}

export function SupervisionStudentProfileCardLoading() {
    const className = useSupervisionHeaderClassName()

    return (
        <div className={className} aria-busy="true" aria-label="Loading student profile">
            <div className="flex min-w-0 flex-1 items-center gap-2">
                <Skeleton className="size-4 shrink-0 rounded-sm" />
                <Skeleton className="h-5 w-36 max-w-full" />
                <Skeleton className="ml-2 h-4 w-32 max-w-full" />
            </div>
            <Skeleton className="h-4 w-56 max-w-full shrink-0" />
        </div>
    )
}
