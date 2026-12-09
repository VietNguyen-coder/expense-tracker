// Thanh chọn tháng  ◀ Tháng 12/2026 ▶  — dùng ở trang Tổng quan và trang Giao dịch.
//
// Mỗi mũi tên là một <Link> đổi ?month=... trên đường dẫn, KHÔNG cần "use client" hay useState:
// bấm vào → Next.js tải trang với tháng mới → server đọc giao dịch của tháng đó.
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { isCurrentMonth, type MonthRange } from "@/lib/month";

type Props = {
  range: MonthRange;
  path: "/" | "/transactions" | "/wallets" | "/report";
  // Các tham số khác cần giữ nguyên khi đổi tháng, VD: { type: "expense" }
  keep?: Record<string, string | undefined>;
};

// Tạo đường dẫn: hrefFor("/transactions", "2026-11", { type: "expense" }) → "/transactions?month=2026-11&type=expense"
export function hrefFor(path: string, month: string | undefined, keep: Record<string, string | undefined> = {}) {
  const params = new URLSearchParams();
  if (month) params.set("month", month);
  for (const [key, value] of Object.entries(keep)) if (value) params.set(key, value);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function MonthNav({ range, path, keep }: Props) {
  const arrow = "flex size-10 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100";

  return (
    <div className="flex items-center justify-center gap-1">
      <Link href={hrefFor(path, range.prev, keep)} className={arrow} aria-label="Tháng trước">
        <ChevronLeft className="size-5" aria-hidden />
      </Link>
      <h1 className="min-w-36 text-center text-lg font-semibold">{range.label}</h1>
      <Link href={hrefFor(path, range.next, keep)} className={arrow} aria-label="Tháng sau">
        <ChevronRight className="size-5" aria-hidden />
      </Link>
      {/* Đang xem tháng khác → hiện nút quay về tháng hiện tại (bỏ ?month= trên URL) */}
      {!isCurrentMonth(range) && (
        <Link
          href={hrefFor(path, undefined, keep)}
          className="ml-1 rounded-full px-3 py-1 text-sm text-brand-600 ring-1 ring-brand-200 hover:bg-brand-50"
        >
          Tháng này
        </Link>
      )}
    </div>
  );
}
