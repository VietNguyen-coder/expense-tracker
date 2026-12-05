// TÍNH TOÁN số liệu từ danh sách giao dịch của 1 tháng: tổng thu/chi, chi theo danh mục, chi theo ngày.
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

export type DayBar = { day: number; value: number };

// Chi theo từng ngày trong tháng — dữ liệu cho biểu đồ cột.
// Ngày không chi đồng nào vẫn có cột (giá trị 0) để trục ngang đủ 1→31, không bị nhảy cóc.
export function expenseByDay(transactions: Transaction[], range: MonthRange): DayBar[] {
  const bars = Array.from({ length: range.days }, (_, i) => ({ day: i + 1, value: 0 }));
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    const day = Number(t.occurred_on.slice(8, 10)); // "2026-12-05" → 5
    bars[day - 1].value += t.amount;
  }
  return bars;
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
