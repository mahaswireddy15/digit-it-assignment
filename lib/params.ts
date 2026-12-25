export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Reads one trimmed value from the URL query. */
export function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/** Turns "12" into 12, and anything that cannot be a database id into null. */
export function parseId(value: string): number | null {
  return /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}
