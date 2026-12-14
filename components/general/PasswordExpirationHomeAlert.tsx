'use client'

import { TriangleAlertIcon } from 'lucide-react'
import Link from 'next/link'

import { useAuth } from '@/components/AuthProvider'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
    FORCE_DISPLAY_PASSWORD_EXPIRATION_WARNINGS,
    isPasswordExpirationHomeAlertDays,
    passwordExpirationWarningMessage,
    resolveDaysUntilPasswordExpiration,
} from '@/lib/passwordExpiration'

export function PasswordExpirationHomeAlert() {
    const { daysUntilPasswordExpiration } = useAuth()
    const days = resolveDaysUntilPasswordExpiration(daysUntilPasswordExpiration)

    if (days === null || !isPasswordExpirationHomeAlertDays(days)) {
        return null
    }

    const urgent = days <= 7

    return (
        <Alert
            variant={urgent ? 'destructive' : 'default'}
            className={
                urgent
                    ? undefined
                    : 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100'
            }
        >
            <TriangleAlertIcon aria-hidden />
            <AlertTitle>
                Password expiring soon
                {FORCE_DISPLAY_PASSWORD_EXPIRATION_WARNINGS ? (
                    <span className="font-normal text-muted-foreground"> (preview)</span>
                ) : null}
            </AlertTitle>
            <AlertDescription>
                {passwordExpirationWarningMessage(days)}{' '}
                <Link href="/profile/password" className="text-primary font-medium underline underline-offset-4">
                    Change password
                </Link>
                .
            </AlertDescription>
        </Alert>
    )
}