"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError, login, me, request } from "./api";
import type { User } from "./types";

const STORAGE = "nms.access.v1";

type Session = {
  token: string;
  user: User;
};

type Auth = {
  session: Session | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  api: <T>(path: string, options?: RequestInit) => Promise<T>;
};

const Context = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  const signOut = useCallback(() => {
    try {
      sessionStorage.removeItem(STORAGE);
    } catch {}
    setSession(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function restore() {
      await Promise.resolve();

      if (controller.signal.aborted) return;

      try {
        const token = sessionStorage.getItem(STORAGE);

        if (token) {
          const user = await me(token, controller.signal);
          if (!controller.signal.aborted) setSession({ token, user });
        }
      } catch {
        if (!controller.signal.aborted) {
          try {
            sessionStorage.removeItem(STORAGE);
          } catch {}
        }
      } finally {
        if (!controller.signal.aborted) setReady(true);
      }
    }

    void restore();

    return () => controller.abort();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await login(email, password);

    const token = result.data.access_token;

    try {
      sessionStorage.setItem(STORAGE, token);
    } catch {}

    setSession({ token, user: result.data.user });
  }, []);

  const api = useCallback(
    async <T,>(path: string, options?: RequestInit): Promise<T> => {
      if (!session) throw new ApiError(401, "Bạn cần đăng nhập.");

      try {
        return await request<T>(path, session.token, options);
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) signOut();
        throw e;
      }
    },

    [session, signOut],
  );

  const value = useMemo(
    () => ({ session, ready, signIn, signOut, api }),

    [session, ready, signIn, signOut, api],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAuth() {
  const context = useContext(Context);

  if (!context) throw new Error("Missing AuthProvider");

  return context;
}
