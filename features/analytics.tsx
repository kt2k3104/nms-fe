"use client";
import { useState } from "react";
import { useResource } from "@/lib/use-resource";
import { idPath, query } from "@/lib/api";
import { bps, date, fmt, metrics } from "@/lib/format";
import type {
  Analytics as AnalyticsData,
  Device,
  MetricKey,
} from "@/lib/types";
import {
  Button,
  Card,
  CardHead,
  Empty,
  ErrorBox,
  Field,
  Loading,
  Note,
  PageHead,
  Select,
  Stat,
  Table,
  Td,
} from "@/components/ui";
import { LineChart } from "@/components/charts";

const ranges = [
  { label: "1 giờ qua", hours: 1, bucket: "1m" },
  { label: "6 giờ qua", hours: 6, bucket: "5m" },
  { label: "24 giờ qua", hours: 24, bucket: "15m" },
  { label: "7 ngày qua", hours: 168, bucket: "1h" },
  { label: "30 ngày qua", hours: 720, bucket: "1d" },
];

const bucketMs: Record<string, number> = {
  "1m": 60000,
  "5m": 300000,
  "15m": 900000,
  "1h": 3600000,
  "1d": 86400000,
};

const value = (key: MetricKey, v: number | null | undefined, unit: string) =>
  key.startsWith("sum_interface") ? bps(v) : fmt(v, unit, 2);

