"use client";
import { useAuth } from "@/lib/auth";
import { useResource } from "@/lib/use-resource";
import { API_URL } from "@/lib/api";
import type { Health } from "@/lib/types";
import {
  Button,
  Card,
  CardHead,
  ErrorBox,
  Note,
  PageHead,
  StatusPill,
} from "@/components/ui";
import { Rules } from "@/features/alerts";

export default function Settings() {
  const { session, signOut } = useAuth();

  const health = useResource<Health>("/health", 30000, false);

  return (
    <>
      <PageHead
        eyebrow="SYSTEM / CONFIGURATION"
        title="Cấu hình hệ thống"
        description="Quản lý ngưỡng cảnh báo, xem thông tin môi trường và tài khoản đang đăng nhập."
      />
      <div className="mb-5 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHead
            title="Kết nối Backend"
            action={
              <Button
                variant="secondary"
                icon="refresh"
                onClick={health.refresh}
              >
                Kiểm tra
              </Button>
            }
          />
          <div className="space-y-4 p-5">
            <div>
              <p className="text-xs text-slate-500">API endpoint</p>
              <p className="mt-1 break-all font-mono text-xs font-medium">
                {API_URL || "Chưa cấu hình"}
              </p>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Health Check</span>
              <StatusPill
                status={
                  health.data?.status === "ok" && !health.error
                    ? "ONLINE"
                    : "UNKNOWN"
                }
              />
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Backend version</span>
              <strong>{health.data?.version ?? "—"}</strong>
            </div>
            {health.error && <ErrorBox message={health.error} />}
            <p className="text-xs text-slate-500">
              Health Check chỉ xác nhận API phản hồi, không phải kết quả kiểm
              tra toàn bộ thiết bị.
            </p>
          </div>
        </Card>
        <Card>
          <CardHead title="Tài khoản hiện tại" />
          <div className="space-y-3 p-5">
            <div className="text-lg font-bold">{session?.user.full_name}</div>
            <div className="break-all text-sm text-slate-500">
              {session?.user.email}
            </div>
            <div className="text-sm text-slate-600">
              Vai trò:{" "}
              {session?.user.role === "admin"
                ? "Quản trị viên"
                : session?.user.role === "operator"
                  ? "Nhân viên vận hành"
                  : "Người quan sát"}
            </div>
            <Button variant="secondary" icon="logout" onClick={signOut}>
              Đăng xuất
            </Button>
            <p className="text-xs text-slate-500">
              JWT được lưu trong phiên trình duyệt hiện tại. Backend kiểm tra
              quyền truy cập các API.
            </p>
          </div>
        </Card>
      </div>
      <Rules />
      <div className="mt-5">
        <Note>
          Frontend v0.2.0 · Next.js / Tailwind CSS. Hệ thống thử nghiệm sử dụng
          REST API và polling, không sử dụng WebSocket. Các giá trị thiếu được
          biểu diễn bằng dấu —.
        </Note>
      </div>
    </>
  );
}
