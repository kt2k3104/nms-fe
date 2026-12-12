"use client";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { useResource } from "@/lib/use-resource";
import { query } from "@/lib/api";
import type { User, Site } from "@/lib/types";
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
  Note,
} from "@/components/ui";
import {
  AdminOnly,
  Feedback,
  Pager,
  json,
  useAction,
  type Page,
} from "./shared";

type Account = User & { username: string; status: string };

const roles = ["viewer", "operator", "admin"];

const statuses = ["active", "inactive", "blocked"];

function UserForm({
  user,
  onClose,
  onSaved,
}: {
  user?: Account;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { api } = useAuth();
  const [form, setForm] = useState({
    email: user?.email ?? "",
    username: user?.username ?? "",
    full_name: user?.full_name ?? "",
    role: user?.role ?? "viewer",
    password: "",
  });
  const a = useAction();

  function submit(e: FormEvent) {
    e.preventDefault();
    void a.run(async () => {
      const { role, password, ...profile } = form;
      await api(
        user ? `/users/${user.id}` : "/users",
        json(
          user ? "PATCH" : "POST",
          user ? profile : { ...profile, role, password },
        ),
      );
      onSaved();
    });
  }

  return (
    <Dialog
      title={user ? "Sửa hồ sơ" : "Tạo người dùng"}
      busy={a.busy}
      onClose={onClose}
    >
      <form className="space-y-3" onSubmit={submit}>
        <fieldset disabled={a.busy} className="space-y-3">
          {(["email", "username", "full_name"] as const).map((k) => (
            <Field
              key={k}
              label={
                { email: "Email", username: "Username", full_name: "Họ tên" }[k]
              }
            >
              <Input
                type={k === "email" ? "email" : "text"}
                required
                maxLength={k === "username" ? 50 : 100}
                value={form[k]}
                onChange={(e) =>
                  setForm((f) => ({ ...f, [k]: e.target.value }))
                }
              />
            </Field>
          ))}
          {!user && (
            <>
              <Field label="Role">
                <Select
                  value={form.role}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, role: e.target.value }))
                  }
                >
                  {roles.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Mật khẩu"
                hint="Ít nhất 12 ký tự, tối đa 72 byte UTF-8"
              >
                <Input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={72}
                  value={form.password}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, password: e.target.value }))
                  }
                />
              </Field>
            </>
          )}
        </fieldset>
        <Feedback error={a.error} />
        <Button type="submit" disabled={a.busy}>
          Lưu
        </Button>
      </form>
    </Dialog>
  );
}

function Grants({
  user,
  onClose,
  onSaved,
}: {
  user: Account;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { api } = useAuth();
  const sites = useResource<Site[]>("/sites");
  const grants = useResource<{ site_ids: string[]; global_access: boolean }>(
    `/users/${user.id}/sites`,
  );
  const [draft, setDraft] = useState<string[] | null>(null);
  const chosen = draft ?? grants.data?.site_ids ?? [];
  const a = useAction();

  return (
    <Dialog
      title={`Site của ${user.username}`}
      description="Thay đổi phạm vi sẽ thu hồi phiên hiện tại của người dùng."
      onClose={onClose}
      busy={a.busy}
    >
      {grants.loading || sites.loading ? (
        <Loading />
      ) : grants.error || sites.error ? (
        <Feedback error={grants.error || sites.error} />
      ) : grants.data?.global_access ? (
        <Note>Admin có quyền toàn hệ thống.</Note>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void a.run(async () => {
              await api(
                `/users/${user.id}/sites`,
                json("PUT", { site_ids: chosen }),
              );
              onSaved();
            });
          }}
        >
          {sites.data
            ?.filter((s) => !s.archived_at)
            .map((s) => (
              <label className="flex gap-2 text-sm" key={s.id}>
                <input
                  type="checkbox"
                  disabled={a.busy}
                  checked={chosen.includes(s.id)}
                  onChange={(e) =>
                    setDraft(
                      e.target.checked
                        ? [...chosen, s.id]
                        : chosen.filter((id) => id !== s.id),
                    )
                  }
                />
                {s.name} ({s.id})
              </label>
            ))}
          <Feedback error={a.error} />
          <Button
            type="submit"
            disabled={a.busy || !grants.data || !sites.data}
          >
            Lưu phạm vi
          </Button>
        </form>
      )}
    </Dialog>
  );
}

