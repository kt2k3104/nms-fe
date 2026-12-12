"use client";
import Link from "next/link";
import { useState } from "react";
import { useResource } from "@/lib/use-resource";
import { current, fmt, date, alertLabel } from "@/lib/format";
import type { AlertPage, Collector, Device, Sample } from "@/lib/types";
import {
  Card,
  CardHead,
  PageHead,
  Button,
  Icon,
  Stat,
  StatusPill,
  Loading,
  Empty,
  ErrorBox,
  Table,
  Td,
  Meter,
  Select,
  Note,
} from "@/components/ui";
import { Donut, LineChart } from "@/components/charts";
import { idPath } from "@/lib/api";

const path = (id: string) => `/devices/${idPath(id)}`;

export function Dashboard() {
  const devices = useResource<Device[]>("/devices", 15000);
  const collectors = useResource<Collector[]>("/collectors", 15000);
  const alerts = useResource<AlertPage>("/alerts?status=open&limit=5", 15000);
  const acknowledged = useResource<AlertPage>(
    "/alerts?status=acknowledged&limit=1",
    15000,
  );
  const [chosen, setChosen] = useState("");

  const rows = devices.data ?? [];

  const selected = rows.some((d) => d.id === chosen)
    ? chosen
    : (rows[0]?.id ?? "");

  const history = useResource<Sample[]>(
    selected ? `${path(selected)}/metrics?limit=60` : null,
    15000,
  );

  const active =
    alerts.data && acknowledged.data
      ? alerts.data.total + acknowledged.data.total
      : null;

  const counts = [
    {
      name: "Online",
      count: rows.filter((d) => d.status === "ONLINE").length,
      color: "#10b981",
    },
    {
      name: "Suy giảm",
      count: rows.filter((d) => d.status === "DEGRADED").length,
      color: "#f59e0b",
    },
    {
      name: "Mất kết nối",
      count: rows.filter((d) => d.status === "UNREACHABLE").length,
      color: "#f43f5e",
    },
    {
      name: "Chưa rõ",
      count: rows.filter((d) => d.status === "UNKNOWN").length,
      color: "#94a3b8",
    },
    {
      name: "Tạm dừng",
      count: rows.filter((d) => d.status === "DISABLED").length,
      color: "#cbd5e1",
    },
  ];

  const refresh = () => {
    devices.refresh();
    collectors.refresh();
    alerts.refresh();
    acknowledged.refresh();
    history.refresh();
  };

  return (
    <>
      <PageHead
        eyebrow="NETWORK OPERATIONS / OVERVIEW"
        title="Tổng quan hệ thống"
        description="Theo dõi sức khỏe thiết bị mạng, Collector và các cảnh báo từ một không gian quản trị tập trung."
        action={
          <>
            <span className="text-xs text-slate-500">
              {devices.updated
                ? `Cập nhật ${date(new Date(devices.updated).toISOString())}`
                : "Chưa cập nhật"}
            </span>
            <Button variant="secondary" icon="refresh" onClick={refresh}>
              Làm mới
            </Button>
          </>
        }
      />
      {[
        devices.error,
        collectors.error,
        alerts.error,
        acknowledged.error,
      ].filter(Boolean).length > 0 && (
        <ErrorBox
          message="Một số API chưa tải được. Dữ liệu hiện có có thể đã cũ."
          retry={refresh}
        />
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        <Stat
          label="Tổng thiết bị"
          value={devices.data ? rows.length : "—"}
          icon="devices"
          detail="Không gồm thiết bị đã archive"
        />
        <Stat
          label="Thiết bị online"
          value={devices.data ? counts[0].count : "—"}
          icon="check"
          tone="green"
          detail="ICMP / SNMP theo Backend"
        />
        <Stat
          label="Collector online"
          value={
            collectors.data
              ? `${collectors.data.filter((c) => c.status === "ONLINE").length}/${collectors.data.length}`
              : "—"
          }
          icon="collectors"
          tone="cyan"
          detail="Trạng thái liên lạc gần nhất"
        />
        <Stat
          label="Cảnh báo đang hoạt động"
          value={active ?? "—"}
          icon="alerts"
          tone="amber"
          detail="Đang mở + đã xác nhận"
        />
      </div>
      <div className="mb-6 grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card>
          <CardHead
            title="Hiệu năng thiết bị"
            description="CPU và RAM · tối đa 60 mẫu mới nhất"
            action={
              <Select
                aria-label="Chọn thiết bị"
                className="!w-auto max-w-52 !py-2"
                value={selected}
                onChange={(e) => setChosen(e.target.value)}
                disabled={!rows.length}
              >
                {!rows.length && <option value="">Chưa có thiết bị</option>}
                {rows.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            }
          />
          <div className="p-5">
            {history.error && (
              <ErrorBox message={history.error} retry={history.refresh} />
            )}{" "}
            {history.loading && selected ? (
              <Loading />
            ) : (
              <LineChart
                max={100}
                unit="%"
                lines={[
                  {
                    name: "CPU",
                    color: "#4f46e5",
                    points: (history.data ?? []).map((s) => ({
                      time: Date.parse(s.observed_at),
                      value: s.data.cpu_pct ?? null,
                    })),
                  },
                  {
                    name: "RAM",
                    color: "#0891b2",
                    points: (history.data ?? []).map((s) => ({
                      time: Date.parse(s.observed_at),
                      value: s.data.memory_pct ?? null,
                    })),
                  },
                ]}
              />
            )}
          </div>
        </Card>
        <Card>
          <CardHead
            title="Sức khỏe hạ tầng"
            description="Phân bố trạng thái thiết bị hiện tại"
          />
          <div className="p-5">
            {devices.loading ? (
              <Loading />
            ) : devices.data ? (
              <Donut segments={counts} total={rows.length} />
            ) : (
              <Empty title="Không có dữ liệu trạng thái" />
            )}
            <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
              UNKNOWN không đồng nghĩa thiết bị hỏng. Có thể Collector mất liên
              lạc hoặc dữ liệu đã quá hạn.
            </div>
          </div>
        </Card>
      </div>
      <Card className="mb-6">
        <CardHead
          title="Thiết bị đang giám sát"
          description="Dữ liệu mới nhất · tự làm mới khoảng 15 giây"
          action={
            <Link
              href="/devices"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:underline"
            >
              Quản lý thiết bị <Icon name="chevron" className="size-4" />
            </Link>
          }
        />
        {devices.loading ? (
          <Loading />
        ) : rows.length ? (
          <Table
            headers={[
              "Thiết bị",
              "Trạng thái",
              "CPU",
              "RAM",
              "RTT",
              "Lấy mẫu gần nhất",
            ]}
          >
            {rows.slice(0, 10).map((d) => {
              const m = current(d);
              return (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <Td>
                    <Link
                      href={path(d.id)}
                      className="flex items-center gap-3 hover:text-indigo-600"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                        <Icon
                          name={
                            d.profile === "linux" ? "collectors" : "devices"
                          }
                          className="size-4"
                        />
                      </span>
                      <div>
                        <div className="font-semibold">{d.name}</div>
                        <div className="font-mono text-xs text-slate-500">
                          {d.host}
                        </div>
                      </div>
                    </Link>
                  </Td>
                  <Td>
                    <StatusPill status={d.status} />
                  </Td>
                  <Td className="min-w-24">
                    <div className="mb-1 tabular-nums">
                      {fmt(m?.cpu_pct, "%")}
                    </div>
                    <Meter value={m?.cpu_pct} />
                  </Td>
                  <Td className="min-w-24">
                    <div className="mb-1 tabular-nums">
                      {fmt(m?.memory_pct, "%")}
                    </div>
                    <Meter value={m?.memory_pct} color="bg-cyan-500" />
                  </Td>
                  <Td className="whitespace-nowrap tabular-nums">
                    {fmt(m?.latency_ms, "ms", 2)}
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-slate-500">
                    {date(d.latest?.observed_at)}
                  </Td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <Empty
            title="Chưa có thiết bị"
            description="Đăng ký Collector và thêm thiết bị để bắt đầu giám sát."
            action={
              <Link
                className="text-sm font-semibold text-indigo-600"
                href="/collectors"
              >
                Đến Collectors →
              </Link>
            }
          />
        )}
      </Card>
      <Card>
        <CardHead
          title="Cảnh báo chưa xác nhận"
          description="Các incident đang mở, mới nhất trước"
          action={
            <Link
              href="/alerts"
              className="text-sm font-semibold text-indigo-600 hover:underline"
            >
              Xem tất cả →
            </Link>
          }
        />
        {alerts.loading ? (
          <Loading />
        ) : alerts.data?.items.length ? (
          <div className="divide-y divide-slate-100">
            {alerts.data.items.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center gap-3 px-5 py-4"
              >
                <span className="grid size-9 place-items-center rounded-lg bg-amber-50 text-amber-600">
                  <Icon name="warning" className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{alertLabel(a.code)}</p>
                  <p className="text-xs text-slate-500">
                    {a.device_id} · {date(a.opened_at)}
                  </p>
                </div>
                <StatusPill status={a.status} />
              </div>
            ))}
          </div>
        ) : (
          <Empty
            icon="alerts"
            title={
              alerts.data
                ? "Không có cảnh báo chưa xác nhận"
                : "Chưa tải được cảnh báo"
            }
            description={
              alerts.data
                ? "Cảnh báo đã xác nhận vẫn được tính là hoạt động cho đến khi đóng."
                : "Kiểm tra kết nối Backend."
            }
          />
        )}
      </Card>
      <div className="mt-5">
        <Note>
          Thông số Cisco Simulator là dữ liệu mô phỏng. Dữ liệu thiếu hoặc quá
          hạn không được tính thành 0. Xem chi tiết thiết bị để phân biệt nguồn
          dữ liệu.
        </Note>
      </div>
    </>
  );
}
