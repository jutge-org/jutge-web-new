import Image from 'next/image'

import { cn } from '@/lib/utils'

const sizeConfig = {
    md: { width: 64, height: 64 },
    lg: { width: 110, height: 110 },
} as const

type VerdictIconImageProps = {
    verdictId: string
    size?: keyof typeof sizeConfig
    className?: string
}

export function VerdictIconImage({ verdictId, size = 'md', className }: VerdictIconImageProps) {
    const { width, height } = sizeConfig[size]

    return (
        <Image
            src={`/verdicts/svg/${verdictId}.svg`}
            alt=""
            className={cn('block shrink-0 object-contain', className)}
            width={width}
            height={height}
            loading="eager"
        />
    )
}