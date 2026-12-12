import type { LoginResponse, User } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(
  /\/+$/,
  "",
);

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function request<T>(
  path: string,
  token?: string,
  options: RequestInit = {},
): Promise<T> {
  if (!API_URL) throw new Error("Chưa cấu hình NEXT_PUBLIC_API_URL.");

  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (options.body) headers.set("Content-Type", "application/json");

  if (token) headers.set("Authorization", `Bearer ${token}`);

  const timeout = AbortSignal.timeout(15000);

  const signal = options.signal
    ? AbortSignal.any([options.signal, timeout])
    : timeout;

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal,
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;

    throw new Error(
      timeout.aborted
        ? "Backend phản hồi quá thời gian. Thử lại."
        : "Không kết nối được Backend. Kiểm tra mạng, API URL và CORS.",
    );
  }

  const raw = await response.text();

  let data: unknown;

  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = (
      data as {
        message?: unknown;
      } | null
    )?.message;

    throw new ApiError(
      response.status,
      Array.isArray(message)
        ? message.join(" · ")
        : typeof message === "string"
          ? message
          : `Backend trả về HTTP ${response.status}`,
    );
  }

  if (data === null && response.status !== 204)
    throw new Error("Backend không trả về JSON hợp lệ.");
  return data as T;
}

export const login = (email: string, password: string) =>
  request<LoginResponse>("/auth/login", undefined, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const me = (token: string, signal?: AbortSignal) =>
  request<User>("/auth/me", token, { signal });

export const idPath = encodeURIComponent;

export function query(
  params: Record<string, string | number | boolean | undefined>,
) {
  const q = new URLSearchParams();

  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== "") q.set(k, String(v));

  return q.toString() ? `?${q}` : "";
}

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "Có lỗi xảy ra.";

export const refreshSession = (refresh_token: string) =>
  request<LoginResponse>("/auth/refresh", undefined, {
    method: "POST",
    body: JSON.stringify({ refresh_token }),
  });

export const revokeSession = (refresh_token: string) =>
  request<{ success: boolean }>("/auth/logout", undefined, {
    method: "POST",
    body: JSON.stringify({ refresh_token }),
  });
