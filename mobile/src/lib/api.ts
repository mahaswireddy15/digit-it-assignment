// Calls to the Next.js server's mobile API. The address comes from EXPO_PUBLIC_API_URL in .env.

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type Options = { method?: "GET" | "POST"; token?: string | null; body?: unknown };

export async function api<T>(path: string, { method = "GET", token, body }: Options = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/api/mobile${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error ?? "Something went wrong. Please try again.", response.status);
  return data as T;
}
