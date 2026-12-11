"use client";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./auth";
import { messageOf, request } from "./api";

type State<T> = {
  key: string;
  data?: T;
  error?: string;
  updated?: number;
  loading: boolean;
};

export function useResource<T>(
  path: string | null,
  interval = 0,
  authenticated = true,
) {
  const { api, session } = useAuth();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<State<T>>({ key: "", loading: true });

  const key = path ?? "";

  useEffect(() => {
    if (!path || (authenticated && !session)) return;

    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const abort = new AbortController();

    async function load() {
      if (!active || !path) return;

      if (document.hidden && interval) {
        timer = setTimeout(load, interval);
        return;
      }

      try {
        const value = authenticated
          ? await api<T>(path, { signal: abort.signal })
          : await request<T>(path, undefined, { signal: abort.signal });

        if (active)
          setState({ key, data: value, loading: false, updated: Date.now() });
      } catch (e) {
        if (active)
          setState((old) => ({
            ...(old.key === key ? old : { key }),
            loading: false,
            error: messageOf(e),
          }));
      } finally {
        if (active && interval) timer = setTimeout(load, interval);
      }
    }

    void load();

    return () => {
      active = false;

      abort.abort();

      if (timer) clearTimeout(timer);
    };
  }, [path, key, interval, api, session, revision, authenticated]);

  const refresh = useCallback(() => setRevision((n) => n + 1), []);

  return {
    ...(state.key === key ? state : ({ key, loading: !!path } as State<T>)),
    refresh,
  };
}
