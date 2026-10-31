import { z } from 'zod';

/** The resources a teacher can give feedback on, as the feedback form lists them. */
export const FEEDBACK_TASKS = ['Uganda workbook', 'Zambia activity pack', 'Term plan', 'Term test', 'Lesson plan'] as const;
export const FEEDBACK_USE_AGAIN = ['Yes', 'With changes', 'Not sure yet', 'No'] as const;

const answer = z.string().trim().min(3).max(600);
const minutes = z.number().int().min(1).max(480).optional();

/** One feedback response. No names, contact details or school details are asked for or accepted. */
export const FeedbackSubmissionSchema = z.strictObject({
  task: z.enum(FEEDBACK_TASKS),
  tried: answer,
  helped: answer,
  improve: answer,
  usualMinutes: minutes,
  appMinutes: minutes,
  useAgain: z.enum(FEEDBACK_USE_AGAIN),
  quoteAllowed: z.boolean(),
});
export type FeedbackSubmission = z.infer<typeof FeedbackSubmissionSchema>;

export const FeedbackReceiptSchema = z.strictObject({ id: z.string().min(1) });
