import { describe, expect, it } from 'vitest';
import {
  COMMENT_MAX_LENGTH,
  COMMENT_MIN_LENGTH,
  commentInvalid,
  historyDate,
  statusFormValid,
  validateStatusForm,
} from './finding-form';

describe('finding-form: the status form rules (Angular FindingDetailComponent)', () => {
  it('limits the comment to 10..300 characters', () => {
    expect([COMMENT_MIN_LENGTH, COMMENT_MAX_LENGTH]).toEqual([10, 300]);
  });

  it('an empty comment is required, not too short (Angular minLength skips empty values)', () => {
    const e = validateStatusForm({ status: 'Resolved', comment: '' }, 'Open');
    expect([e.commentRequired, e.commentTooShort, commentInvalid(e), statusFormValid(e)]).toEqual([true, false, true, false]);
  });

  it('9 characters are too short, 10 and 300 are valid, 301 too long', () => {
    const at = (n: number) => validateStatusForm({ status: 'Resolved', comment: 'x'.repeat(n) }, 'Open');
    expect(at(9).commentTooShort).toBe(true);
    expect(statusFormValid(at(9))).toBe(false);
    expect(statusFormValid(at(10))).toBe(true);
    expect(statusFormValid(at(300))).toBe(true);
    expect(at(301).commentTooLong).toBe(true);
    expect(statusFormValid(at(301))).toBe(false);
  });

  it('the status must differ from the current one', () => {
    const same = validateStatusForm({ status: 'Open', comment: 'Patched Struts to 2.5.33' }, 'Open');
    expect([same.statusUnchanged, commentInvalid(same), statusFormValid(same)]).toEqual([true, false, false]);
    const other = validateStatusForm({ status: 'In Progress', comment: 'Patched Struts to 2.5.33' }, 'Open');
    expect([other.statusUnchanged, statusFormValid(other)]).toEqual([false, true]);
  });

  it('no status is invalid', () => {
    const e = validateStatusForm({ status: '', comment: 'Patched Struts to 2.5.33' }, 'Open');
    expect([e.statusRequired, statusFormValid(e)]).toEqual([true, false]);
  });
});

describe("historyDate: Angular date:'dd MMM yyyy, HH:mm':'UTC'", () => {
  it('formats in UTC whatever the local zone', () => {
    expect(historyDate('2026-10-28T10:00:00Z')).toBe('28 Oct 2026, 10:00');
    expect(historyDate('2026-01-05T23:59:00Z')).toBe('05 Jan 2026, 23:59');
    expect(historyDate('2026-11-02T16:30:00+05:00')).toBe('02 Nov 2026, 11:30');
  });

  it('gives an empty text for an unreadable date', () => {
    expect(historyDate('not a date')).toBe('');
  });
});
