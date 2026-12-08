export class ClientApiError extends Error {
  details?: unknown;

  constructor(message: string, details?: unknown) {
    super(message);
    this.details = details;
  }
}

export async function api<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });
  let payload: { data?: T; error?: string; details?: unknown } = {};
  try {
    payload = await response.json();
  } catch {
    // Empty response bodies are valid for some endpoints.
  }
  if (!response.ok) {
    throw new ClientApiError(
      payload.error || "Request failed. Please try again.",
      payload.details,
    );
  }
  return payload.data as T;
}
