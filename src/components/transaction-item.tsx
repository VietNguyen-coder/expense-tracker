// Một dòng giao dịch: biểu tượng danh mục, ghi chú, số tiền, ngày.
// Tách thành component riêng vì trang Tổng quan và trang Giao dịch đều dùng.
import { formatShortDate, formatSignedVND } from "@/lib/format";
import type { Transaction } from "@/lib/types";

type Props = {
  transaction: Transaction;
  // Trang Giao dịch hiện thêm nút ✏️ 🗑 ; trang Tổng quan thì không.
  showActions?: boolean;
  // Trang Giao dịch đã có tiêu đề ngày cho từng nhóm → không cần lặp lại ngày ở mỗi dòng.
  showDate?: boolean;
};

export function TransactionItem({ transaction, showActions = false, showDate = true }: Props) {
  const { category, type, amount, occurred_on, note } = transaction;

  return (
    <li className="flex items-center gap-2 py-3 sm:gap-3">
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
        <p className="truncate text-sm text-zinc-500">{category.name}</p>
      </div>

      <div className="shrink-0 text-right">
        <p className={`font-semibold ${type === "income" ? "text-green-600" : "text-zinc-900"}`}>
          {formatSignedVND(amount, type)}
        </p>
        {showDate && <p className="text-sm text-zinc-500">{formatShortDate(occurred_on)}</p>}
      </div>

      {/* Ngày 10 mới sửa/xoá thật, nên tạm thời 2 nút này bị khoá */}
      {showActions && (
        <div className="flex shrink-0">
          <button
            type="button"
            disabled
            title="Sẽ hoạt động ở ngày 10"
            aria-label="Sửa"
            className="rounded-lg p-1 text-sm hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ✏️
          </button>
          <button
            type="button"
            disabled
            title="Sẽ hoạt động ở ngày 10"
            aria-label="Xoá"
            className="rounded-lg p-1 text-sm hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            🗑️
          </button>
        </div>
      )}
    </li>
  );
}
