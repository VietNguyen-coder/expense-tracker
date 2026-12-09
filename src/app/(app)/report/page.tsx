// Trang SAO KÊ THÁNG ("/report?month=2026-12") — "bằng chứng" thu chi của cả tháng.
//
// Trình bày giống sao kê ngân hàng: số dư đầu kỳ → từng ngày thu/chi bao nhiêu, còn lại bao nhiêu → số dư cuối kỳ,
// kèm bảng tổng theo danh mục và danh sách đầy đủ từng giao dịch.
// Bấm "In / Lưu PDF" để in ra giấy hoặc lưu thành file PDF (giữ làm bằng chứng, gửi người khác xem).
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { MonthNav } from "@/components/month-nav";
import { PrintButton } from "@/components/print-button";
import { getTransactions, getWalletNetSince, getWallets } from "@/lib/data";
import { formatDayHeading, formatShortDate, formatVND } from "@/lib/format";
import { parseMonth, todayInVietnam } from "@/lib/month";
import { monthStatement, summarize } from "@/lib/stats";
import type { Transaction, TransactionType } from "@/lib/types";

export default function ReportPage({ searchParams }: PageProps<"/report">) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 print:hidden">
        <Link href="/" aria-label="Về trang tổng quan" className="flex size-9 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="flex-1 text-lg font-semibold">Sao kê tháng</h1>
        <PrintButton />
      </div>

      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-200" aria-busy="true" />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Report({ searchParams }: Pick<PageProps<"/report">, "searchParams">) {
  const { month } = await searchParams;
  const range = parseMonth(month);
  const [transactions, wallets, netSinceMonthStart] = await Promise.all([
    getTransactions(range),
    getWallets(),
    getWalletNetSince(range.from),
  ]);

  const hasWallets = wallets.length > 0;
  const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);
  const opening = hasWallets ? totalBalance - netSinceMonthStart : null;
  const rows = monthStatement(transactions, opening);
  const closing = opening === null ? null : (rows.at(-1)?.closing ?? opening);
  const { income, expense, balance } = summarize(transactions);
  const unassigned = transactions.filter((t) => !t.wallet).length;
  // Sao kê xếp theo thời gian cũ → mới, giống sao kê ngân hàng
  const chronological = [...transactions].reverse();

  return (
    <article className="space-y-4 print:space-y-3 print:text-sm">
      <div className="print:hidden">
        <MonthNav range={range} path="/report" />
      </div>

      {/* Tiêu đề chỉ hiện khi IN (print:block): tờ giấy cần ghi rõ đây là gì, của tháng nào */}
      <header className="hidden print:block">
        <h1 className="text-xl font-bold">Sao kê thu chi — {range.label}</h1>
        <p className="text-zinc-500">
          Từ 01/{range.key.slice(5)} đến {range.days}/{range.key.slice(5)}/{range.key.slice(0, 4)} · In ngày{" "}
          {formatShortDate(todayInVietnam())}
        </p>
      </header>

      {/* ---- Tổng quan kỳ ---- */}
      <Section title="Tổng kết">
        <dl className="divide-y divide-zinc-100">
          {opening !== null && <Line label="Số dư đầu tháng" value={formatVND(opening)} />}
          <Line label={`Tổng thu (${count(transactions, "income")} khoản)`} value={`+${formatVND(income)}`} className="text-emerald-700" />
          <Line label={`Tổng chi (${count(transactions, "expense")} khoản)`} value={`−${formatVND(expense)}`} className="text-rose-700" />
          <Line label="Chênh lệch thu − chi" value={formatVND(balance)} className={balance < 0 ? "text-rose-700" : ""} />
          {closing !== null && <Line label="Số dư cuối tháng" value={formatVND(closing)} strong />}
        </dl>
        {opening !== null && unassigned > 0 && (
          <p className="mt-2 text-xs text-zinc-500">
            * {unassigned} giao dịch chưa gán ví nên không tính vào số dư (vẫn tính vào tổng thu/chi).
          </p>
        )}
        {opening === null && (
          <p className="mt-2 text-xs text-zinc-500 print:hidden">
            Thêm ví ở trang <Link href="/wallets" className="text-brand-600 underline">Ví</Link> để sao kê có số dư đầu và cuối tháng.
          </p>
        )}
      </Section>

      {transactions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-zinc-500">
          {range.label} chưa có giao dịch nào.
        </p>
      ) : (
        <>
          {/* ---- Theo danh mục ---- */}
          <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
            <CategoryTable title="Chi theo danh mục" transactions={transactions} type="expense" />
            <CategoryTable title="Thu theo danh mục" transactions={transactions} type="income" />
          </div>

          {/* ---- Theo ngày ---- */}
          <Section title="Theo ngày">
            <Table>
              <thead>
                <tr>
                  <Th>Ngày</Th>
                  <Th right>Thu</Th>
                  <Th right>Chi</Th>
                  {opening !== null && <Th right>Số dư cuối ngày</Th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.date}>
                    <Td>{formatDayHeading(r.date)}</Td>
                    <Td right className="text-emerald-700">{r.income ? formatVND(r.income) : ""}</Td>
                    <Td right className="text-rose-700">{r.expense ? formatVND(r.expense) : ""}</Td>
                    {opening !== null && <Td right className="font-medium">{formatVND(r.closing ?? 0)}</Td>}
                  </tr>
                ))}
              </tbody>
            </Table>
          </Section>

          {/* ---- Chi tiết từng giao dịch ---- */}
          <Section title={`Chi tiết ${transactions.length} giao dịch`}>
            <Table>
              <thead>
                <tr>
                  <Th>Ngày</Th>
                  <Th>Nội dung</Th>
                  <Th right>Số tiền</Th>
                </tr>
              </thead>
              <tbody>
                {chronological.map((t) => (
                  <tr key={t.id}>
                    <Td className="whitespace-nowrap">{formatShortDate(t.occurred_on)}</Td>
                    <Td>
                      <span className="font-medium">{t.note || t.category.name}</span>
                      <span className="block text-xs text-zinc-500">
                        {t.category.icon} {t.category.name}
                        {t.wallet && ` · ${t.wallet.icon} ${t.wallet.name}`}
                      </span>
                    </Td>
                    <Td right className={`whitespace-nowrap ${t.type === "income" ? "text-emerald-700" : "text-rose-700"}`}>
                      {t.type === "income" ? "+" : "−"}
                      {formatVND(t.amount)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Section>
        </>
      )}
    </article>
  );
}

