// Trang TỔNG QUAN ("/") — màn hình chính, mở app ra là thấy ngay 3 điều quan trọng nhất:
//   1. SỐ DƯ HIỆN TẠI: tổng tiền đang có trong mọi ví.
//   2. HÔM NAY: thu/chi trong ngày + form NHẬP NHANH (ngày điền sẵn) + các khoản đã ghi hôm nay.
//   3. THÁNG NÀY: tổng thu/chi, vài con số so sánh, biểu đồ, và link tới SAO KÊ THÁNG (in / lưu PDF).
//
// Trên URL có 2 tham số, độc lập với nhau:
//   ?day=2026-12-08  → thẻ "Hôm nay" chuyển sang ngày đó (để ghi bù khoản quên ghi hôm qua)
//   ?month=2026-11   → phần "Tháng" chuyển sang tháng đó
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  NotebookPen,
  Flame,
  ReceiptText,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet as WalletIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Money } from "@/components/money";
import { BalanceAreaChart, CategoryPieChart, FlowBarChart } from "@/components/charts";
import { hrefFor, MonthNav } from "@/components/month-nav";
import { QuickAdd } from "@/components/quick-add";
import { TransactionItem } from "@/components/transaction-item";
import { getCategories, getNoteHints, getTransactions, getWalletNetSince, getWallets } from "@/lib/data";
import { formatCompactVND, formatDayHeading, formatShortDate, formatVND } from "@/lib/format";
import { isCurrentMonth, parseDay, parseMonth, shiftDay, todayInVietnam } from "@/lib/month";
import { balanceByDay, expenseByCategory, flowByDay, monthInsights, monthStatement, summarize } from "@/lib/stats";
import type { Category, NoteHint, Transaction, Wallet } from "@/lib/types";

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
  const { month, day } = await searchParams;
  const today = todayInVietnam();
  const selectedDay = parseDay(day);
  const range = parseMonth(month);
  const monthKey = month ? range.key : undefined; // không có ?month= thì giữ URL gọn
  const dayInMonth = selectedDay.startsWith(range.key);

  // Gửi mọi truy vấn CÙNG LÚC. Ngày đang xem nằm trong tháng đang xem (thường gặp nhất)
  // thì lọc lại từ giao dịch của tháng, khỏi hỏi database thêm lần nữa.
  const [transactions, prevTransactions, wallets, categories, hints, netSinceMonthStart, otherDay] = await Promise.all([
    getTransactions(range),
    getTransactions(parseMonth(range.prev)),
    getWallets(),
    getCategories(),
    getNoteHints(),
    getWalletNetSince(range.from),
    dayInMonth ? null : getTransactions({ from: selectedDay, to: shiftDay(selectedDay, 1) }),
  ]);
  const dayTransactions = otherDay ?? transactions.filter((t) => t.occurred_on === selectedDay);

  // ---- Số dư ----
  const hasWallets = wallets.length > 0;
  const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);
  // Số dư ĐẦU THÁNG tính ngược từ số dư hiện tại (giải thích ở getWalletNetSince)
  const opening = hasWallets ? totalBalance - netSinceMonthStart : null;

  // ---- Tháng ----
  const { income, expense, balance } = summarize(transactions);
  const insights = monthInsights(transactions, prevTransactions, range, today);
  const byCategory = expenseByCategory(transactions);
  const statement = monthStatement(transactions, opening);
  const isFutureMonth = range.from > today;
  // Biểu đồ số dư: tháng này vẽ tới hôm nay (hoặc tới ngày có giao dịch xa nhất), tháng cũ vẽ đủ tháng
  const lastDay = isCurrentMonth(range)
    ? Math.max(Number(today.slice(8, 10)), Number(statement.at(-1)?.date.slice(8, 10) ?? 0))
    : range.days;
  const balanceSeries = opening !== null && !isFutureMonth ? balanceByDay(statement, opening, lastDay) : null;

  return (
    <div className="space-y-5">
      <BalanceHero wallets={wallets} total={totalBalance} />

      <DayCard
        day={selectedDay}
        today={today}
        monthKey={monthKey}
        transactions={dayTransactions}
        categories={sortByUsage(categories, [...transactions, ...prevTransactions])}
        wallets={wallets}
        hints={hints}
      />

      <section className="space-y-3">
        <MonthNav range={range} path="/" keep={{ day: selectedDay === today ? undefined : selectedDay }} />

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <SummaryCard label="Thu" amount={income} className="text-emerald-600" />
          <SummaryCard label="Chi" amount={expense} className="text-rose-600" />
          <SummaryCard label="Còn lại" amount={balance} className={balance >= 0 ? "text-zinc-900" : "text-rose-600"} />
        </div>

        {transactions.length > 0 && <InsightList insights={insights} expense={expense} />}
      </section>

      {transactions.length === 0 ? (
        <EmptyMonth label={range.label} />
      ) : (
        <>
          <Card title="Thu chi theo ngày">
            <FlowBarChart data={flowByDay(transactions, range)} />
          </Card>

          {balanceSeries && (
            <Card title="Số dư trong tháng" action={<span className="text-sm text-zinc-500">tổng các ví</span>}>
              <BalanceAreaChart data={balanceSeries} />
            </Card>
          )}

          <Card title="Chi theo danh mục">
            {byCategory.length > 0 ? (
              <CategoryPieChart data={byCategory} />
            ) : (
              <p className="py-6 text-center text-sm text-zinc-500">Tháng này chưa có khoản chi nào.</p>
            )}
          </Card>
        </>
      )}

      {/* Sao kê tháng: "bằng chứng" thu chi của cả tháng, in ra hoặc lưu PDF được */}
      <div className="grid grid-cols-2 gap-2">
        <Link
          href={hrefFor("/report", monthKey)}
          className="flex items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-3 py-3 text-sm font-medium text-white transition hover:bg-zinc-700 active:scale-[0.98]"
        >
          <FileText className="size-4 shrink-0" aria-hidden />
          Sao kê {range.label.toLowerCase()}
        </Link>
        <Link
          href={hrefFor("/transactions", monthKey)}
          className="card flex items-center justify-center gap-2 px-3 py-3 text-sm font-medium transition hover:bg-zinc-50 active:scale-[0.98]"
        >
          <ReceiptText className="size-4 shrink-0 text-zinc-500" aria-hidden />
          Tất cả giao dịch ({transactions.length})
        </Link>
      </div>
    </div>
  );
}

