// Thanh trên cùng của các trang trong app (sau khi đăng nhập).
// Đây là Server Component (không có "use client").
import { LogOut } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { NavLinks } from "@/components/nav-links";
import { createClient } from "@/lib/supabase/server";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200/80 bg-white/90 backdrop-blur print:hidden">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-3 px-3 sm:px-4">
        <Link href="/" className="shrink-0">
          <Logo />
        </Link>

        {/* Màn hình rộng (sm: ≥ 640px): các tab nằm giữa header */}
        <div className="hidden sm:block">
          <NavLinks />
        </div>

        {/* Email người dùng phải đọc từ cookie → chỉ biết khi có người truy cập.
            Bọc <Suspense> để phần còn lại của header (logo) hiện ngay, không phải đợi. */}
        <Suspense fallback={<div className="h-5 w-32 animate-pulse rounded bg-zinc-100" />}>
          <UserMenu />
        </Suspense>
      </div>
      {/* Điện thoại: các tab nằm ở thanh dưới đáy (BottomNav, đặt trong (app)/layout.tsx) */}
    </header>
  );
}

async function UserMenu() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims.email;

  return (
    <div className="flex min-w-0 items-center gap-2">
      {/* Form gọi thẳng Server Action logout — không cần "use client", không cần onClick.
          Nút vẫn hoạt động kể cả khi JavaScript trên trình duyệt chưa tải xong. */}
      <form action={logout}>
        {/* Header đã chật vì 4 tab → email chỉ hiện khi rê chuột vào nút (title) */}
        <button
          type="submit"
          title={email ? `Đang đăng nhập: ${email}` : undefined}
          aria-label="Đăng xuất"
          className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
        >
          <LogOut className="size-4" aria-hidden />
          <span className="hidden sm:inline">Đăng xuất</span>
        </button>
      </form>
    </div>
  );
}
