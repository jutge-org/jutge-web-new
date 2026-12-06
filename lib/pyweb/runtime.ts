const CODE_PARAM_LIMIT = 5000

const SKULPT_SCRIPT = '/api/skulpt/skulpt.min.js'
const SKULPT_STDLIB_SCRIPT = '/api/skulpt/skulpt-stdlib.js'
const PYWEB_MODULES_PATH = '/pyweb/'
const PYWEB_SYSPATH = 'pyweb'

/** Top-level modules served from `public/pyweb/`, e.g. `mytest.py` for `import mytest`. */
const PYWEB_MODULE_FILE = /^[A-Za-z_][A-Za-z0-9_]*\.py$/

/** Reject an in-flight or queued `input()` with Python `EOFError` in Skulpt. */
export class PyWebStdinEof extends Error {
    override readonly name = 'PyWebStdinEof'
}

/** Cooperative stop requested from the PyWeb UI. */
export class PyWebStop extends Error {
    override readonly name = 'PyWebStop'
}

type SkulptSuspension = {
    resume: () => unknown
    data: { type?: string }
}

let requestProgramStop: (() => void) | null = null

/** Request the active PyWeb run to stop as soon as Skulpt can yield. */
export function stopActiveProgram(): void {
    requestProgramStop?.()
}

type SkulptApi = {
    abstr: {
        buildNativeClass: (
            name: string,
            spec: { constructor: (...args: unknown[]) => void; base: unknown },
        ) => new () => unknown
    }
    builtin: {
        Exception: new (...args: unknown[]) => unknown
    }
    execLimit: number
    configure: (options: {
        output: (text: string) => void
        inputfun: (prompt: string) => Promise<string>
        inputfunTakesPrompt: boolean
        read: (filename: string) => string | unknown
        syspath?: string[]
        killableWhile?: boolean
        killableFor?: boolean
        breakpoints?: (filename: string, lineno: number, colno: number) => boolean
    }) => void
    pre?: string
    builtinFiles?: { files: Record<string, string> }
    TurtleGraphics?: { target?: string }
    misceval: {
        asyncToPromise: (
            fn: () => unknown,
            suspHandlers?: Record<string, (susp: SkulptSuspension) => Promise<unknown> | null>,
        ) => Promise<unknown>
        promiseToSuspension: (promise: Promise<unknown>) => unknown
    }
    importMainWithBody: (filename: string, dumpJs: boolean, body: string, canSuspend: boolean) => unknown
}

declare global {
    interface Window {
        Sk?: SkulptApi
    }
}

export type PyWebRunHandlers = {
    output: (text: string) => void
    input: (prompt: string) => Promise<string>
    canvasId: string
}

let skulptPromise: Promise<SkulptApi> | null = null

/** Bundled Skulpt 1.2 omits `Sk.builtin.EOFError`; build it once like `IOError`. */
let pyWebSkulptEofError: (new () => unknown) | null = null

function skulptStdinEofError(Sk: SkulptApi): unknown {
    if (!pyWebSkulptEofError) {
        pyWebSkulptEofError = Sk.abstr.buildNativeClass('EOFError', {
            constructor: function EOFError(this: unknown, ...args: unknown[]) {
                Sk.builtin.Exception.apply(this, args)
            },
            base: Sk.builtin.Exception,
        })
    }
    return new pyWebSkulptEofError()
}

function loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const existing = document.querySelector<HTMLScriptElement>(`script[data-pyweb-src="${CSS.escape(src)}"]`)
        if (existing?.dataset.loaded === 'true') {
            resolve()
            return
        }
        existing?.remove()

        const script = document.createElement('script')
        script.src = src
        script.async = false
        script.dataset.pywebSrc = src
        script.onload = () => {
            script.dataset.loaded = 'true'
            resolve()
        }
        script.onerror = () => {
            script.remove()
            reject(new Error(`Failed to load ${src}`))
        }
        document.head.appendChild(script)
    })
}

async function loadSkulptScripts(): Promise<SkulptApi> {
    await loadScript(SKULPT_SCRIPT)
    await loadScript(SKULPT_STDLIB_SCRIPT)
    const Sk = window.Sk
    if (!Sk?.configure || !Sk.misceval) {
        throw new Error('Skulpt did not initialize')
    }
    return Sk
}