function count(transactions: Transaction[], type: TransactionType) {
  return transactions.filter((t) => t.type === type).length;
}

// Bảng tổng theo danh mục: tên · số khoản · số tiền · %
function CategoryTable({ title, transactions, type }: { title: string; transactions: Transaction[]; type: TransactionType }) {
  const totals = new Map<string, { label: string; count: number; value: number }>();
  let sum = 0;
  for (const t of transactions) {
    if (t.type !== type) continue;
    sum += t.amount;
    const row = totals.get(t.category.id) ?? { label: `${t.category.icon} ${t.category.name}`, count: 0, value: 0 };
    row.count += 1;
    row.value += t.amount;
    totals.set(t.category.id, row);
  }
  const list = [...totals.values()].sort((a, b) => b.value - a.value);

  return (
    <Section title={title}>
      {list.length === 0 ? (
        <p className="text-sm text-zinc-500">Không có.</p>
      ) : (
        <Table>
          <tbody>
            {list.map((r) => (
              <tr key={r.label}>
                <Td>
                  {r.label} <span className="text-xs text-zinc-500">×{r.count}</span>
                </Td>
                <Td right className="text-zinc-500">{((r.value / sum) * 100).toFixed(0)}%</Td>
                <Td right className="font-medium whitespace-nowrap">{formatVND(r.value)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Section>
  );
}

// ---- Các mảnh giao diện nhỏ ----
// break-inside-avoid: khi in, không cắt đôi 1 khung sang 2 trang giấy nếu tránh được

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-4 print:break-inside-avoid print:rounded-none print:p-0 print:shadow-none print:ring-0">
      <h2 className="mb-2 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Line({ label, value, className = "", strong }: { label: string; value: string; className?: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 py-2 ${strong ? "font-bold" : ""}`}>
      <dt className="text-zinc-600">{label}</dt>
      <dd className={`text-right font-medium ${className}`}>{value}</dd>
    </div>
  );
}

function Table({ children }: { children: React.ReactNode }) {
  // overflow-x-auto: bảng rộng hơn màn hình điện thoại thì vuốt ngang được
  return (
    <div className="-mx-4 overflow-x-auto px-4 print:mx-0 print:px-0">
      <table className="w-full text-sm [&_tbody_tr]:border-t [&_tbody_tr]:border-zinc-100">{children}</table>
    </div>
  );
}

function Th({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return <th className={`pb-2 text-xs font-medium text-zinc-500 ${right ? "text-right" : "text-left"}`}>{children}</th>;
}

function Td({ children, right, className = "" }: { children: React.ReactNode; right?: boolean; className?: string }) {
  return <td className={`py-1.5 align-top ${right ? "pl-3 text-right" : ""} ${className}`}>{children}</td>;
}
