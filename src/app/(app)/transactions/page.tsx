// Trang DANH SÁCH GIAO DỊCH ("/transactions") — xem wireframe trong docs/THIET-KE.md.
//
// Tháng và bộ lọc lưu trên ĐƯỜNG DẪN: /transactions?month=2026-12&type=expense
// Lợi ích: không cần "use client" + useState, tải lại trang hay gửi link cho người khác vẫn giữ nguyên.
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { hrefFor, MonthNav } from "@/components/month-nav";
import { TransactionItem } from "@/components/transaction-item";
import { getCategories, getTransactions, getWallets } from "@/lib/data";
import { Money } from "@/components/money";
import { formatDayHeading } from "@/lib/format";
import { parseMonth } from "@/lib/month";
import { groupByDay, summarize } from "@/lib/stats";
import type { TransactionType } from "@/lib/types";

const FILTERS = [
  { label: "Tất cả", value: undefined },
  { label: "Chi", value: "expense" },
  { label: "Thu", value: "income" },
] as const;

// PageProps<"/transactions"> là kiểu Next.js tự sinh ra.
export default function TransactionsPage({ searchParams }: PageProps<"/transactions">) {
  return (
    <div className="space-y-4">
      {/* Phần tiêu đề giống nhau với mọi người → Next.js dựng sẵn từ lúc build, hiện ngay lập tức. */}
      <div className="flex items-center gap-2">
        <Link href="/" aria-label="Về trang tổng quan" className="flex size-9 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="text-lg font-semibold">Giao dịch</h1>
      </div>

      {/* Phần dưới phụ thuộc URL và người đăng nhập → chỉ tính được khi có người truy cập.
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
  const { type, month, wallet } = await searchParams;
  // Người dùng có thể gõ bậy lên URL (?type=abc) → chỉ chấp nhận 2 giá trị hợp lệ
  const filter: TransactionType | undefined = type === "income" || type === "expense" ? type : undefined;
  const range = parseMonth(month);
  const monthKey = month ? range.key : undefined; // không có ?month= thì giữ URL gọn

  // Promise.all: gửi 3 truy vấn CÙNG LÚC thay vì chờ xong cái này mới gửi cái kia → nhanh hơn nhiều
  const [all, categories, wallets] = await Promise.all([getTransactions(range), getCategories(), getWallets()]);
  // ?wallet=... chỉ chấp nhận id của ví mình đang có
  const walletFilter = wallets.find((w) => w.id === wallet)?.id;
  const transactions = all.filter(
    (t) => (!filter || t.type === filter) && (!walletFilter || t.wallet?.id === walletFilter),
  );
  const groups = groupByDay(transactions);
  const { income, expense } = summarize(transactions);
  // Các tham số cần giữ khi bấm sang bộ lọc / tháng khác
  const keep = { type: filter, wallet: walletFilter };

  return (
    <>
      <MonthNav range={range} path="/transactions" keep={keep} />

      {/* Lọc theo ví: tiện khi đối chiếu với sao kê ngân hàng */}
      {wallets.length > 0 && (
        <nav className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: undefined, icon: "👛", name: "Mọi ví" }, ...wallets].map((w) => {
            const active = w.id === walletFilter;
            return (
              <Link
                key={w.id ?? "all"}
                href={hrefFor("/transactions", monthKey, { ...keep, wallet: w.id })}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-full px-3 py-1 text-sm whitespace-nowrap ${
                  active ? "bg-zinc-900 text-white" : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100"
                }`}
              >
                {w.icon} {w.name}
              </Link>
            );
          })}
        </nav>
      )}

      {/* Bộ lọc: mỗi nút là một Link đổi ?type=... trên URL (giữ nguyên tháng, ví đang xem) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav className="flex gap-2">
          {FILTERS.map((f) => {
            const active = f.value === filter;
            return (
              <Link
                key={f.label}
                href={hrefFor("/transactions", monthKey, { ...keep, type: f.value })}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                  active ? "bg-brand-600 text-white" : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100"
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </nav>
        {/* Tổng của những giao dịch đang hiện */}
        <p className="text-sm text-zinc-500">
          {filter !== "expense" && <Money amount={income} sign="+" className="text-emerald-600" />}
          {!filter && " · "}
          {filter !== "income" && <Money amount={expense} sign="-" className="text-rose-600" />}
        </p>
      </div>

      {groups.length === 0 ? (
        // Trạng thái TRỐNG
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
          <p className="text-4xl">🔍</p>
          <p className="mt-3 font-semibold">Không có giao dịch nào</p>
          <p className="mt-1 text-sm text-zinc-500">
            {range.label} chưa có khoản {filter === "income" ? "thu" : filter === "expense" ? "chi" : "thu chi"} nào. Bấm{" "}
            <span className="font-semibold text-brand-600">+</span> để thêm.
          </p>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.date} className="card px-3 pt-3 sm:px-4">
            {/* Tiêu đề ngày + tổng của ngày đó (thu trừ chi) */}
            <div className="flex items-center justify-between border-b border-zinc-100 pb-2 text-sm">
              <h2 className="font-semibold text-zinc-700">{formatDayHeading(group.date)}</h2>
              <span className={`font-semibold ${group.total >= 0 ? "text-emerald-600" : "text-zinc-700"}`}>
                <Money amount={Math.abs(group.total)} sign={group.total >= 0 ? "+" : "-"} />
              </span>
            </div>
            <ul className="divide-y divide-zinc-100">
              {group.items.map((t) => (
                <TransactionItem key={t.id} transaction={t} categories={categories} wallets={wallets} showDate={false} />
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
    <div className="space-y-4" aria-busy="true" aria-label="Đang tải">
      <div className="mx-auto h-10 w-56 animate-pulse rounded-full bg-zinc-200" />
      <div className="h-8 w-56 animate-pulse rounded-full bg-zinc-200" />
      <div className="h-40 animate-pulse rounded-2xl bg-zinc-200" />
      <div className="h-28 animate-pulse rounded-2xl bg-zinc-200" />
    </div>
  );
}
