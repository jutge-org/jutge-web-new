import { AboutPageShell } from '@/components/about/AboutPageShell'
import { AboutVersion } from '@/components/about/AboutVersion'

export default function AboutVersionPage() {
    return (
        <AboutPageShell
            className="mx-auto w-full max-w-4xl"
            activeTab="version"
            breadcrumbs={[
                { title: 'About', url: '/about' },
                { title: 'Version', url: '/about/version' },
            ]}
        >
            <AboutVersion />
        </AboutPageShell>
    )
}