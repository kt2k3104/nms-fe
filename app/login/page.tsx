"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { API_URL, messageOf } from "@/lib/api";
import {
  Brand,
  Button,
  ErrorBox,
  Field,
  Icon,
  Input,
  Loading,
} from "@/components/ui";

export default function LoginPage() {
  const { ready, session, signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && session) router.replace("/dashboard");
  }, [ready, session, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      await signIn(email.trim(), password);
      router.replace("/dashboard");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  if (!ready || session)
    return (
      <main className="grid min-h-screen place-items-center">
        <Loading />
      </main>
    );

  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden min-h-full flex-col overflow-hidden bg-[#111c33] p-12 text-white lg:flex xl:p-16">
        <div className="pointer-events-none absolute -right-32 -top-24 size-[520px] rounded-full bg-indigo-500/20 blur-[110px]" />
        <div className="relative">
          <Brand />
        </div>
        <div className="relative my-auto max-w-xl py-16">
          <p className="mb-5 text-xs font-semibold tracking-[0.23em] text-indigo-300">
            ENTERPRISE NETWORK INTELLIGENCE
          </p>
          <h1 className="text-5xl font-bold leading-[1.12] tracking-tight xl:text-6xl">
            Quan sát toàn mạng.
            <br />
            <span className="text-indigo-300">Chủ động trước sự cố.</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-slate-300">
            Một không gian quản trị tập trung để giám sát, phân tích và cảnh báo
            hạ tầng mạng từ xa.
          </p>
          <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-5">
            <svg
              viewBox="0 0 420 155"
              className="w-full"
              role="img"
              aria-label="Sơ đồ kiến trúc Collector, Cloud và thiết bị"
            >
              <g stroke="#64748b" strokeDasharray="5 5" fill="none">
                <path d="M84 43H210V77 M84 117H210V77 M210 77H336" />
              </g>
              {[
                { x: 22, y: 20, t: "Router" },
                { x: 22, y: 94, t: "Server" },
                { x: 163, y: 54, t: "Collector" },
                { x: 289, y: 54, t: "Cloud API" },
              ].map((n) => (
                <g key={n.t}>
                  <rect
                    x={n.x}
                    y={n.y}
                    width="94"
                    height="46"
                    rx="10"
                    fill="#253550"
                    stroke="#536789"
                  />
                  <circle cx={n.x + 14} cy={n.y + 23} r="4" fill="#818cf8" />
                  <text x={n.x + 24} y={n.y + 27} fontSize="11" fill="#e2e8f0">
                    {n.t}
                  </text>
                </g>
              ))}
            </svg>
            <div className="flex justify-between text-[11px] font-medium tracking-wide text-slate-400">
              <span>ICMP / SNMP</span>
              <span>HTTPS / REST API</span>
            </div>
          </div>
        </div>
        <p className="relative text-xs text-slate-400">
          Nghiên cứu & xây dựng hệ thống giám sát hạ tầng mạng · PTIT
        </p>
      </section>
      <section className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-[410px]">
          <div className="mb-9 inline-block rounded-xl bg-[#111c33] p-3 lg:hidden">
            <Brand />
          </div>
          <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
            <Icon name="shield" className="size-4" /> Khu vực quản trị
          </span>
          <h2 className="text-3xl font-bold tracking-tight text-slate-950">
            Chào mừng trở lại
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            Đăng nhập bằng tài khoản đã được cấu hình trên Backend để truy cập
            hệ thống.
          </p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <Field label="Địa chỉ email">
              <Input
                autoComplete="username"
                type="email"
                required
                maxLength={100}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                disabled={busy}
              />
            </Field>
            <Field label="Mật khẩu">
              <div className="relative">
                <Input
                  className="pr-12"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  disabled={busy}
                />
                <button
                  type="button"
                  aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  onClick={() => setShow(!show)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <Icon name="eye" className="size-5" />
                </button>
              </div>
            </Field>
            {error && <ErrorBox message={error} />}
            <Button
              type="submit"
              disabled={busy || !API_URL}
              className="w-full !py-3.5"
            >
              {busy ? "Đang đăng nhập…" : "Đăng nhập"}
              <Icon name="arrow" className="size-4" />
            </Button>
            {!API_URL && (
              <ErrorBox message="Cần cấu hình NEXT_PUBLIC_API_URL trước khi đăng nhập." />
            )}
          </form>
          <div className="mt-8 border-t border-slate-100 pt-5">
            <p className="text-xs font-semibold text-slate-500">
              Môi trường kết nối
            </p>
            <p className="mt-2 break-all font-mono text-[11px] text-slate-500">
              {API_URL || "Chưa cấu hình"}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
