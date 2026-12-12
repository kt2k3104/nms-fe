"use client";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { useResource } from "@/lib/use-resource";
import { idPath } from "@/lib/api";
import type { Site } from "@/lib/types";
import {
  Button,
  Card,
  PageHead,
  Table,
  Td,
  Dialog,
  Field,
  Input,
  Loading,
  Note,
} from "@/components/ui";

import { Feedback, json, useAction } from "./shared";

function SiteForm({
  site,
  onClose,
  onSaved,
}: {
  site?: Site;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { api } = useAuth();

  const [form, setForm] = useState({
    id: site?.id ?? "",
    name: site?.name ?? "",
    location: site?.location ?? "",
    description: site?.description ?? "",
  });

  const a = useAction();

  function submit(e: FormEvent) {
    e.preventDefault();
    void a.run(async () => {
      const { id, ...body } = form;
      await api(
        site ? `/sites/${idPath(id)}` : "/sites",
        json(site ? "PATCH" : "POST", site ? body : form),
      );
      onSaved();
    });
  }

  return (
    <Dialog
      title={site ? "Chỉnh sửa Site" : "Tạo Site"}
      busy={a.busy}
      onClose={onClose}
    >
      <form className="space-y-3" onSubmit={submit}>
        <fieldset disabled={a.busy} className="space-y-3">
          {(["id", "name", "location", "description"] as const).map((k) => (
            <Field
              key={k}
              label={
                {
                  id: "Site ID",
                  name: "Tên Site",
                  location: "Địa điểm",
                  description: "Mô tả",
                }[k]
              }
            >
              <Input
                value={form[k]}
                required={k === "id" || k === "name"}
                disabled={k === "id" && !!site}
                maxLength={
                  { id: 80, name: 100, location: 200, description: 2000 }[k]
                }
                onChange={(e) =>
                  setForm((f) => ({ ...f, [k]: e.target.value }))
                }
              />
            </Field>
          ))}
        </fieldset>
        <Feedback error={a.error} />
        <Button type="submit" disabled={a.busy}>
          Lưu
        </Button>
      </form>
    </Dialog>
  );
}

export function Sites() {
  const { session, api } = useAuth();
  const admin = session?.user.role === "admin";
  const data = useResource<Site[]>("/sites", 30000);
  const [form, setForm] = useState<{ site?: Site } | null>(null);

  const a = useAction();

  return (
    <>
      <PageHead
        title="Quản lý chi nhánh"
        description="Phân nhóm hạ tầng theo Site và phạm vi được cấp quyền."
        action={
          admin ? (
            <Button onClick={() => setForm({})}>Tạo Site</Button>
          ) : undefined
        }
      />
      <Feedback error={data.error || a.error} notice={a.notice} />
      <Card>
        {data.loading ? (
          <Loading />
        ) : (
          <Table
            headers={["Site ID", "Tên", "Địa điểm", "Trạng thái", "Thao tác"]}
          >
            {data.data?.map((s) => (
              <tr key={s.id}>
                <Td>{s.id}</Td>
                <Td>
                  {s.name}
                  <p className="text-xs text-slate-500">{s.description}</p>
                </Td>
                <Td>{s.location || "—"}</Td>
                <Td>{s.archived_at ? "Đã lưu trữ" : "Hoạt động"}</Td>
                <Td>
                  {admin && !s.archived_at && (
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        disabled={a.busy}
                        onClick={() => setForm({ site: s })}
                      >
                        Sửa
                      </Button>
                      {s.id !== "default-site" && (
                        <Button
                          variant="secondary"
                          disabled={a.busy}
                          onClick={() => {
                            if (confirm(`Archive Site ${s.id}?`))
                              void a.run(async () => {
                                await api(`/sites/${idPath(s.id)}`, {
                                  method: "DELETE",
                                });
                                data.refresh();
                              });
                          }}
                        >
                          Archive
                        </Button>
                      )}
                    </div>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        )}
        {!data.loading && !data.data?.length && (
          <Note>Chưa có Site trong phạm vi.</Note>
        )}
      </Card>
      {form && (
        <SiteForm
          site={form.site}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            data.refresh();
          }}
        />
      )}
    </>
  );
}
