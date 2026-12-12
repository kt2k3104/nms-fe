"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import { io } from "socket.io-client";
import { useAuth } from "./auth";
import { API_URL } from "./api";
import type { Change } from "./realtime-policy";

type Listener = (changes: Change[] | null) => void;

type Realtime = {
  connected: boolean;
  subscribe: (fn: Listener) => () => void;
  site: string;
  setSite: (site: string) => void;
};

const Context = createContext<Realtime | null>(null);

const noop = () => () => {};

export function useRealtime(): Realtime {
  return (
    useContext(Context) ?? {
      connected: false,
      subscribe: noop,
      site: "",
      setSite: () => {},
    }
  );
}

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { session, api } = useAuth();

  const token = session?.token;
  const [connectedToken, setConnectedToken] = useState<string | null>(null);
  const connected = !!token && connectedToken === token;
  const [site, setSite] = useState("");

  const listeners = useRef(new Set<Listener>());

  const subscribe = useCallback((fn: Listener) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  useEffect(() => {
    if (!token || !API_URL) return;
    let active = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const socket = io(new URL(API_URL).origin, {
      path: "/socket.io",
      transports: ["websocket"],
      auth: { token },
      autoConnect: false,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 8000,
    });

    function broadcast(changes: Change[] | null) {
      if (active) for (const fn of listeners.current) fn(changes);
    }

    function recover() {
      if (!active || retry) return;
      retry = setTimeout(async () => {
        retry = undefined;
        if (!active) return;
        try {
          await api("/auth/me");
          if (active && !socket.connected) socket.connect();
        } catch {
          if (active) recover();
        }
      }, 5000);
    }

    socket.on("connect", () => {
      if (!active) return;
      setConnectedToken(token);
      broadcast(null);
    });

    socket.on("disconnect", (reason) => {
      if (!active) return;
      setConnectedToken(null);
      if (reason === "io server disconnect") recover();
    });

    socket.on("connect_error", () => {
      if (active) {
        setConnectedToken(null);
        if (!socket.active) recover();
      }
    });

    socket.on("auth.session.revoked", () => {
      if (active) {
        setConnectedToken(null);
        recover();
      }
    });

    socket.on("nms.changed", (payload: unknown) => {
      const p = payload as { changes?: Change[] };
      if (Array.isArray(p?.changes))
        broadcast(
          p.changes.filter(
            (c) =>
              typeof c?.kind === "string" && typeof c?.site_id === "string",
          ),
        );
    });

    socket.connect();
    return () => {
      active = false;
      if (retry) clearTimeout(retry);
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [token, api]);

  const value = useMemo(
    () => ({ connected, subscribe, site, setSite }),
    [connected, subscribe, site],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
