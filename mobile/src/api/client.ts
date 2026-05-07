import { useSessionStore } from "@/store/sessionStore";

const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error("Missing EXPO_PUBLIC_API_URL");
}

const parsedApiUrl = new URL(apiUrl);
if (
  process.env.NODE_ENV === "production" &&
  parsedApiUrl.protocol !== "https:" &&
  parsedApiUrl.hostname !== "localhost" &&
  parsedApiUrl.hostname !== "127.0.0.1"
) {
  throw new Error("Production API URL must use HTTPS");
}

type RequestOptions = RequestInit & {
  auth?: boolean;
};

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = useSessionStore.getState().session?.access_token;
  const headers = new Headers(options.headers);

  if (options.auth !== false && token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  const response = await fetch(new URL(path, `${parsedApiUrl.toString().replace(/\/$/, "")}/`).toString(), {
    ...options,
    headers,
    signal: controller.signal
  }).finally(() => clearTimeout(timeout));

  if (!response.ok) {
    const payload = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(payload.message ?? "Request failed");
  }

  return response.json() as Promise<T>;
}
