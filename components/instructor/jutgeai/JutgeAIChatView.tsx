'use client'

import { MarkdownText } from '@/components/general/MarkdownText'
import type { AIState } from '@/components/smoothui/ai-core'
import AILoader from '@/components/smoothui/ai-loader'
import AIMessage from '@/components/smoothui/ai-message'
import AIPromptInput, { type AIPromptAttachment } from '@/components/smoothui/ai-prompt-input'
import AIResponse from '@/components/smoothui/ai-response'
import AISuggestions from '@/components/smoothui/ai-suggestions'
import SiriOrb from '@/components/smoothui/siri-orb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { JutgeAiProblemAttachDialog } from '@/components/instructor/jutgeai/JutgeAiProblemAttachDialog'
import { fetchLanguages } from '@/lib/data/problems'
import { fetchInstructorApiUrl, fetchJutgeaiSupportedModels, jutgeaiChatMessages } from '@/lib/instructor/client'
import {
    buildJutgeAiResponseLanguagePrompt,
    humanLanguageMenuLabel,
    jutgeAiResponseLanguageDisplayLabel,
} from '@/lib/jutgeAi/jutgeAiResponseLanguage'
import type { Language } from '@/lib/jutge_api_client'
import {
    buildJutgeAiProblemAttachmentsPrompt,
    jutgeAiProblemAttachChipName,
    type JutgeAiProblemAttachSelection,
} from '@/lib/jutgeAi/jutgeAiProblemAttachments'
import type { ChatMessage } from '@/lib/jutge_api_client'
import {
    ChevronDownIcon,
    ChevronUpIcon,
    LanguagesIcon,
    PaperclipIcon,
    ReceiptIcon,
    SparklesIcon,
    TriangleAlertIcon,
    UserIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

const USAGE_JSON_START = '---USAGE_JSON_START---'
const USAGE_JSON_END = '---USAGE_JSON_END---'
/** ASCII RS; server sends this on idle webstreams to keep the connection alive. */
const WEBSTREAM_KEEPALIVE = '\x1E'
const DEFAULT_PREFERRED_MODEL = 'openai/gpt-6-luna'

export type JutgeAIChatViewProps = {
    /** Default / locked model id (e.g. supervision flow). */
    preferredModel?: string
    /** When true, hide the model picker and always use `preferredModel`. */
    lockModel?: boolean
    /** When set, sends this user message once after load (not shown in the input). */
    initialPrompt?: string | null
    /** Shown in the thread instead of `initialPrompt`; the full prompt is still sent to the API. */
    initialPromptDisplay?: ReactNode
    /** While true, wait before bootstrapping `initialPrompt`. */
    preparingInitialPrompt?: boolean
    preparingLabel?: string
    /** Shown after a completed assistant reply; `message` is sent as the next user turn. */
    followUpSuggestions?: readonly JutgeAIFollowUpSuggestion[]
}

export type JutgeAIFollowUpSuggestion = {
    id: string
    /** Chip label in the AI Suggestions row. */
    label: string
    /** Payload sent to the API. */
    message: string
    /** Shown in the thread instead of `message`. Falls back to `label`. */
    displayText?: string
    display?: ReactNode
}

type Phase = 'idle' | 'thinking' | 'streaming' | 'done' | 'error'

type UiMessage = {
    id: string
    role: 'user' | 'assistant' | 'system'
    /** Payload sent to the API. */
    content: string
    /** Optional bubble body; full `content` is still sent to the API and copied. */
    display?: ReactNode
    createdAt: number
    failed?: boolean
}

export function JutgeAIChatView({
    preferredModel,
    lockModel = false,
    initialPrompt = null,
    initialPromptDisplay,
    preparingInitialPrompt = false,
    preparingLabel = 'Preparing…',
    followUpSuggestions,
}: JutgeAIChatViewProps = {}) {
    const resolvedPreferred = preferredModel ?? DEFAULT_PREFERRED_MODEL
    const [models, setModels] = useState<string[]>(lockModel && preferredModel ? [preferredModel] : [])
    const [selectedModel, setSelectedModel] = useState(resolvedPreferred)
    const [messages, setMessages] = useState<UiMessage[]>([])
    const [input, setInput] = useState('')
    const [phase, setPhase] = useState<Phase>('idle')
    const [problemAttachDialogOpen, setProblemAttachDialogOpen] = useState(false)
    const [problemAttachments, setProblemAttachments] = useState<JutgeAiProblemAttachSelection[]>([])
    const [loadingProblemAttachments, setLoadingProblemAttachments] = useState(false)
    const [languagesById, setLanguagesById] = useState<Record<string, Language>>({})
    const idRef = useRef(0)
    const requestRef = useRef(0)
    const abortRef = useRef<AbortController | null>(null)
    const bootstrapRef = useRef(false)

    useEffect(() => {
        if (lockModel && preferredModel) {
            setSelectedModel(preferredModel)
            setModels([preferredModel])
            return
        }

        async function loadModels() {
            const list = await fetchJutgeaiSupportedModels()
            setModels(list)
            setSelectedModel((current) => {
                if (list.length === 0) return current
                if (list.includes(current)) return current
                if (list.includes(resolvedPreferred)) return resolvedPreferred
                return list[0]
            })
        }
        void loadModels()
    }, [lockModel, preferredModel, resolvedPreferred])

    useEffect(() => {
        void fetchLanguages().then(setLanguagesById)
    }, [])

    useEffect(() => {
        if (phase !== 'done') return
        const timeout = setTimeout(() => setPhase('idle'), 900)
        return () => clearTimeout(timeout)
    }, [phase])

    const busy = phase === 'thinking' || phase === 'streaming' || loadingProblemAttachments
    const orbState: AIState = phase === 'thinking' ? 'thinking' : phase
    const promptState: AIState =
        phase === 'thinking' ? 'streaming' : phase === 'done' ? 'idle' : phase

    function nextId() {
        idRef.current += 1
        return `m${idRef.current}`
    }

    function replaceAssistant(requestId: number, content: string, failed = false) {
        setMessages((prev) => {
            if (requestRef.current !== requestId) return prev
            const last = prev[prev.length - 1]
            if (!last || last.role !== 'assistant') return prev
            return [...prev.slice(0, -1), { ...last, content, failed }]
        })
    }

    async function streamReply(history: UiMessage[]) {
        abortRef.current?.abort()
        const controller = new AbortController()
        abortRef.current = controller
        const requestId = ++requestRef.current
        const stillCurrent = () => requestRef.current === requestId && !controller.signal.aborted

        const assistant: UiMessage = {
            id: nextId(),
            role: 'assistant',
            content: '',
            createdAt: Date.now(),
        }
        setMessages([...history, assistant])
        setPhase('thinking')

        try {
            const apiMessages: ChatMessage[] = history.map((message) => ({
                role: message.role,
                content: message.content,
            }))
            const stream = await jutgeaiChatMessages(selectedModel, apiMessages)
            if (!stillCurrent()) return

            const apiUrl = await fetchInstructorApiUrl()
            if (!stillCurrent()) return

            const response = await fetch(`${apiUrl}/webstreams/${stream.id}`, { signal: controller.signal })
            if (!stillCurrent()) return
            if (!response.ok) {
                setPhase('error')
                replaceAssistant(requestId, `Error: ${response.status} ${response.statusText}`, true)
                return
            }
            if (!response.body) {
                setPhase('error')
                replaceAssistant(requestId, 'No response body.', true)
                return
            }

            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let fullText = ''
            let started = false

            while (true) {
                const { done, value } = await reader.read()
                if (done || !stillCurrent()) break
                fullText += decoder.decode(value, { stream: true }).replaceAll(WEBSTREAM_KEEPALIVE, '')
                const visible = visibleReply(fullText, false)
                if (!started && visible.trim()) {
                    started = true
                    setPhase('streaming')
                }
                replaceAssistant(requestId, visible)
            }

            if (!stillCurrent()) return
            replaceAssistant(requestId, visibleReply(fullText, true))
            setPhase('done')
        } catch (error) {
            if (controller.signal.aborted || requestRef.current !== requestId) return
            const message = error instanceof Error ? error.message : String(error)
            setPhase('error')
            replaceAssistant(requestId, `Error: ${message}`, true)
        }
    }

    useEffect(() => {
        if (bootstrapRef.current || preparingInitialPrompt) return
        const text = initialPrompt?.trim()
        if (!text || !selectedModel) return

        bootstrapRef.current = true
        const user: UiMessage = {
            id: nextId(),
            role: 'user',
            content: text,
            display: initialPromptDisplay,
            createdAt: Date.now(),
        }
        void streamReply([user])
        // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot bootstrap when prompt becomes ready
    }, [initialPrompt, initialPromptDisplay, preparingInitialPrompt, selectedModel])

    function submitUserTurn(content: string, display?: ReactNode) {
        const text = content.trim()
        if (!text || !selectedModel || busy) return
        const user: UiMessage = {
            id: nextId(),
            role: 'user',
            content: text,
            display,
            createdAt: Date.now(),
        }
        const history = [...messages, user]
        void streamReply(history)
    }

    function mergeProblemAttachments(selections: JutgeAiProblemAttachSelection[]) {
        setProblemAttachments((prev) => {
            const byProblem = new Map(prev.map((entry) => [entry.problem_nm, entry]))
            for (const entry of selections) {
                byProblem.set(entry.problem_nm, entry)
            }
            return [...byProblem.values()]
        })
    }

    function removeProblemAttachment(id: string) {
        setProblemAttachments((prev) => prev.filter((entry) => entry.id !== id))
    }

    function problemAttachmentChips(): AIPromptAttachment[] {
        return problemAttachments.map((entry) => ({
            id: entry.id,
            name: jutgeAiProblemAttachChipName(entry),
        }))
    }

    function problemAttachmentDisplay(userText: string, attachments: JutgeAiProblemAttachSelection[]): ReactNode {
        const labels = attachments.map((entry) => jutgeAiProblemAttachChipName(entry)).join(', ')
        return (
            <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                    Attached problem data: {labels}. Expand to view the full message including statements and solutions.
                </p>
                <MarkdownText className={USER_MARKDOWN_CLASS}>{userText}</MarkdownText>
            </div>
        )
    }

    async function handleSubmit(value: string) {
        const text = value.trim()
        if (!text || !selectedModel || busy) return

        const attachments = [...problemAttachments]
        setInput('')
        setProblemAttachments([])

        let content = text
        let display: ReactNode | undefined

        if (attachments.length > 0) {
            setLoadingProblemAttachments(true)
            try {
                const prefix = await buildJutgeAiProblemAttachmentsPrompt(attachments)
                if (prefix.trim()) {
                    content = `${prefix}\n\n---\n\n${text}`
                    display = problemAttachmentDisplay(text, attachments)
                }
            } catch {
                setInput(text)
                setProblemAttachments(attachments)
                setLoadingProblemAttachments(false)
                return
            }
            setLoadingProblemAttachments(false)
        }

        submitUserTurn(content, display)
    }

    function handleStop() {
        abortRef.current?.abort()
        requestRef.current += 1
        setPhase('idle')
        setMessages((prev) => {
            const last = prev[prev.length - 1]
            if (last?.role === 'assistant' && last.content.trim() === '') return prev.slice(0, -1)
            return prev
        })
    }

    function handleEdit(index: number) {
        const message = messages[index]
        if (!message || message.role !== 'user') return
        if (busy) handleStop()
        setInput(message.content)
        setMessages((prev) => prev.slice(0, index))
    }

    function handleRetry(index: number) {
        if (busy || !selectedModel) return
        const history = messages.slice(0, index)
        const previous = history[history.length - 1]
        if (!previous || previous.role !== 'user') return
        void streamReply(history)
    }

    function followUpSuggestionDisplay(suggestion: JutgeAIFollowUpSuggestion): ReactNode {
        if (suggestion.display) {
            return suggestion.display
        }
        const text = suggestion.displayText?.trim() || suggestion.label
        return <p className="text-sm font-medium leading-snug text-foreground">{text}</p>
    }

    const availableFollowUpSuggestions = useMemo(() => {
        if (!followUpSuggestions || followUpSuggestions.length === 0) return []
        const usedIds = new Set<string>()
        for (const message of messages) {
            if (message.role !== 'user') continue
            for (const suggestion of followUpSuggestions) {
                if (message.content === suggestion.message) {
                    usedIds.add(suggestion.id)
                }
            }
        }
        return followUpSuggestions.filter((suggestion) => !usedIds.has(suggestion.id))
    }, [followUpSuggestions, messages])

    function handleFollowUpSuggestion(id: string) {
        const suggestion = availableFollowUpSuggestions.find((entry) => entry.id === id)
        if (!suggestion || busy || !selectedModel) return
        submitUserTurn(suggestion.message, followUpSuggestionDisplay(suggestion))
    }

    const humanLanguages = useMemo(
        () => Object.values(languagesById).sort((a, b) => a.eng_name.localeCompare(b.eng_name)),
        [languagesById],
    )

    function handleResponseLanguage(languageId: string) {
        const language = languagesById[languageId]
        if (!language || busy || !selectedModel) return
        const displayLabel = jutgeAiResponseLanguageDisplayLabel(language)
        submitUserTurn(
            buildJutgeAiResponseLanguagePrompt(language),
            <p className="text-sm font-medium leading-snug text-foreground">{displayLabel}</p>,
        )
    }

    const lastMessage = messages.length > 0 ? messages[messages.length - 1] : null
    const assistantReplyCount = messages.filter(
        (message) => message.role === 'assistant' && message.content.trim() !== '',
    ).length
    const showFollowUpSuggestions = Boolean(
        availableFollowUpSuggestions.length > 0 &&
        !busy &&
        assistantReplyCount === 1 &&
        lastMessage?.role === 'assistant' &&
        lastMessage.content.trim() !== '' &&
        !lastMessage.failed,
    )
    const showFollowUpSuggestionsMenu = Boolean(
        availableFollowUpSuggestions.length > 0 && !showFollowUpSuggestions && assistantReplyCount >= 1,
    )

    return (
        <div className="flex min-h-[calc(100dvh-6.5rem)] flex-col">
            <div className="mx-auto flex w-full max-w-3xl grow flex-col gap-6 px-4 py-6">
                {preparingInitialPrompt ? (
                    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                        <AILoader label={preparingLabel} showElapsed />
                    </div>
                ) : messages.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                        <div aria-hidden="true">
                            <SiriOrb size="88px" state={orbState} />
                        </div>
                        <p className="max-w-sm text-sm text-muted-foreground">Ask for help to JutgeAI</p>
                    </div>
                ) : (
                    messages.map((message, index) => {
                        const isUser = message.role === 'user'
                        const isLast = index === messages.length - 1
                        const live = isLast && message.role === 'assistant' && busy
                        return (
                            <AIMessage
                                avatar={
                                    <span aria-hidden="true">
                                        {isUser ? (
                                            <UserMark />
                                        ) : (
                                            <SiriOrb size="28px" state={isLast ? orbState : 'idle'} />
                                        )}
                                    </span>
                                }
                                bubble={isUser}
                                bubbleScroll={!message.display}
                                copyText={message.content || undefined}
                                from={isUser ? 'user' : 'assistant'}
                                key={message.id}
                                onEdit={isUser ? () => handleEdit(index) : undefined}
                                onRetry={
                                    message.role === 'assistant' && !live && message.content
                                        ? () => handleRetry(index)
                                        : undefined
                                }
                                timestamp={formatTime(message.createdAt)}
                            >
                                {isUser ? (
                                    message.display ? (
                                        <AlternateUserMessageBody content={message.content} display={message.display} />
                                    ) : (
                                        <MarkdownText className="max-w-none text-base! text-foreground prose-p:text-foreground prose-li:text-foreground prose-strong:text-foreground">
                                            {message.content}
                                        </MarkdownText>
                                    )
                                ) : (
                                    <AssistantBody live={live} message={message} />
                                )}
                            </AIMessage>
                        )
                    })
                )}
                {showFollowUpSuggestions ? (
                    <AISuggestions
                        className="pl-9"
                        disabled={busy}
                        onSelect={handleFollowUpSuggestion}
                        suggestions={availableFollowUpSuggestions.map(({ id, label }) => ({ id, label }))}
                    />
                ) : null}
            </div>

            <div className="sticky bottom-0 z-20 -mx-4 bg-background px-4 pt-2 pb-4 sm:-mx-6 sm:px-6">
                <div
                    className="mx-auto w-full max-w-3xl rounded-2xl p-px shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_12%,var(--blue))]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to bottom, color-mix(in oklab, white 24%, var(--blue)), var(--blue-hover))',
                    }}
                >
                    <JutgeAiProblemAttachDialog
                        open={problemAttachDialogOpen}
                        onConfirm={mergeProblemAttachments}
                        onOpenChange={setProblemAttachDialogOpen}
                    />
                    <AIPromptInput
                        aria-label="Message JutgeAI"
                        attachments={problemAttachmentChips()}
                        className="rounded-[calc(var(--radius-2xl)-1px)]"
                        disabled={!selectedModel || loadingProblemAttachments}
                        headerEnd={
                            <TooltipProvider>
                                <div className="flex items-center gap-1">
                                    {showFollowUpSuggestionsMenu ? (
                                        <DropdownMenu>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon-sm"
                                                            className="size-8 text-muted-foreground"
                                                            disabled={!selectedModel || busy}
                                                            aria-label="Suggested follow ups"
                                                        >
                                                            <SparklesIcon className="size-4" aria-hidden />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                </TooltipTrigger>
                                                <TooltipContent side="top">Suggested follow ups</TooltipContent>
                                            </Tooltip>
                                            <DropdownMenuContent align="end" className="w-96 max-w-[calc(100vw-2rem)]">
                                                {availableFollowUpSuggestions.map((suggestion) => (
                                                    <DropdownMenuItem
                                                        key={suggestion.id}
                                                        className="cursor-pointer justify-end whitespace-normal text-right"
                                                        onSelect={() => handleFollowUpSuggestion(suggestion.id)}
                                                    >
                                                        {suggestion.label}
                                                    </DropdownMenuItem>
                                                ))}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    ) : null}
                                    {humanLanguages.length > 0 ? (
                                        <DropdownMenu>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon-sm"
                                                            className="size-8 text-muted-foreground"
                                                            disabled={!selectedModel || busy}
                                                            aria-label="Change response language"
                                                        >
                                                            <LanguagesIcon className="size-4" aria-hidden />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                </TooltipTrigger>
                                                <TooltipContent side="top">Change response language</TooltipContent>
                                            </Tooltip>
                                            <DropdownMenuContent
                                                align="end"
                                                className="max-h-80 w-96 max-w-[calc(100vw-2rem)] overflow-y-auto"
                                            >
                                                {humanLanguages.map((language) => (
                                                    <DropdownMenuItem
                                                        key={language.language_id}
                                                        className="cursor-pointer justify-end whitespace-normal text-right"
                                                        onSelect={() => handleResponseLanguage(language.language_id)}
                                                    >
                                                        {humanLanguageMenuLabel(language)}
                                                    </DropdownMenuItem>
                                                ))}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    ) : null}
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                className="size-8 text-muted-foreground"
                                                disabled={!selectedModel || busy}
                                                aria-label="Attach problem data"
                                                onClick={() => setProblemAttachDialogOpen(true)}
                                            >
                                                <PaperclipIcon className="size-4" aria-hidden />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent side="top">Attach problem statements or solutions</TooltipContent>
                                    </Tooltip>
                                </div>
                            </TooltipProvider>
                        }
                        onRemoveAttachment={removeProblemAttachment}
                        onStop={handleStop}
                        onSubmit={(value) => void handleSubmit(value)}
                        onValueChange={setInput}
                        placeholder={loadingProblemAttachments ? 'Loading attachments…' : 'Ask JutgeAI…'}
                        state={loadingProblemAttachments ? 'streaming' : promptState}
                        toolbarEnd={
                            <div className="flex items-center gap-1">
                                <Badge variant="secondary" className="h-auto font-normal">
                                    <TriangleAlertIcon className="size-4" />
                                    JutgeAI can make mistakes
                                </Badge>
                                <Badge variant="secondary" className="h-auto font-normal" asChild>
                                    <Link href="/instructor/jutgeai/audit">
                                        <ReceiptIcon className="size-4" aria-hidden />
                                        Audit
                                    </Link>
                                </Badge>
                            </div>
                        }
                        value={input}
                    >
                        {lockModel ? (
                            <span className="max-w-[40vw] truncate px-2 text-xs text-muted-foreground sm:max-w-56">
                                {selectedModel}
                            </span>
                        ) : (
                            <Select
                                disabled={busy || models.length === 0}
                                onValueChange={setSelectedModel}
                                value={selectedModel}
                            >
                                <SelectTrigger
                                    aria-label="Model"
                                    className="max-w-[40vw] border-0 bg-transparent shadow-none sm:max-w-56"
                                    size="sm"
                                >
                                    <SelectValue placeholder={models.length === 0 ? 'Loading models…' : 'Model'} />
                                </SelectTrigger>
                                <SelectContent>
                                    {models.map((model) => (
                                        <SelectItem key={model} value={model}>
                                            {model}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    </AIPromptInput>
                </div>
            </div>
        </div>
    )
}

function AssistantBody({ message, live }: { message: UiMessage; live: boolean }) {
    if (!message.content) {
        return <AILoader label="Thinking" showElapsed />
    }
    if (message.failed) {
        return <p className="text-base text-destructive">{message.content}</p>
    }
    if (looksLikeMarkdown(message.content)) {
        return <MarkdownText className="max-w-none text-base! text-foreground">{message.content}</MarkdownText>
    }
    return <AIResponse className="w-full text-base" isStreaming={live} text={message.content} />
}

const USER_MARKDOWN_CLASS =
    'max-w-none text-base! text-foreground prose-p:text-foreground prose-li:text-foreground prose-strong:text-foreground'

function AlternateUserMessageBody({ display, content }: { display: ReactNode; content: string }) {
    const [expanded, setExpanded] = useState(false)

    return (
        <div className="flex max-h-64 w-full min-w-0 gap-1">
            <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
                {expanded ? (
                    <MarkdownText className={USER_MARKDOWN_CLASS}>{content}</MarkdownText>
                ) : (
                    display
                )}
            </div>
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className="-mt-0.5 size-7 shrink-0 self-start text-muted-foreground hover:text-foreground"
                            aria-expanded={expanded}
                            aria-label={expanded ? 'Show summary' : 'Show full message'}
                            onClick={() => setExpanded((open) => !open)}
                        >
                            {expanded ? <ChevronUpIcon aria-hidden /> : <ChevronDownIcon aria-hidden />}
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">{expanded ? 'Show summary' : 'Show full message'}</TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </div>
    )
}

function UserMark() {
    return (
        <span
            aria-hidden="true"
            className="flex size-7 items-center justify-center rounded-full bg-foreground text-background"
        >
            <UserIcon className="size-3.5" />
        </span>
    )
}

function formatTime(timestamp: number) {
    return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(timestamp)
}

/** Hide the usage payload the API appends after the reply. */
function visibleReply(text: string, finished: boolean) {
    const start = text.indexOf(USAGE_JSON_START)
    let body = text
    if (start !== -1) {
        const end = text.indexOf(USAGE_JSON_END, start)
        body = end === -1 ? text.slice(0, start) : text.slice(0, start) + text.slice(end + USAGE_JSON_END.length)
    }
    return finished ? body.trim() : body
}

function looksLikeMarkdown(text: string) {
    return /```|(^|[^\n])`[^`\n]+`|^\s{0,3}#{1,6}\s|^\s*[-*+]\s|^\s*\d+\.\s|\*\*|\[.+\]\(.+\)|\|.+\|/m.test(
        text,
    )
}
