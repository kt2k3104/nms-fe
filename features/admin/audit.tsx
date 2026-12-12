"use client";
import { useState } from "react";
import { useResource } from "@/lib/use-resource";
import { query } from "@/lib/api";
import { date } from "@/lib/format";
import {
  Button,
  Card,
  PageHead,
  Table,
  Td,
  Dialog,
  Field,
  Input,
  Select,
  Loading,
} from "@/components/ui";
import { AdminOnly, Feedback, Pager, type Page } from "./shared";

const iso = (v: string) =>
  v && Number.isFinite(Date.parse(v)) ? new Date(v).toISOString() : undefined;

type Audit = {
  id: number;
  actor_id: number | null;
  actor_role: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  old_values: unknown;
  new_values: unknown;
  ip_address: string | null;
  user_agent: string | null;
  request_id: string | null;
  outcome: string;
  created_at: string;
};

function AuditList() {
  const [filters, setFilters] = useState({
    actor_id: "",
    action: "",
    resource_type: "",
    resource_id: "",
    outcome: "",
    from: "",
    to: "",
  });
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<Audit | null>(null);

  const data = useResource<Page<Audit>>(
    `/audit-logs${query({ ...filters, from: iso(filters.from), to: iso(filters.to), limit: 25, offset })}`,
    30000,
  );

  return (
    <>
      <PageHead
        title="Nhật ký kiểm toán"
        description="Tra cứu hoạt động quản trị và thay đổi trước/sau."
        action={
          <Button variant="secondary" onClick={data.refresh}>
            Làm mới
          </Button>
        }
      />
      <Feedback error={data.error} />
      <Card>
        <div className="grid gap-3 p-4 md:grid-cols-3">
          {(
            [
              "actor_id",
              "action",
              "resource_type",
              "resource_id",
              "from",
              "to",
            ] as const
          ).map((k) => (
            <Field
              key={k}
              label={
                {
                  actor_id: "Actor ID",
                  action: "Action",
                  resource_type: "Loại tài nguyên",
                  resource_id: "ID tài nguyên",
                  from: "Từ (giờ local)",
                  to: "Đến (không gồm)",
                }[k]
              }
            >
              <Input
                type={
                  k === "from" || k === "to"
                    ? "datetime-local"
                    : k === "actor_id"
                      ? "number"
                      : "text"
                }
                min={k === "actor_id" ? 1 : undefined}
                value={filters[k]}
                onChange={(e) => {
                  setFilters((f) => ({ ...f, [k]: e.target.value }));
                  setOffset(0);
                }}
              />
            </Field>
          ))}
          <Field label="Kết quả">
            <Select
              value={filters.outcome}
              onChange={(e) => {
                setFilters((f) => ({ ...f, outcome: e.target.value }));
                setOffset(0);
              }}
            >
              <option value="">Tất cả</option>
              <option>SUCCESS</option>
              <option>FAILURE</option>
            </Select>
          </Field>
        </div>
        {data.loading ? (
          <Loading />
        ) : (
          <Table
            headers={[
              "Thời gian",
              "Actor",
              "Action",
              "Tài nguyên",
              "Kết quả",
              "Chi tiết",
            ]}
          >
            {data.data?.items.map((a) => (
              <tr key={a.id}>
                <Td>{date(a.created_at)}</Td>
                <Td>
                  {a.actor_id ?? "—"} · {a.actor_role ?? "—"}
                </Td>
                <Td>{a.action}</Td>
                <Td>
                  {a.resource_type}/{a.resource_id ?? "—"}
                </Td>
                <Td>{a.outcome}</Td>
                <Td>
                  <Button variant="secondary" onClick={() => setSelected(a)}>
                    Xem
                  </Button>
                </Td>
              </tr>
            ))}
          </Table>
        )}
        <Pager
          offset={offset}
          limit={25}
          total={data.data?.total ?? 0}
          setOffset={setOffset}
        />
      </Card>
      {selected && (
        <Dialog
          title={`${selected.action} #${selected.id}`}
          onClose={() => setSelected(null)}
        >
          <div className="space-y-3 text-sm break-all">
            <p>IP: {selected.ip_address ?? "—"}</p>
            <p>Request: {selected.request_id ?? "—"}</p>
            <p>User agent: {selected.user_agent ?? "—"}</p>
            {(["old_values", "new_values"] as const).map((k) => (
              <div key={k}>
                <strong>
                  {k === "old_values" ? "Trước thay đổi" : "Sau thay đổi"}
                </strong>
                <pre className="max-h-56 overflow-auto rounded bg-slate-100 p-3 text-xs whitespace-pre-wrap">
                  {JSON.stringify(selected[k], null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </Dialog>
      )}
    </>
  );
}

export function AuditLogs() {
  return (
    <AdminOnly>
      <AuditList />
    </AdminOnly>
  );
}
