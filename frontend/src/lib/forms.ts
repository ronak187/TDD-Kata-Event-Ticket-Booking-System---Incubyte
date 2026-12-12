import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form'
import { ApiError } from '@/api/errors'

/**
 * Puts backend field errors on the matching inputs. Returns a message for the
 * form-level alert when nothing could be placed on a field, otherwise null.
 */
export function applyApiErrors<T extends FieldValues>(
    error: unknown,
    setError: UseFormSetError<T>,
    fields: readonly FieldPath<T>[],
): string | null {
    if (!(error instanceof ApiError)) return 'Something went wrong. Please try again.'
    let placed = false
    for (const field of fields) {
        const message = error.fieldErrors[field]
        if (message) {
            setError(field, { type: 'server', message })
            placed = true
        }
    }
    return placed ? null : error.message
}