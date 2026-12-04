// Each reason of a subject progress error decides its status and code (docs/SUBJECT-PROGRESS.md "Errors")

import { CodedError } from '../../http/errors';

export const PROGRESS_ERRORS = {
  UNKNOWN_SUBJECT: [400, 'UnknownSubject'],
  DUPLICATE_SUBJECT: [400, 'DuplicateSubject'],
  TERM_INCOMPLETE: [400, 'ProgressTermIncomplete'],
  FUTURE_TERM: [400, 'ProgressFutureTerm'],
} as const;
export type ProgressErrorReason = keyof typeof PROGRESS_ERRORS;

export class ProgressError extends CodedError {
  constructor(readonly reason: ProgressErrorReason, message: string) {
    super(PROGRESS_ERRORS[reason][0], PROGRESS_ERRORS[reason][1], message);
  }
}
