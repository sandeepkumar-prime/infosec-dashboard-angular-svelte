import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';

// The toast store, as Angular's NotificationService: show(message, type = 'success') appends a toast with a
// new id and removes it 4000 ms later; dismiss(id) removes it at once. Where it lands and its shape are the
// card's design (docs/cards/#29.md, "Design"). Timers are faked, so the 4 s is exact.
const STORE = resolve(root, 'src/lib/core/services/notifications.svelte.ts');

describe('AC5 the toast store: newest last, success by default, gone 4 s after it appears or at once on dismiss', () => {
  let store;

  beforeEach(async () => {
    vi.useFakeTimers();
    expect(existsSync(STORE), 'src/lib/core/services/notifications.svelte.ts').toBe(true);
    const { NotificationStore } = await import(STORE);
    store = new NotificationStore();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const shown = () => store.toasts.map((t) => [t.message, t.type]);

  it('AC5.6 show appends each toast last with a new id, and the type defaults to success', () => {
    const a = store.show('one', 'info');
    const b = store.show('two', 'error');
    const c = store.show('three');
    expect(new Set([a, b, c]).size).toBe(3);
    expect(store.toasts.map((t) => t.id)).toEqual([a, b, c]);
    expect(shown()).toEqual([
      ['one', 'info'],
      ['two', 'error'],
      ['three', 'success'],
    ]);
  });

  it('AC5.7 a toast is there 3999 ms after show and gone at 4000 ms', () => {
    store.show('first', 'info');
    vi.advanceTimersByTime(1000);
    store.show('second', 'success');
    vi.advanceTimersByTime(2999);
    expect(shown()).toEqual([
      ['first', 'info'],
      ['second', 'success'],
    ]);
    vi.advanceTimersByTime(1);
    expect(shown()).toEqual([['second', 'success']]);
    vi.advanceTimersByTime(999);
    expect(shown()).toEqual([['second', 'success']]);
    vi.advanceTimersByTime(1);
    expect(shown()).toEqual([]);
  });

  it('AC5.8 dismiss removes only that toast, at once, and its later timer does no harm', () => {
    const a = store.show('a', 'info');
    store.show('b', 'error');
    store.dismiss(a);
    expect(shown()).toEqual([['b', 'error']]);
    vi.advanceTimersByTime(4000);
    expect(shown()).toEqual([]);
  });

  it('AC5.9 the app shares one store instance, exported as notifications', async () => {
    const mod = await import(STORE);
    expect(mod.notifications).toBeInstanceOf(mod.NotificationStore);
  });
});
