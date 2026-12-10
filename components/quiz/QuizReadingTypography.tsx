'use client'

import { AArrowDownIcon, AArrowUpIcon, LigatureIcon } from 'lucide-react'
import { createContext, useContext, useMemo, type CSSProperties, type ReactNode } from 'react'

import { useAppearancePreferences } from '@/components/AppearancePreferencesProvider'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useFontScalePreference } from '@/hooks/use-font-scale-preference'
import { FONT_SCALE_STEP, MAX_FONT_SCALE, MIN_FONT_SCALE, STATEMENT_FONT_SCALE_KEY } from '@/lib/fontScale'
import {
    STATEMENT_FONT_DEFAULT,
    STATEMENT_FONT_ET_BOOK,
    STATEMENT_FONT_LABELS,
    STATEMENT_FONT_PALATINO,
    STATEMENT_FONT_SOURCE_SERIF_4,
    STATEMENT_FONT_TIMES_NEW_ROMAN,
    type StatementEtBookPreference,
} from '@/lib/statementEtBook'
import { cn } from '@/lib/utils'

type QuizReadingTypographyContextValue = {
    sectionClassName: string
    sectionStyle: CSSProperties
}

const QuizReadingTypographyContext = createContext<QuizReadingTypographyContextValue | null>(null)
const QuizReadingTypographySurfaceContext = createContext(false)

export function useQuizReadingTypographySurface(): boolean {
    return useContext(QuizReadingTypographySurfaceContext)
}

export function QuizReadingTypographyProvider({ children }: { children: ReactNode }) {
    const [fontScale] = useFontScalePreference(STATEMENT_FONT_SCALE_KEY)
    const { statementEtBook } = useAppearancePreferences()

    const value = useMemo<QuizReadingTypographyContextValue>(
        () => ({
            sectionClassName: cn(
                'statement-section text-foreground',
                statementEtBook === STATEMENT_FONT_ET_BOOK && 'statement-section--et-book',
                statementEtBook === STATEMENT_FONT_SOURCE_SERIF_4 && 'statement-section--source-serif-4',
                statementEtBook === STATEMENT_FONT_TIMES_NEW_ROMAN && 'statement-section--times-new-roman',
                statementEtBook === STATEMENT_FONT_PALATINO && 'statement-section--palatino',
            ),
            sectionStyle: { '--statement-scale': fontScale } as CSSProperties,
        }),
        [fontScale, statementEtBook],
    )

    return <QuizReadingTypographyContext.Provider value={value}>{children}</QuizReadingTypographyContext.Provider>
}

export function useQuizReadingTypography(): QuizReadingTypographyContextValue | null {
    return useContext(QuizReadingTypographyContext)
}

/** Applies reading font/scale once for a block (e.g. choice lists) so controls and labels share line metrics. */
export function QuizReadingTypographySurface({
    children,
    className,
}: {
    children: ReactNode
    className?: string
}) {
    const typography = useQuizReadingTypography()
    if (!typography) {
        return <div className={className}>{children}</div>
    }

    return (
        <QuizReadingTypographySurfaceContext.Provider value={true}>
            <div
                className={cn(typography.sectionClassName, 'max-w-none', className)}
                style={typography.sectionStyle}
            >
                {children}
            </div>
        </QuizReadingTypographySurfaceContext.Provider>
    )
}

export function QuizReadingTypographyControls() {
    const [fontScale, setFontScale] = useFontScalePreference(STATEMENT_FONT_SCALE_KEY)
    const { statementEtBook, setStatementEtBook } = useAppearancePreferences()
    const statementFontAriaLabel = `Statement font: ${STATEMENT_FONT_LABELS[statementEtBook]}`

    return (
        <div className="flex items-center gap-2">
            <DropdownMenu>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <DropdownMenuTrigger asChild>
                            <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                aria-label={statementFontAriaLabel}
                                className={cn(statementEtBook === STATEMENT_FONT_DEFAULT && 'bg-muted')}
                            >
                                <LigatureIcon aria-hidden />
                            </Button>
                        </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent side="top">{statementFontAriaLabel}</TooltipContent>
                </Tooltip>
                <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>Statement font</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                        value={statementEtBook}
                        onValueChange={(value) => setStatementEtBook(value as StatementEtBookPreference)}
                    >
                        <DropdownMenuRadioItem value={STATEMENT_FONT_DEFAULT}>Default</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value={STATEMENT_FONT_SOURCE_SERIF_4}>
                            Source Serif 4
                        </DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value={STATEMENT_FONT_ET_BOOK}>ET Book</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value={STATEMENT_FONT_TIMES_NEW_ROMAN}>
                            Times New Roman
                        </DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value={STATEMENT_FONT_PALATINO}>Palatino</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                </DropdownMenuContent>
            </DropdownMenu>
            <div className="inline-flex overflow-hidden rounded-lg border border-input">
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            aria-label="Decrease statement font size"
                            disabled={fontScale <= MIN_FONT_SCALE}
                            onClick={() =>
                                setFontScale((scale) => Math.max(MIN_FONT_SCALE, scale - FONT_SCALE_STEP))
                            }
                            className="rounded-none border-0 border-r border-input"
                        >
                            <AArrowDownIcon aria-hidden />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">Decrease font size</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            aria-label="Increase statement font size"
                            disabled={fontScale >= MAX_FONT_SCALE}
                            onClick={() =>
                                setFontScale((scale) => Math.min(MAX_FONT_SCALE, scale + FONT_SCALE_STEP))
                            }
                            className="rounded-none border-0"
                        >
                            <AArrowUpIcon aria-hidden />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">Increase font size</TooltipContent>
                </Tooltip>
            </div>
        </div>
    )
}