"use client";
import { useId } from "react";
import { clock, date, fmt } from "@/lib/format";
import { Empty } from "./ui";
export type Point = {
  time: number;
  value: number | null;
};

export type Line = {
  name: string;
  color: string;
  points: Point[];
};

export function LineChart({
  lines,
  unit = "",
  max,
  from,
  to,
  gapMs,
}: {
  lines: Line[];
  unit?: string;
  max?: number;
  from?: number;
  to?: number;
  gapMs?: number;
}) {
  const id = useId();

  const all = lines
    .flatMap((l) => l.points)
    .filter((p) => Number.isFinite(p.time));

  const valid = all.filter((p) => p.value != null && Number.isFinite(p.value));

  if (!valid.length)
    return (
      <Empty
        icon="analytics"
        title="Chưa có mẫu hợp lệ"
        description="Thông số chưa được cung cấp hoặc chưa có dữ liệu trong khoảng thời gian này."
      />
    );

  const times = [...new Set(all.map((p) => p.time))].sort((a, b) => a - b);

  const intervals = times
    .slice(1)
    .map((t, i) => t - times[i])
    .sort((a, b) => a - b);

  const typical = intervals[Math.floor(intervals.length / 2)];
  const effectiveGap = gapMs ?? (typical ? typical * 3 : undefined);
  const start = from ?? Math.min(...all.map((p) => p.time));
  const end = Math.max(start + 1, to ?? Math.max(...all.map((p) => p.time)));
  const top = max ?? Math.max(1, ...valid.map((p) => p.value ?? 0)) * 1.1;
  const W = 680,
    H = 226,
    L = 54,
    R = 16,
    T = 15,
    B = 28;
  const x = (n: number) => L + ((n - start) / (end - start)) * (W - L - R);
  const y = (n: number) => T + (1 - n / top) * (H - T - B);

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap gap-x-4 gap-y-2 pb-3 text-xs text-slate-600">
        {lines.map((l) => (
          <span key={l.name} className="flex items-center gap-2">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: l.color }}
            />
            {l.name}
          </span>
        ))}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Biểu đồ ${lines.map((l) => l.name).join(", ")} ${unit}`}
        className="h-auto w-full overflow-visible"
      >
        <defs>
          <clipPath id={id}>
            <rect x={L} y={T} width={W - L - R} height={H - T - B} />
          </clipPath>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => {
          const v = (top * i) / 4;
          return (
            <g key={i}>
              <line
                x1={L}
                x2={W - R}
                y1={y(v)}
                y2={y(v)}
                stroke="#e2e8f0"
                strokeDasharray="4 4"
              />
              <text
                x={L - 8}
                y={y(v) + 4}
                textAnchor="end"
                fontSize="10"
                fill="#64748b"
              >
                {fmt(v, "", 1)}
              </text>
            </g>
          );
        })}
        {[0, 1, 2, 3, 4].map((i) => {
          const t = start + ((end - start) * i) / 4;
          return (
            <text
              key={i}
              x={x(t)}
              y={H - 6}
              fontSize="10"
              fill="#64748b"
              textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"}
            >
              {end - start > 86400000
                ? new Date(t).toLocaleDateString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                    day: "2-digit",
                    month: "2-digit",
                  })
                : clock(t)}
            </text>
          );
        })}
        <g clipPath={`url(#${id})`}>
          {lines.map((l) => {
            let d = "",
              prev: number | null = null;
            for (const p of [...l.points].sort((a, b) => a.time - b.time)) {
              if (p.value == null || !Number.isFinite(p.value)) {
                prev = null;
                continue;
              }
              d += `${prev === null || (effectiveGap && p.time - prev > effectiveGap) ? "M" : "L"}${x(p.time)} ${y(p.value)} `;
              prev = p.time;
            }
            return (
              <g key={l.name}>
                <path
                  d={d}
                  stroke={l.color}
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
                {l.points
                  .filter((p) => p.value != null && Number.isFinite(p.value))
                  .map((p, i) => (
                    <circle
                      key={i}
                      cx={x(p.time)}
                      cy={y(p.value!)}
                      r={l.points.length > 90 ? 1.3 : 2.4}
                      fill={l.color}
                    >
                      <title>
                        {date(new Date(p.time).toISOString())} · {l.name}:{" "}
                        {fmt(p.value, unit, 2)}
                      </title>
                    </circle>
                  ))}
              </g>
            );
          })}
        </g>
      </svg>
      <p className="mt-1 text-[10px] text-slate-400">
        GMT+7 · {unit || "Giá trị"} · Di chuột lên điểm để xem mẫu. Khoảng trống
        là dữ liệu thiếu.
      </p>
    </div>
  );
}

export function Donut({
  segments,
  total,
}: {
  segments: {
    name: string;
    count: number;
    color: string;
  }[];
  total: number;
}) {
  const circumference = 2 * Math.PI * 51;

  const rings = segments.reduce<
    Array<(typeof segments)[number] & { len: number; offset: number }>
  >((acc, segment) => {
    const len = total ? (circumference * segment.count) / total : 0;
    const previous = acc[acc.length - 1];

    return [
      ...acc,
      {
        ...segment,
        len,
        offset: previous ? previous.offset + previous.len : 0,
      },
    ];
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <svg
        viewBox="0 0 140 140"
        role="img"
        aria-label={`Tổng ${total} thiết bị`}
        className="size-40 shrink-0"
      >
        <circle
          cx="70"
          cy="70"
          r="51"
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="17"
        />
        {rings.map(
          (s) =>
            s.len > 0 && (
              <circle
                key={s.name}
                cx="70"
                cy="70"
                r="51"
                fill="none"
                stroke={s.color}
                strokeWidth="17"
                strokeDasharray={`${s.len} ${circumference - s.len}`}
                strokeDashoffset={-s.offset}
                transform="rotate(-90 70 70)"
              />
            ),
        )}
        <text
          x="70"
          y="70"
          textAnchor="middle"
          fontSize="29"
          fontWeight="700"
          fill="#0f172a"
        >
          {total}
        </text>
        <text x="70" y="88" textAnchor="middle" fontSize="10" fill="#64748b">
          THIẾT BỊ
        </text>
      </svg>
      <div className="w-full space-y-3">
        {segments.map((s) => (
          <div key={s.name} className="flex items-center gap-2 text-xs">
            <span
              className="size-2.5 rounded-full"
              style={{ background: s.color }}
            />
            <span className="flex-1 text-slate-600">{s.name}</span>
            <strong className="tabular-nums text-slate-900">{s.count}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