function resolvePyWebModuleFilename(filename: string): string | null {
    if (filename.includes('..')) return null
    let name = filename
    if (name.startsWith('./')) {
        name = name.slice(2)
    } else if (name.startsWith(`${PYWEB_SYSPATH}/`)) {
        name = name.slice(PYWEB_SYSPATH.length + 1)
    }
    if (name.includes('/')) return null
    return PYWEB_MODULE_FILE.test(name) ? name : null
}

function readBuiltinSkulptFile(Sk: SkulptApi, filename: string): string {
    const source = Sk.builtinFiles?.files[filename]
    if (source === undefined) {
        throw `File not found: '${filename}'`
    }
    return source
}

function readPyWebModuleFile(Sk: SkulptApi, filename: string): unknown {
    const url = `${PYWEB_MODULES_PATH}${filename}`
    const promise = fetch(url).then((response) => {
        if (!response.ok) {
            throw new Error(`File not found: '${filename}'`)
        }
        return response.text()
    })
    return Sk.misceval.promiseToSuspension(promise)
}

function createSkulptRead(Sk: SkulptApi): (filename: string) => string | unknown {
    return (filename) => {
        const pywebModule = resolvePyWebModuleFilename(filename)
        if (pywebModule) {
            return readPyWebModuleFile(Sk, pywebModule)
        }
        return readBuiltinSkulptFile(Sk, filename)
    }
}

export function loadSkulpt(): Promise<SkulptApi> {
    if (typeof window === 'undefined') {
        return Promise.reject(new Error('Skulpt runs in the browser'))
    }
    if (window.Sk?.configure && window.Sk.misceval) {
        return Promise.resolve(window.Sk)
    }
    if (!skulptPromise) {
        skulptPromise = loadSkulptScripts().catch((error: unknown) => {
            skulptPromise = null
            throw error
        })
    }
    return skulptPromise
}

function skulptSuspensionStopHandler(stopRequested: () => boolean) {
    return (susp: SkulptSuspension): Promise<unknown> | null => {
        if (!stopRequested()) return null
        return Promise.reject(new PyWebStop())
    }
}

export async function runProgram(code: string, handlers: PyWebRunHandlers): Promise<void> {
    const Sk = await loadSkulpt()
    let stopRequested = false
    const defaultExecLimit = Sk.execLimit

    const stop = () => {
        stopRequested = true
        Sk.execLimit = 0
    }
    requestProgramStop = stop

    Sk.pre = 'pyweb-console'
    Sk.configure({
        output: handlers.output,
        inputfun: (prompt) =>
            handlers.input(prompt).catch((error: unknown) => {
                if (error instanceof PyWebStdinEof) {
                    throw skulptStdinEofError(Sk)
                }
                if (error instanceof PyWebStop) {
                    throw error
                }
                throw error
            }),
        inputfunTakesPrompt: true,
        read: createSkulptRead(Sk),
        syspath: [PYWEB_SYSPATH],
        killableWhile: true,
        killableFor: true,
        breakpoints: () => stopRequested,
    })
    const graphics = Sk.TurtleGraphics ?? {}
    graphics.target = handlers.canvasId
    Sk.TurtleGraphics = graphics

    try {
        const suspHandlers = {
            'Sk.yield': skulptSuspensionStopHandler(() => stopRequested),
            'Sk.delay': skulptSuspensionStopHandler(() => stopRequested),
        }
        await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, code, true), suspHandlers)
    } catch (error) {
        if (stopRequested) throw new PyWebStop()
        throw error
    } finally {
        requestProgramStop = null
        Sk.execLimit = defaultExecLimit
    }
}

export function decodeCodeParam(value: string | null): string {
    if (value == null) return ''
    if (value.length > CODE_PARAM_LIMIT) return '# too long code\n'
    try {
        return decodeURIComponent(atob(value))
    } catch {
        return ''
    }
}

export function decodeSolutionParam(value: string | null): string | null {
    if (value == null) return null
    if (value.length > CODE_PARAM_LIMIT) return '# too long solution\n'
    try {
        return decodeURIComponent(atob(value))
    } catch {
        return null
    }
}
