// Shared helper for the acceptance tests: reads the pipeline's workflow file.
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';

export const root = resolve(import.meta.dirname, '../..');
export const workflowPath = resolve(root, '.github/workflows/ci.yml');

export function readWorkflow() {
  if (!existsSync(workflowPath)) {
    throw new Error(`No workflow at ${workflowPath}`);
  }
  return parse(readFileSync(workflowPath, 'utf8'));
}

// The job's steps as a flat list, across every job in the workflow.
export function allSteps(wf) {
  return Object.values(wf.jobs ?? {}).flatMap((job) => job.steps ?? []);
}
