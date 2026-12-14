'use client'

import { useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

import { AuthContext } from '@/components/authContext'
import { LiveSessionProvider } from '@/components/live/LiveSessionProvider'
import { useSiteMode } from '@/components/SiteModeProvider'
import jutge, { invalidateCachedCall } from '@/lib/jutge'
import type { CredentialsIn, Profile } from '@/lib/jutge_api_client'
import {
    notifyPasswordExpirationAfterSignIn,
    readStoredDaysUntilPasswordExpiration,
    writeStoredDaysUntilPasswordExpiration,
} from '@/lib/passwordExpiration'
import { profileToSessionUser, type SessionUser } from '@/lib/session'
import { clearUtilityEditorState } from '@/lib/utilityEditor'

export type { AuthContextValue } from '@/components/authContext'

function warmAbstractProblemsCache() {
    void jutge.problems.getAllAbstractProblems().catch(() => {})
}

function restoreStorageItem(key: string, value: string | null) {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
}

function NormalAuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<SessionUser | null>(null)
    const [profile, setProfile] = useState<Profile | null>(null)
    const [daysUntilPasswordExpiration, setDaysUntilPasswordExpiration] = useState<number | null>(null)
    const [loading, setLoading] = useState(true)

    const restoreSession = useCallback(async () => {
        try {
            const token = localStorage.getItem('token')
            if (!token) return false

            jutge.meta = { token, user_uid: localStorage.getItem('user_uid') ?? '' }
            warmAbstractProblemsCache()
            const fetchedProfile = await jutge.student.profile.get()
            setProfile(fetchedProfile)
            setUser(profileToSessionUser(fetchedProfile))
            setDaysUntilPasswordExpiration(readStoredDaysUntilPasswordExpiration())
            return true
        } catch {
            localStorage.removeItem('token')
            localStorage.removeItem('expiration')
            localStorage.removeItem('user_uid')
            writeStoredDaysUntilPasswordExpiration(null)
            jutge.meta = null
            setDaysUntilPasswordExpiration(null)
            return false
        }
    }, [])

    const clearPasswordExpirationWarning = useCallback(() => {
        writeStoredDaysUntilPasswordExpiration(null)
        setDaysUntilPasswordExpiration(null)
    }, [])

    useEffect(() => {
        restoreSession().finally(() => setLoading(false))
    }, [restoreSession])

    async function login(credentialsIn: CredentialsIn) {
        const previousMeta = jutge.meta
        const previousToken = localStorage.getItem('token')
        const previousExpiration = localStorage.getItem('expiration')
        const previousUserUid = localStorage.getItem('user_uid')
        const previousPasswordExpirationDays = readStoredDaysUntilPasswordExpiration()

        function restorePreviousSession() {
            jutge.meta = previousMeta
            restoreStorageItem('token', previousToken)
            restoreStorageItem('expiration', previousExpiration)
            restoreStorageItem('user_uid', previousUserUid)
            writeStoredDaysUntilPasswordExpiration(previousPasswordExpirationDays)
            setDaysUntilPasswordExpiration(previousPasswordExpirationDays)
        }

        try {
            const credentialsOut = await jutge.login(credentialsIn)
            if (!credentialsOut.token) {
                restorePreviousSession()
                return { ok: false as const, error: 'Sign in failed.' }
            }
            // Cache keys omit the user, so a previous session's responses must not be reused.
            jutge.clearCache()
            warmAbstractProblemsCache()
            const fetchedProfile = await jutge.student.profile.get()
            localStorage.setItem('token', credentialsOut.token)
            localStorage.setItem('expiration', credentialsOut.expiration.toString())
            localStorage.setItem('user_uid', fetchedProfile.user_uid)
            const daysLeft = credentialsOut.days_until_password_expiration
            writeStoredDaysUntilPasswordExpiration(daysLeft)
            setDaysUntilPasswordExpiration(daysLeft)
            setProfile(fetchedProfile)
            setUser(profileToSessionUser(fetchedProfile))
            notifyPasswordExpirationAfterSignIn(daysLeft)
            return { ok: true as const, userName: fetchedProfile.name }
        } catch (e) {
            restorePreviousSession()
            const message = e instanceof Error ? e.message : 'Sign in failed.'
            return { ok: false as const, error: message }
        }
    }

    const refreshProfile = useCallback(async () => {
        invalidateCachedCall('student.profile.get')
        const fetchedProfile = await jutge.student.profile.get()
        setProfile(fetchedProfile)
        setUser(profileToSessionUser(fetchedProfile))
    }, [])

    async function logout() {
        try {
            clearUtilityEditorState()
            localStorage.removeItem('token')
            localStorage.removeItem('expiration')
            localStorage.removeItem('user_uid')
            writeStoredDaysUntilPasswordExpiration(null)
            setDaysUntilPasswordExpiration(null)
            setUser(null)
            setProfile(null)
            await jutge.logout()
        } catch {
            jutge.meta = null
        } finally {
            jutge.clearCache()
        }
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                profile,
                loading,
                daysUntilPasswordExpiration,
                login,
                logout,
                refreshProfile,
                clearPasswordExpirationWarning,
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const site = useSiteMode()
    if (site.kind !== 'normal') {
        return <LiveSessionProvider>{children}</LiveSessionProvider>
    }
    return <NormalAuthProvider>{children}</NormalAuthProvider>
}

export function useAuth() {
    return useContext(AuthContext)
}
