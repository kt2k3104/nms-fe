"use client";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { messageOf } from "@/lib/api";
import { Button, ErrorBox, Note } from "@/components/ui";
export type Page<T> = {
  items: T[];
  total: number;
  limit: number;
  offset: number;
};

export function AdminOnly({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  return session?.user.role === "admin" ? (
    <>{children}</>
  ) : (
    <Note>Bạn không có quyền quản trị.</Note>
  );
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
      setNotice("Đã lưu thay đổi.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, notice, run };
}

export function Feedback({
  error,
  notice,
}: {
  error?: string;
  notice?: string;
}) {
  return (
    <>
      {error && <ErrorBox message={error} />} {notice && <Note>{notice}</Note>}
    </>
  );
}

export function Pager({
  offset,
  limit,
  total,
  setOffset,
}: {
  offset: number;
  limit: number;
  total: number;
  setOffset: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-2 p-3 text-sm">
      <span>{total} bản ghi</span>
      <Button
        variant="secondary"
        disabled={offset === 0}
        onClick={() => setOffset(Math.max(0, offset - limit))}
      >
        Trước
      </Button>
      <Button
        variant="secondary"
        disabled={offset + limit >= total}
        onClick={() => setOffset(offset + limit)}
      >
        Sau
      </Button>
    </div>
  );
}

export const json = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});
