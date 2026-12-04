// Subject progress errors (docs/SUBJECT-PROGRESS.md "Errors"). The reason decides status and code

import { CodedError } from '../../http/errors';

export const PROGRESS_ERRORS = {
  UNKNOWN_SUBJECT: [400, 'UnknownSubject'],
  DUPLICATE_SUBJECT: [400, 'DuplicateSubject'],
} as const;
export type ProgressErrorReason = keyof typeof PROGRESS_ERRORS;

export class ProgressError extends CodedError {
  constructor(readonly reason: ProgressErrorReason, message: string) {
    super(PROGRESS_ERRORS[reason][0], PROGRESS_ERRORS[reason][1], message);
  }
}
