import { readFile } from 'fs/promises'
import path from 'path'

import { NextResponse } from 'next/server'

const SKULPT_DIST = path.join(process.cwd(), 'node_modules', 'skulpt', 'dist')

const skulptFileNames = ['skulpt.min.js', 'skulpt-stdlib.js'] as const

type SkulptFile = (typeof skulptFileNames)[number]

function isSkulptFile(file: string): file is SkulptFile {
    return (skulptFileNames as readonly string[]).includes(file)
}

async function readSkulptFile(file: SkulptFile) {
    switch (file) {
        case 'skulpt.min.js':
            return readFile(path.join(SKULPT_DIST, 'skulpt.min.js'))
        case 'skulpt-stdlib.js':
            return readFile(path.join(SKULPT_DIST, 'skulpt-stdlib.js'))
    }
}

type RouteContext = {
    params: Promise<{ file: string }>
}

export async function GET(_request: Request, context: RouteContext) {
    const { file } = await context.params
    if (!isSkulptFile(file)) {
        return new NextResponse(null, { status: 404 })
    }

    try {
        const body = await readSkulptFile(file)
        return new NextResponse(body, {
            headers: {
                'Content-Type': 'text/javascript; charset=utf-8',
                'Cache-Control': 'public, max-age=31536000, immutable',
            },
        })
    } catch {
        return new NextResponse(null, { status: 404 })
    }
}
