// Trang TỔNG QUAN ("/") — màn hình chính, xem wireframe trong docs/THIET-KE.md.
// Hôm nay (ngày 4) dùng DỮ LIỆU GIẢ để tập trung vào giao diện.
// - Ngày 8:  đổi sang dữ liệu thật từ Supabase
// - Ngày 11: nút ◀ ▶ đổi tháng hoạt động thật
// - Ngày 15–16: thay 2 khung "biểu đồ" bằng biểu đồ thật
import Link from "next/link";
import { TransactionItem } from "@/components/transaction-item";
import { formatVND } from "@/lib/format";
import { mockTransactions } from "@/lib/mock-data";

export default function OverviewPage() {
  // Tính tổng thu, tổng chi bằng reduce: cộng dồn từng giao dịch vào biến "sum"
  const totalIncome = mockTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = mockTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpense;

  // 5 giao dịch mới nhất (dữ liệu giả đã sắp xếp mới → cũ sẵn)
  const recent = mockTransactions.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Chọn tháng — tạm thời chỉ hiển thị */}
      <div className="flex items-center justify-center gap-4">
        <button type="button" disabled className="rounded-full p-2 text-zinc-400" aria-label="Tháng trước">
          ◀
        </button>
        <h1 className="text-lg font-semibold">Tháng 12/2026</h1>
        <button type="button" disabled className="rounded-full p-2 text-zinc-400" aria-label="Tháng sau">
          ▶
        </button>
      </div>

      {/* 3 thẻ tổng: điện thoại xếp 1 cột, màn hình từ 640px trở lên (sm:) xếp 3 cột */}
      <section className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Thu" amount={totalIncome} className="text-green-600" />
        <SummaryCard label="Chi" amount={totalExpense} className="text-red-600" />
        <SummaryCard
          label="Số dư"
          amount={balance}
          className={balance >= 0 ? "text-zinc-900" : "text-red-600"}
        />
      </section>

      <ChartPlaceholder title="Chi theo danh mục" note="Biểu đồ tròn — ngày 15" />
      <ChartPlaceholder title="Chi theo ngày" note="Biểu đồ cột — ngày 16" />

      {/* Giao dịch gần đây */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Giao dịch gần đây</h2>
          {/* Trang /transactions sẽ có ở ngày 5 */}
          <Link href="/transactions" className="text-sm text-blue-600 hover:underline">
            Xem hết
          </Link>
        </div>
        <ul className="divide-y divide-zinc-100">
          {recent.map((t) => (
            // key: React cần một giá trị không trùng cho mỗi phần tử trong danh sách
            <TransactionItem key={t.id} transaction={t} />
          ))}
        </ul>
      </section>

      {/* Nút "+" nổi ở góc dưới phải — ngày 5 sẽ mở hộp thoại thêm giao dịch */}
      <button
        type="button"
        disabled
        title="Sẽ hoạt động ở ngày 5"
        aria-label="Thêm giao dịch"
        className="fixed right-6 bottom-6 flex size-14 items-center justify-center rounded-full bg-blue-600 text-3xl text-white shadow-lg disabled:opacity-60"
      >
        +
      </button>
    </div>
  );
}

// Các component nhỏ chỉ dùng trong trang này thì để chung file cho gọn.

function SummaryCard({ label, amount, className }: { label: string; amount: number; className: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${className}`}>{formatVND(amount)}</p>
    </div>
  );
}

function ChartPlaceholder({ title, note }: { title: string; note: string }) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-3 flex h-40 items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 text-sm text-zinc-400">
        {note}
      </div>
    </section>
  );
}
