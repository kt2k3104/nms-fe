"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useResource } from "@/lib/use-resource";
import { idPath } from "@/lib/api";
import {
  alertLabel,
  bps,
  current,
  date,
  fmt,
  profileLabel,
  sourceLabel,
  traffic,
  uptime,
} from "@/lib/format";
import type { AlertPage, Device, Sample } from "@/lib/types";
import {
  Button,
  Card,
  CardHead,
  Empty,
  ErrorBox,
  Icon,
  Loading,
  Note,
  PageHead,
  Select,
  Stat,
  StatusPill,
  Table,
  Td,
} from "@/components/ui";
import { LineChart } from "@/components/charts";

const linkClass =
  "inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:underline";

export function DeviceDetail() {
  const params = useParams<{
    id: string;
  }>();
  const id = params.id;
  const path = `/devices/${idPath(id)}`;
  const [limit, setLimit] = useState("60");
  const detail = useResource<Device>(path, 15000);
  const history = useResource<Sample[]>(
    `${path}/metrics?limit=${limit}`,
    15000,
  );
  const alerts = useResource<AlertPage>(
    `/alerts?device_id=${idPath(id)}&limit=10`,
    15000,
  );

  const d = detail.data;
  const m = d ? current(d) : null;
  const samples = history.data ?? [];

  const line = (
    name: string,
    color: string,
    read: (s: Sample) => number | null | undefined,
  ) => ({
    name,
    color,
    points: samples.map((s) => ({
      time: Date.parse(s.observed_at),
      value: read(s) ?? null,
    })),
  });

  const interfaces = m?.interfaces ?? [];

  const op = (n?: number) =>
    (
      ({
        1: "Up",
        2: "Down",
        3: "Testing",
        4: "Unknown",
        5: "Dormant",
        6: "Not present",
        7: "Lower layer down",
      }) as Record<number, string>
    )[n ?? 0] ?? "—";

  return (
    <>
      <Link href="/devices" className={`${linkClass} mb-5`}>
        <Icon name="left" className="size-4" /> Quay lại thiết bị
      </Link>
      <PageHead
        eyebrow="MONITORING / DEVICE DETAILS"
        title={d?.name ?? id}
        description={
          d
            ? `${d.host} · ${profileLabel(d.profile)} · ${sourceLabel(d.source)}`
            : "Chi tiết thông số và lịch sử giám sát"
        }
        action={
          <>
            {d && <StatusPill status={d.status} />}
            <Button
              variant="secondary"
              icon="refresh"
              onClick={() => {
                detail.refresh();
                history.refresh();
                alerts.refresh();
              }}
            >
              Làm mới
            </Button>
          </>
        }
      />
      {detail.error && (
        <ErrorBox message={detail.error} retry={detail.refresh} />
      )}{" "}
      {detail.loading ? (
        <Loading />
      ) : (
        d && (
          <>
            <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
              <Stat label="CPU Usage" value={fmt(m?.cpu_pct, "%")} icon="cpu" />
              <Stat
                label="Memory Usage"
                value={fmt(m?.memory_pct, "%")}
                icon="memory"
                tone="cyan"
              />
              <Stat
                label="Độ trễ RTT"
                value={fmt(m?.latency_ms, "ms", 2)}
                icon="clock"
                tone="amber"
              />
              <Stat
                label="Packet Loss"
                value={fmt(m?.packet_loss, "%")}
                icon="network"
                tone="red"
              />
            </div>
            <Card className="mb-5">
              <CardHead
                title="Thông tin và kết nối"
                description="Mẫu gần nhất của cấu hình hiện tại"
              />
              <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { k: "Collector", v: d.collector_id ?? "Chưa phân công" },
                  {
                    k: "SNMP",
                    v: m ? (m.snmp_ok ? "Thành công" : "Không phản hồi") : "—",
                  },
                  {
                    k: "ICMP",
                    v:
                      m?.reachable == null
                        ? "—"
                        : m.reachable
                          ? "Thành công"
                          : "Không phản hồi",
                  },
                  { k: "SNMP uptime", v: uptime(m?.uptime_s) },
                  { k: "Tên hệ thống", v: m?.sys_name ?? "—" },
                  { k: "Lần lấy mẫu", v: date(d.latest?.observed_at) },
                  { k: "Credential reference", v: d.credential_ref },
                  {
                    k: "Cấu hình / SNMP port",
                    v: `v${d.config_version} / ${d.snmp_port}`,
                  },
                ].map((x) => (
                  <div key={x.k}>
                    <p className="text-xs text-slate-500">{x.k}</p>
                    <p className="mt-1 break-words text-sm font-medium text-slate-800">
                      {x.v}
                    </p>
                  </div>
                ))}
              </div>
              {m?.sys_descr && (
                <div className="border-t border-slate-100 px-5 py-4">
                  <p className="text-xs text-slate-500">System description</p>
                  <p className="mt-1 break-words text-sm text-slate-700">
                    {m.sys_descr}
                  </p>
                </div>
              )}
              {d.active_alerts.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-slate-100 p-5">
                  {d.active_alerts.map((a) => (
                    <span
                      key={a}
                      className="rounded-full bg-amber-50 px-3 py-1 text-xs text-amber-800"
                    >
                      {alertLabel(a)}
                    </span>
                  ))}
                </div>
              )}
            </Card>
            {(d.status === "UNKNOWN" || d.status === "DISABLED") && (
              <div className="mb-5">
                <Note>
                  Không hiển thị số liệu cũ như dữ liệu hiện tại khi thiết bị
                  UNKNOWN hoặc DISABLED. Lịch sử vẫn xem được bên dưới.
                </Note>
              </div>
            )}
            <Card className="mb-5">
              <CardHead
                title="Interfaces"
                description="Trạng thái quản trị, trạng thái hoạt động và tốc độ truyền tại mẫu hiện tại"
              />
              {interfaces.length ? (
                <Table
                  headers={[
                    "Interface",
                    "Admin status",
                    "Oper status",
                    "Rx",
                    "Tx",
                  ]}
                >
                  {interfaces.map((i) => (
                    <tr key={i.index}>
                      <Td>
                        <strong className="font-medium">
                          {i.name ?? i.index}
                        </strong>
                        <p className="text-xs text-slate-500">
                          ifIndex {i.index}
                        </p>
                      </Td>
                      <Td>
                        {(
                          { 1: "Up", 2: "Down", 3: "Testing" } as Record<
                            number,
                            string
                          >
                        )[i.admin_status ?? 0] ?? "—"}
                      </Td>
                      <Td>
                        <span
                          className={
                            i.oper_status === 1
                              ? "text-emerald-700"
                              : i.admin_status === 1
                                ? "text-rose-700"
                                : "text-slate-500"
                          }
                        >
                          {op(i.oper_status)}
                        </span>
                      </Td>
                      <Td className="tabular-nums">{bps(i.in_bps)}</Td>
                      <Td className="tabular-nums">{bps(i.out_bps)}</Td>
                    </tr>
                  ))}
                </Table>
              ) : (
                <Empty
                  title="Không có dữ liệu interface"
                  description="Có thể SNMP chưa phản hồi hoặc thiết bị chưa cung cấp IF-MIB."
                />
              )}
            </Card>
          </>
        )
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Lịch sử giám sát</h2>
          <p className="text-xs text-slate-500">
            Gồm các cấu hình trước đây; không phải tất cả mẫu đều thuộc cấu hình
            hiện tại.
          </p>
        </div>
        <Select
          aria-label="Số mẫu lịch sử"
          className="!w-auto"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
        >
          {["30", "60", "120", "500"].map((n) => (
            <option key={n} value={n}>
              {n} mẫu mới nhất
            </option>
          ))}
        </Select>
      </div>
      {history.error && (
        <ErrorBox message={history.error} retry={history.refresh} />
      )}
      <div className="mb-5 grid gap-4 xl:grid-cols-2">
        {[
          {
            title: "CPU và bộ nhớ",
            unit: "%",
            max: 100,
            lines: [
              line("CPU", "#4f46e5", (s) => s.data.cpu_pct),
              line("RAM", "#0891b2", (s) => s.data.memory_pct),
            ],
          },
          {
            title: "Độ trễ RTT",
            unit: "ms",
            lines: [line("RTT", "#d97706", (s) => s.data.latency_ms)],
          },
          {
            title: "Tỷ lệ mất gói",
            unit: "%",
            max: 100,
            lines: [line("Packet loss", "#e11d48", (s) => s.data.packet_loss)],
          },
          {
            title: "Lưu lượng interface",
            unit: "Mbps",
            lines: [
              line("Rx", "#059669", (s) => {
                const v = traffic(
                  (s.data.interfaces ?? []).map((i) => i.in_bps),
                );
                return v == null ? null : v / 1e6;
              }),
              line("Tx", "#7c3aed", (s) => {
                const v = traffic(
                  (s.data.interfaces ?? []).map((i) => i.out_bps),
                );
                return v == null ? null : v / 1e6;
              }),
            ],
          },
        ].map((c) => (
          <Card key={c.title}>
            <CardHead title={c.title} />
            <div className="p-5">
              {history.loading ? (
                <Loading />
              ) : (
                <LineChart lines={c.lines} unit={c.unit} max={c.max} />
              )}
            </div>
          </Card>
        ))}
      </div>
      <Card>
        <CardHead
          title="Cảnh báo của thiết bị"
          description="10 incident mới nhất"
          action={
            <Link href="/alerts" className={linkClass}>
              Quản lý cảnh báo →
            </Link>
          }
        />
        {alerts.error && (
          <div className="px-5">
            <ErrorBox message={alerts.error} retry={alerts.refresh} />
          </div>
        )}
        {alerts.loading ? (
          <Loading />
        ) : alerts.data?.items.length ? (
          <Table headers={["Điều kiện", "Trạng thái", "Bắt đầu", "Số lần"]}>
            {alerts.data.items.map((a) => (
              <tr key={a.id}>
                <Td>{alertLabel(a.code)}</Td>
                <Td>
                  <StatusPill status={a.status} />
                </Td>
                <Td className="text-xs">{date(a.opened_at)}</Td>
                <Td>{a.occurrences}</Td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty title="Chưa có incident hiển thị" />
        )}
      </Card>
    </>
  );
}
