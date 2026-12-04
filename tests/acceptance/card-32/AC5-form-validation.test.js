import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, readForm, choose, typeComment, pasteComment, clearComment, STATUS_SELECT } from './drawer.js';

// Scenarios E7-E10 (Angular's reactive form: comment required, 10 to 300 characters, the status must differ
// from the current one; a comment error shows once the comment is edited or left, the status error once the
// select is left or the comment edited; "Update status" is disabled while the form is invalid).
const STATUSES = ['Open', 'In Progress', 'Resolved', 'Accepted Risk'];
const MIN_ERROR = 'Comment must be at least 10 characters.';
const REQUIRED = 'Comment is required.';
const SAME_STATUS = 'Select a status different from the current status.';
const SELECT = `#status-select`;

describe('AC5 the status form: current status shown, button disabled until the status differs and the comment has 10 to 300 characters, with its errors and counter', () => {
  let app;
  let setupError;

  beforeAll(async () => {
    try {
      app = await openApp();
    } catch (e) {
      setupError = e;
    }
  }, 180000);

  afterAll(() => closeApp(app));

  it('AC5.1 on opening F-1001 the select shows "Open", the comment is empty, 0/300, no error, "Update status" disabled', async () => {
    await openAt(app, setupError, '/reports/F-1001');
    expect(await readForm(app.page)).toEqual({ status: 'Open', options: STATUSES, comment: '', maxLength: 300, errors: [], counter: '0/300', disabled: true });
  }, 60000);

  it('AC5.2 Resolved and "fix": "Comment must be at least 10 characters.", 3/300, disabled', async () => {
    await openAt(app, setupError, '/reports/F-1001');
    await choose(app.page, SELECT, 'Resolved');
    await typeComment(app.page, 'fix');
    const form = await readForm(app.page);
    expect(form && { status: form.status, errors: form.errors, counter: form.counter, disabled: form.disabled }).toEqual({
      status: 'Resolved',
      errors: [MIN_ERROR],
      counter: '3/300',
      disabled: true,
    });
  }, 60000);

  it('AC5.3 a typed comment, then cleared: "Comment is required.", 0/300, disabled', async () => {
    await openAt(app, setupError, '/reports/F-1001');
    await choose(app.page, SELECT, 'Resolved');
    await typeComment(app.page, 'Patched it');
    await clearComment(app.page);
    const form = await readForm(app.page);
    expect(form && { comment: form.comment, errors: form.errors, counter: form.counter, disabled: form.disabled }).toEqual({
      comment: '',
      errors: [REQUIRED],
      counter: '0/300',
      disabled: true,
    });
  }, 60000);

  it('AC5.4 status left at "Open" with a valid comment: "Select a status different from the current status.", disabled', async () => {
    await openAt(app, setupError, '/reports/F-1001');
    await typeComment(app.page, 'Patched Struts to 2.5.33');
    const form = await readForm(app.page);
    expect(form && { status: form.status, errors: form.errors, counter: form.counter, disabled: form.disabled }).toEqual({
      status: 'Open',
      errors: [SAME_STATUS],
      counter: '24/300',
      disabled: true,
    });
  }, 60000);

  it('AC5.5 the button is enabled at exactly 10 characters with another status, and disabled at 9', async () => {
    await openAt(app, setupError, '/reports/F-1001');
    await choose(app.page, SELECT, 'In Progress');
    await typeComment(app.page, '123456789');
    expect((await readForm(app.page))?.disabled).toBe(true);
    await typeComment(app.page, '0');
    const form = await readForm(app.page);
    expect(form && { comment: form.comment, errors: form.errors, counter: form.counter, disabled: form.disabled }).toEqual({
      comment: '1234567890',
      errors: [],
      counter: '10/300',
      disabled: false,
    });
  }, 60000);

  it('AC5.6 the comment takes at most 300 characters: 310 pasted keep 300, 300/300, enabled', async () => {
    await openAt(app, setupError, '/reports/F-1001');
    await choose(app.page, SELECT, 'Accepted Risk');
    await pasteComment(app.page, 'x'.repeat(310));
    const form = await readForm(app.page);
    expect(form && { length: form.comment.length, errors: form.errors, counter: form.counter, disabled: form.disabled }).toEqual({
      length: 300,
      errors: [],
      counter: '300/300',
      disabled: false,
    });
  }, 60000);

  it('AC5.7 picking the current status back after a valid change disables the button again with the status error', async () => {
    await openAt(app, setupError, '/reports/F-1001');
    await choose(app.page, SELECT, 'Resolved');
    await typeComment(app.page, 'Patched Struts to 2.5.33');
    expect((await readForm(app.page))?.disabled).toBe(false);
    await choose(app.page, STATUS_SELECT, 'Open');
    const form = await readForm(app.page);
    expect(form && { errors: form.errors, disabled: form.disabled }).toEqual({ errors: [SAME_STATUS], disabled: true });
  }, 60000);
});
