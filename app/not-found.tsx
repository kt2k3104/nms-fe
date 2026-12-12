import Link from "next/link";
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center">
      <div>
        <p className="text-sm font-bold tracking-widest text-indigo-600">
          404 / NMS
        </p>
        <h1 className="mt-4 text-3xl font-bold">Không tìm thấy trang</h1>
        <Link
          href="/dashboard"
          className="mt-6 inline-block rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white"
        >
          Về tổng quan
        </Link>
      </div>
    </main>
  );
}
