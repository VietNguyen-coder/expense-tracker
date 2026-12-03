// Thanh trên cùng của các trang trong app (sau khi đăng nhập).
// Đây là Server Component (không có "use client") vì chỉ hiển thị, không cần bấm/gõ.
import Link from "next/link";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="text-xl">💰</span>
          Chi Tiêu
        </Link>

        {/* Ngày 7 mới có đăng nhập thật, nên tạm thời nút này chưa làm gì */}
        <button
          type="button"
          disabled
          title="Sẽ hoạt động ở ngày 7"
          className="rounded-lg px-3 py-1.5 text-sm text-zinc-500 hover:bg-zinc-100 disabled:cursor-not-allowed"
        >
          Đăng xuất
        </button>
      </div>
    </header>
  );
}