export function Analytics() {
  const devices = useResource<Device[]>(
    "/devices?include_archived=true",
    30000,
  );
  const [chosen, setChosen] = useState("");
  const [range, setRange] = useState("0");
  const [metric, setMetric] = useState<MetricKey>("cpu_pct");
  const [end, setEnd] = useState<number | null>(null);
  const selected = devices.data?.some((d) => d.id === chosen)
    ? chosen
    : (devices.data?.[0]?.id ?? "");
  const r = ranges[Number(range)] ?? ranges[0];
  const params =
    end == null
      ? { bucket: r.bucket }
      : {
          bucket: r.bucket,
          from: new Date(end - r.hours * 3600000).toISOString(),
          to: new Date(end).toISOString(),
        };
  const result = useResource<AnalyticsData>(
    selected ? `/devices/${idPath(selected)}/analytics${query(params)}` : null,
  );
  const a = result.data;
  const m = metrics.find((x) => x.key === metric) ?? metrics[0];
  const rate = metric.startsWith("sum_interface");
  const unit = rate ? "Mbps" : m.unit;
  const scale = (n: number | null | undefined) =>
    n == null ? null : rate ? n / 1e6 : n;
  const refresh = () => {
    setEnd(Date.now());
    result.refresh();
  };

  function rangeChanged(v: string) {
    setRange(v);
    setEnd(Date.now());
  }

  function exportCsv() {
    if (!a) return;

    const header = [
      "bucket_start",
      "sample_count",
      "online",
      "degraded",
      "unreachable",
      "unknown",
      "sample_availability_pct",
      ...metrics.flatMap((x) =>
        ["count", "avg", "min", "max"].map((k) => `${x.key}_${k}`),
      ),
    ];

    const rows = a.series.map((s) => [
      s.bucket_start,
      s.sample_count,
      s.online,
      s.degraded,
      s.unreachable,
      s.unknown,
      s.sample_availability_pct,
      ...metrics.flatMap((x) => {
        const v = s.metrics[x.key];
        return [v.count, v.avg, v.min, v.max];
      }),
    ]);

    const text = [header, ...rows]
      .map((row) => row.map((v) => v ?? "").join(","))
      .join("\r\n");

    const url = URL.createObjectURL(
      new Blob([text], { type: "text/csv;charset=utf-8" }),
    );

    const link = document.createElement("a");
    link.href = url;
    link.download = `nms-${a.device_id}-${a.bucket}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <PageHead
        eyebrow="OBSERVABILITY / ANALYTICS"
        title="Phân tích dữ liệu"
        description="Thống kê lịch sử theo thiết bị và khoảng thời gian; đánh giá hiệu năng và khả năng phản hồi dựa trên mẫu thực tế."
        action={
          <>
            <Button variant="secondary" icon="refresh" onClick={refresh}>
              Cập nhật
            </Button>
            <Button
              icon="download"
              disabled={!a || !a.series.length}
              onClick={exportCsv}
            >
              Xuất CSV
            </Button>
          </>
        }
      />
      {devices.error && (
        <ErrorBox message={devices.error} retry={devices.refresh} />
      )}
      <Card className="mb-5">
        <div className="grid gap-4 p-5 md:grid-cols-3">
          <Field label="Thiết bị">
            <Select
              value={selected}
              onChange={(e) => {
                setChosen(e.target.value);
                setEnd(Date.now());
              }}
              disabled={!devices.data?.length}
            >
              {!devices.data?.length && (
                <option value="">Chưa có thiết bị</option>
              )}
              {devices.data?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                  {d.archived_at ? " (Archive)" : ""}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Khoảng thời gian">
            <Select
              value={range}
              onChange={(e) => rangeChanged(e.target.value)}
            >
              {ranges.map((x, i) => (
                <option key={x.label} value={i}>
                  {x.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Thông số">
            <Select
              value={metric}
              onChange={(e) => setMetric(e.target.value as MetricKey)}
            >
              {metrics.map((x) => (
                <option key={x.key} value={x.key}>
                  {x.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {a && (
          <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            {date(a.from)} – {date(a.to)} (GMT+7) · Bucket {a.bucket}
          </p>
        )}
      </Card>
      {result.error && (
        <ErrorBox message={result.error} retry={result.refresh} />
      )}{" "}
      {result.loading && selected ? (
        <Loading />
      ) : !a ? (
        <Card>
          <Empty
            icon="analytics"
            title="Chưa có kết quả phân tích"
            description="Chọn thiết bị để xem thống kê."
          />
        </Card>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat
              label="Khả dụng theo mẫu"
              value={fmt(a.summary.sample_availability_pct, "%", 2)}
              icon="check"
              tone="green"
              detail="Không phải SLA theo thời gian"
            />
            <Stat
              label="Số mẫu quan sát"
              value={a.summary.sample_count.toLocaleString("vi-VN")}
              icon="analytics"
              detail={`${a.summary.unknown} mẫu UNKNOWN`}
            />
            <Stat
              label={`${m.label} trung bình`}
              value={value(metric, a.summary.metrics[metric].avg, m.unit)}
              icon="cpu"
              tone="cyan"
              detail={`${a.summary.metrics[metric].count} mẫu hợp lệ`}
            />
            <Stat
              label={`${m.label} lớn nhất`}
              value={value(metric, a.summary.metrics[metric].max, m.unit)}
              icon="warning"
              tone="amber"
            />
          </div>
          <Card className="mb-5">
            <CardHead
              title={`Xu hướng ${m.label}`}
              description="Giá trị trung bình, nhỏ nhất và lớn nhất theo bucket"
            />
            <div className="p-5">
              <LineChart
                unit={unit}
                max={m.unit === "%" ? 100 : undefined}
                from={
                  Math.floor(Date.parse(a.from) / bucketMs[a.bucket]) *
                  bucketMs[a.bucket]
                }
                to={Date.parse(a.to)}
                gapMs={bucketMs[a.bucket] * 1.5}
                lines={[
                  {
                    name: "Trung bình",
                    color: m.color,
                    points: a.series.map((s) => ({
                      time: Date.parse(s.bucket_start),
                      value: scale(s.metrics[metric].avg),
                    })),
                  },
                  {
                    name: "Nhỏ nhất",
                    color: "#94a3b8",
                    points: a.series.map((s) => ({
                      time: Date.parse(s.bucket_start),
                      value: scale(s.metrics[metric].min),
                    })),
                  },
                  {
                    name: "Lớn nhất",
                    color: "#f59e0b",
                    points: a.series.map((s) => ({
                      time: Date.parse(s.bucket_start),
                      value: scale(s.metrics[metric].max),
                    })),
                  },
                ]}
              />
            </div>
          </Card>
          <div className="mb-5 grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Card>
              <CardHead
                title="Thống kê tổng hợp"
                description="Tính trên các mẫu hợp lệ, trọng số bằng nhau"
              />
              <Table headers={["Metric", "Count", "Min", "Avg", "Max"]}>
                {metrics.map((x) => {
                  const s = a.summary.metrics[x.key];
                  return (
                    <tr key={x.key}>
                      <Td className="font-medium">{x.label}</Td>
                      <Td>{s.count}</Td>
                      <Td className="whitespace-nowrap">
                        {value(x.key, s.min, x.unit)}
                      </Td>
                      <Td className="whitespace-nowrap font-semibold">
                        {value(x.key, s.avg, x.unit)}
                      </Td>
                      <Td className="whitespace-nowrap">
                        {value(x.key, s.max, x.unit)}
                      </Td>
                    </tr>
                  );
                })}
              </Table>
            </Card>
            <Card>
              <CardHead
                title="Phân bố mẫu quan sát"
                description="Theo trạng thái ICMP và SNMP tại thời điểm lấy mẫu"
              />
              <div className="space-y-4 p-5">
                {[
                  {
                    label: "Online",
                    v: a.summary.online,
                    color: "bg-emerald-500",
                  },
                  {
                    label: "Suy giảm",
                    v: a.summary.degraded,
                    color: "bg-amber-500",
                  },
                  {
                    label: "Mất kết nối",
                    v: a.summary.unreachable,
                    color: "bg-rose-500",
                  },
                  {
                    label: "Unknown",
                    v: a.summary.unknown,
                    color: "bg-slate-400",
                  },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span>{s.label}</span>
                      <strong>{s.v}</strong>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div
                        className={`h-2 rounded-full ${s.color}`}
                        style={{
                          width: `${a.summary.sample_count ? (s.v / a.summary.sample_count) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
          <Note>
            Khả dụng = (online + degraded) / số mẫu có trạng thái xác định.
            Không tính khoảng thời gian thiếu mẫu. Tổng Rx/Tx là tổng các
            interface có dữ liệu, có thể đếm trùng lưu lượng qua nhiều lớp. Lịch
            sử gồm cả các cấu hình trước đó.
          </Note>
        </>
      )}
    </>
  );
}
