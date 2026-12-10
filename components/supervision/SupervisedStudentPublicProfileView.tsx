'use client'

import { ProfileFormRow } from '@/components/profile/ProfileFormRow'
import { Input } from '@/components/ui/input'
import type { PublicProfile } from '@/lib/jutge_api_client'

type SupervisedStudentPublicProfileViewProps = {
    profile: PublicProfile
    avatarDataUrl: string | null
}

function displayValue(value: string | null | undefined): string {
    const trimmed = value?.trim() ?? ''
    return trimmed === '' ? '—' : trimmed
}

export function SupervisedStudentPublicProfileView({
    profile,
    avatarDataUrl,
}: SupervisedStudentPublicProfileViewProps) {
    return (
        <div className="flex flex-1 flex-col">
            <section className="flex justify-center rounded-xl border border-border bg-card shadow-xs">
                <dl className="mb-3 w-full max-w-3xl px-6 py-4">
                    <ProfileFormRow label="Avatar" alignStart>
                        {avatarDataUrl ? (
                            <img
                                src={avatarDataUrl}
                                alt={displayValue(profile.name) === '—' ? 'Student avatar' : `${profile.name} avatar`}
                                className="size-24 rounded-lg border border-border bg-muted object-cover"
                            />
                        ) : (
                            <p className="my-0 text-sm text-muted-foreground">No avatar defined.</p>
                        )}
                    </ProfileFormRow>

                    <ProfileFormRow label="Email" htmlFor="supervised-profile-email">
                        <Input
                            id="supervised-profile-email"
                            type="email"
                            value={profile.email}
                            readOnly
                            tabIndex={-1}
                            className="w-full"
                        />
                    </ProfileFormRow>

                    <ProfileFormRow label="Name" htmlFor="supervised-profile-name">
                        <Input
                            id="supervised-profile-name"
                            value={displayValue(profile.name)}
                            readOnly
                            tabIndex={-1}
                            className="w-full"
                        />
                    </ProfileFormRow>

                    <ProfileFormRow label="Nickname" htmlFor="supervised-profile-nickname">
                        <Input
                            id="supervised-profile-nickname"
                            value={displayValue(profile.nickname)}
                            readOnly
                            tabIndex={-1}
                            className="w-full"
                        />
                    </ProfileFormRow>

                    <ProfileFormRow label="Username" htmlFor="supervised-profile-username">
                        <Input
                            id="supervised-profile-username"
                            value={displayValue(profile.username)}
                            readOnly
                            tabIndex={-1}
                            className="w-full"
                        />
                    </ProfileFormRow>
                </dl>
            </section>
        </div>
    )
}