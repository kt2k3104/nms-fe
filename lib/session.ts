import type { LoginResponse, User } from "./types";

export type Session = { token: string; refreshToken: string; user: User };

export function fromResponse(result: LoginResponse): Session {
  const { access_token, refresh_token, user } = result.data;

  if (!access_token || !refresh_token || !user)
    throw new Error("Backend chưa hỗ trợ phiên đăng nhập mới.");

  return { token: access_token, refreshToken: refresh_token, user };
}

export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;

  try {
    const data = JSON.parse(raw) as Session;
    return typeof data?.token === "string" &&
      !!data.token &&
      typeof data.refreshToken === "string" &&
      !!data.refreshToken &&
      typeof data.user?.id === "number"
      ? data
      : null;
  } catch {
    return null;
  }
}

// Single-flight per login generation: concurrent 401 responses must not replay a refresh token.
export class RefreshFlight {
  private active?: { generation: number; promise: Promise<Session> };

  run(generation: number, refresh: () => Promise<Session>): Promise<Session> {
    if (this.active?.generation === generation) return this.active.promise;
    const promise = Promise.resolve().then(refresh);

    const entry = { generation, promise };

    this.active = entry;

    const clear = () => {
      if (this.active === entry) this.active = undefined;
    };

    void promise.then(clear, clear);

    return promise;
  }
}
