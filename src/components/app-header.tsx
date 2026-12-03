// Thanh trên cùng của các trang trong app (sau khi đăng nhập).
// Đây là Server Component (không có "use client").
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/(auth)/actions";
import { createClient } from "@/lib/supabase/server";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold">
          <span className="text-xl">💰</span>
          Chi Tiêu
        </Link>

        {/* Email người dùng phải đọc từ cookie → chỉ biết khi có người truy cập.
            Bọc <Suspense> để phần còn lại của header (logo) hiện ngay, không phải đợi. */}
        <Suspense fallback={<div className="h-5 w-32 animate-pulse rounded bg-zinc-100" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}

async function UserMenu() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims.email;

  return (
    <div className="flex min-w-0 items-center gap-2">
      {/* hidden sm:block: điện thoại màn hình hẹp thì ẩn email, chỉ hiện nút */}
      <span className="hidden truncate text-sm text-zinc-500 sm:block">{email}</span>

      {/* Form gọi thẳng Server Action logout — không cần "use client", không cần onClick.
          Nút vẫn hoạt động kể cả khi JavaScript trên trình duyệt chưa tải xong. */}
      <form action={logout}>
        <button type="submit" className="shrink-0 rounded-lg px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100">
          Đăng xuất
        </button>
      </form>
    </div>
  );
}
