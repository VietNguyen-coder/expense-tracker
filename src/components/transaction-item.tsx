// Một dòng giao dịch: biểu tượng danh mục, ghi chú, số tiền, ngày.
// Tách thành component riêng vì trang Tổng quan và trang Giao dịch (ngày 5) đều dùng.
import { formatShortDate, formatSignedVND } from "@/lib/format";
import type { Transaction } from "@/lib/types";

export function TransactionItem({ transaction }: { transaction: Transaction }) {
  const { category, type, amount, occurred_on, note } = transaction;

  return (
    <li className="flex items-center gap-3 py-3">
      {/* Ô tròn biểu tượng, nền là màu danh mục pha nhạt ("22" ở cuối mã màu = độ trong suốt) */}
      <span
        className="flex size-10 shrink-0 items-center justify-center rounded-full text-lg"
        style={{ backgroundColor: `${category.color}22` }}
      >
        {category.icon}
      </span>

      <div className="min-w-0 flex-1">
        {/* truncate: ghi chú dài thì cắt bớt bằng "…" thay vì xuống dòng làm vỡ giao diện */}
        <p className="truncate font-medium">{note || category.name}</p>
        <p className="text-sm text-zinc-500">{category.name}</p>
      </div>

      <div className="text-right">
        <p className={`font-semibold ${type === "income" ? "text-green-600" : "text-zinc-900"}`}>
          {formatSignedVND(amount, type)}
        </p>
        <p className="text-sm text-zinc-500">{formatShortDate(occurred_on)}</p>
      </div>
    </li>
  );
}
