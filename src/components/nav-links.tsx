"use client";
// Các tab điều hướng: Tổng quan · Giao dịch · Danh mục.
// "use client" vì cần usePathname() để biết đang ở trang nào mà tô đậm tab đó.
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Tổng quan", icon: "📊" },
  { href: "/transactions", label: "Giao dịch", icon: "📋" },
  { href: "/wallets", label: "Ví", icon: "👛" },
  { href: "/categories", label: "Danh mục", icon: "🏷️" },
] as const;

export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1">
      {LINKS.map((link) => {
        const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            // Điện thoại: 4 tab chia đều, biểu tượng nằm trên chữ. Màn hình rộng: biểu tượng cạnh chữ.
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-xs font-medium whitespace-nowrap sm:flex-none sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
              active ? "bg-blue-50 text-blue-700" : "text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            <span aria-hidden>{link.icon}</span>
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
