/** Shortens text to `limit` characters and appends an ellipsis. Ported from Angular's TruncatePipe. */
export function truncate(value: string, limit: number = 40, suffix: string = '…'): string {
  if (!value || value.length <= limit) return value;
  return value.substring(0, limit).trim() + suffix;
}
