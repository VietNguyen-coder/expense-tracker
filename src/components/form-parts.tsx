// Các mảnh form dùng chung cho mọi hộp thoại (giao dịch, danh mục, ví, chuyển tiền).
// Không cần "use client": các component này chỉ được dùng BÊN TRONG Client Component,
// nên tự động chạy ở trình duyệt cùng với component cha.
import type { WalletRef } from "@/lib/types";

const numberFormatter = new Intl.NumberFormat("vi-VN");

// 45000 → "45.000"; -200000 → "-200.000"; 0 hoặc rỗng → ""
export function toMoneyText(amount: number | undefined) {
  return amount ? numberFormatter.format(amount) : "";
}

// "45.000" → 45000; "-200.000" → -200000 (bỏ hết ký tự không phải số, giữ dấu trừ ở đầu)
export function parseMoneyText(text: string) {
  const value = Number(text.replace(/\D/g, ""));
  return text.trim().startsWith("-") ? -value : value;
}

type MoneyInputProps = {
  value: string;
  onChange: (text: string) => void;
  error?: string;
  allowNegative?: boolean; // số dư thẻ tín dụng có thể âm; số tiền giao dịch thì không
  autoFocus?: boolean;
};

// Ô nhập tiền: gõ "45000" → hiện "45.000 đ".
// type="text" + inputMode="numeric" → điện thoại hiện bàn phím số,
// mà vẫn hiển thị được dấu chấm ngăn cách (type="number" không làm được).
export function MoneyInput({ value, onChange, error, allowNegative = false, autoFocus }: MoneyInputProps) {
  function handleChange(text: string) {
    const negative = allowNegative && text.trim().startsWith("-");
    const digits = text.replace(/\D/g, "").replace(/^0+/, "").slice(0, 12);
    if (!digits) return onChange(negative ? "-" : "");
    onChange(`${negative ? "-" : ""}${numberFormatter.format(Number(digits))}`);
  }

  return (
    <>
      <div
        className={`mt-1 flex items-center rounded-xl border px-3 focus-within:border-brand-500 ${
          error ? "border-rose-400" : "border-zinc-300"
        }`}
      >
        <input
          type="text"
          // Bàn phím số trên điện thoại không có dấu "-" → ô cho phép số âm dùng bàn phím thường
          inputMode={allowNegative ? "text" : "numeric"}
          autoFocus={autoFocus}
          placeholder="0"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          aria-invalid={Boolean(error)}
          className="w-full py-2.5 text-lg font-semibold outline-none"
        />
        <span className="text-zinc-500">đ</span>
      </div>
      <FieldError message={error} />
    </>
  );
}

// Dòng chữ đỏ báo lỗi dưới mỗi ô
export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <span className="mt-1 block text-sm text-rose-600">{message}</span>;
}

// Hàng nút chọn ví: 💵 Tiền mặt  🏦 Vietcombank  📱 MoMo
export function WalletPicker({
  wallets,
  value,
  onChange,
}: {
  wallets: WalletRef[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  return (
    <div className="mt-1 flex flex-wrap gap-2">
      {wallets.map((w) => {
        const selected = w.id === value;
        return (
          <button
            key={w.id}
            type="button"
            onClick={() => onChange(w.id)}
            aria-pressed={selected}
            className={`flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${
              selected ? "border-brand-500 bg-brand-50 font-medium" : "border-zinc-200 hover:bg-zinc-50"
            }`}
          >
            <span>{w.icon}</span>
            <span className="truncate">{w.name}</span>
          </button>
        );
      })}
    </div>
  );
}

// Lớp CSS dùng chung cho ô nhập chữ / ngày. text-base (16px): nhỏ hơn thì iPhone tự phóng to trang khi bấm vào ô.
export const inputClass =
  "mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-base outline-none focus:border-brand-500";

// Lớp CSS cho <dialog>: điện thoại thì dính đáy màn hình như "bottom sheet", dễ bấm bằng ngón cái
export const dialogClass =
  "m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md rounded-2xl p-0 backdrop:bg-black/40 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none";
