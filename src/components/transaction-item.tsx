// Một dòng giao dịch: biểu tượng danh mục, ghi chú, số tiền, ngày.
// Tách thành component riêng vì trang Tổng quan và trang Giao dịch đều dùng.
//
// Đây là Server Component, nhưng bên trong chứa được 2 Client Component (nút ✏️ và 🗑️).
// Chỉ phần cần tương tác mới chạy ở trình duyệt → ít JavaScript phải tải hơn.
import { deleteTransaction } from "@/app/(app)/actions";
import { DeleteButton } from "@/components/delete-button";
import { TransactionDialog } from "@/components/transaction-dialog";
import { Money } from "@/components/money";
import { formatShortDate, formatVND } from "@/lib/format";
import type { Category, Transaction, WalletRef } from "@/lib/types";

type Props = {
  transaction: Transaction;
  // Có danh sách danh mục → hiện nút ✏️ 🗑 (trang Giao dịch); không có → chỉ xem (trang Tổng quan)
  categories?: Category[];
  wallets?: WalletRef[];
  // Trang Giao dịch đã có tiêu đề ngày cho từng nhóm → không cần lặp lại ngày ở mỗi dòng.
  showDate?: boolean;
};

export function TransactionItem({ transaction, categories, wallets = [], showDate = true }: Props) {
  const { id, category, wallet, type, amount, occurred_on, note } = transaction;
  const title = note || category.name;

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
        <p className="truncate font-medium">{title}</p>
        {/* Dòng phụ: danh mục · ví (VD "Ăn uống · 📱 MoMo") */}
        <p className="truncate text-sm text-zinc-500">
          {category.name}
          {wallet && ` · ${wallet.icon} ${wallet.name}`}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className={`font-semibold ${type === "income" ? "text-emerald-600" : "text-zinc-900"}`}>
          <Money amount={amount} sign={type === "income" ? "+" : "-"} />
        </p>
        {showDate && <p className="text-sm text-zinc-500">{formatShortDate(occurred_on)}</p>}
      </div>

      {categories && (
        <div className="flex shrink-0">
          <TransactionDialog categories={categories} wallets={wallets} transaction={transaction} />
          {/* Truyền Server Action kèm id cho Client Component:
              .bind(null, id) tạo hàm mới "đã điền sẵn id" — Next.js cho phép truyền kiểu này qua ranh giới server→client */}
          <DeleteButton
            action={deleteTransaction.bind(null, id)}
            confirmText={`Xoá "${title}" (${formatVND(amount)})? Không thể hoàn tác.`}
            label={`Xoá giao dịch ${title}`}
          />
        </div>
      )}
    </li>
  );
}
