import type { ChecklistItem, ChecklistResponse } from './model';
export function validateResponse(
  item: ChecklistItem,
  response?: ChecklistResponse,
): string | null {
  if (!response) return item.required ? 'A response is required.' : null;
  if (response.itemId !== item.id || response.type !== item.type)
    return 'Response does not match the definition.';
  if (item.type === 'yesNo' && response.type === 'yesNo')
    return item.required && response.value === null
      ? 'Choose Yes or No.'
      : null;
  if (item.type === 'text' && response.type === 'text') {
    if (item.required && !response.value.trim()) return 'Enter a response.';
    if (item.maxLength !== undefined && response.value.length > item.maxLength)
      return `Use at most ${item.maxLength} characters.`;
  }
  if (item.type === 'numeric' && response.type === 'numeric') {
    if (response.value === null)
      return item.required ? 'Enter a number.' : null;
    if (!Number.isFinite(response.value)) return 'Enter a finite number.';
    if (item.min !== undefined && response.value < item.min)
      return `Minimum is ${item.min}.`;
    if (item.max !== undefined && response.value > item.max)
      return `Maximum is ${item.max}.`;
  }
  return null;
}
