'use client'

import {
    DndContext,
    KeyboardSensor,
    PointerSensor,
    closestCenter,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core'
import {
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVerticalIcon } from 'lucide-react'

import { QuizMarkdown } from '@/components/quiz/QuizMarkdown'
import { cn } from '@/lib/utils'

type QuizSortableListProps = {
    problemId: string
    itemIds: string[]
    itemLabels: Record<string, string>
    onReorder: (itemIds: string[]) => void
    ariaLabel: string
}

export function QuizSortableList({
    problemId,
    itemIds,
    itemLabels,
    onReorder,
    ariaLabel,
}: QuizSortableListProps) {
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    )

    function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event
        if (!over || active.id === over.id) {
            return
        }

        const from = itemIds.indexOf(String(active.id))
        const to = itemIds.indexOf(String(over.id))
        if (from === -1 || to === -1) {
            return
        }

        const next = [...itemIds]
        const [moved] = next.splice(from, 1)
        next.splice(to, 0, moved)
        onReorder(next)
    }

    return (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
                <ul
                    className="m-0 list-none divide-y divide-border rounded-lg border border-border bg-card p-0"
                    aria-label={ariaLabel}
                >
                    {itemIds.map((itemId) => (
                        <QuizSortableListItem
                            key={itemId}
                            id={itemId}
                            problemId={problemId}
                            label={itemLabels[itemId] ?? itemId}
                        />
                    ))}
                </ul>
            </SortableContext>
        </DndContext>
    )
}

function QuizSortableListItem({ id, label, problemId }: { id: string; label: string; problemId: string }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })

    return (
        <li
            ref={setNodeRef}
            style={{
                transform: CSS.Transform.toString(transform),
                transition,
            }}
            className={cn(
                'flex items-center gap-2 bg-card px-3 py-2.5',
                isDragging && 'z-10 opacity-80 shadow-md',
            )}
        >
            <button
                type="button"
                className="flex shrink-0 cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
                aria-label="Drag to reorder"
                {...attributes}
                {...listeners}
            >
                <GripVerticalIcon className="size-4" aria-hidden />
            </button>
            <div className="min-w-0 flex-1">
                <QuizMarkdown problemId={problemId} inline>
                    {label}
                </QuizMarkdown>
            </div>
        </li>
    )
}