function SecurityAction({
  user,
  kind,
  onClose,
  onSaved,
}: {
  user: Account;
  kind: "role" | "status" | "reset-password";
  onClose: () => void;
  onSaved: () => void;
}) {
  const { api } = useAuth();
  const [value, setValue] = useState(
    kind === "role" ? user.role : kind === "status" ? user.status : "",
  );
  const a = useAction();

  return (
    <Dialog
      title={`Thay đổi ${kind} — ${user.username}`}
      description="Thao tác bảo mật sẽ thu hồi các phiên hiện tại."
      onClose={onClose}
      busy={a.busy}
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void a.run(async () => {
            await api(
              `/users/${user.id}/${kind}`,
              json(kind === "reset-password" ? "POST" : "PATCH", {
                [kind === "reset-password" ? "password" : kind]: value,
              }),
            );
            onSaved();
          });
        }}
      >
        {kind === "reset-password" ? (
          <Field label="Mật khẩu mới">
            <Input
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={72}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </Field>
        ) : (
          <Select value={value} onChange={(e) => setValue(e.target.value)}>
            {(kind === "role" ? roles : statuses).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </Select>
        )}
        <Feedback error={a.error} />
        <Button type="submit" disabled={a.busy}>
          Xác nhận
        </Button>
      </form>
    </Dialog>
  );
}

function UserList() {
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const data = useResource<Page<Account>>(
    `/users${query({ search, limit: 25, offset })}`,
    30000,
  );
  const [dialog, setDialog] = useState<{
    kind: "create" | "edit" | "grants" | "role" | "status" | "reset-password";
    user?: Account;
  } | null>(null);

  const close = () => setDialog(null);

  const saved = () => {
    close();
    data.refresh();
  };

  return (
    <>
      <PageHead
        title="Quản lý người dùng"
        description="Tài khoản, RBAC, trạng thái và quyền Site."
        action={
          <Button onClick={() => setDialog({ kind: "create" })}>
            Tạo tài khoản
          </Button>
        }
      />
      <Feedback error={data.error} />
      <Card>
        <div className="p-4">
          <Input
            aria-label="Tìm người dùng"
            placeholder="Email, username, họ tên"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setOffset(0);
            }}
          />
        </div>
        {data.loading ? (
          <Loading />
        ) : (
          <Table headers={["Tài khoản", "Role", "Trạng thái", "Thao tác"]}>
            {data.data?.items.map((u) => (
              <tr key={u.id}>
                <Td>
                  <strong>{u.full_name}</strong>
                  <p className="text-xs text-slate-500">
                    {u.username} · {u.email}
                  </p>
                </Td>
                <Td>{u.role}</Td>
                <Td>{u.status}</Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        "edit",
                        "role",
                        "status",
                        "reset-password",
                        "grants",
                      ] as const
                    )
                      .filter((k) => k !== "grants" || u.role !== "admin")
                      .map((k) => (
                        <Button
                          key={k}
                          variant="secondary"
                          onClick={() => setDialog({ kind: k, user: u })}
                        >
                          {
                            {
                              edit: "Hồ sơ",
                              role: "Role",
                              status: "Trạng thái",
                              "reset-password": "Reset mật khẩu",
                              grants: "Sites",
                            }[k]
                          }
                        </Button>
                      ))}
                  </div>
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
      {dialog &&
        (dialog.kind === "create" || dialog.kind === "edit" ? (
          <UserForm user={dialog.user} onClose={close} onSaved={saved} />
        ) : dialog.kind === "grants" && dialog.user ? (
          <Grants user={dialog.user} onClose={close} onSaved={saved} />
        ) : dialog.user && dialog.kind !== "grants" ? (
          <SecurityAction
            user={dialog.user}
            kind={dialog.kind}
            onClose={close}
            onSaved={saved}
          />
        ) : null)}
    </>
  );
}

export function Users() {
  return (
    <AdminOnly>
      <UserList />
    </AdminOnly>
  );
}
