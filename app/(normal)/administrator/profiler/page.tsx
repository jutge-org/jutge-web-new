'use client'

import { AdministratorGate } from '@/components/ClientGates'
import { AdministratorPageShell } from '@/components/administrator/AdministratorPageShell'
import ProfilerView from '@/components/administrator/profiler/ProfilerView'
import { FullWidthBreakout } from '@/components/layout/FullWidthBreakout'

export default function AdministratorProfilerPage() {
    return (
        <AdministratorGate>
            <AdministratorPageShell
                breadcrumbs={[
                    { title: 'Administrator', url: '/administrator' },
                    { title: 'Profiler', url: '/administrator/profiler' },
                ]}
            >
                <FullWidthBreakout className="px-2">
                    <ProfilerView />
                </FullWidthBreakout>
            </AdministratorPageShell>
        </AdministratorGate>
    )
}