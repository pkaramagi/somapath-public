import { RequestError } from './api/index.ts';

/**
 * Plain messages for each failure. Say what happened, that the teacher's work is safe,
 * and what to do next. Server and provider wording is never shown as the main message.
 */
export interface FriendlyError { title: string; detail: string; suggestion: 'retry' | 'fewer-items' | 'wait' | 'check-setup' | 'reload' }

export function describeError(error: unknown): FriendlyError {
  const safe = 'Your current work is safe.';
  if (!(error instanceof RequestError)) return { title: 'Something went wrong', detail: `${safe} Try again.`, suggestion: 'retry' };
  switch (error.code) {
    case null: return { title: 'You seem to be offline', detail: `The studio could not reach the server. ${safe} Check the connection, then try again.`, suggestion: 'retry' };
    case 'RATE_LIMITED': return { title: 'The drafting service is busy', detail: `${safe} You can try again shortly.`, suggestion: 'wait' };
    case 'MODEL_TIMEOUT': return { title: 'Drafting took too long', detail: `${safe} Try again, or choose fewer items so the draft is quicker.`, suggestion: 'fewer-items' };
    case 'MODEL_OUTPUT_INVALID': return { title: 'The AI wording was not used', detail: `The studio only accepts AI wording that keeps every number, unit and name from the checked draft, and this attempt did not. ${safe} Try again, or switch the server to demo mode for prepared wording.`, suggestion: 'retry' };
    case 'MODEL_UNAVAILABLE': return { title: 'The drafting service is not available', detail: `${safe} The server settings may need attention. Demo drafts still work.`, suggestion: 'check-setup' };
    case 'EXPORT_FAILED': return { title: 'The PDF could not be made', detail: `${safe} Try again.`, suggestion: 'retry' };
    case 'INVALID_INPUT': case 'NOT_FOUND': return { title: 'This request was not accepted', detail: `${safe} ${error.message}`, suggestion: 'retry' };
    case 'INTERNAL': return { title: 'Something went wrong', detail: `${safe} Try again.`, suggestion: 'retry' };
  }
}
