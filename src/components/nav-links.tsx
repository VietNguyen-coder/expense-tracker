"use client";
// Điều hướng giữa các trang: Tổng quan · Giao dịch · Ví · Danh mục.
// "use client" vì cần usePathname() để biết đang ở trang nào mà tô đậm tab đó.
//
// 2 kiểu hiển thị:
// - NavLinks:  màn hình rộng → các tab nằm ngang trên header.
// - BottomNav: điện thoại → thanh tab DÍNH ĐÁY màn hình (ngón cái với tới dễ, giống app ngân hàng),
//              ở giữa chừa chỗ cho nút "+" thêm giao dịch.
import { House, ReceiptText, Tags, Wallet, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Tổng quan", icon: House },
  { href: "/transactions", label: "Giao dịch", icon: ReceiptText },
  { href: "/wallets", label: "Ví", icon: Wallet },
  { href: "/categories", label: "Danh mục", icon: Tags },
];

function useIsActive() {
  const pathname = usePathname();
  // Trang Sao kê (/report) mở từ Tổng quan → coi như đang ở tab Tổng quan
  return (href: string) =>
    href === "/" ? pathname === "/" || pathname.startsWith("/report") : pathname.startsWith(href);
}

export function NavLinks() {
  const isActive = useIsActive();
  return (
    <nav className="flex gap-1">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              active ? "bg-brand-50 text-brand-700" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            }`}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav() {
  const isActive = useIsActive();
  // Chia 2 tab trái + 2 tab phải, ô giữa để trống cho nút "+" (nút đó nằm trong transaction-dialog.tsx)
  const left = LINKS.slice(0, 2);
  const right = LINKS.slice(2);

  const tab = ({ href, label, icon: Icon }: (typeof LINKS)[number]) => {
    const active = isActive(href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
          active ? "text-brand-600" : "text-zinc-400"
        }`}
      >
        {/* Tab đang chọn: icon nét đậm hơn */}
        <Icon className="size-6" strokeWidth={active ? 2.3 : 1.8} aria-hidden />
        {label}
      </Link>
    );
  };

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden print:hidden">
      <div className="flex h-16">
        {left.map(tab)}
        <div className="w-20 shrink-0" aria-hidden />
        {right.map(tab)}
      </div>
    </nav>
  );
}
