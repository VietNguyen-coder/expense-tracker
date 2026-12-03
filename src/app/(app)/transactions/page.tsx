// Trang DANH SÁCH GIAO DỊCH ("/transactions") — xem wireframe trong docs/THIET-KE.md.
// Hôm nay (ngày 5) vẫn dùng DỮ LIỆU GIẢ.
// - Ngày 8:  đọc dữ liệu thật từ Supabase
// - Ngày 10: nút ✏️ 🗑 hoạt động
// - Ngày 11: nút ◀ ▶ đổi tháng hoạt động
//
// Bộ lọc [Tất cả] [Chi] [Thu] lưu trên ĐƯỜNG DẪN: /transactions?type=expense
// Lợi ích: không cần "use client" + useState, tải lại trang hay gửi link cho người khác vẫn giữ bộ lọc.
import Link from "next/link";
import { Suspense } from "react";
import { TransactionItem } from "@/components/transaction-item";
import { formatDayHeading, formatVND } from "@/lib/format";
import { mockTransactions } from "@/lib/mock-data";
import type { Transaction, TransactionType } from "@/lib/types";

const FILTERS = [
  { label: "Tất cả", value: undefined },
  { label: "Chi", value: "expense" },
  { label: "Thu", value: "income" },
] as const;

// PageProps<"/transactions"> là kiểu Next.js tự sinh ra.
export default function TransactionsPage({ searchParams }: PageProps<"/transactions">) {
  return (
    <div className="space-y-4">
      {/* Hàng tiêu đề: nút quay lại + chọn tháng (tạm thời chỉ hiển thị) */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/" aria-label="Về trang tổng quan" className="rounded-full p-2 hover:bg-zinc-100">
            ←
          </Link>
          <h1 className="text-lg font-semibold">Giao dịch</h1>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" disabled className="rounded-full p-2 text-zinc-400" aria-label="Tháng trước">
            ◀
          </button>
          <span className="font-medium">12/2026</span>
          <button type="button" disabled className="rounded-full p-2 text-zinc-400" aria-label="Tháng sau">
            ▶
          </button>
        </div>
      </div>

      {/* Phần trên (tiêu đề) giống nhau với mọi người → Next.js dựng sẵn từ lúc build, hiện ngay lập tức.
          Phần dưới phụ thuộc URL (?type=...) → chỉ tính được khi có người truy cập.
          Bọc trong <Suspense>: trong lúc chờ, hiện khung xám "fallback" thay vì bắt cả trang đợi.
          (Dự án bật cacheComponents trong next.config.ts nên Next.js BẮT BUỘC làm vậy.) */}
      <Suspense fallback={<ListSkeleton />}>
        <FilteredList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FilteredList({ searchParams }: Pick<PageProps<"/transactions">, "searchParams">) {
  // searchParams là một Promise → phải await mới lấy được giá trị
  const { type } = await searchParams;
  // Người dùng có thể gõ bậy lên URL (?type=abc) → chỉ chấp nhận 2 giá trị hợp lệ
  const filter: TransactionType | undefined = type === "income" || type === "expense" ? type : undefined;

  const transactions = filter ? mockTransactions.filter((t) => t.type === filter) : mockTransactions;
  const groups = groupByDay(transactions);

  return (
    <>
      {/* Bộ lọc: mỗi nút là một Link đổi ?type=... trên URL */}
      <nav className="flex gap-2">
        {FILTERS.map((f) => {
          const active = f.value === filter;
          return (
            <Link
              key={f.label}
              href={f.value ? `/transactions?type=${f.value}` : "/transactions"}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                active ? "bg-blue-600 text-white" : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>

      {groups.length === 0 ? (
        <p className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-zinc-500">
          Chưa có giao dịch nào.
        </p>
      ) : (
        groups.map((group) => (
          <section key={group.date} className="rounded-2xl border border-zinc-200 bg-white px-4 pt-3">
            {/* Tiêu đề ngày + tổng của ngày đó (thu trừ chi) */}
            <div className="flex items-center justify-between border-b border-zinc-100 pb-2 text-sm">
              <h2 className="font-semibold text-zinc-700">{formatDayHeading(group.date)}</h2>
              <span className={`font-semibold ${group.total >= 0 ? "text-green-600" : "text-zinc-700"}`}>
                {group.total >= 0 ? "+" : "-"}
                {formatVND(Math.abs(group.total))}
              </span>
            </div>
            <ul className="divide-y divide-zinc-100">
              {group.items.map((t) => (
                <TransactionItem key={t.id} transaction={t} showActions showDate={false} />
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}

// Khung xám nhấp nháy (animate-pulse) hiện trong lúc chờ danh sách
function ListSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-56 animate-pulse rounded-full bg-zinc-200" />
      <div className="h-40 animate-pulse rounded-2xl bg-zinc-200" />
    </div>
  );
}

// Gom giao dịch theo ngày: [{ date: "2026-12-03", total: -70000, items: [...] }, ...]
// Dữ liệu đã sắp xếp mới → cũ, nên các giao dịch cùng ngày luôn đứng cạnh nhau.
function groupByDay(transactions: Transaction[]) {
  const groups: { date: string; total: number; items: Transaction[] }[] = [];

  for (const t of transactions) {
    let last = groups.at(-1);
    if (!last || last.date !== t.occurred_on) {
      last = { date: t.occurred_on, total: 0, items: [] };
      groups.push(last);
    }
    last.items.push(t);
    last.total += t.type === "income" ? t.amount : -t.amount;
  }

  return groups;
}
