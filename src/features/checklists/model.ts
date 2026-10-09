import type { TenantRecord } from '../work-orders/model';

export type ChecklistItem = {
  id: string;
  label: string;
  instructions?: string;
  // Required is configuration, not a rule inferred by a presentation component.
  required: boolean;
} & (
  | { type: 'yesNo' }
  | { type: 'text'; maxLength?: number }
  | { type: 'numeric'; unit?: string; min?: number; max?: number }
);
export type ChecklistDefinition = TenantRecord & {
  version: number;
  title: string;
  items: readonly ChecklistItem[];
};
export type ChecklistResponse = { itemId: string } & (
  | { type: 'yesNo'; value: boolean | null }
  | { type: 'text'; value: string }
  | { type: 'numeric'; value: number | null }
);
