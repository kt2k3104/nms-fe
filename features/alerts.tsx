"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { useResource } from "@/lib/use-resource";
import { idPath, messageOf, query } from "@/lib/api";
import { alertLabel, date, fmt, reasonLabel } from "@/lib/format";
import type { Alert, AlertPage, Device, Rule } from "@/lib/types";
import {
  Button,
  Card,
  CardHead,
  Dialog,
  Empty,
  ErrorBox,
  Field,
  Icon,
  Input,
  Loading,
  Note,
  PageHead,
  Select,
  Stat,
  StatusPill,
  Table,
  Td,
  Toggle,
} from "@/components/ui";

export function Alerts() {
  const { api, session } = useAuth();
  const canAck = ["admin", "operator"].includes(session?.user.role ?? "");
  const [status, setStatus] = useState("all");
  const [device, setDevice] = useState("");
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<Alert | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const limit = 25;
  const data = useResource<AlertPage>(
    `/alerts${query({ status, device_id: device, limit, offset })}`,
    15000,
  );
  const open = useResource<AlertPage>("/alerts?status=open&limit=1", 15000);
  const ack = useResource<AlertPage>(
    "/alerts?status=acknowledged&limit=1",
    15000,
  );
  const resolved = useResource<AlertPage>(
    "/alerts?status=resolved&limit=1",
    15000,
  );
  const devices = useResource<Device[]>(
    "/devices?include_archived=true",
    30000,
  );
  const names = new Map(devices.data?.map((d) => [d.id, d.name]));
  const refresh = () => {
    data.refresh();
    open.refresh();
    ack.refresh();
    resolved.refresh();
    devices.refresh();
  };

  async function acknowledge() {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      await api(`/alerts/${selected.id}/acknowledge`, { method: "POST" });
      setSelected(null);
      refresh();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead
        eyebrow="INCIDENTS / ALERT MANAGEMENT"
        title="Quản lý cảnh báo"
        description="Theo dõi sự cố, xác nhận cảnh báo và kiểm tra quá trình khôi phục của thiết bị mạng."
        action={
          <>
            <Button variant="secondary" icon="refresh" onClick={refresh}>
              Làm mới
            </Button>
            <Link
              href="/settings"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Icon name="settings" className="size-4" /> Ngưỡng cảnh báo
            </Link>
          </>
        }
      />
      {[
        data.error,
        open.error,
        ack.error,
        resolved.error,
        devices.error,
      ].filter(Boolean).length > 0 && (
        <ErrorBox
          message="Một số API chưa tải được. Kiểm tra Backend trước khi sử dụng kết quả."
          retry={refresh}
        />
      )}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat
          label="Đang mở"
          value={open.data?.total ?? "—"}
          icon="alerts"
          tone="red"
          detail="Chưa được xác nhận"
        />
        <Stat
          label="Đã xác nhận"
          value={ack.data?.total ?? "—"}
          icon="check"
          tone="amber"
          detail="Vẫn chưa đóng incident"
        />
        <Stat
          label="Đã đóng"
          value={resolved.data?.total ?? "—"}
          icon="archive"
          tone="green"
          detail="Khôi phục hoặc đóng do thay đổi cấu hình"
        />
      </div>
      <Card>
        <CardHead
          title="Lịch sử incident"
          description="Mỗi incident có vòng đời riêng; không tạo trùng cho các mẫu liên tiếp."
        />
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2">
          <Select
            aria-label="Lọc trạng thái incident"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setOffset(0);
            }}
          >
            {[
              { v: "all", l: "Mọi trạng thái" },
              { v: "open", l: "Đang mở" },
              { v: "acknowledged", l: "Đã xác nhận" },
              { v: "resolved", l: "Đã đóng" },
            ].map((s) => (
              <option key={s.v} value={s.v}>
                {s.l}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Lọc thiết bị"
            value={device}
            onChange={(e) => {
              setDevice(e.target.value);
              setOffset(0);
            }}
          >
            <option value="">Mọi thiết bị</option>
            {devices.data?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>
        {data.loading ? (
          <Loading />
        ) : data.data?.items.length ? (
          <Table
            headers={[
              "Cảnh báo",
              "Thiết bị",
              "Trạng thái",
              "Mức độ",
              "Bắt đầu / gần nhất",
              "Số lần",
              "Đóng / lý do",
              "Thao tác",
            ]}
          >
            {data.data.items.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50/60">
                <Td>
                  <div className="flex min-w-44 items-center gap-2">
                    <Icon
                      name="warning"
                      className={`size-4 shrink-0 ${a.severity === "critical" ? "text-rose-500" : "text-amber-500"}`}
                    />
                    <div>
                      <p className="font-semibold">{alertLabel(a.code)}</p>
                      <p className="text-[10px] text-slate-400">
                        #{a.id} · {a.code}
                      </p>
                    </div>
                  </div>
                </Td>
                <Td>
                  <Link
                    href={`/devices/${idPath(a.device_id)}`}
                    className="text-sm font-medium text-indigo-600 hover:underline"
                  >
                    {names.get(a.device_id) ?? a.device_id}
                  </Link>
                </Td>
                <Td>
                  <StatusPill status={a.status} />
                </Td>
                <Td>
                  <span
                    className={`text-xs font-semibold ${a.severity === "critical" ? "text-rose-700" : "text-amber-700"}`}
                  >
                    {a.severity.toUpperCase()}
                  </span>
                </Td>
                <Td className="whitespace-nowrap text-xs">
                  <div>{date(a.opened_at)}</div>
                  <div className="mt-1 text-slate-500">
                    {date(a.last_observed_at)}
                  </div>
                </Td>
                <Td className="tabular-nums">{a.occurrences}</Td>
                <Td className="min-w-32 text-xs">
                  <div>{date(a.resolved_at)}</div>
                  <div className="mt-1 text-slate-500">
                    {reasonLabel(a.resolution_reason)}
                  </div>
                </Td>
                <Td>
                  {canAck && a.status === "OPEN" ? (
                    <Button
                      variant="secondary"
                      icon="check"
                      onClick={() => {
                        setError("");
                        setSelected(a);
                      }}
                    >
                      Xác nhận
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-400">
                      {a.acknowledged_at ? date(a.acknowledged_at) : "—"}
                    </span>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty
            icon="alerts"
            title={
              data.data ? "Không có cảnh báo phù hợp" : "Chưa tải được cảnh báo"
            }
            description="Thay đổi bộ lọc để xem các incident khác."
          />
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
          <span>
            {data.data && data.data.total > 0
              ? `${Math.min(offset + 1, data.data.total)}–${Math.min(offset + data.data.items.length, data.data.total)} / ${data.data.total} incident`
              : "0 kết quả"}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              icon="left"
              disabled={offset === 0 || data.loading}
              onClick={() => setOffset(Math.max(0, offset - limit))}
            >
              Trước
            </Button>
            <Button
              variant="secondary"
              icon="chevron"
              disabled={
                !data.data || offset + limit >= data.data.total || data.loading
              }
              onClick={() => setOffset(offset + limit)}
            >
              Sau
            </Button>
          </div>
        </div>
      </Card>
      <div className="mt-5">
        <Note>
          Xác nhận không đồng nghĩa đã khắc phục. Thiếu telemetry không tự đóng
          incident. Backend cũng có thể đóng incident do thay đổi cấu hình hoặc
          tắt quy tắc; hãy xem lý do đóng.
        </Note>
      </div>
      {selected && (
        <Dialog
          title="Xác nhận cảnh báo"
          description={`${alertLabel(selected.code)} · ${selected.device_id}`}
          busy={busy}
          onClose={() => setSelected(null)}
        >
          <p className="text-sm leading-relaxed text-slate-600">
            Bạn sẽ ghi nhận đã nhìn thấy sự cố này. Incident vẫn hoạt động cho
            đến khi Backend xác định điều kiện đóng.
          </p>
          {error && <ErrorBox message={error} />}
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setSelected(null)}
            >
              Hủy
            </Button>
            <Button disabled={busy} onClick={() => void acknowledge()}>
              {busy ? "Đang xác nhận…" : "Xác nhận"}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function RuleForm({
  rule,
  onClose,
  onSaved,
}: {
  rule: Rule;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { api } = useAuth();
  const [threshold, setThreshold] = useState(rule.threshold);
  const [enabled, setEnabled] = useState(rule.enabled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`/alert-rules/${idPath(rule.code)}`, {
        method: "PATCH",
        body: JSON.stringify({ threshold, enabled }),
      });
      onSaved();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      title="Chỉnh sửa ngưỡng cảnh báo"
      description={alertLabel(rule.code)}
      onClose={onClose}
      busy={busy}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field
          label={`Ngưỡng (${rule.unit})`}
          hint={`Phạm vi 0–${rule.max}. Kích hoạt khi giá trị lớn hơn ngưỡng.`}
        >
          <Input
            required
            type="number"
            min={0}
            max={rule.max}
            step="any"
            value={threshold}
            disabled={busy}
            onChange={(e) => setThreshold(Number(e.target.value))}
          />
        </Field>
        <Toggle
          checked={enabled}
          onChange={setEnabled}
          label="Bật quy tắc"
          disabled={busy}
        />
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            setThreshold(rule.default_threshold);
            setEnabled(true);
          }}
        >
          Khôi phục giá trị mặc định
        </Button>
        <Note>
          Ngưỡng áp dụng toàn hệ thống và được đánh giá ở mẫu mới tiếp theo.
          Không tính lại lịch sử.
        </Note>
        {error && <ErrorBox message={error} />}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Hủy
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Đang lưu…" : "Lưu quy tắc"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function Rules() {
  const { session } = useAuth();
  const admin = session?.user.role === "admin";
  const rules = useResource<Rule[]>("/alert-rules", 30000);
  const [selected, setSelected] = useState<Rule | null>(null);

  return (
    <>
      <Card>
        <CardHead
          title="Ngưỡng cảnh báo toàn hệ thống"
          description="Quy tắc CPU, RAM, RTT và mất gói. Các lỗi giao thức / interface là điều kiện cố định."
          action={
            <Button variant="secondary" icon="refresh" onClick={rules.refresh}>
              Làm mới
            </Button>
          }
        />
        {rules.error && (
          <div className="px-5">
            <ErrorBox message={rules.error} retry={rules.refresh} />
          </div>
        )}
        {rules.loading ? (
          <Loading />
        ) : rules.data?.length ? (
          <Table
            headers={[
              "Quy tắc",
              "Metric",
              "Ngưỡng",
              "Mặc định",
              "Trạng thái",
              "Thao tác",
            ]}
          >
            {rules.data.map((r) => (
              <tr key={r.code}>
                <Td>
                  <div className="font-semibold">{alertLabel(r.code)}</div>
                  <div className="text-[10px] text-slate-400">{r.code}</div>
                </Td>
                <Td className="text-xs">{r.metric}</Td>
                <Td className="font-semibold">{fmt(r.threshold, r.unit, 2)}</Td>
                <Td>{fmt(r.default_threshold, r.unit, 2)}</Td>
                <Td>
                  <span
                    className={
                      r.enabled
                        ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                        : "rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600"
                    }
                  >
                    {r.enabled ? "Đang bật" : "Đã tắt"}
                  </span>
                </Td>
                <Td>
                  {admin ? (
                    <Button
                      variant="secondary"
                      icon="edit"
                      onClick={() => setSelected(r)}
                    >
                      Chỉnh sửa
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-400">Chỉ xem</span>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty title="Chưa có dữ liệu quy tắc" />
        )}
      </Card>
      {selected && (
        <RuleForm
          rule={selected}
          onClose={() => setSelected(null)}
          onSaved={() => {
            setSelected(null);
            rules.refresh();
          }}
        />
      )}
    </>
  );
}
