import { describe, it, expect } from 'vitest';
import { readWorkflow } from './workflow.js';

describe('AC1 a GitHub Actions workflow runs on every pull request and every push to main', () => {
  it('AC1.1 the workflow file exists and has at least one job', () => {
    const wf = readWorkflow();
    expect(Object.keys(wf.jobs ?? {}).length).toBeGreaterThan(0);
  });

  it('AC1.2 it runs on every pull request (no branch or path filter)', () => {
    const on = readWorkflow().on;
    expect(on).toHaveProperty('pull_request');
    const pr = on.pull_request ?? {};
    for (const filter of ['branches', 'branches-ignore', 'paths', 'paths-ignore']) {
      expect(pr[filter], `pull_request must not filter by ${filter}`).toBeUndefined();
    }
  });

  it('AC1.3 it runs on every push to main (no path filter)', () => {
    const push = readWorkflow().on?.push;
    expect(push).toBeDefined();
    expect(push.branches).toContain('main');
    expect(push.paths).toBeUndefined();
    expect(push['paths-ignore']).toBeUndefined();
  });
});
