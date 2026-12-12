"use client";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import type { User } from "@/lib/types";
import { Button, Card, PageHead, Field, Input, Note } from "@/components/ui";
import { Feedback, json, useAction } from "./shared";

export function Profile() {
  const { session, api, signOut, updateUser } = useAuth();
  const [name, setName] = useState(session?.user.full_name ?? "");
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const a = useAction(),
    b = useAction();

  return (
    <>
      <PageHead
        title="Tài khoản"
        description="Hồ sơ và bảo mật phiên đăng nhập."
      />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-5">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void a.run(async () => {
                const user = await api<User>(
                  "/auth/profile",
                  json("PATCH", { full_name: name }),
                );
                updateUser(user);
              });
            }}
          >
            <Field label="Email">
              <Input readOnly value={session?.user.email ?? ""} />
            </Field>
            <Field label="Họ tên">
              <Input
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Role">
              <Input readOnly value={session?.user.role ?? ""} />
            </Field>
            <Feedback error={a.error} notice={a.notice} />
            <Button type="submit" disabled={a.busy}>
              Lưu hồ sơ
            </Button>
          </form>
        </Card>
        <Card className="p-5">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void b.run(async () => {
                if (password !== confirmPassword)
                  throw Error("Mật khẩu xác nhận không khớp.");
                await api(
                  "/auth/change-password",
                  json("POST", {
                    current_password: current,
                    new_password: password,
                  }),
                );
                signOut();
              });
            }}
          >
            <Field label="Mật khẩu hiện tại">
              <Input
                type="password"
                autoComplete="current-password"
                required
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
              />
            </Field>
            <Field label="Mật khẩu mới">
              <Input
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Field label="Xác nhận mật khẩu">
              <Input
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </Field>
            <Note>
              Đổi mật khẩu sẽ thu hồi các phiên và yêu cầu đăng nhập lại.
            </Note>
            <Feedback error={b.error} />
            <Button type="submit" disabled={b.busy}>
              Đổi mật khẩu
            </Button>
            <Button
              variant="secondary"
              disabled={b.busy}
              onClick={() => {
                if (confirm("Đăng xuất tất cả phiên?"))
                  void b.run(async () => {
                    await api("/auth/logout-all", { method: "POST" });
                    signOut();
                  });
              }}
            >
              Đăng xuất tất cả
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