// Danh mục dùng nhiều nhất (2 tháng gần đây) xếp lên đầu → form nhập nhanh ít phải vuốt tìm
function sortByUsage(categories: Category[], transactions: Transaction[]) {
  const count = new Map<string, number>();
  for (const t of transactions) count.set(t.category.id, (count.get(t.category.id) ?? 0) + 1);
  // sort "ổn định": danh mục cùng số lần dùng giữ nguyên thứ tự cũ
  return [...categories].sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0));
}

// ---------------------------------------------------------------------
// 1. SỐ DƯ HIỆN TẠI — tính trên MỌI giao dịch, không phụ thuộc tháng đang xem
// ---------------------------------------------------------------------
function BalanceHero({ wallets, total }: { wallets: Wallet[]; total: number }) {
  if (wallets.length === 0) {
    return (
      <Link
        href="/wallets"
        className="flex items-center gap-3 rounded-2xl border border-dashed border-brand-300 bg-brand-50 p-4 text-sm text-brand-800 hover:bg-brand-100"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
          <WalletIcon className="size-5" aria-hidden />
        </span>
        <span className="flex-1">
          Thêm ví (tiền mặt, ngân hàng, MoMo...) và nhập số dư đang có để app luôn biết <b>bạn còn bao nhiêu tiền</b>.
        </span>
        <ChevronRight className="size-5 shrink-0" aria-hidden />
      </Link>
    );
  }

  return (
    // relative + overflow-hidden: để 2 vòng tròn trang trí mờ ở góc không tràn ra ngoài thẻ
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-5 text-white shadow-lg shadow-brand-900/20">
      <div className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-white/10" aria-hidden />
      <div className="pointer-events-none absolute -bottom-20 -left-12 size-40 rounded-full bg-white/5" aria-hidden />

      <div className="relative flex items-center justify-between">
        <p className="text-sm font-medium text-brand-100">Số dư hiện tại</p>
        <Link
          href="/wallets"
          className="flex items-center gap-0.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/25"
        >
          Quản lý ví
          <ChevronRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <p className={`relative mt-1 text-4xl font-bold tracking-tight ${total < 0 ? "text-rose-200" : ""}`}>
        <Money amount={total} />
      </p>
      {/* Điện thoại: vuốt ngang để xem hết các ví */}
      <ul className="relative -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1">
        {wallets.map((w) => (
          <li key={w.id} className="min-w-32 shrink-0 rounded-2xl bg-white/10 px-3 py-2 ring-1 ring-white/15">
            <p className="truncate text-xs text-brand-100">
              {w.icon} {w.name}
            </p>
            <p className={`text-sm font-semibold ${w.balance < 0 ? "text-rose-200" : ""}`}>
              <Money amount={w.balance} />
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------------
// 2. HÔM NAY — xem và ghi thu chi của 1 ngày
// ---------------------------------------------------------------------
type DayCardProps = {
  day: string;
  today: string;
  monthKey: string | undefined;
  transactions: Transaction[];
  categories: Category[];
  wallets: Wallet[];
  hints: NoteHint[];
};

function DayCard({ day, today, monthKey, transactions, categories, wallets, hints }: DayCardProps) {
  const { income, expense } = summarize(transactions);
  const isToday = day === today;
  const title = isToday ? "Hôm nay" : day === shiftDay(today, -1) ? "Hôm qua" : formatDayHeading(day);
  // Link sang ngày khác: hôm nay thì bỏ ?day= cho URL gọn
  const dayHref = (d: string) => hrefFor("/", monthKey, { day: d === today ? undefined : d });
  const arrow = "flex size-9 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100";
  // Chỉ truyền phần ví cần cho form (id, tên, biểu tượng)
  const walletRefs = wallets.map(({ id, name, icon }) => ({ id, name, icon }));

  return (
    <section className="card p-4">
      <div className="flex items-center gap-1">
        <Link href={dayHref(shiftDay(day, -1))} className={arrow} aria-label="Ngày trước">
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
        <div className="flex-1 text-center">
          <h1 className="text-lg font-semibold">{title}</h1>
          <p className="text-xs text-zinc-500">{isToday ? formatDayHeading(day) : `Ghi bù cho ngày ${formatShortDate(day)}`}</p>
        </div>
        {/* Không cho sang ngày tương lai: chưa tiêu thì chưa ghi */}
        {isToday ? (
          <span className={`${arrow} invisible`} />
        ) : (
          <Link href={dayHref(shiftDay(day, 1))} className={arrow} aria-label="Ngày sau">
            <ChevronRight className="size-5" aria-hidden />
          </Link>
        )}
      </div>

      <div className="my-4 grid grid-cols-2 gap-2">
        <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 p-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <ArrowDownLeft className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-emerald-700">Thu {isToday ? "hôm nay" : "trong ngày"}</p>
            <p className="truncate font-semibold text-emerald-700">
              <Money amount={income} />
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 rounded-2xl bg-rose-50 p-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <ArrowUpRight className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-rose-700">Chi {isToday ? "hôm nay" : "trong ngày"}</p>
            <p className="truncate font-semibold text-rose-700">
              <Money amount={expense} />
            </p>
          </div>
        </div>
      </div>

      {/* key={day}: đổi ngày thì React tạo form mới, xoá sạch những gì đang gõ dở */}
      <QuickAdd key={day} day={day} categories={categories} wallets={walletRefs} hints={hints} />

      {transactions.length > 0 && (
        <ul className="mt-3 divide-y divide-zinc-100 border-t border-zinc-100">
          {transactions.map((t) => (
            <TransactionItem key={t.id} transaction={t} categories={categories} wallets={walletRefs} showDate={false} />
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------
// 3. THÁNG
// ---------------------------------------------------------------------
function SummaryCard({ label, amount, className }: { label: string; amount: number; className: string }) {
  return (
    <div className="card min-w-0 p-3 sm:p-4">
      <p className="text-xs text-zinc-500 sm:text-sm">{label}</p>
      {/* Điện thoại: 3 thẻ chung 1 hàng rất hẹp → hiện số GỌN (VD "12,5tr"); title: rê chuột/giữ lâu thấy số đầy đủ.
          Màn hình rộng: đủ chỗ → hiện số đầy đủ. */}
      <p className={`mt-1 font-semibold ${className}`} title={formatVND(amount)}>
        <span className="text-base sm:hidden">
          {amount < 0 && "−"}
          {formatCompactVND(Math.abs(amount))}
        </span>
        <Money amount={amount} className="hidden text-lg sm:inline" />
      </p>
    </div>
  );
}

// Vài câu nhận xét ngắn, đọc là hiểu tháng này tiêu xài thế nào
function InsightList({ insights, expense }: { insights: ReturnType<typeof monthInsights>; expense: number }) {
  const { avgExpensePerDay, projectedExpense, expenseChange, prevExpense, topDay } = insights;
  // Mỗi dòng: icon (kèm màu nền nhạt) + câu nhận xét
  const items: { icon: LucideIcon; tone: string; text: React.ReactNode }[] = [];

  items.push({
    icon: CalendarDays,
    tone: "bg-brand-50 text-brand-600",
    text: <>Trung bình chi <b>{formatVND(avgExpensePerDay)}</b> mỗi ngày</>,
  });
  if (projectedExpense !== null && expense > 0) {
    items.push({
      icon: Sparkles,
      tone: "bg-violet-50 text-violet-600",
      text: <>Cứ đà này, cả tháng sẽ chi khoảng <b>{formatVND(projectedExpense)}</b></>,
    });
  }
  if (expenseChange !== null) {
    const up = expenseChange > 0;
    items.push({
      icon: up ? TrendingUp : TrendingDown,
      tone: up ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600",
      text: (
        <>
          Chi {up ? "nhiều hơn" : "ít hơn"}{" "}
          <b className={up ? "text-rose-600" : "text-emerald-600"}>{Math.abs(expenseChange).toFixed(0)}%</b> so với cùng
          kỳ tháng trước ({formatVND(prevExpense)})
        </>
      ),
    });
  }
  if (topDay) {
    items.push({
      icon: Flame,
      tone: "bg-amber-50 text-amber-600",
      text: (
        <>
          Ngày chi nhiều nhất: <b>{formatShortDate(topDay.date)}</b> ({formatVND(topDay.value)})
        </>
      ),
    });
  }

  return (
    <ul className="card space-y-3 p-4 text-sm text-zinc-700">
      {items.map(({ icon: Icon, tone, text }, i) => (
        <li key={i} className="flex items-center gap-3">
          <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${tone}`}>
            <Icon className="size-4" aria-hidden />
          </span>
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

// Trạng thái TRỐNG: hướng dẫn người dùng làm gì tiếp, thay vì để trang trơ trọi
function EmptyMonth({ label }: { label: string }) {
  return (
    <section className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
      <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <NotebookPen className="size-7" aria-hidden />
      </span>
      <p className="mt-3 font-semibold">{label} chưa có giao dịch nào</p>
      <p className="mt-1 text-sm text-zinc-500">Ghi khoản thu chi đầu tiên ngay ở thẻ phía trên.</p>
    </section>
  );
}

// Khung xám nhấp nháy (animate-pulse) có hình dáng giống trang thật → trang không bị "giật" khi dữ liệu về
function OverviewSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Đang tải">
      <div className="h-36 animate-pulse rounded-2xl bg-zinc-200" />
      <div className="h-80 animate-pulse rounded-2xl bg-zinc-200" />
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-zinc-200" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-zinc-200" />
    </div>
  );
}
