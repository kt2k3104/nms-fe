"use client";
import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
} from "react";
import type { Status } from "@/lib/types";
import { statusLabels } from "@/lib/format";

const paths = {
  logo: "M2 12h5l3-8 5 16 3-8h4",
  dashboard: "M3 3h7v7H3z M14 3h7v5h-7z M3 14h7v7H3z M14 12h7v9h-7z",
  devices: "M3 6h18v12H3z M7 10h.01 M10 10h.01 M7 14h10",
  collectors:
    "M3 3h18v7H3z M3 14h18v7H3z M7 6.5h.01 M7 17.5h.01 M12 6.5h5 M12 17.5h5",
  analytics: "M3 3v18h18 M7 14l4-5 4 3 6-8",
  alerts: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2",
  menu: "M4 6h16 M4 12h16 M4 18h16",
  close: "M6 6l12 12 M18 6 6 18",
  logout: "M10 17l5-5-5-5 M15 12H3 M12 3h8v18h-8",
  refresh:
    "M20 7v5h-5 M4 17v-5h5 M5 8a8 8 0 0 1 13-3l2 2 M4 17l2 2a8 8 0 0 0 13-3",
  plus: "M12 5v14 M5 12h14",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 1 0 0-14 M16 16l5 5",
  chevron: "M9 18l6-6-6-6",
  left: "M15 18l-6-6 6-6",
  edit: "M4 20h4L20 8l-4-4L4 16z M13 7l4 4",
  archive: "M3 4h18v4H3z M5 8v12h14V8 M10 12h4",
  key: "M9 14a5 5 0 1 1 5-5l7 7v4h-4v-3h-3l-3-3",
  check: "M5 12l4 4L19 6",
  warning: "M12 3 2 21h20L12 3z M12 9v5 M12 17h.01",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 7v5l3 2",
  cpu: "M6 6h12v12H6z M9 9h6v6H9z M9 2v4 M15 2v4 M9 18v4 M15 18v4 M2 9h4 M2 15h4 M18 9h4 M18 15h4",
  memory:
    "M3 6h18v12H3z M6 10h3v4H6z M11 10h3v4h-3z M16 10h3v4h-3z M6 18v3 M10 18v3 M14 18v3 M18 18v3",
  shield: "M12 2l9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z M8 12l3 3 5-6",
  globe:
    "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M3 12h18 M12 3c-5 5-5 13 0 18 M12 3c5 5 5 13 0 18",
  copy: "M8 8h12v12H8z M16 8V4H4v12h4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6",
  pause: "M8 5v14 M16 5v14",
  play: "M8 5l12 7-12 7z",
  download: "M12 3v12 M7 10l5 5 5-5 M4 17v4h16v-4",
  network: "M9 3h6v6H9z M3 15h6v6H3z M15 15h6v6h-6z M12 9v3 M6 15v-3h12v3",
  arrow: "M4 12h16 M14 6l6 6-6 6",
  help: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M9 9a3 3 0 1 1 4 3l-1 1v1 M12 17h.01",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8 M4 21v-2a8 8 0 0 1 16 0v2",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 11v6 M12 7h.01",
} as const;

export type IconName = keyof typeof paths;

export function Icon({
  name,
  className = "size-5",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-950/30">
        <Icon name="logo" className="size-6" />
      </span>
      <div>
        <div className="text-lg font-bold tracking-tight text-white">
          NMS<span className="text-indigo-300">.</span>
        </div>
        <div className="text-[10px] font-medium tracking-[0.17em] text-slate-400">
          NETWORK MONITORING
        </div>
      </div>
    </div>
  );
}

export const inputClass =
  "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100 disabled:text-slate-400";

