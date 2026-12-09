// TÍNH TOÁN số liệu từ danh sách giao dịch của 1 tháng: tổng thu/chi, theo danh mục, theo ngày, sao kê.
//
// Tính ở đâu? Ở SERVER (Server Component gọi các hàm này), rồi chỉ gửi kết quả gọn xuống trình duyệt.
// - 1 người dùng/1 tháng chỉ vài trăm giao dịch → tính bằng JavaScript rất nhanh, đỡ viết SQL phức tạp.
// - Nếu dữ liệu lớn hơn nhiều (hàng chục nghìn dòng), nên chuyển sang để DATABASE cộng dồn
//   (GROUP BY trong SQL, hoặc 1 view/hàm trong Supabase) để không phải tải hết từng dòng về.
import type { MonthRange } from "@/lib/month";
import type { Transaction } from "@/lib/types";

export function summarize(transactions: Transaction[]) {
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (t.type === "income") income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, balance: income - expense };
}

export type CategorySlice = { name: string; icon: string; color: string; value: number; percent: number };

// Chi theo danh mục, lớn nhất lên đầu — dữ liệu cho biểu đồ tròn
export function expenseByCategory(transactions: Transaction[]): CategorySlice[] {
  // Map: "từ điển" với khoá là id danh mục, giá trị là tổng tiền
  const totals = new Map<string, CategorySlice>();
  let sum = 0;

  for (const t of transactions) {
    if (t.type !== "expense") continue;
    sum += t.amount;
    const slice = totals.get(t.category.id);
    if (slice) slice.value += t.amount;
    else {
      const { name, icon, color } = t.category;
      totals.set(t.category.id, { name, icon, color, value: t.amount, percent: 0 });
    }
  }

  return [...totals.values()]
    .map((s) => ({ ...s, percent: sum ? (s.value / sum) * 100 : 0 }))
    .sort((a, b) => b.value - a.value);
}

// Gom giao dịch theo ngày: [{ date: "2026-12-03", total: -70000, items: [...] }, ...]
// Dữ liệu đã sắp xếp mới → cũ, nên các giao dịch cùng ngày luôn đứng cạnh nhau.
export function groupByDay(transactions: Transaction[]) {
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

export type DayFlow = { day: number; income: number; expense: number };

// Thu VÀ chi theo từng ngày — dữ liệu cho biểu đồ cột đôi (xanh = thu, đỏ = chi)
export function flowByDay(transactions: Transaction[], range: MonthRange): DayFlow[] {
  const bars = Array.from({ length: range.days }, (_, i) => ({ day: i + 1, income: 0, expense: 0 }));
  for (const t of transactions) {
    const bar = bars[Number(t.occurred_on.slice(8, 10)) - 1];
    bar[t.type] += t.amount;
  }
  return bars;
}

export type StatementRow = {
  date: string;
  income: number;
  expense: number;
  count: number;
  closing: number | null; // số dư cuối ngày (null = chưa có ví → không tính được)
};

// SAO KÊ THÁNG: mỗi ngày có giao dịch là 1 dòng, kèm số dư cuối ngày (giống sao kê ngân hàng).
// opening = số dư đầu tháng (null nếu chưa có ví). Số dư chỉ cộng các giao dịch CÓ gán ví,
// vì giao dịch "chưa gán ví" không nằm trong ví nào.
export function monthStatement(transactions: Transaction[], opening: number | null): StatementRow[] {
  // Dữ liệu đang xếp mới → cũ; sao kê đọc từ trên xuống theo thời gian nên đảo lại cũ → mới
  const sorted = [...transactions].reverse();
  const rows: StatementRow[] = [];
  let balance = opening;

  for (const t of sorted) {
    let row = rows.at(-1);
    if (!row || row.date !== t.occurred_on) {
      row = { date: t.occurred_on, income: 0, expense: 0, count: 0, closing: balance };
      rows.push(row);
    }
    row[t.type] += t.amount;
    row.count += 1;
    if (balance !== null && t.wallet) {
      balance += t.type === "income" ? t.amount : -t.amount;
      row.closing = balance;
    }
  }
  return rows;
}

export type MonthInsights = {
  daysCounted: number; // số ngày dùng để tính trung bình (tháng này: tới hôm nay)
  avgExpensePerDay: number;
  projectedExpense: number | null; // dự kiến chi cả tháng (chỉ có với tháng hiện tại)
  prevExpense: number; // chi tháng trước, CÙNG KỲ (tháng này mới tới ngày 9 → tháng trước cũng chỉ tính ngày 1–9)
  expenseChange: number | null; // % so với cùng kỳ tháng trước (null nếu tháng trước chưa chi gì)
  topDay: { date: string; value: number } | null; // ngày chi nhiều nhất
};

// Vài con số "biết nói" để nhìn là hiểu tháng này tiêu xài thế nào
export function monthInsights(
  transactions: Transaction[],
  prevTransactions: Transaction[],
  range: MonthRange,
  today: string,
): MonthInsights {
  const { expense } = summarize(transactions);
  const isCurrent = today.startsWith(range.key);
  // Tháng hiện tại: mới qua được bao nhiêu ngày thì chia bấy nhiêu. Tháng cũ: chia cả tháng.
  const daysCounted = isCurrent ? Number(today.slice(8, 10)) : range.days;
  // So CÙNG KỲ cho công bằng: đầu tháng mới chi ít hơn cả tháng trước là đương nhiên
  const prevExpense = summarize(
    prevTransactions.filter((t) => Number(t.occurred_on.slice(8, 10)) <= daysCounted),
  ).expense;
  const avgExpensePerDay = Math.round(expense / daysCounted);

  let topDay: MonthInsights["topDay"] = null;
  for (const g of groupByDay(transactions.filter((t) => t.type === "expense"))) {
    if (!topDay || -g.total > topDay.value) topDay = { date: g.date, value: -g.total };
  }

  return {
    daysCounted,
    avgExpensePerDay,
    projectedExpense: isCurrent ? avgExpensePerDay * range.days : null,
    prevExpense,
    expenseChange: prevExpense > 0 ? ((expense - prevExpense) / prevExpense) * 100 : null,
    topDay,
  };
}

// Số dư cuối MỖI ngày từ ngày 1 tới `lastDay` — dữ liệu cho biểu đồ số dư.
// Ngày không có giao dịch thì số dư giữ nguyên như ngày trước đó.
export function balanceByDay(rows: StatementRow[], opening: number, lastDay: number) {
  const closingOf = new Map(rows.map((r) => [Number(r.date.slice(8, 10)), r.closing ?? opening]));
  let balance = opening;
  return Array.from({ length: lastDay }, (_, i) => {
    balance = closingOf.get(i + 1) ?? balance;
    return { day: i + 1, balance };
  });
}
