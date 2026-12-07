import { env } from "@/config/env";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  requestId?: string;

  constructor(
    message: string,
    options: { status: number; code?: string; details?: unknown; requestId?: string }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code || `http_${options.status}`;
    this.details = options.details;
    this.requestId = options.requestId;
  }
}

export function getToken(): string | null {
  return localStorage.getItem(env.tokenStorageKey);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(env.tokenStorageKey, token);
  } else {
    localStorage.removeItem(env.tokenStorageKey);
  }
}

function parseErrorMessage(data: Record<string, unknown>): {
  message: string;
  code?: string;
  details?: unknown;
  requestId?: string;
} {
  const structured = data.error as
    | { code?: string; message?: string; details?: unknown; request_id?: string }
    | undefined;

  if (structured && typeof structured.message === "string" && structured.message) {
    return {
      message: structured.message,
      code: structured.code,
      details: structured.details,
      requestId: structured.request_id,
    };
  }

  if (typeof data.detail === "string") {
    return { message: data.detail };
  }

  if (Array.isArray(data.detail) && data.detail.length > 0) {
    const joined = data.detail
      .map((err: { loc?: Array<string | number>; msg?: string }) => {
        const field = err.loc ? err.loc[err.loc.length - 1] : "";
        return field ? `${field}: ${err.msg}` : err.msg || "";
      })
      .filter(Boolean)
      .join("; ");
    if (joined) {
      return { message: joined, details: data.detail };
    }
  }

  return { message: "Request failed. Please check your input and try again." };
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});

  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${env.apiBaseUrl}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/auth/")) {
      setToken(null);
      if (typeof window !== "undefined" && window.location.pathname.startsWith("/app")) {
        window.location.href = "/auth?mode=login";
      }
    }
    const parsed = parseErrorMessage(data);
    throw new ApiError(parsed.message, {
      status: res.status,
      code: parsed.code,
      details: parsed.details,
      requestId: parsed.requestId,
    });
  }

  return data as T;
}

export const apiClient = {
  get: <T>(path: string) => apiRequest<T>(path),
  post: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, {
      method: "POST",
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    }),
  put: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, {
      method: "PUT",
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    }),
  del: <T = void>(path: string) =>
    apiRequest<T>(path, { method: "DELETE" }),
};

