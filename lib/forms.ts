export type FormState = { error?: string; saved?: boolean; values?: Record<string, string> };

/** Reads one trimmed text field. */
export const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** True when PostgreSQL refused a row because a unique value already exists. */
export const isDuplicate = (error: unknown) => (error as { code?: string }).code === "23505";

/** Only full web links are allowed. This also blocks "javascript:" addresses. */
export function isWebLink(value: string): boolean {
  return URL.canParse(value) && ["http:", "https:"].includes(new URL(value).protocol);
}

/** Says what is wrong with a new password, or null when it is fine. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return "Use a password of at least 8 characters.";
  if (Buffer.byteLength(password) > 72) return "That password is too long."; // bcrypt's limit
  return null;
}
