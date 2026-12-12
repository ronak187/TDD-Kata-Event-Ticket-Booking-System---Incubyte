export type FieldErrors = Record<string, string>

export class ApiError extends Error {
    status: number
    fieldErrors: FieldErrors

    constructor(status: number, message: string, fieldErrors: FieldErrors = {}) {
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.fieldErrors = fieldErrors
    }
}

interface ValidationItem {
    loc?: (string | number)[]
    msg?: string
}

const FALLBACKS: Record<number, string> = {
    401: 'Please sign in to continue.',
    403: 'You do not have permission to do that.',
    404: 'We could not find what you were looking for.',
}

/**
 * The backend answers errors in two shapes:
 *  - domain errors:     { "detail": "A user with this email already exists" }
 *  - validation (422):  { "detail": [{ "loc": ["body", "email"], "msg": "..." }] }
 * Both become one ApiError the UI can show as a toast or as field errors.
 */
export function parseErrorBody(status: number, body: unknown): ApiError {
    const detail = (body as { detail?: unknown } | null)?.detail

    if (typeof detail === 'string') return new ApiError(status, detail)

    if (Array.isArray(detail)) {
        const fieldErrors: FieldErrors = {}
        for (const item of detail as ValidationItem[]) {
            const loc = item.loc ?? []
            // ["body", "email"] -> "email"; model-level errors ("body" only) -> "_form"
            const key = loc.length > 1 ? String(loc[loc.length - 1]) : '_form'
            if (!(key in fieldErrors)) {
                fieldErrors[key] = (item.msg ?? 'Invalid value').replace(/^Value error, /, '')
            }
        }
        return new ApiError(status, fieldErrors._form ?? 'Please check the highlighted fields.', fieldErrors)
    }

    if (status >= 500) return new ApiError(status, 'Something went wrong on our side. Please try again.')
    return new ApiError(status, FALLBACKS[status] ?? 'Something went wrong. Please try again.')
}