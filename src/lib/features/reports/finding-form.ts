import type { FindingStatus } from '$lib/core/models/security.models';

// The rules of the finding detail drawer's status form, ported from Angular's FindingDetailComponent: the
// comment is required and has 10 to 300 characters (Validators.required, minLength, maxLength), and the new
// status must differ from the current one (statusChangedValidator, a form-level rule).
export const COMMENT_MIN_LENGTH = 10;
export const COMMENT_MAX_LENGTH = 300;

export interface StatusFormValue {
  status: FindingStatus | '';
  comment: string;
}

export interface StatusFormErrors {
  /** Validators.required on the comment: the comment is empty. */
  commentRequired: boolean;
  /** Validators.minLength: a non-empty comment shorter than the minimum (Angular skips empty values). */
  commentTooShort: boolean;
  /** Validators.maxLength: longer than the maximum (the textarea's maxlength normally stops this). */
  commentTooLong: boolean;
  /** Validators.required on the status. */
  statusRequired: boolean;
  /** statusChangedValidator: the selected status is the finding's current status. */
  statusUnchanged: boolean;
}

export function validateStatusForm(value: StatusFormValue, current: FindingStatus | undefined): StatusFormErrors {
  const length = (value.comment ?? '').length;
  return {
    commentRequired: length === 0,
    commentTooShort: length > 0 && length < COMMENT_MIN_LENGTH,
    commentTooLong: length > COMMENT_MAX_LENGTH,
    statusRequired: !value.status,
    statusUnchanged: value.status === current,
  };
}

/** The comment control is invalid (Angular's form.get('comment').invalid). */
export function commentInvalid(errors: StatusFormErrors): boolean {
  return errors.commentRequired || errors.commentTooShort || errors.commentTooLong;
}

/** The whole form is valid (Angular's !form.invalid): "Update status" is enabled only then. */
export function statusFormValid(errors: StatusFormErrors): boolean {
  return !commentInvalid(errors) && !errors.statusRequired && !errors.statusUnchanged;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number) => String(n).padStart(2, '0');

/**
 * A history entry's time as Angular's `date:'dd MMM yyyy, HH:mm':'UTC'` (en-US): "28 Oct 2026, 10:00",
 * always in UTC, so it reads the same in every time zone. An unreadable date gives ''.
 */
export function historyDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${two(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
}
