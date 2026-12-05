// Trang TỔNG QUAN ("/") — màn hình chính, xem wireframe trong docs/THIET-KE.md.
//
// Luồng dữ liệu:
//   URL ?month=2026-12 → parseMonth() → getTransactions() đọc database (server)
//   → summarize / expenseByCategory / expenseByDay tính số liệu (server)
//   → gửi kết quả gọn xuống trình duyệt để vẽ biểu đồ.
import Link from "next/link";
import { Suspense } from "react";
import { CategoryPieChart, DailyBarChart } from "@/components/charts";
import { hrefFor, MonthNav } from "@/components/month-nav";
import { TransactionItem } from "@/components/transaction-item";
import { getTransactions, getWallets } from "@/lib/data";
import { formatVND } from "@/lib/format";
import { parseMonth } from "@/lib/month";
import { expenseByCategory, expenseByDay, summarize } from "@/lib/stats";
import type { Wallet } from "@/lib/types";

export default function OverviewPage({ searchParams }: PageProps<"/">) {
  // Nội dung phụ thuộc URL và người đăng nhập → chỉ dựng được khi có người truy cập.
  // <Suspense>: trong lúc chờ database, hiện khung xám (fallback) thay vì màn hình trắng.
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { month } = await searchParams;
  const range = parseMonth(month);
  const [transactions, wallets] = await Promise.all([getTransactions(range), getWallets()]);

  const { income, expense, balance } = summarize(transactions);
  const byCategory = expenseByCategory(transactions);
  const byDay = expenseByDay(transactions, range);
  const recent = transactions.slice(0, 5); // đã sắp xếp mới → cũ

  return (
    <div className="space-y-5">
      <MonthNav range={range} path="/" />

      {/* 3 thẻ tổng: điện thoại xếp 3 cột nhỏ, chữ nhỏ lại; màn hình rộng thì chữ to hơn */}
      <section className="grid grid-cols-3 gap-2 sm:gap-3">
        <SummaryCard label="Thu" amount={income} className="text-green-600" />
        <SummaryCard label="Chi" amount={expense} className="text-red-600" />
        <SummaryCard label="Dư tháng này" amount={balance} className={balance >= 0 ? "text-zinc-900" : "text-red-600"} />
      </section>

      <WalletsCard wallets={wallets} />

      {transactions.length === 0 ? (
        <EmptyMonth label={range.label} />
      ) : (
        <>
          <Card title="Chi theo danh mục">
            {byCategory.length > 0 ? <CategoryPieChart data={byCategory} /> : <NoExpense />}
          </Card>

          <Card title="Chi theo ngày">{expense > 0 ? <DailyBarChart data={byDay} /> : <NoExpense />}</Card>

          <Card
            title="Giao dịch gần đây"
            action={
              <Link href={hrefFor("/transactions", month ? range.key : undefined)} className="text-sm text-blue-600 hover:underline">
                Xem hết ({transactions.length})
              </Link>
            }
          >
            <ul className="divide-y divide-zinc-100">
              {recent.map((t) => (
                // key: React cần một giá trị không trùng cho mỗi phần tử trong danh sách
                <TransactionItem key={t.id} transaction={t} />
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}

// Các component nhỏ chỉ dùng trong trang này thì để chung file cho gọn.

function SummaryCard({ label, amount, className }: { label: string; amount: number; className: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-3 sm:p-4">
      <p className="text-xs text-zinc-500 sm:text-sm">{label}</p>
      {/* break-all: số tiền dài (VD 125.000.000 đ) được xuống dòng thay vì tràn khỏi thẻ trên điện thoại */}
      <p className={`mt-1 text-sm font-semibold break-all sm:text-lg ${className}`}>{formatVND(amount)}</p>
    </div>
  );
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

// Số dư các ví: là số dư HIỆN TẠI (tính trên mọi giao dịch), không phụ thuộc tháng đang xem.
// "Số dư" trong 3 thẻ ở trên thì khác: chỉ là thu − chi của riêng tháng này.
function WalletsCard({ wallets }: { wallets: Wallet[] }) {
  if (wallets.length === 0) {
    return (
      <Link
        href="/wallets"
        className="flex items-center gap-3 rounded-2xl border border-dashed border-blue-300 bg-blue-50 p-4 text-sm text-blue-800 hover:bg-blue-100"
      >
        <span className="text-2xl">👛</span>
        <span className="flex-1">
          Thêm ví (tiền mặt, ngân hàng, MoMo...) để biết <b>mỗi nơi còn bao nhiêu tiền</b>.
        </span>
        <span aria-hidden>→</span>
      </Link>
    );
  }

  const total = wallets.reduce((sum, w) => sum + w.balance, 0);
  return (
    <Card
      title={`Tổng số dư các ví: ${formatVND(total)}`}
      action={
        <Link href="/wallets" className="shrink-0 text-sm text-blue-600 hover:underline">
          Quản lý
        </Link>
      }
    >
      {/* Điện thoại: vuốt ngang để xem hết các ví */}
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {wallets.map((w) => (
          <li key={w.id} className="min-w-36 shrink-0 rounded-xl p-3" style={{ backgroundColor: `${w.color}18` }}>
            <p className="truncate text-sm text-zinc-600">
              {w.icon} {w.name}
            </p>
            <p className={`mt-0.5 font-semibold ${w.balance < 0 ? "text-red-600" : "text-zinc-900"}`}>
              {formatVND(w.balance)}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function NoExpense() {
  return <p className="py-6 text-center text-sm text-zinc-500">Tháng này chưa có khoản chi nào.</p>;
}

// Trạng thái TRỐNG: hướng dẫn người dùng làm gì tiếp, thay vì để trang trơ trọi
function EmptyMonth({ label }: { label: string }) {
  return (
    <section className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
      <p className="text-4xl">📝</p>
      <p className="mt-3 font-semibold">{label} chưa có giao dịch nào</p>
      <p className="mt-1 text-sm text-zinc-500">
        Bấm nút <span className="font-semibold text-blue-600">+</span> ở góc dưới để ghi khoản thu chi đầu tiên.
      </p>
    </section>
  );
}

// Khung xám nhấp nháy (animate-pulse) có hình dáng giống trang thật → trang không bị "giật" khi dữ liệu về
function OverviewSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Đang tải">
      <div className="mx-auto h-10 w-56 animate-pulse rounded-full bg-zinc-200" />
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-zinc-200" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-zinc-200" />
      <div className="h-64 animate-pulse rounded-2xl bg-zinc-200" />
    </div>
  );
}
