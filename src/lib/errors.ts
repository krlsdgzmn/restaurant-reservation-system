import { ConvexError } from 'convex/values'

export interface ParsedAppError {
  code: string
  message: string
}

export function parseAppError(err: unknown): ParsedAppError {
  if (err instanceof ConvexError) {
    const raw = err.data as { code?: string; message?: string } | string
    if (typeof raw === 'object' && raw !== null && typeof raw.message === 'string') {
      return {
        code: raw.code ?? 'APP_ERROR',
        message: raw.message,
      }
    }
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw) as { code?: string; message?: string }
        if (parsed && typeof parsed.message === 'string') {
          return {
            code: parsed.code ?? 'APP_ERROR',
            message: parsed.message,
          }
        }
      } catch {
        // Not JSON, fall through to plain string message
      }
      return { code: 'APP_ERROR', message: raw }
    }
  }
  if (err instanceof Error) {
    return {
      code: 'UNKNOWN_ERROR',
      message: err.message || 'An unexpected error occurred. Please try again.',
    }
  }
  return {
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred. Please try again.',
  }
}
