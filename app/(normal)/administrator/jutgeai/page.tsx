'use client'

import { AdministratorGate } from '@/components/ClientGates'
import { AdministratorPageShell } from '@/components/administrator/AdministratorPageShell'
import AdministratorJutgeaiView from '@/components/administrator/jutgeai/AdministratorJutgeaiView'

export default function AdministratorJutgeaiPage() {
    return (
        <AdministratorGate>
            <AdministratorPageShell
                breadcrumbs={[
                    { title: 'Administrator', url: '/administrator' },
                    { title: 'JutgeAI', url: '/administrator/jutgeai' },
                ]}
            >
                <AdministratorJutgeaiView />
            </AdministratorPageShell>
        </AdministratorGate>
    )
}