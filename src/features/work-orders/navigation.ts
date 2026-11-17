export type ExecutionTask =
  'checklist' | 'evidence' | 'completion' | 'en-route';
export function executionHref(id: string, task: ExecutionTask) {
  return { pathname: '/jobs/[id]/[task]' as const, params: { id, task } };
}
export function resolveExecutionTask(value: unknown): ExecutionTask | null {
  return value === 'checklist' ||
    value === 'evidence' ||
    value === 'completion' ||
    value === 'en-route'
    ? value
    : null;
}
