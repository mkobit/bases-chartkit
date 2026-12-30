import { z } from 'zod'

/** Returns the text that a chart shows for an error. */
export function formatErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof z.ZodError) {
    return z.prettifyError(err)
  }
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message
  }
  if (typeof err === 'string' && err.trim().length > 0) {
    return err
  }
  return fallback
}
