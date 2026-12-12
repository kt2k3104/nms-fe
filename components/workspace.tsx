"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { useResource } from "@/lib/use-resource";
import { API_URL } from "@/lib/api";
import { RealtimeProvider, useRealtime } from "@/lib/realtime";
import type { Health, Site } from "@/lib/types";
import { Brand, Button, Icon, Loading, type IconName } from "./ui";

const nav: {
  path: string;
  label: string;
  icon: IconName;
}[] = [
  { path: "/dashboard", label: "Tổng quan", icon: "dashboard" },
  { path: "/devices", label: "Thiết bị mạng", icon: "devices" },
  { path: "/collectors", label: "Collectors", icon: "collectors" },
  { path: "/analytics", label: "Phân tích", icon: "analytics" },
  { path: "/alerts", label: "Cảnh báo", icon: "alerts" },
  { path: "/settings", label: "Cấu hình", icon: "settings" },
  { path: "/sites", label: "Chi nhánh", icon: "devices" },
  { path: "/users", label: "Người dùng", icon: "settings" },
  { path: "/audit-logs", label: "Nhật ký kiểm toán", icon: "analytics" },
  { path: "/profile", label: "Tài khoản", icon: "settings" },
];

export function Workspace({ children }: { children: ReactNode }) {
  const { session, ready, signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !session) router.replace("/login");
  }, [ready, session, router]);

  if (!ready || !session)
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50">
        <Loading />
      </main>
    );

  return (
    <RealtimeProvider key={session.user.id}>
      <Shell
        onSignOut={signOut}
        name={session.user.full_name}
        role={session.user.role}
      >
        {children}
      </Shell>
    </RealtimeProvider>
  );
}

function Shell({
  children,
  onSignOut,
  name,
  role,
}: {
  children: ReactNode;
  onSignOut: () => void;
  name: string;
  role: string;
}) {
  const pathname = usePathname();
  const { connected: live, site, setSite } = useRealtime();
  const sites = useResource<Site[]>("/sites", 30000);
  const [mobile, setMobile] = useState(false);
  const health = useResource<Health>("/health", 30000, false);
  const current = nav.find(
    (n) => pathname === n.path || pathname.startsWith(n.path + "/"),
  );
  const local = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(API_URL);
  const connected = health.data?.status === "ok" && !health.error;

  const side = (
    <>
      <div className="px-6 pb-9 pt-7">
        <Brand />
      </div>
      <div className="px-4">
        <p className="px-3 pb-3 text-[10px] font-semibold tracking-[0.17em] text-slate-500">
          GIÁM SÁT HẠ TẦNG
        </p>
        <nav aria-label="Điều hướng chính" className="space-y-1.5">
          {nav
            .filter(
              (n) =>
                role === "admin" || !["/users", "/audit-logs"].includes(n.path),
            )
            .map((n, i) => {
              const selected = current?.path === n.path;
              return (
                <div key={n.path}>
                  {i === 5 && (
                    <p className="px-3 pb-3 pt-7 text-[10px] font-semibold tracking-[0.17em] text-slate-500">
                      HỆ THỐNG
                    </p>
                  )}
                  <Link
                    aria-current={selected ? "page" : undefined}
                    onClick={() => setMobile(false)}
                    href={n.path}
                    className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${selected ? "bg-indigo-500/20 text-indigo-200 ring-1 ring-inset ring-indigo-400/20" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}
                  >
                    <Icon name={n.icon} className="size-5 shrink-0" />
                    <span className="flex-1">{n.label}</span>
                    {selected && (
                      <span className="size-1.5 rounded-full bg-indigo-300" />
                    )}
                  </Link>
                </div>
              );
            })}
        </nav>
      </div>
      <div className="mt-auto px-4 pb-5 pt-10">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <span
              className={`size-2 rounded-full ${connected ? "bg-emerald-400" : "bg-slate-500"}`}
            />{" "}
            {connected
              ? "Backend kết nối"
              : health.loading
                ? "Đang kiểm tra"
                : "Backend chưa kết nối"}
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            {local ? "Development" : "Cloud"} · API v1{" "}
            {health.data?.version ? `· v${health.data.version}` : ""}
          </p>
        </div>
        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-500/20 text-sm font-bold text-indigo-200">
              {name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {name}
              </p>
              <p className="text-[11px] text-slate-400">
                {role === "admin"
                  ? "Quản trị viên"
                  : role === "operator"
                    ? "Nhân viên vận hành"
                    : "Người quan sát"}
              </p>
            </div>
            <button
              aria-label="Đăng xuất"
              onClick={onSignOut}
              className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <Icon name="logout" className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-y-auto bg-[#111c33] lg:flex">
        {side}
      </aside>
      {mobile && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Đóng menu"
            className="absolute inset-0 bg-slate-950/50"
            onClick={() => setMobile(false)}
          />
          <aside className="relative flex h-full w-64 flex-col overflow-auto bg-[#111c33]">
            {side}
          </aside>
        </div>
      )}
      <div className="min-w-0 lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              aria-label="Mở menu"
              variant="ghost"
              className="lg:hidden"
              onClick={() => setMobile(true)}
              icon="menu"
            />
            <span className="hidden text-sm text-slate-400 sm:inline">
              Workspace
            </span>
            <Icon
              name="chevron"
              className="hidden size-3 text-slate-400 sm:inline"
            />
            <span className="truncate text-sm font-semibold text-slate-800">
              {current?.label ?? "NMS"}
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="hidden items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-600 sm:flex">
              <span className="size-1.5 rounded-full bg-indigo-500" />
              {local ? "LOCAL" : "CLOUD"}
            </span>
            <span
              className="text-xs text-slate-500"
              title="Socket.IO và REST fallback"
            >
              {live ? "Realtime" : "REST polling"}
            </span>
            <select
              aria-label="Phạm vi Site"
              className="max-w-36 rounded border border-slate-200 p-2 text-xs"
              value={site}
              onChange={(e) => setSite(e.target.value)}
            >
              <option value="">Mọi Site</option>
              {sites.data
                ?.filter((s) => !s.archived_at)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </select>
            <Link
              href="/alerts"
              aria-label="Cảnh báo"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <Icon name="alerts" />
            </Link>
            <div className="h-7 w-px bg-slate-200" />
            <button
              title="Đăng xuất"
              aria-label="Đăng xuất"
              onClick={onSignOut}
              className="grid size-8 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700"
            >
              {name.charAt(0).toUpperCase()}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-7 sm:py-8 xl:px-9">
          {children}
          <footer className="mt-10 flex flex-wrap justify-between gap-2 border-t border-slate-200 py-4 text-[11px] text-slate-400">
            <span>NMS · Enterprise Network Monitoring</span>
            <span>Frontend v0.2.1 · Dữ liệu từ Backend</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
