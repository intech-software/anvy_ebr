export function fetchBackend(path: string, init?: RequestInit) {
  const backend = process.env.AUTH_API_URL ?? "http://127.0.0.1:3000";
  return fetch(new URL(path, backend), {
    ...init,
    cache: "no-store",
    signal: init?.signal ?? AbortSignal.timeout(5000),
  });
}
