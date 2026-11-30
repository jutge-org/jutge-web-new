import Image from 'next/image'

export function JutgeIllustratedEmptyState({ title, description }: { title: string; description: string }) {
    return (
        <div className="flex flex-col items-center justify-center gap-6 py-12 text-center sm:py-16">
            <Image
                alt=""
                className="h-auto w-72 max-w-full sm:w-96"
                height={384}
                priority
                src="/jutge/not-found.png"
                width={384}
            />
            <div className="flex flex-col gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
                <p className="text-muted-foreground">{description}</p>
            </div>
        </div>
    )
}