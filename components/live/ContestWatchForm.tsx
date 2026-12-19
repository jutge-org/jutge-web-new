'use client'

import { AudioLinesIcon, TrophyIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Fragment, useEffect, useId, useMemo, useState } from 'react'

import { LiveNotice, LiveSpinner } from '@/components/live/LiveChrome'
import {
    LiveExamPickerOption,
    arenaContestToPickerRow,
    liveExamPickerItemLabel,
    type LiveExamPickerRow,
} from '@/components/live/LiveExamPicker'
import SmoothButton from '@/components/smoothui/smooth-button'
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
    ComboboxSeparator,
} from '@/components/ui/combobox'
import { Label } from '@/components/ui/label'
import {
    contestExamKey,
    contestQueuePath,
    contestWatchPath,
    fetchArenaContests,
    type ArenaContestListEntry,
} from '@/lib/data/contestWatch'
import { liveErrorMessage } from '@/lib/data/liveExam'
import { cn } from '@/lib/utils'

type ContestArenaFormMode = 'watch' | 'queue' | 'spectator'

type ContestWatchFormProps = {
    className?: string
    /** `spectator` shows Watch and Queue; defaults to watch-only. */
    mode?: ContestArenaFormMode
}

type ContestItem = {
    value: string
    label: string
    row: LiveExamPickerRow
}

function toContestItem(contest: ArenaContestListEntry): ContestItem {
    const row = arenaContestToPickerRow(contest)
    return {
        value: contestExamKey(contest),
        label: liveExamPickerItemLabel(row),
        row,
    }
}

export function ContestWatchForm({ className, mode = 'watch' }: ContestWatchFormProps) {
    const router = useRouter()
    const contestFieldId = useId()
    const [contests, setContests] = useState<ArenaContestListEntry[] | null>(null)
    const [selected, setSelected] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [pickerOpen, setPickerOpen] = useState(false)
    const [pickerSearch, setPickerSearch] = useState<string | null>(null)

    const contestItems = useMemo(() => (contests ?? []).map(toContestItem), [contests])
    const selectedItem = contestItems.find((item) => item.value === selected) ?? null
    const selectedRow = selectedItem?.row ?? null
    const selectedSearchLabel = selectedRow?.title ?? ''
    const pickerIsFiltering =
        pickerSearch !== null && pickerSearch !== '' && pickerSearch !== selectedSearchLabel
    const showPickerSummary = selectedRow != null && (pickerOpen ? !pickerIsFiltering : true)
    const richPicker = mode === 'spectator'

    useEffect(() => {
        let cancelled = false
        fetchArenaContests()
            .then((list) => {
                if (cancelled) return
                setContests(list)
                const first = list[0]
                if (first) setSelected(contestExamKey(first))
            })
            .catch((loadError) => {
                if (cancelled) return
                setContests([])
                setError(liveErrorMessage(loadError, 'Could not load contests.'))
            })
        return () => {
            cancelled = true
        }
    }, [])

    if (contests === null) return <LiveSpinner label="Loading contests…" />

    const showWatch = mode === 'watch' || mode === 'spectator'
    const showQueue = mode === 'queue' || mode === 'spectator'

    return (
        <div className={cn('flex w-full flex-col gap-4', className)}>
            {error ? <LiveNotice>{error}</LiveNotice> : null}
            {contests.length === 0 && !error ? (
                <p className="text-center text-sm text-muted-foreground">No contests are listed right now.</p>
            ) : null}
            {contests.length > 0 ? (
                <div className="flex w-full flex-col gap-2 text-left">
                    <Label htmlFor={contestFieldId}>Select a contest</Label>
                    <Combobox
                        isItemEqualToValue={(a, b) => a.value === b.value}
                        itemToStringLabel={(item) => item.row.title}
                        items={contestItems}
                        onInputValueChange={richPicker ? (value) => setPickerSearch(value) : undefined}
                        onOpenChange={
                            richPicker
                                ? (open) => {
                                      setPickerOpen(open)
                                      if (open) setPickerSearch(null)
                                  }
                                : undefined
                        }
                        onValueChange={(item) => setSelected(item?.value ?? '')}
                        value={selectedItem}
                    >
                        <ComboboxInput
                            className={cn(
                                'w-full',
                                richPicker &&
                                    showPickerSummary &&
                                    'h-auto [&_[data-slot=input-group-addon]]:self-center [&_[data-slot=input-group-control]]:h-auto [&_[data-slot=input-group-control]]:min-h-12 [&_[data-slot=input-group-control]]:py-2.5 [&_[data-slot=input-group-control]]:text-transparent [&_[data-slot=input-group-control]]:caret-transparent',
                            )}
                            id={contestFieldId}
                            placeholder="Search contests…"
                            showClear={!richPicker}
                        >
                            {richPicker && showPickerSummary && selectedRow ? (
                                <div className="pointer-events-none absolute inset-y-0 right-9 left-0 z-10 flex min-w-0 items-center overflow-hidden px-2.5 py-2">
                                    <LiveExamPickerOption row={selectedRow} />
                                </div>
                            ) : null}
                        </ComboboxInput>
                        <ComboboxContent className={richPicker ? 'p-0' : undefined}>
                            <ComboboxEmpty>No contests found.</ComboboxEmpty>
                            <ComboboxList className={richPicker ? 'p-0' : undefined}>
                                {(item: ContestItem, index: number) =>
                                    richPicker ? (
                                        <Fragment key={item.value}>
                                            {index > 0 ? <ComboboxSeparator className="mx-0 my-0" /> : null}
                                            <ComboboxItem
                                                className="min-w-0 items-start rounded-none py-3 pr-8 pl-2.5"
                                                value={item}
                                            >
                                                <LiveExamPickerOption row={item.row} />
                                            </ComboboxItem>
                                        </Fragment>
                                    ) : (
                                        <ComboboxItem key={item.value} value={item}>
                                            {item.label}
                                        </ComboboxItem>
                                    )
                                }
                            </ComboboxList>
                        </ComboboxContent>
                    </Combobox>
                </div>
            ) : null}
            {showWatch ? (
                <SmoothButton
                    className="w-full"
                    color="blue"
                    disabled={!selected}
                    type="button"
                    variant="candy"
                    onClick={() => {
                        if (!selected) return
                        router.push(contestWatchPath(selected))
                    }}
                >
                    <TrophyIcon aria-hidden className="size-4" />
                    Live ranking
                </SmoothButton>
            ) : null}
            {showQueue ? (
                <SmoothButton
                    className="w-full"
                    color="blue"
                    disabled={!selected}
                    type="button"
                    variant="candy"
                    onClick={() => {
                        if (!selected) return
                        router.push(contestQueuePath(selected))
                    }}
                >
                    <AudioLinesIcon aria-hidden className="size-4" />
                    Live submissions
                </SmoothButton>
            ) : null}
        </div>
    )
}