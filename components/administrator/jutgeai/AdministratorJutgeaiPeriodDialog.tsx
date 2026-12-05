'use client'

import FloatingToolbar from '@/components/instructor/FloatingToolbar'
import SmoothButton from '@/components/smoothui/smooth-button'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { JutgeaiUsagePeriod } from '@/lib/administrator/jutgeaiUsagePeriod'
import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import { CalendarIcon, CheckIcon, FunnelIcon, RotateCcwIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'

dayjs.extend(customParseFormat)

const DATE_FORMAT = 'YYYY-MM-DD'
const CALENDAR_START_MONTH = new Date(2000, 0)
const CALENDAR_END_MONTH = new Date(new Date().getFullYear() + 1, 11)

function formatDateValue(date: Date | undefined): string {
    return date && dayjs(date).isValid() ? dayjs(date).format(DATE_FORMAT) : ''
}

type OptionalDatePickerFieldProps = {
    label: string
    value: Date | undefined
    onChange: (date: Date | undefined) => void
    onUserEdit?: () => void
}

function OptionalDatePickerField({ label, value, onChange, onUserEdit }: OptionalDatePickerFieldProps) {
    const inputId = useId()
    const [open, setOpen] = useState(false)
    const [month, setMonth] = useState<Date | undefined>(value ?? new Date())
    const [inputValue, setInputValue] = useState(() => formatDateValue(value))

    useEffect(() => {
        setInputValue(formatDateValue(value))
        if (value && dayjs(value).isValid()) setMonth(value)
    }, [value])

    const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        onUserEdit?.()
        const text = event.target.value
        setInputValue(text)
        if (text.trim() === '') {
            onChange(undefined)
            return
        }
        const parsed = dayjs(text, DATE_FORMAT, true)
        if (parsed.isValid()) {
            const date = parsed.toDate()
            onChange(date)
            setMonth(date)
        }
    }

    const handleCalendarSelect = (date: Date | undefined) => {
        onUserEdit?.()
        onChange(date)
        setInputValue(formatDateValue(date))
        if (date) setMonth(date)
        setOpen(false)
    }

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={inputId} className="text-sm font-medium text-muted-foreground">
                {label}
            </label>
            <div className="relative">
                <Input
                    id={inputId}
                    value={inputValue}
                    placeholder="No limit"
                    className="w-[160px] pr-9"
                    onChange={handleInputChange}
                    onBlur={() => setInputValue(formatDateValue(value))}
                    onKeyDown={(event) => {
                        if (event.key === 'ArrowDown') {
                            event.preventDefault()
                            setOpen(true)
                        }
                    }}
                />
                <Popover open={open} onOpenChange={setOpen}>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <PopoverTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Open ${label.toLowerCase()} calendar`}
                                        className="absolute top-1/2 right-1 size-7 -translate-y-1/2"
                                    >
                                        <CalendarIcon className="h-4 w-4" />
                                    </Button>
                                </PopoverTrigger>
                            </TooltipTrigger>
                            <TooltipContent>Open calendar</TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                    <PopoverContent className="w-auto p-0" align="end">
                        <Calendar
                            mode="single"
                            selected={value}
                            month={month}
                            onMonthChange={setMonth}
                            onSelect={handleCalendarSelect}
                            captionLayout="dropdown"
                            startMonth={CALENDAR_START_MONTH}
                            endMonth={CALENDAR_END_MONTH}
                        />
                    </PopoverContent>
                </Popover>
            </div>
        </div>
    )
}

type AdministratorJutgeaiPeriodDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    period: JutgeaiUsagePeriod
    onAccept: (period: JutgeaiUsagePeriod) => void
}

export function AdministratorJutgeaiPeriodDialog({
    open,
    onOpenChange,
    period,
    onAccept,
}: AdministratorJutgeaiPeriodDialogProps) {
    const [draftFrom, setDraftFrom] = useState<Date | undefined>(() => period.from)
    const [draftTo, setDraftTo] = useState<Date | undefined>(() => period.to)
    const fromEdited = useRef(false)
    const toEdited = useRef(false)

    useEffect(() => {
        if (open) return
        fromEdited.current = false
        toEdited.current = false
    }, [open])

    useEffect(() => {
        if (!open) return
        if (!fromEdited.current) setDraftFrom(period.from)
        if (!toEdited.current) setDraftTo(period.to)
    }, [open, period.from, period.to])

    const handleClearDraft = () => {
        fromEdited.current = true
        toEdited.current = true
        setDraftFrom(undefined)
        setDraftTo(undefined)
    }

    const handleAccept = () => {
        if (draftFrom && draftTo && dayjs(draftFrom).isAfter(draftTo, 'day')) {
            toast.error('Start date must be on or before end date.')
            return
        }
        onOpenChange(false)
        onAccept({ from: draftFrom, to: draftTo })
    }

    return (
        <FloatingToolbar>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogTrigger asChild>
                    <SmoothButton
                        color="blue"
                        variant="candy"
                        size="icon"
                        className="h-14 w-14 rounded-full"
                        aria-label="Open report period filter"
                    >
                        <FunnelIcon className="h-6 w-6" />
                    </SmoothButton>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <FunnelIcon className="h-4 w-4" /> Report period
                        </DialogTitle>
                    </DialogHeader>
                    <div className="flex flex-col gap-4 py-2">
                        <div className="flex flex-wrap items-end gap-2">
                            <OptionalDatePickerField
                                label="From"
                                value={draftFrom}
                                onUserEdit={() => {
                                    fromEdited.current = true
                                }}
                                onChange={setDraftFrom}
                            />
                            <OptionalDatePickerField
                                label="To"
                                value={draftTo}
                                onUserEdit={() => {
                                    toEdited.current = true
                                }}
                                onChange={setDraftTo}
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            <SmoothButton
                                type="button"
                                color="blue"
                                variant="candy"
                                size="xs"
                                className="w-full"
                                onClick={handleClearDraft}
                            >
                                <RotateCcwIcon className="h-4 w-4" />
                                Reset
                            </SmoothButton>
                            <SmoothButton
                                color="blue"
                                variant="candy"
                                size="xs"
                                onClick={handleAccept}
                                className="w-full"
                            >
                                <CheckIcon className="h-4 w-4" />
                                Accept
                            </SmoothButton>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </FloatingToolbar>
    )
}