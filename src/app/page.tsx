// Trang tạm thời của ngày 3: kiểm tra kết nối tới Supabase.
// Ngày 4 sẽ thay bằng giao diện trang Tổng quan.
//
// Project này bật "Cache Components" (xem next.config.ts):
// - Phần TĨNH (khung, tiêu đề) được tạo sẵn lúc build → hiện ra ngay lập tức.
// - Phần ĐỘNG (cần chạy lại mỗi lần mở, ví dụ kiểm tra database, đọc cookie)
//   phải nằm trong <Suspense>. Trong lúc chờ, người dùng thấy phần "fallback".
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function checkConnection() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    return {
      ok: false,
      message: "Chưa có biến môi trường (file .env.local hoặc cài đặt trên Vercel).",
    };
  }

  try {
    const supabase = await createClient();
    // Chưa đăng nhập nên Row Level Security sẽ trả về 0 dòng — vậy là đúng.
    // Điều ta cần kiểm tra là: không có lỗi = bảng tồn tại và kết nối được.
    const { error } = await supabase.from("categories").select("id").limit(1);
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: "Đã kết nối tới database." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}

// Phần động: chạy lại mỗi lần có người mở trang.
async function ConnectionStatus() {
  await connection(); // báo Next.js: đừng tạo sẵn phần này lúc build
  const status = await checkConnection();

  return (
    <div
      className={`rounded-lg px-4 py-3 text-sm ${
        status.ok
          ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
          : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
      }`}
    >
      <p className="font-medium">
        {status.ok ? "✅ Supabase: OK" : "❌ Supabase: lỗi"}
      </p>
      <p className="mt-1">{status.message}</p>
    </div>
  );
}

// Phần tĩnh: khung thẻ + tiêu đề.
export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-4xl">💰</p>
        <h1 className="mt-2 text-xl font-semibold">Chi Tiêu</h1>
        <p className="mt-1 text-sm text-zinc-500">Đang xây dựng</p>

        <div className="mt-6">
          <Suspense
            fallback={
              <div className="rounded-lg bg-zinc-100 px-4 py-3 text-sm text-zinc-500 dark:bg-zinc-800">
                Đang kiểm tra kết nối…
              </div>
            }
          >
            <ConnectionStatus />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
