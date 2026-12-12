"use client";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./auth";
import { ApiError, messageOf, request } from "./api";
import { useRealtime } from "./realtime";
import { affected, sitePath } from "./realtime-policy";
type State<T> = {
  key: string;
  data?: T;
  error?: string;
  updated?: number;
  loading: boolean;
};

export function useResource<T>(
  input: string | null,
  interval = 0,
  authenticated = true,
) {
  const { api, session } = useAuth();
  const { subscribe, site, connected } = useRealtime();
  const path = sitePath(input, authenticated ? site : "");
  const key = path ?? "";
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<State<T>>({ key: "", loading: true });

  useEffect(() => {
    if (!path || (authenticated && !session)) return;

    let active = true,
      running = false,
      pending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const abort = new AbortController();

    const period = interval
      ? Math.max(interval, connected ? 30000 : interval)
      : 0;

    function schedule(ms: number) {
      if (timer) clearTimeout(timer);
      if (active) timer = setTimeout(() => void load(), ms);
    }

    async function load() {
      if (!active || !path) return;

      if (running) {
        pending = true;
        return;
      }

      if (document.hidden && interval) {
        schedule(period);
        return;
      }
      running = true;
      pending = false;

      try {
        const value = authenticated
          ? await api<T>(path, { signal: abort.signal })
          : await request<T>(path, undefined, { signal: abort.signal });

        if (active)
          setState({ key, data: value, loading: false, updated: Date.now() });
      } catch (e) {
        if (active)
          setState((old) => ({
            ...((e instanceof ApiError && [401, 403, 404].includes(e.status)) ||
            old.key !== key
              ? { key }
              : old),
            loading: false,
            error: messageOf(e),
          }));
      } finally {
        running = false;

        if (active) {
          if (pending) schedule(250);
          else if (period) schedule(period);
        }
      }
    }

    const unsubscribe = authenticated
      ? subscribe((changes) => {
          if (changes === null || affected(path, changes, site)) {
            if (running) pending = true;
            else schedule(250);
          }
        })
      : () => {};

    const visible = () => {
      if (!document.hidden && interval) schedule(0);
    };

    document.addEventListener("visibilitychange", visible);

    void load();

    return () => {
      active = false;
      abort.abort();
      unsubscribe();
      document.removeEventListener("visibilitychange", visible);
      if (timer) clearTimeout(timer);
    };
  }, [
    path,
    key,
    interval,
    api,
    session,
    revision,
    authenticated,
    subscribe,
    site,
    connected,
  ]);

  const refresh = useCallback(() => setRevision((n) => n + 1), []);

  return {
    ...(state.key === key ? state : ({ key, loading: !!path } as State<T>)),
    refresh,
  };
}
