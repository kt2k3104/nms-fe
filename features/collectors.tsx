"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRealtime } from "@/lib/realtime";
import { useAuth } from "@/lib/auth";
import { useResource } from "@/lib/use-resource";
import { API_URL, idPath, messageOf } from "@/lib/api";
import { date } from "@/lib/format";
import type { Collector, Device, Site } from "@/lib/types";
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
  Stat,
  StatusPill,
  Toggle,
  Select,
} from "@/components/ui";

const endpoint = (id: string) => `/collectors/${idPath(id)}`;

function CollectorForm({
  collector,
  operatorOnly = false,
  onClose,
  onSaved,
}: {
  collector?: Collector;
  operatorOnly?: boolean;
  onClose: () => void;
  onSaved: (secret?: { id: string; key: string }) => void;
}) {
  const { api } = useAuth();
  const { site } = useRealtime();
  const sites = useResource<Site[]>("/sites");
  const [siteId, setSiteId] = useState(
    collector?.site_id || site || "default-site",
  );
  const [id, setId] = useState(collector?.id ?? "");
  const [name, setName] = useState(collector?.name ?? "");
  const [poll, setPoll] = useState(collector?.poll_seconds ?? 15);
  const [enabled, setEnabled] = useState(collector?.enabled ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      if (collector) {
        await api(
          operatorOnly ? `${endpoint(id)}/polling-interval` : endpoint(id),
          {
            method: "PATCH",
            body: JSON.stringify(
              operatorOnly
                ? { poll_seconds: poll }
                : { name: name.trim(), poll_seconds: poll, enabled },
            ),
          },
        );
        onSaved();
      } else {
        const c = await api<
          Collector & {
            key: string;
          }
        >("/collectors", {
          method: "POST",
          body: JSON.stringify({
            id,
            name: name.trim(),
            poll_seconds: poll,
            site_id: siteId,
          }),
        });
        onSaved({ id: c.id, key: c.key });
      }
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={collector ? "Chỉnh sửa Collector" : "Đăng ký Collector"}
      description="Collector chủ động kết nối với Backend để lấy cấu hình và gửi Metrics."
      onClose={onClose}
      busy={busy}
    >
      <form className="space-y-4" onSubmit={submit}>
        <fieldset disabled={busy} className="space-y-4">
          {!collector && (
            <Field label="Site">
              <Select
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
              >
                {sites.data
                  ?.filter((s) => !s.archived_at)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </Select>
            </Field>
          )}
          <Field label="Collector ID">
            <Input
              required
              disabled={!!collector || busy || operatorOnly}
              maxLength={80}
              pattern="[A-Za-z0-9_\-]+"
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="collector-02"
            />
          </Field>
          <Field label="Tên Collector">
            <Input
              required
              disabled={operatorOnly}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Chi nhánh Hà Nội"
            />
          </Field>
          <Field
            label="Chu kỳ polling (giây)"
            hint="5–3600 giây. Chu kỳ thực tế có thể dài hơn nếu thiết bị phản hồi chậm."
          >
            <Input
              required
              type="number"
              min={5}
              max={3600}
              step={1}
              value={poll}
              onChange={(e) => setPoll(Number(e.target.value))}
            />
          </Field>
          {collector && !operatorOnly && (
            <Toggle
              checked={enabled}
              onChange={setEnabled}
              label="Cho phép Collector kết nối"
            />
          )}
        </fieldset>
        {error && <ErrorBox message={error} />}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Hủy
          </Button>
          <Button type="submit" disabled={busy}>
            {busy
              ? "Đang lưu…"
              : collector
                ? "Lưu thay đổi"
                : "Đăng ký và cấp key"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function SecretDialog({
  secret,
  onClose,
}: {
  secret: {
    id: string;
    key: string;
  };
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(secret.key);
      setCopied(true);
    } catch {
      setError("Không thể tự sao chép. Hãy chọn và sao chép key thủ công.");
    }
  }

  return (
    <Dialog
      title="Collector key đã được cấp"
      description="Key chỉ được trả về tại thời điểm tạo hoặc rotate."
      onClose={onClose}
    >
      <div className="space-y-4">
        <Note>
          Lưu key vào file môi trường riêng của Collector. Không commit key,
          không dùng làm JWT và không đặt trong NEXT_PUBLIC_*.
        </Note>
        <Field label="Collector ID">
          <Input readOnly value={secret.id} />
        </Field>
        <Field label="Collector API Key">
          <div className="flex gap-2">
            <Input
              readOnly
              className="font-mono"
              value={secret.key}
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button variant="secondary" icon="copy" onClick={() => void copy()}>
              {copied ? "Đã copy" : "Copy"}
            </Button>
          </div>
        </Field>
        {error && <ErrorBox message={error} />}
        <div className="rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200">
          <div className="break-all">
            CLOUD_API_URL=
            {/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(API_URL)
              ? "http://backend:9000/api/v1"
              : API_URL}
          </div>
          <div>COLLECTOR_ID={secret.id}</div>
          <div>COLLECTOR_KEY=&lt;key vừa cấp&gt;</div>
        </div>
        <p className="text-xs text-slate-500">
          Sau khi đóng, UI không lưu key này. Nếu mất, hãy rotate và cập nhật
          lại Collector.
        </p>
        <div className="flex justify-end">
          <Button onClick={onClose}>Tôi đã lưu key</Button>
        </div>
      </div>
    </Dialog>
  );
}
export function Collectors() {
  const { api, session } = useAuth();
  const admin = session?.user.role === "admin";
  const canOperate = admin || session?.user.role === "operator";
  const data = useResource<Collector[]>("/collectors", 15000);
  const devices = useResource<Device[]>("/devices", 15000);
  const [form, setForm] = useState<{
    collector?: Collector;
  } | null>(null);
  const [secret, setSecret] = useState<{
    id: string;
    key: string;
  } | null>(null);
  const [rotate, setRotate] = useState<Collector | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const rows = data.data ?? [];
  const filtered = rows.filter((c) =>
    `${c.id} ${c.name}`.toLowerCase().includes(search.toLowerCase()),
  );

  async function rotateKey() {
    if (!rotate) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{
        id: string;
        key: string;
      }>(`${endpoint(rotate.id)}/rotate-key`, { method: "POST" });
      setRotate(null);
      setSecret(result);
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
        eyebrow="INFRASTRUCTURE / COLLECTORS"
        title="Quản lý Collector"
        description="Quản lý bộ thu thập phân tán, trạng thái liên lạc, chu kỳ polling và khóa xác thực riêng."
        action={
          <>
            <Button
              variant="secondary"
              icon="refresh"
              onClick={() => {
                data.refresh();
                devices.refresh();
              }}
            >
              Làm mới
            </Button>
            {admin && (
              <Button icon="plus" onClick={() => setForm({})}>
                Đăng ký Collector
              </Button>
            )}
          </>
        }
      />
      {data.error && <ErrorBox message={data.error} retry={data.refresh} />}{" "}
      {devices.error && (
        <ErrorBox message={devices.error} retry={devices.refresh} />
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat
          label="Tổng Collector"
          value={data.data ? rows.length : "—"}
          icon="collectors"
        />
        <Stat
          label="Online"
          value={
            data.data ? rows.filter((c) => c.status === "ONLINE").length : "—"
          }
          icon="check"
          tone="green"
        />
        <Stat
          label="Offline"
          value={
            data.data ? rows.filter((c) => c.status === "OFFLINE").length : "—"
          }
          icon="warning"
          tone="red"
        />
        <Stat
          label="Tạm dừng"
          value={
            data.data ? rows.filter((c) => c.status === "DISABLED").length : "—"
          }
          icon="pause"
          tone="slate"
        />
      </div>
      <Card>
        <CardHead
          title="Collector fleet"
          description="Thông tin liên lạc được cập nhật định kỳ"
          action={
            <Input
              aria-label="Tìm Collector"
              placeholder="Tìm Collector…"
              className="max-w-52"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          }
        />
        {data.loading ? (
          <Loading />
        ) : filtered.length ? (
          <div className="grid gap-4 p-5 xl:grid-cols-2">
            {filtered.map((c) => {
              const assigned = (devices.data ?? []).filter(
                (d) => d.collector_id === c.id,
              );
              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Icon name="collectors" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-bold">{c.name}</h3>
                      <p className="break-all font-mono text-xs text-slate-500">
                        {c.id}
                      </p>
                    </div>
                    <StatusPill status={c.status} />
                  </div>
                  <div className="my-5 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3">
                    <div>
                      <p className="text-[10px] text-slate-500">Polling</p>
                      <p className="mt-1 font-bold">{c.poll_seconds}s</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Thiết bị</p>
                      <p className="mt-1 font-bold">
                        {devices.data ? assigned.length : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Version</p>
                      <p className="mt-1 break-all font-bold">
                        {c.version ?? "—"}
                      </p>
                    </div>
                  </div>
                  <p className="flex items-center gap-2 text-xs text-slate-500">
                    <Icon name="clock" className="size-4" /> Lần liên lạc:{" "}
                    {date(c.last_seen_at)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {assigned.slice(0, 6).map((d) => (
                      <Link
                        key={d.id}
                        href={`/devices/${idPath(d.id)}`}
                        className="rounded-md bg-slate-100 px-2 py-1 text-[11px] text-slate-700 hover:bg-indigo-50"
                      >
                        {d.name}
                      </Link>
                    ))}
                    {assigned.length > 6 && (
                      <span className="text-xs text-slate-500">
                        +{assigned.length - 6} khác
                      </span>
                    )}
                  </div>
                  {canOperate && (
                    <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
                      <Button
                        variant="secondary"
                        icon="edit"
                        onClick={() => setForm({ collector: c })}
                      >
                        {admin ? "Cấu hình" : "Chu kỳ polling"}
                      </Button>
                      {admin && (
                        <Button
                          variant="secondary"
                          icon="key"
                          onClick={() => {
                            setError("");
                            setRotate(c);
                          }}
                        >
                          Rotate key
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <Empty
            icon="collectors"
            title={
              data.data
                ? "Không có Collector phù hợp"
                : "Chưa tải được Collectors"
            }
            description="Đăng ký Collector để quản lý các thiết bị tập trung."
          />
        )}
      </Card>
      <div className="mt-5">
        <Note>
          OFFLINE nghĩa là Backend không nhận được liên lạc trong khoảng thời
          gian quy định; không khẳng định máy chạy Collector đã tắt. Community
          SNMP được quản lý tại Collector.
        </Note>
      </div>
      {form && (
        <CollectorForm
          operatorOnly={!admin}
          collector={form.collector}
          onClose={() => setForm(null)}
          onSaved={(s) => {
            setForm(null);
            if (s) setSecret(s);
            data.refresh();
          }}
        />
      )}
      {secret && (
        <SecretDialog secret={secret} onClose={() => setSecret(null)} />
      )}{" "}
      {rotate && (
        <Dialog
          title="Rotate Collector key"
          description={rotate.name}
          onClose={() => setRotate(null)}
          busy={busy}
        >
          <p className="text-sm leading-relaxed text-slate-600">
            Key cũ bị thu hồi ngay lập tức. Collector sẽ mất xác thực cho đến
            khi cập nhật key mới và khởi động lại container.
          </p>
          {error && <ErrorBox message={error} />}
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setRotate(null)}
            >
              Hủy
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => void rotateKey()}
            >
              {busy ? "Đang tạo…" : "Xác nhận rotate"}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
