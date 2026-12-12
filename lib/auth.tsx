"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ApiError,
  login,
  me,
  request,
  refreshSession,
  revokeSession,
} from "./api";
import {
  fromResponse,
  parseSession,
  RefreshFlight,
  type Session,
} from "./session";

const STORAGE = "nms.session.v2";

type Auth = {
  session: Session | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  updateUser: (user: Session["user"]) => void;
  api: <T>(path: string, options?: RequestInit) => Promise<T>;
};

const Context = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  const current = useRef<Session | null>(null);
  const generation = useRef(0);
  const flight = useRef(new RefreshFlight());
  const commit = useCallback((next: Session | null) => {
    current.current = next;

    try {
      if (next) sessionStorage.setItem(STORAGE, JSON.stringify(next));
      else sessionStorage.removeItem(STORAGE);
      sessionStorage.removeItem("nms.access.v1");
    } catch {
      /* session remains available in memory */
    }
    setSession(next);
  }, []);

  const renew = useCallback(
    (before: Session, epoch: number): Promise<Session> => {
      if (generation.current !== epoch || !current.current)
        return Promise.reject(new ApiError(401, "Phiên đã kết thúc."));

      if (current.current.token !== before.token)
        return Promise.resolve(current.current);

      return flight.current.run(epoch, async () => {
        try {
          const next = fromResponse(await refreshSession(before.refreshToken));

          if (generation.current !== epoch || !current.current)
            throw new ApiError(401, "Phiên đã kết thúc.");

          commit(next);
          return next;
        } catch (error) {
          if (
            error instanceof ApiError &&
            error.status === 401 &&
            generation.current === epoch
          ) {
            generation.current++;
            commit(null);
          }
          throw error;
        }
      });
    },
    [commit],
  );

  const signOut = useCallback(() => {
    const old = current.current;

    generation.current++;

    commit(null);

    if (old)
      void revokeSession(old.refreshToken).catch((error) => {
        if (!(error instanceof ApiError && error.status === 401))
          window.alert(
            "Đã đăng xuất trên trình duyệt, nhưng chưa xác nhận thu hồi phiên trên máy chủ.",
          );
      });
  }, [commit]);

  useEffect(() => {
    let cancelled = false;

    async function restore() {
      await Promise.resolve(); // React Strict Mode cleanup can cancel before any network request.

      if (cancelled) return;

      const epoch = ++generation.current;

      try {
        const stored = parseSession(sessionStorage.getItem(STORAGE));
        if (!stored) {
          commit(null);
          return;
        }
        current.current = stored;

        let next: Session;

        try {
          next = { ...stored, user: await me(stored.token) };
        } catch (error) {
          if (!(error instanceof ApiError && error.status === 401)) throw error;
          next = await renew(stored, epoch);
        }

        if (!cancelled && generation.current === epoch) commit(next);
      } catch {
        if (!cancelled && generation.current === epoch) commit(null);
      } finally {
        if (!cancelled) setReady(true);
      }
    }

    void restore();

    return () => {
      cancelled = true;
    };
  }, [commit, renew]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const epoch = ++generation.current;

      const next = fromResponse(await login(email, password));

      if (generation.current === epoch) commit(next);
      else void revokeSession(next.refreshToken).catch(() => undefined);
    },
    [commit],
  );

  const api = useCallback(
    async <T,>(path: string, options?: RequestInit): Promise<T> => {
      const before = current.current;

      const epoch = generation.current;

      if (!before) throw new ApiError(401, "Bạn cần đăng nhập.");

      try {
        return await request<T>(path, before.token, options);
      } catch (error) {
        if (
          !(error instanceof ApiError && error.status === 401) ||
          options?.signal?.aborted
        )
          throw error;
        const next = await renew(before, epoch);
        if (generation.current !== epoch || options?.signal?.aborted)
          throw error;
        return request<T>(path, next.token, options);
      }
    },
    [renew],
  );

  const updateUser = useCallback(
    (user: Session["user"]) => {
      if (current.current?.user.id === user.id)
        commit({ ...current.current, user });
    },
    [commit],
  );

  const value = useMemo(
    () => ({ session, ready, signIn, signOut, api, updateUser }),

    [session, ready, signIn, signOut, api, updateUser],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAuth() {
  const context = useContext(Context);

  if (!context) throw new Error("Missing AuthProvider");

  return context;
}
