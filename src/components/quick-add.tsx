"use client";
// FORM NHẬP NHANH nằm ngay trong thẻ "Hôm nay" của trang Tổng quan.
//
// Khác hộp thoại "+" ở chỗ: không phải mở/đóng, NGÀY đã điền sẵn (ngày đang xem), và có vài mẹo cho nhanh:
// 1. Gõ "45" → hiện nút gợi ý 45.000 / 450.000 / 4.500.000, bấm 1 cái là xong (khỏi gõ 3 số 0).
// 2. Gõ ghi chú đã từng dùng (VD "Phở") → TỰ CHỌN đúng danh mục và loại Thu/Chi như lần trước.
// 3. Danh mục dùng nhiều nhất xếp lên đầu (server sắp sẵn), ví dùng lần trước được chọn sẵn.
// Lưu xong: xoá trắng số tiền + ghi chú, giữ nguyên Thu/Chi và ví → nhập khoản tiếp theo liền tay.
import { useEffect, useRef, useState, useTransition } from "react";
import { saveTransaction } from "@/app/(app)/actions";
import { FieldError, MoneyInput, parseMoneyText, toMoneyText, WalletPicker } from "@/components/form-parts";
import { useToast } from "@/components/toast";
import type { Category, NoteHint, TransactionType, WalletRef } from "@/lib/types";
import { fieldErrors, transactionSchema } from "@/lib/validation";

// Dùng chung khoá với hộp thoại "+" → 2 nơi nhớ cùng 1 ví
const LAST_WALLET_KEY = "chi-tieu:last-wallet";

type Props = {
  day: string; // "YYYY-MM-DD" — ngày sẽ ghi giao dịch vào
  categories: Category[]; // đã sắp xếp: dùng nhiều nhất lên đầu
  wallets: WalletRef[];
  hints: NoteHint[];
};

export function QuickAdd({ day, categories: allCategories, wallets, hints }: Props) {
  const toast = useToast();
  const amountRef = useRef<HTMLDivElement>(null);
  const [type, setType] = useState<TransactionType>("expense");
  const [amountText, setAmountText] = useState("");
  const [note, setNote] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [walletId, setWalletId] = useState<string | null>(wallets[0]?.id ?? null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  // localStorage chỉ có ở trình duyệt → đọc trong useEffect (chạy SAU khi trang đã hiện ra)
  useEffect(() => {
    const last = localStorage.getItem(LAST_WALLET_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc 1 lần từ localStorage lúc mở trang
    if (wallets.some((w) => w.id === last)) setWalletId(last);
  }, [wallets]);

  const categories = allCategories.filter((c) => c.type === type);
  const amount = parseMoneyText(amountText);
  // Gõ số nhỏ (dưới 1000) thì gần như chắc chắn là đang gõ tắt "nghìn"
  const suggestions = amount > 0 && amount < 1000 ? [amount * 1_000, amount * 10_000, amount * 100_000] : [];
  const noteOptions = hints.filter((h) => h.type === type);

  function changeType(next: TransactionType) {
    setType(next);
    setCategoryId(null);
    setErrors({});
  }

  function changeNote(text: string) {
    setNote(text);
    // Ghi chú trùng với lần trước (không phân biệt hoa thường) → chọn lại đúng danh mục đó
    const hint = hints.find((h) => h.note.toLowerCase() === text.trim().toLowerCase());
    if (hint && allCategories.some((c) => c.id === hint.categoryId)) {
      setType(hint.type);
      setCategoryId(hint.categoryId);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = { type, amount, categoryId: categoryId ?? "", occurredOn: day, note, walletId };

    const parsed = transactionSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    if (wallets.length > 0 && !walletId) return setErrors({ walletId: "Vui lòng chọn ví." });

    startTransition(async () => {
      const result = await saveTransaction(input);
      if (!result.ok) return setErrors(result.fieldErrors ?? { form: result.error });
      if (walletId) localStorage.setItem(LAST_WALLET_KEY, walletId);
      setAmountText("");
      setNote("");
      setCategoryId(null);
      setErrors({});
      toast(result.message);
      // Đưa con trỏ về ô số tiền để gõ khoản tiếp theo ngay
      amountRef.current?.querySelector("input")?.focus();
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      {/* Chi / Thu */}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-100 p-1">
        {(["expense", "income"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => changeType(t)}
            aria-pressed={type === t}
            className={`rounded-lg py-1.5 text-sm font-medium ${
              type === t ? `bg-white shadow ${t === "expense" ? "text-rose-600" : "text-emerald-600"}` : "text-zinc-500"
            }`}
          >
            {t === "expense" ? "− Chi" : "+ Thu"}
          </button>
        ))}
      </div>

      <div ref={amountRef}>
        <MoneyInput value={amountText} onChange={setAmountText} error={errors.amount} />
        {suggestions.length > 0 && (
          <div className="mt-2 flex gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setAmountText(toMoneyText(s))}
                className="rounded-full bg-zinc-100 px-3 py-1 text-sm font-medium text-zinc-700 hover:bg-zinc-200"
              >
                {toMoneyText(s)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* <datalist>: danh sách gợi ý có sẵn của trình duyệt, hiện ra khi gõ vào ô */}
      <input
        type="text"
        list="quick-add-notes"
        placeholder={type === "expense" ? "Chi cho gì? VD: Ăn trưa" : "Thu từ đâu? VD: Lương"}
        maxLength={200}
        value={note}
        onChange={(e) => changeNote(e.target.value)}
        className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-base outline-none focus:border-brand-500"
      />
      <datalist id="quick-add-notes">
        {noteOptions.map((h) => (
          <option key={h.note} value={h.note} />
        ))}
      </datalist>

      {/* Danh mục (hay dùng nằm đầu).
          min-w-0: <fieldset> mặc định tự giãn rộng bằng nội dung bên trong (min-width: min-content)
          → hàng danh mục bị đẩy tràn ra ngoài khung thay vì vuốt ngang được. min-w-0 tắt hành vi đó. */}
      <fieldset className="min-w-0">
        <legend className="sr-only">Danh mục</legend>
        {/* Điện thoại: 1 hàng vuốt ngang. Màn hình rộng (sm:): đủ chỗ thì xuống dòng, thấy hết danh mục */}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {categories.map((c) => {
            const selected = c.id === categoryId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryId(c.id)}
                aria-pressed={selected}
                className={`flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap ${
                  selected ? "border-brand-500 bg-brand-50 font-medium" : "border-zinc-200 hover:bg-zinc-50"
                }`}
              >
                <span>{c.icon}</span>
                {c.name}
              </button>
            );
          })}
        </div>
        <FieldError message={errors.categoryId} />
      </fieldset>

      {wallets.length > 1 && (
        <fieldset className="min-w-0">
          <legend className="sr-only">Ví</legend>
          <WalletPicker wallets={wallets} value={walletId} onChange={setWalletId} />
          <FieldError message={errors.walletId} />
        </fieldset>
      )}

      {(errors.form || errors.occurredOn || errors.note) && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {errors.form ?? errors.occurredOn ?? errors.note}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className={`w-full rounded-xl py-2.5 font-semibold text-white disabled:opacity-60 ${
          type === "expense" ? "bg-rose-600 hover:bg-rose-700" : "bg-emerald-600 hover:bg-emerald-700"
        }`}
      >
        {isPending ? "Đang lưu…" : type === "expense" ? "Ghi khoản chi" : "Ghi khoản thu"}
      </button>
    </form>
  );
}
