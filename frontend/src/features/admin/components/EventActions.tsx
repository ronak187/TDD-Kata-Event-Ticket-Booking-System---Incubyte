import { Armchair, Pencil, Trash2 } from 'lucide-react'
import type { EventItem } from '@/api/types'
import { IconButton } from '@/components/ui/IconButton'

export interface EventActionHandlers {
    onEdit: (event: EventItem) => void
    onAddSeats: (event: EventItem) => void
    onDelete: (event: EventItem) => void
}

export function EventActions({ event, onEdit, onAddSeats, onDelete }: EventActionHandlers & { event: EventItem }) {
    return (
        <div className="flex items-center justify-end gap-1">
            <IconButton label={`Edit ${event.name}`} onClick={() => onEdit(event)}>
                <Pencil className="size-4" aria-hidden />
            </IconButton>
            <IconButton label={`Add seats to ${event.name}`} onClick={() => onAddSeats(event)}>
                <Armchair className="size-4" aria-hidden />
            </IconButton>
            <IconButton label={`Delete ${event.name}`} tone="danger" onClick={() => onDelete(event)}>
                <Trash2 className="size-4" aria-hidden />
            </IconButton>
        </div>
    )
}