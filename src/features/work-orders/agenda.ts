import type { WorkOrder } from './model';
export function dateKey(value: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function agendaGroup(
  job: WorkOrder,
  now: string,
  timeZone: string,
): 'Overdue' | 'Due today' | 'No due date' | null {
  if (!job.dueAt) return 'No due date';
  const due = dateKey(job.dueAt, timeZone),
    today = dateKey(now, timeZone);
  return due < today ? 'Overdue' : due === today ? 'Due today' : null;
}
export function dueLabel(due: string | null, timeZone: string) {
  return due
    ? `Due ${new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(due))}`
    : 'No due date';
}
