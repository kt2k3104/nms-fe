"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { useResource } from "@/lib/use-resource";
import { idPath, messageOf } from "@/lib/api";
import { current, date, fmt, profileLabel, sourceLabel } from "@/lib/format";
import type {
  Collector,
  Device,
  DeviceInput,
  Profile,
  Source,
} from "@/lib/types";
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
  StatusPill,
  Table,
  Td,
  Toggle,
} from "@/components/ui";

const blank: DeviceInput = {
  id: "",
  name: "",
  host: "",
  collector_id: "",
  source: "virtual",
  profile: "auto",
  snmp_port: 161,
  credential_ref: "lab-public",
  enabled: true,
};

const endpoint = (id: string) => `/devices/${idPath(id)}`;

function DeviceForm({
  device,
  collectors,
  onClose,
  onSaved,
}: {
  device?: Device;
  collectors: Collector[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { api } = useAuth();
  const [form, setForm] = useState<DeviceInput>(() =>
    device
      ? {
          id: device.id,
          name: device.name,
          host: device.host,
          collector_id: device.collector_id ?? "",
          source: device.source,
          profile: device.profile,
          snmp_port: device.snmp_port,
          credential_ref: device.credential_ref,
          enabled: device.enabled,
        }
      : { ...blank, collector_id: collectors[0]?.id ?? "" },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function set<K extends keyof DeviceInput>(key: K, value: DeviceInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { id, ...body } = form;
      const normalized = {
        ...body,
        name: body.name.trim(),
        host: body.host.trim(),
        credential_ref: body.credential_ref.trim(),
      };
      await api(device ? endpoint(device.id) : "/devices", {
        method: device ? "PATCH" : "POST",
        body: JSON.stringify(device ? normalized : { id, ...normalized }),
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
      title={device ? "Chỉnh sửa thiết bị" : "Thêm thiết bị mạng"}
      description="Collector nhận cấu hình mới ở chu kỳ đồng bộ tiếp theo."
      onClose={onClose}
      busy={busy}
    >
      <form onSubmit={submit} className="space-y-4">
        <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
          <Field
            label="ID thiết bị"
            hint="Chữ, số, dấu - hoặc _. Không thể đổi ID."
          >
            <Input
              required
              maxLength={80}
              pattern="[A-Za-z0-9_\-]+"
              disabled={!!device || busy}
              value={form.id}
              onChange={(e) => set("id", e.target.value)}
              placeholder="router-03"
            />
          </Field>
          <Field label="Tên hiển thị">
            <Input
              required
              maxLength={100}
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Router phòng kỹ thuật"
            />
          </Field>
          <Field
            label="IP / hostname"
            hint="Địa chỉ mà Collector có thể truy cập."
          >
            <Input
              required
              maxLength={253}
              pattern="[A-Za-z0-9](?:[A-Za-z0-9.\-]*[A-Za-z0-9])?"
              value={form.host}
              onChange={(e) => set("host", e.target.value)}
              placeholder="172.30.250.14"
            />
          </Field>
          <Field label="Collector phụ trách">
            <Select
              required
              value={form.collector_id}
              onChange={(e) => set("collector_id", e.target.value)}
            >
              <option value="">Chọn Collector</option>
              {collectors
                .filter((c) => !device || c.site_id === device.site_id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.site_id} · {c.id})
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Nguồn dữ liệu">
            <Select
              value={form.source}
              onChange={(e) => set("source", e.target.value as Source)}
            >
              {(["simulator", "virtual", "real"] as const).map((v) => (
                <option key={v} value={v}>
                  {sourceLabel(v)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Device Profile">
            <Select
              value={form.profile}
              onChange={(e) => set("profile", e.target.value as Profile)}
            >
              {(["auto", "generic-snmp", "cisco-ios", "linux"] as const).map(
                (v) => (
                  <option key={v} value={v}>
                    {profileLabel(v)}
                  </option>
                ),
              )}
            </Select>
          </Field>
          <Field label="SNMP port">
            <Input
              required
              type="number"
              min={1}
              max={65535}
              step={1}
              value={form.snmp_port}
              onChange={(e) => set("snmp_port", Number(e.target.value))}
            />
          </Field>
          <Field
            label="Credential reference"
            hint="Tên tham chiếu trong credentials.local.json, không phải community thật."
          >
            <Input
              required
              maxLength={80}
              pattern="[A-Za-z0-9_\-]+"
              value={form.credential_ref}
              onChange={(e) => set("credential_ref", e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <Toggle
              checked={form.enabled}
              onChange={(v) => set("enabled", v)}
              label="Bật giám sát thiết bị"
            />
          </div>
        </fieldset>
        {!collectors.length && (
          <Note>Đăng ký Collector trước khi thêm thiết bị.</Note>
        )}
        {device && (
          <Note>
            Thay đổi cấu hình giám sát có thể đặt lại trạng thái hiện tại thành
            UNKNOWN. Lịch sử Metrics vẫn được lưu.
          </Note>
        )}
        {error && <ErrorBox message={error} />}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Hủy
          </Button>
          <Button type="submit" disabled={busy || !collectors.length}>
            {busy ? "Đang lưu…" : "Lưu cấu hình"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function Devices() {
  const { api, session } = useAuth();
  const admin = session?.user.role === "admin";
  const canOperate = admin || session?.user.role === "operator";
  const [archived, setArchived] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [collectorFilter, setCollectorFilter] = useState("all");
  const [form, setForm] = useState<{
    device?: Device;
  } | null>(null);
  const [confirm, setConfirm] = useState<{
    device: Device;
    action: "archive" | "restore" | "toggle";
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const data = useResource<Device[]>(
    `/devices${archived ? "?include_archived=true" : ""}`,
    15000,
  );
  const collectors = useResource<Collector[]>("/collectors", 30000);

  const rows = (data.data ?? []).filter(
    (d) =>
      `${d.id} ${d.name} ${d.host} ${d.profile}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === "all" || d.status === status) &&
      (collectorFilter === "all" ||
        (d.collector_id ?? "legacy") === collectorFilter),
  );

  const names = new Map(collectors.data?.map((c) => [c.id, c.name]));

  async function act() {
    if (!confirm) return;
    setBusy(true);
    setError("");

    try {
      const { device, action } = confirm;
      await api(
        action === "restore"
          ? `${endpoint(device.id)}/restore`
          : action === "toggle"
            ? `${endpoint(device.id)}/monitoring-status`
            : endpoint(device.id),
        action === "archive"
          ? { method: "DELETE" }
          : action === "restore"
            ? { method: "POST" }
            : {
                method: "PATCH",
                body: JSON.stringify({ enabled: !device.enabled }),
              },
      );

      setConfirm(null);
      setNotice("Đã cập nhật cấu hình thiết bị.");
      data.refresh();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead
        eyebrow="INVENTORY / DEVICES"
        title="Thiết bị mạng"
        description="Quản lý thiết bị, địa chỉ quản trị, Device Profile và phân công Collector."
        action={
          <>
            <Button
              variant="secondary"
              icon="refresh"
              onClick={() => {
                data.refresh();
                collectors.refresh();
              }}
            >
              Làm mới
            </Button>
            {admin && (
              <Button icon="plus" onClick={() => setForm({})}>
                Thêm thiết bị
              </Button>
            )}
          </>
        }
      />
      {data.error && <ErrorBox message={data.error} retry={data.refresh} />}{" "}
      {collectors.error && (
        <ErrorBox message={collectors.error} retry={collectors.refresh} />
      )}{" "}
      {notice && (
        <div
          role="status"
          className="mb-4 flex justify-between rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {notice}
          <button aria-label="Đóng thông báo" onClick={() => setNotice("")}>
            <Icon name="close" className="size-4" />
          </button>
        </div>
      )}
      <Card>
        <CardHead
          title="Danh sách thiết bị"
          description={`${rows.length} kết quả · trạng thái cập nhật tự động`}
        />
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] xl:items-center">
          <div className="relative">
            <Icon
              name="search"
              className="absolute left-3 top-3 size-4 text-slate-400"
            />
            <Input
              aria-label="Tìm thiết bị"
              className="pl-9"
              placeholder="Tìm tên, IP, ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            aria-label="Lọc trạng thái"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">Mọi trạng thái</option>
            {["ONLINE", "DEGRADED", "UNREACHABLE", "UNKNOWN", "DISABLED"].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ),
            )}
          </Select>
          <Select
            aria-label="Lọc Collector"
            value={collectorFilter}
            onChange={(e) => setCollectorFilter(e.target.value)}
          >
            <option value="all">Mọi Collector</option>
            <option value="legacy">Chưa phân công</option>
            {collectors.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Toggle
            checked={archived}
            onChange={setArchived}
            label="Hiện archive"
          />
        </div>
        {data.loading ? (
          <Loading />
        ) : rows.length ? (
          <Table
            headers={[
              "Thiết bị",
              "Trạng thái",
              "Profile / Nguồn",
              "Collector",
              "CPU / RAM",
              "Lần lấy mẫu",
              "Thao tác",
            ]}
          >
            {rows.map((d) => {
              const m = current(d);
              return (
                <tr key={d.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link
                      href={endpoint(d.id)}
                      className="flex min-w-44 items-center gap-3 hover:text-indigo-600"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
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
                        <div className="text-[10px] text-slate-400">{d.id}</div>
                      </div>
                    </Link>
                  </Td>
                  <Td>
                    <StatusPill status={d.status} />
                    {d.archived_at && (
                      <div className="mt-1 text-xs text-slate-500">
                        Archived
                      </div>
                    )}
                  </Td>
                  <Td>
                    <div className="whitespace-nowrap text-xs font-medium">
                      {profileLabel(d.profile)}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {sourceLabel(d.source)}
                    </div>
                  </Td>
                  <Td className="text-xs text-slate-600">
                    {d.collector_id
                      ? (names.get(d.collector_id) ?? d.collector_id)
                      : "Chưa phân công"}
                  </Td>
                  <Td className="whitespace-nowrap text-xs tabular-nums">
                    {fmt(m?.cpu_pct, "%")} / {fmt(m?.memory_pct, "%")}
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-slate-500">
                    {date(d.latest?.observed_at)}
                  </Td>
                  <Td>
                    <div className="flex items-center gap-1">
                      <Link
                        title="Chi tiết"
                        aria-label={`Chi tiết ${d.name}`}
                        href={endpoint(d.id)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                      >
                        <Icon name="eye" className="size-4" />
                      </Link>
                      {canOperate &&
                        (d.archived_at ? (
                          admin && (
                            <Button
                              variant="secondary"
                              onClick={() => {
                                setError("");
                                setConfirm({ device: d, action: "restore" });
                              }}
                            >
                              Khôi phục
                            </Button>
                          )
                        ) : (
                          <>
                            {admin && (
                              <Button
                                variant="ghost"
                                title="Chỉnh sửa"
                                aria-label={`Sửa ${d.name}`}
                                icon="edit"
                                onClick={() => setForm({ device: d })}
                                className="!p-2"
                              />
                            )}
                            <Button
                              variant="ghost"
                              title={d.enabled ? "Tạm dừng" : "Bật giám sát"}
                              aria-label={
                                d.enabled ? "Tạm dừng" : "Bật giám sát"
                              }
                              icon={d.enabled ? "pause" : "play"}
                              onClick={() => {
                                setError("");
                                setConfirm({ device: d, action: "toggle" });
                              }}
                              className="!p-2"
                            />
                            {admin && (
                              <Button
                                variant="ghost"
                                title="Archive"
                                aria-label={`Archive ${d.name}`}
                                icon="archive"
                                onClick={() => {
                                  setError("");
                                  setConfirm({ device: d, action: "archive" });
                                }}
                                className="!p-2 text-rose-600"
                              />
                            )}
                          </>
                        ))}
                    </div>
                  </Td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <Empty
            title={
              data.data ? "Không tìm thấy thiết bị" : "Không tải được danh sách"
            }
            description="Thay đổi bộ lọc hoặc thêm thiết bị mới."
          />
        )}
      </Card>
      {form && (
        <DeviceForm
          device={form.device}
          collectors={collectors.data ?? []}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            setNotice("Đã lưu cấu hình thiết bị.");
            data.refresh();
          }}
        />
      )}
      {confirm && (
        <Dialog
          title={
            confirm.action === "archive"
              ? "Archive thiết bị"
              : confirm.action === "restore"
                ? "Khôi phục thiết bị"
                : confirm.device.enabled
                  ? "Tạm dừng giám sát"
                  : "Bật giám sát"
          }
          description={confirm.device.name}
          onClose={() => setConfirm(null)}
          busy={busy}
        >
          <p className="text-sm leading-relaxed text-slate-600">
            {confirm.action === "archive"
              ? "Thiết bị sẽ ngừng được giám sát và ẩn khỏi danh sách mặc định. Lịch sử không bị xóa."
              : confirm.action === "restore"
                ? "Thiết bị sẽ xuất hiện lại ở trạng thái tạm dừng. Bạn có thể bật giám sát sau."
                : "Collector sẽ nhận thay đổi ở lần đồng bộ tiếp theo."}
          </p>
          {error && <ErrorBox message={error} />}
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setConfirm(null)}
            >
              Hủy
            </Button>
            <Button
              variant={confirm.action === "archive" ? "danger" : "primary"}
              disabled={busy}
              onClick={() => void act()}
            >
              {busy ? "Đang xử lý…" : "Xác nhận"}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
