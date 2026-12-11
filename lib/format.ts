import type { MetricKey, Status, Device } from "./types";

export const statusLabels: Record<Status, string> = {
  ONLINE: "Online",
  DEGRADED: "Suy giảm",
  UNREACHABLE: "Mất kết nối",
  UNKNOWN: "Chưa rõ",
  DISABLED: "Tạm dừng",
  OFFLINE: "Offline",
};

export const metrics: {
  key: MetricKey;
  label: string;
  unit: string;
  color: string;
}[] = [
  { key: "cpu_pct", label: "CPU", unit: "%", color: "#4f46e5" },
  { key: "memory_pct", label: "Bộ nhớ RAM", unit: "%", color: "#0891b2" },
  { key: "latency_ms", label: "Độ trễ RTT", unit: "ms", color: "#d97706" },
  { key: "packet_loss", label: "Mất gói", unit: "%", color: "#e11d48" },
  {
    key: "sum_interface_in_bps",
    label: "Lưu lượng Rx",
    unit: "bps",
    color: "#059669",
  },
  {
    key: "sum_interface_out_bps",
    label: "Lưu lượng Tx",
    unit: "bps",
    color: "#7c3aed",
  },
];

export const fmt = (v: number | null | undefined, unit = "", digits = 1) =>
  typeof v === "number" && Number.isFinite(v)
    ? `${v.toLocaleString("vi-VN", { maximumFractionDigits: digits })}${unit ? (unit === "%" ? "%" : ` ${unit}`) : ""}`
    : "—";

export function bps(v?: number | null) {
  if (v == null || !Number.isFinite(v)) return "—";
  if (v >= 1e9) return fmt(v / 1e9, "Gbps", 2);
  if (v >= 1e6) return fmt(v / 1e6, "Mbps", 2);
  if (v >= 1e3) return fmt(v / 1e3, "kbps", 2);
  return fmt(v, "bps", 0);
}

export const date = (v?: string | null) =>
  v && Number.isFinite(Date.parse(v))
    ? new Date(v).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour12: false,
      })
    : "—";

export const clock = (v: number) =>
  new Date(v).toLocaleTimeString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

export function uptime(v?: number | null) {
  if (v == null || !Number.isFinite(v)) return "—";
  const n = Math.floor(v);
  return `${Math.floor(n / 86400)}d ${Math.floor((n % 86400) / 3600)}h ${Math.floor((n % 3600) / 60)}m`;
}

export const profileLabel = (p: string) =>
  (
    ({
      auto: "Tự nhận diện",
      "generic-snmp": "Generic SNMP",
      "cisco-ios": "Cisco IOS",
      linux: "Linux",
    }) as Record<string, string>
  )[p] ?? p;

export const sourceLabel = (s: string) =>
  (
    ({
      simulator: "Mô phỏng",
      virtual: "Thiết bị ảo",
      real: "Thiết bị thật",
    }) as Record<string, string>
  )[s] ?? s;

export const alertLabel = (s: string) =>
  (
    ({
      HIGH_CPU: "CPU vượt ngưỡng",
      HIGH_MEMORY: "RAM vượt ngưỡng",
      HIGH_LATENCY: "Độ trễ cao",
      PACKET_LOSS: "Mất gói cao",
      DEVICE_UNREACHABLE: "Thiết bị mất kết nối",
      SNMP_UNAVAILABLE: "SNMP không phản hồi",
      ICMP_UNAVAILABLE: "ICMP không phản hồi",
      STALE_DATA: "Dữ liệu quá hạn",
    }) as Record<string, string>
  )[s] ??
  (s.startsWith("INTERFACE_DOWN:")
    ? `Interface ${s.split(":")[1]} mất kết nối`
    : s);

export const reasonLabel = (s: string | null) =>
  (
    ({
      recovered: "Khôi phục",
      configuration_changed: "Đổi cấu hình",
      device_disabled: "Tạm dừng thiết bị",
      device_archived: "Archive thiết bị",
      rule_disabled: "Tắt quy tắc",
      interface_disabled: "Tắt interface",
    }) as Record<string, string>
  )[s ?? ""] ??
  s ??
  "—";

export const current = (d: Device) =>
  d.status === "UNKNOWN" || d.status === "DISABLED"
    ? null
    : (d.latest?.data ?? null);

export function traffic(values: (number | null | undefined)[]) {
  const good = values.filter(
    (v): v is number => typeof v === "number" && Number.isFinite(v),
  );
  return good.length ? good.reduce((a, b) => a + b, 0) : null;
}