export function Button({
  variant = "primary",
  icon,
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  icon?: IconName;
}) {
  const styles = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm",
    secondary:
      "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
    ghost: "text-slate-600 hover:bg-slate-100",
  };
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-45 ${styles[variant]} ${className}`}
    >
      {icon && <Icon name={icon} className="size-4" />}
      {children}
    </button>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input {...props} className={`${inputClass} ${props.className ?? ""}`} />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`${inputClass} ${props.className ?? ""}`} />
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      {children}
      {hint && (
        <span className="text-xs leading-relaxed text-slate-500">{hint}</span>
      )}
    </label>
  );
}

export function StatusPill({ status }: { status: Status | string }) {
  const colors: Record<string, string> = {
    ONLINE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    DEGRADED: "bg-amber-50 text-amber-700 ring-amber-200",
    UNREACHABLE: "bg-rose-50 text-rose-700 ring-rose-200",
    OFFLINE: "bg-rose-50 text-rose-700 ring-rose-200",
    UNKNOWN: "bg-slate-100 text-slate-600 ring-slate-200",
    DISABLED: "bg-slate-100 text-slate-600 ring-slate-200",
    OPEN: "bg-rose-50 text-rose-700 ring-rose-200",
    ACKNOWLEDGED: "bg-amber-50 text-amber-700 ring-amber-200",
    RESOLVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${colors[status] ?? colors.UNKNOWN}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {statusLabels[status as Status] ??
        (
          {
            OPEN: "Đang mở",
            ACKNOWLEDGED: "Đã xác nhận",
            RESOLVED: "Đã đóng",
          } as Record<string, string>
        )[status] ??
        status}
    </span>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-slate-200/90 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.025)] ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHead({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
      <div>
        <h2 className="text-base font-bold tracking-tight text-slate-900">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function PageHead({
  title,
  description,
  action,
  eyebrow = "WORKSPACE",
}: {
  title: string;
  description: string;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 text-[10px] font-bold tracking-[0.19em] text-indigo-600">
          {eyebrow}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-500">
          {description}
        </p>
      </div>
      {action && (
        <div className="flex flex-wrap items-center gap-2">{action}</div>
      )}
    </div>
  );
}

export function Stat({
  label,
  value,
  detail,
  icon,
  tone = "indigo",
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  icon: IconName;
  tone?: "indigo" | "green" | "red" | "amber" | "slate" | "cyan";
}) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-600",
    green: "bg-emerald-50 text-emerald-600",
    red: "bg-rose-50 text-rose-600",
    amber: "bg-amber-50 text-amber-600",
    slate: "bg-slate-100 text-slate-600",
    cyan: "bg-cyan-50 text-cyan-700",
  };
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500 sm:text-sm">
          {label}
        </span>
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-xl ${colors[tone]}`}
        >
          <Icon name={icon} />
        </span>
      </div>
      <div className="mt-3 break-words text-2xl font-bold tracking-tight text-slate-950 tabular-nums sm:text-3xl">
        {value}
      </div>
      {detail && (
        <p className="mt-2 text-xs leading-relaxed text-slate-500">{detail}</p>
      )}
    </Card>
  );
}

export function Empty({
  title = "Chưa có dữ liệu",
  description = "Dữ liệu sẽ hiển thị tại đây khi có kết quả.",
  icon = "network",
  action,
}: {
  title?: string;
  description?: string;
  icon?: IconName;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-2 px-5 py-10 text-center">
      <span className="mb-1 grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <Icon name={icon} className="size-6" />
      </span>
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="max-w-sm text-xs leading-relaxed text-slate-500">
        {description}
      </p>
      {action}
    </div>
  );
}

export function Loading() {
  return (
    <div
      role="status"
      className="flex min-h-36 items-center justify-center gap-3 text-sm text-slate-500"
    >
      <span className="size-5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
      Đang tải dữ liệu…
    </div>
  );
}

export function ErrorBox({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="my-3 flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
    >
      <Icon name="warning" className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 break-words">{message}</span>
      {retry && (
        <Button variant="secondary" onClick={retry}>
          Thử lại
        </Button>
      )}
    </div>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs leading-relaxed text-indigo-900">
      <Icon name="info" className="mt-0.5 size-4 shrink-0" />
      {children}
    </div>
  );
}

export function Meter({
  value,
  color = "bg-indigo-500",
}: {
  value?: number | null;
  color?: string;
}) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full rounded-full transition-[width] ${color}`}
        style={{
          width: `${value == null ? 0 : Math.max(0, Math.min(100, value))}%`,
        }}
      />
    </div>
  );
}

export function Table({
  headers,
  children,
}: {
  headers: string[];
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-slate-100 bg-slate-50/80">
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                scope="col"
                className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold tracking-wide text-slate-500 first:pl-6 last:pr-6"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <td
      className={`px-4 py-3.5 align-middle first:pl-6 last:pr-6 ${className}`}
    >
      {children}
    </td>
  );
}

export function Dialog({
  title,
  description,
  children,
  onClose,
  busy = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/55 backdrop:backdrop-blur-sm"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white px-6 py-5">
        <div>
          <h2 id={id} className="text-lg font-bold">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={busy}
          aria-label="Đóng"
          onClick={onClose}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center gap-3 text-sm text-slate-700">
      <input
        type="checkbox"
        className="size-4 accent-indigo-600"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}
