'use client'

import {
    ClipboardIcon,
    EraserIcon,
    FolderCodeIcon,
    PencilIcon,
    PlayIcon,
    RotateCcwIcon,
    SquareIcon,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import dynamic from 'next/dynamic'
import { useSearchParams } from 'next/navigation'
import { FitAddon } from '@xterm/addon-fit'
import { useEffect, useMemo, useRef, useState, type ComponentProps, type RefObject } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'
import { Spinner } from '@/components/ui/spinner'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { PyWebHelpDialog } from '@/components/interpreters/PyWebHelpDialog'
import { useXTerm } from '@/components/instructor/XTerm'
import { pyWebDemos } from '@/lib/pyweb/demos'
import {
    PyWebStdinEof,
    PyWebStop,
    decodeCodeParam,
    decodeSolutionParam,
    loadSkulpt,
    runProgram,
    stopActiveProgram,
} from '@/lib/pyweb/runtime'

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
    ssr: false,
    loading: () => (
        <div className="flex h-full items-center justify-center">
            <Spinner className="size-6" />
        </div>
    ),
})

const CANVAS_ID = 'pyweb-canvas'

const ANSI_RESET = '\x1b[0m'
const ANSI_STDOUT = '\x1b[38;2;22;163;74m'
const ANSI_STDOUT_DARK = '\x1b[38;2;74;222;128m'
const ANSI_STDERR = '\x1b[38;2;220;38;38m'
const ANSI_INPUT = '\x1b[38;2;37;99;235m'
const ANSI_INPUT_DARK = '\x1b[38;2;96;165;250m'
const ANSI_DIM = '\x1b[2m'

const YOGI_IMPORT = /\bimport\s+yogi\b/

type OutputTone = 'stdout' | 'stderr' | 'eof' | 'dim'

function codeImportsYogi(source: string): boolean {
    return YOGI_IMPORT.test(source)
}

type ToolbarIconButtonProps = ComponentProps<typeof Button> & {
    label: string
}

function ToolbarIconButton({ label, children, disabled, className, ...props }: ToolbarIconButtonProps) {
    const button = (
        <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={label}
            disabled={disabled}
            className={disabled ? `pointer-events-none ${className ?? ''}` : className}
            {...props}
        >
            {children}
        </Button>
    )

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                {disabled ? <span className="inline-flex cursor-not-allowed">{button}</span> : button}
            </TooltipTrigger>
            <TooltipContent side="top">{label}</TooltipContent>
        </Tooltip>
    )
}

export function PyWebView() {
    const searchParams = useSearchParams()
    const codeParam = searchParams.get('code')
    const solParam = searchParams.get('sol')
    const hideTurtle = searchParams.has('ht')
    const initialCode = useMemo(() => decodeCodeParam(codeParam), [codeParam])
    const solution = useMemo(() => decodeSolutionParam(solParam), [solParam])

    const { resolvedTheme } = useTheme()
    const [mounted, setMounted] = useState(false)
    const [code, setCode] = useState(initialCode)
    const [runtimeStatus, setRuntimeStatus] = useState<'loading' | 'ready' | 'error'>('loading')
    const [runtimeError, setRuntimeError] = useState<string | null>(null)
    const [attempt, setAttempt] = useState(0)
    const [running, setRunning] = useState(false)

    const appliedCodeParam = useRef(codeParam)
    const runningRef = useRef(false)
    const mountedRef = useRef(true)
    const stdinQueue = useRef<string[]>([])
    const stdinEofPending = useRef(false)
    const stdinWaiters = useRef<Array<{ resolve: (line: string) => void; reject: (error: unknown) => void }>>([])
    const stdinLineBuffer = useRef('')
    const terminalInstanceRef = useRef<import('@xterm/xterm').Terminal | null>(null)
    const writeOutputRef = useRef<(tone: OutputTone, text: string) => void>(() => {})
    const darkThemeRef = useRef(false)

    const terminalOptions = useMemo(
        () =>
            ({
                disableStdin: true,
                cursorBlink: true,
                cursorStyle: 'block',
                convertEol: true,
                fontSize: 14,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                scrollback: 8000,
            }) as const,
        [],
    )

    const { instance: terminal, ref: terminalContainerRef } = useXTerm({ options: terminalOptions })

    const editorTheme = mounted && resolvedTheme === 'dark' ? 'vs-dark' : 'vs'
    darkThemeRef.current = mounted && resolvedTheme === 'dark'

    useEffect(() => {
        terminalInstanceRef.current = terminal
    }, [terminal])

    useEffect(() => {
        if (!terminal || !mounted) return
        const dark = resolvedTheme === 'dark'
        darkThemeRef.current = dark
        terminal.options.theme = {
            background: dark ? 'oklch(0.205 0 0)' : 'oklch(1 0 0)',
            foreground: dark ? 'oklch(0.985 0 0)' : 'oklch(0.145 0 0)',
            cursor: dark ? 'oklch(0.985 0 0)' : 'oklch(0.145 0 0)',
            selectionBackground: dark ? 'oklch(0.4 0 0)' : 'oklch(0.85 0 0)',
        }
    }, [terminal, mounted, resolvedTheme])

    writeOutputRef.current = (tone, text) => {
        const term = terminalInstanceRef.current
        if (!mountedRef.current || !text || !term) return
        const dark = resolvedTheme === 'dark'
        let prefix = ''
        if (tone === 'stdout') prefix = dark ? ANSI_STDOUT_DARK : ANSI_STDOUT
        else if (tone === 'stderr') prefix = ANSI_STDERR
        else if (tone === 'eof' || tone === 'dim') prefix = ANSI_DIM
        const suffix = ANSI_RESET
        term.write(`${prefix}${text}${suffix}`)
    }

    function syncStdinAcceptance() {
        const term = terminalInstanceRef.current
        if (!term) return
        const waiting = stdinWaiters.current.length > 0
        term.options.disableStdin = !waiting
        if (waiting) term.focus()
    }

    useEffect(() => {
        setMounted(true)
        mountedRef.current = true
        return () => {
            mountedRef.current = false
        }
    }, [])

    useEffect(() => {
        if (appliedCodeParam.current === codeParam) return
        appliedCodeParam.current = codeParam
        setCode(initialCode)
    }, [codeParam, initialCode])

    useEffect(() => {
        let cancelled = false
        setRuntimeStatus('loading')
        setRuntimeError(null)
        loadSkulpt().then(
            () => {
                if (!cancelled) setRuntimeStatus('ready')
            },
            (error: unknown) => {
                if (cancelled) return
                setRuntimeStatus('error')
                setRuntimeError(error instanceof Error ? error.message : 'Could not load PyWeb')
            },
        )
        return () => {
            cancelled = true
        }
    }, [attempt])

    useEffect(() => {
        if (!terminal) return

        const fitAddon = new FitAddon()
        terminal.loadAddon(fitAddon)

        const fit = () => {
            try {
                fitAddon.fit()
            } catch {
                // Panel may have zero size while hidden.
            }
        }

        fit()
        const parent = terminalContainerRef.current?.parentElement ?? null
        const resizeObserver = parent ? new ResizeObserver(() => fit()) : null
        if (parent) resizeObserver?.observe(parent)
        window.addEventListener('resize', fit)

        const echoInputChar = (char: string) => {
            const blue = darkThemeRef.current ? ANSI_INPUT_DARK : ANSI_INPUT
            terminal.write(`${blue}${char}${ANSI_RESET}`)
        }

        const onData = (data: string) => {
            if (terminal.options.disableStdin) return
            for (const char of data) {
                if (char === '\r' || (char === '\n' && stdinLineBuffer.current.length > 0)) {
                    const line = stdinLineBuffer.current
                    stdinLineBuffer.current = ''
                    terminal.write('\r\n')
                    deliverStdinLine(line)
                    syncStdinAcceptance()
                } else if (char === '\x04') {
                    stdinLineBuffer.current = ''
                    terminal.write('^D\r\n')
                    deliverStdinEof()
                    syncStdinAcceptance()
                } else if (char === '\x7f' || char === '\b') {
                    if (stdinLineBuffer.current.length > 0) {
                        stdinLineBuffer.current = stdinLineBuffer.current.slice(0, -1)
                        terminal.write('\b \b')
                    }
                } else if (char === '\t' || char >= ' ') {
                    stdinLineBuffer.current += char
                    echoInputChar(char)
                }
            }
        }

        const dataDisposable = terminal.onData(onData)

        return () => {
            dataDisposable.dispose()
            resizeObserver?.disconnect()
            window.removeEventListener('resize', fit)
        }
    }, [terminal, terminalContainerRef])

    function clearCanvas() {
        const canvas = document.getElementById(CANVAS_ID)
        if (canvas) canvas.innerHTML = ''
    }

    function clearOutput() {
        stdinQueue.current = []
        stdinEofPending.current = false
        stdinLineBuffer.current = ''
        terminalInstanceRef.current?.clear()
        syncStdinAcceptance()
        clearCanvas()
    }

    function resetProgram() {
        setCode(initialCode)
        clearOutput()
    }

    function showSolution() {
        if (solution == null) return
        setCode(solution)
        clearOutput()
    }

    function deliverStdinLine(line: string) {
        const waiter = stdinWaiters.current.shift()
        if (waiter) {
            waiter.resolve(line)
            return
        }
        stdinQueue.current.push(line)
    }

    function deliverStdinEof() {
        writeOutputRef.current('eof', '⟨End of file⟩\n')
        const waiter = stdinWaiters.current.shift()
        if (waiter) {
            waiter.reject(new PyWebStdinEof())
            return
        }
        stdinEofPending.current = true
    }

    function takeStdinLine(): Promise<string> {
        const queued = stdinQueue.current.shift()
        if (queued !== undefined) return Promise.resolve(queued)
        if (stdinEofPending.current) {
            stdinEofPending.current = false
            return Promise.reject(new PyWebStdinEof())
        }
        return new Promise((resolve, reject) => {
            stdinWaiters.current.push({ resolve, reject })
            syncStdinAcceptance()
        })
    }

    function askInput(prompt: string): Promise<string> {
        writeOutputRef.current('stdout', prompt)
        return takeStdinLine()
    }

    function rejectStdinWaiters(error: unknown) {
        const waiters = stdinWaiters.current.splice(0)
        for (const waiter of waiters) {
            waiter.reject(error)
        }
        stdinLineBuffer.current = ''
        syncStdinAcceptance()
    }

    function stopRun() {
        if (!runningRef.current) return
        stopActiveProgram()
        rejectStdinWaiters(new PyWebStop())
    }

    async function run() {
        if (runningRef.current || runtimeStatus !== 'ready') return
        runningRef.current = true
        setRunning(true)
        stdinQueue.current = []
        stdinEofPending.current = false
        stdinWaiters.current = []
        stdinLineBuffer.current = ''
        syncStdinAcceptance()
        try {
            writeOutputRef.current('dim', '⟨Running program⟩\n')
            if (codeImportsYogi(code)) {
                writeOutputRef.current('dim', '⟨Press Ctrl+D to end input⟩\n')
            }
            await runProgram(code, {
                canvasId: CANVAS_ID,
                output: (text) => writeOutputRef.current('stdout', text),
                input: askInput,
            })
            writeOutputRef.current('eof', '⟨End of program⟩\n')
        } catch (error) {
            if (error instanceof PyWebStop) {
                writeOutputRef.current('dim', '⟨Stopped⟩\n')
            } else {
                writeOutputRef.current('stderr', `${error instanceof Error ? error.message : String(error)}\n`)
            }
        } finally {
            runningRef.current = false
            stdinWaiters.current = []
            stdinLineBuffer.current = ''
            syncStdinAcceptance()
            if (mountedRef.current) setRunning(false)
        }
    }

    function copyProgram() {
        navigator.clipboard.writeText(code).then(
            () => toast.success('Copied to clipboard'),
            () => toast.error('Failed to copy'),
        )
    }

    function handleEditorMount(editor: { focus: () => void }) {
        editor.focus()
    }

    return (
        <div
            className="flex h-[calc(100dvh-13rem)] min-h-96 flex-col overflow-hidden rounded-xl border border-border bg-card"
            role="region"
            aria-label="PyWeb"
            aria-busy={runtimeStatus === 'loading' || running}
        >
            <h1 className="sr-only">PyWeb</h1>
            <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
                <ResizablePanel defaultSize={50} minSize={20} className="flex min-h-0 flex-col">
                    <div className="flex shrink-0 items-center justify-center gap-3 border-b border-border px-3 py-2">
                        <TooltipProvider>
                            <ButtonGroup>
                                <ToolbarIconButton
                                    label="Run"
                                    onClick={() => void run()}
                                    disabled={runtimeStatus !== 'ready' || running}
                                >
                                    {running ? <Spinner /> : <PlayIcon />}
                                </ToolbarIconButton>
                                <ToolbarIconButton label="Stop" onClick={stopRun} disabled={!running}>
                                    <SquareIcon />
                                </ToolbarIconButton>
                            </ButtonGroup>
                            <ButtonGroup>
                                <ToolbarIconButton label="Clear" onClick={clearOutput}>
                                    <EraserIcon />
                                </ToolbarIconButton>
                                <ToolbarIconButton label="Reset" onClick={resetProgram}>
                                    <RotateCcwIcon />
                                </ToolbarIconButton>
                                <ToolbarIconButton label="Copy program to clipboard" onClick={copyProgram}>
                                    <ClipboardIcon />
                                </ToolbarIconButton>
                                {solution != null ? (
                                    <ToolbarIconButton label="Show solution" onClick={showSolution}>
                                        <PencilIcon />
                                    </ToolbarIconButton>
                                ) : null}
                                <DropdownMenu>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon-sm"
                                                    aria-label="Sample programs"
                                                >
                                                    <FolderCodeIcon />
                                                </Button>
                                            </DropdownMenuTrigger>
                                        </TooltipTrigger>
                                        <TooltipContent side="top">Sample programs</TooltipContent>
                                    </Tooltip>
                                    <DropdownMenuContent align="start" className="w-56!">
                                        {pyWebDemos.map((demo) => (
                                            <DropdownMenuItem
                                                key={demo.name}
                                                onSelect={() => setCode(`# ${demo.name}\n${demo.code}`)}
                                            >
                                                {demo.name}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </ButtonGroup>
                            <PyWebHelpDialog />
                        </TooltipProvider>
                        {runtimeStatus === 'loading' ? (
                            <p className="text-xs text-muted-foreground">Loading Python…</p>
                        ) : null}
                        {runtimeStatus === 'error' ? (
                            <p className="flex min-w-0 items-center gap-2 text-xs text-destructive">
                                <span className="truncate">{runtimeError ?? 'Could not load Python.'}</span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    onClick={() => setAttempt((value) => value + 1)}
                                >
                                    Try again
                                </Button>
                            </p>
                        ) : null}
                    </div>
                    <div className="min-h-0 flex-1">
                        <MonacoEditor
                            height="100%"
                            language="python"
                            theme={editorTheme}
                            value={code}
                            onChange={(value) => setCode(value ?? '')}
                            onMount={handleEditorMount}
                            options={{
                                ariaLabel: 'Python editor',
                                fontSize: 14,
                                minimap: { enabled: false },
                                scrollBeyondLastLine: false,
                                automaticLayout: true,
                                padding: { top: 8 },
                            }}
                        />
                    </div>
                </ResizablePanel>
                <ResizableHandle withHandle />
                <ResizablePanel defaultSize={50} minSize={20} className="flex min-h-0 flex-col">
                    {hideTurtle ? (
                        <OutputPane terminalRef={terminalContainerRef} />
                    ) : (
                        <ResizablePanelGroup orientation="vertical" className="h-full">
                            <ResizablePanel defaultSize={45} minSize={15} className="flex min-h-0 flex-col">
                                <OutputPane terminalRef={terminalContainerRef} />
                            </ResizablePanel>
                            <ResizableHandle withHandle />
                            <ResizablePanel defaultSize={55} minSize={15} className="flex min-h-0 flex-col">
                                <div
                                    id={CANVAS_ID}
                                    className="min-h-0 w-full flex-1 bg-white"
                                    role="region"
                                    aria-label="Turtle graphics"
                                />
                            </ResizablePanel>
                        </ResizablePanelGroup>
                    )}
                </ResizablePanel>
            </ResizablePanelGroup>
        </div>
    )
}

type OutputPaneProps = {
    terminalRef: RefObject<HTMLDivElement | null>
}

function OutputPane({ terminalRef }: OutputPaneProps) {
    return (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-border">
            <div
                ref={terminalRef}
                className="h-full min-h-0 w-full px-2 py-2"
                role="log"
                aria-label="Program output and input. Press Ctrl+D for end of file."
            />
        </div>
    )
}