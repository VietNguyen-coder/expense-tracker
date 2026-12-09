"use client";
// Hộp thoại THÊM / SỬA giao dịch — xem wireframe số 4 trong docs/THIET-KE.md.
//
// "use client": component này chạy ở TRÌNH DUYỆT, vì cần useState (nhớ đang chọn gì),
// onClick/onChange (phản ứng khi bấm, khi gõ). Server Component không làm được.
//
// Một component cho 2 việc:
// - Không truyền `transaction` → nút "+" nổi, mở ra form TRỐNG để thêm mới.
// - Có `transaction`           → nút ✏️, mở ra form ĐIỀN SẴN để sửa.
//
// Bấm Lưu: kiểm tra bằng zod ở trình duyệt → gọi Server Action saveTransaction (chạy trên server,
// kiểm tra lại lần nữa rồi ghi database) → server dựng lại trang → danh sách tự cập nhật.
import { Pencil, Plus, X } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { saveTransaction } from "@/app/(app)/actions";
import { dialogClass, FieldError, inputClass, MoneyInput, parseMoneyText, toMoneyText, WalletPicker } from "@/components/form-parts";
import { useToast } from "@/components/toast";
import type { Category, Transaction, TransactionType, WalletRef } from "@/lib/types";
import { fieldErrors, transactionSchema } from "@/lib/validation";

// Nhớ ví dùng lần trước trong trình duyệt (localStorage) → lần sau tự chọn sẵn, đỡ 1 lần bấm
const LAST_WALLET_KEY = "chi-tieu:last-wallet";

// Ngày hôm nay dạng "YYYY-MM-DD" theo giờ máy người dùng (ô <input type="date"> cần đúng dạng này)
function todayISO() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

type Props = {
  categories: Category[];
  wallets: WalletRef[];
  transaction?: Transaction;
};

export function TransactionDialog({ categories: allCategories, wallets, transaction }: Props) {
  const isEdit = Boolean(transaction);
  // <dialog> là thẻ HTML có sẵn: tự làm tối nền, bấm Esc để đóng, giữ phím Tab trong hộp thoại.
  // useRef giữ "tay cầm" trỏ tới thẻ đó để gọi .showModal() / .close().
  const dialogRef = useRef<HTMLDialogElement>(null);
  const toast = useToast();

  const [type, setType] = useState<TransactionType>("expense");
  const [amountText, setAmountText] = useState(""); // chuỗi đã định dạng: "45.000"
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [walletId, setWalletId] = useState<string | null>(null);
  // Để trống lúc đầu, chỉ điền "hôm nay" khi bấm mở (trong hàm open).
  // Nếu gọi new Date() ngay ở đây, Next.js có thể tính sẵn lúc build → mọi người thấy cùng 1 ngày cũ.
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  // useTransition: isPending = true trong lúc chờ server → khoá nút Lưu, tránh bấm 2 lần thành 2 giao dịch
  const [isPending, startTransition] = useTransition();

  // Chỉ hiện danh mục đúng loại: đang chọn "Chi" thì không hiện "Lương"
  const categories = allCategories.filter((c) => c.type === type);

  function open() {
    // Mở lại: thêm mới thì xoá trắng, sửa thì điền lại dữ liệu đang có
    setType(transaction?.type ?? "expense");
    setAmountText(toMoneyText(transaction?.amount));
    setCategoryId(transaction?.category.id ?? null);
    setWalletId(isEdit ? (transaction?.wallet?.id ?? null) : defaultWallet());
    setDate(transaction?.occurred_on ?? todayISO());
    setNote(transaction?.note ?? "");
    setErrors({});
    dialogRef.current?.showModal();
  }

  // Ví chọn sẵn khi thêm mới: ví dùng lần trước (nếu vẫn còn), không thì ví đầu tiên
  function defaultWallet() {
    const last = localStorage.getItem(LAST_WALLET_KEY);
    return wallets.find((w) => w.id === last)?.id ?? wallets[0]?.id ?? null;
  }

  function close() {
    dialogRef.current?.close();
  }

  function changeType(next: TransactionType) {
    setType(next);
    setCategoryId(null); // danh mục cũ thuộc loại kia → bỏ chọn
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // chặn trình duyệt tự tải lại trang khi gửi form

    const input = {
      id: transaction?.id,
      type,
      amount: parseMoneyText(amountText),
      categoryId: categoryId ?? "",
      occurredOn: date,
      note,
      walletId,
    };

    // 1. Kiểm tra ngay ở trình duyệt → báo lỗi tức thì, không tốn 1 lượt gửi lên server
    const parsed = transactionSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    // Đã có ví thì bắt chọn ví, để số dư từng ví luôn đúng
    if (wallets.length > 0 && !walletId) return setErrors({ walletId: "Vui lòng chọn ví." });

    // 2. Gửi lên server. startTransition cho phép gọi hàm async và theo dõi isPending.
    startTransition(async () => {
      const result = await saveTransaction(input);
      if (!result.ok) {
        // Lỗi hiện ngay trong hộp thoại (thông báo toast sẽ bị hộp thoại che mất)
        setErrors(result.fieldErrors ?? { form: result.error });
        return;
      }
      if (walletId) localStorage.setItem(LAST_WALLET_KEY, walletId);
      close();
      toast(result.message);
    });
  }

  return (
    <>
      {isEdit ? (
        <button
          type="button"
          onClick={open}
          aria-label="Sửa giao dịch"
          className="flex size-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
        >
          <Pencil className="size-4" aria-hidden />
        </button>
      ) : (
        // Nút "+" nổi. Điện thoại: nằm GIỮA thanh tab dưới đáy, nhô lên một chút (giống app ngân hàng).
        // Màn hình rộng (sm:): không có thanh tab dưới → nằm góc dưới phải.
        // env(safe-area-inset-bottom): chừa chỗ cho thanh vuốt của iPhone
        <button
          type="button"
          onClick={open}
          aria-label="Thêm giao dịch"
          className="fixed bottom-[calc(env(safe-area-inset-bottom)+1.5rem)] left-1/2 z-30 flex size-14 -translate-x-1/2 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 ring-4 ring-zinc-50 transition hover:bg-brand-700 active:scale-95 sm:right-6 sm:bottom-6 sm:left-auto sm:translate-x-0 sm:ring-0 print:hidden"
        >
          <Plus className="size-7" strokeWidth={2.5} aria-hidden />
        </button>
      )}

      <dialog
        ref={dialogRef}
        aria-label={isEdit ? "Sửa giao dịch" : "Thêm giao dịch"}
        // Bấm ra vùng tối bên ngoài thì đóng (khi đó e.target chính là thẻ <dialog>)
        onClick={(e) => e.target === e.currentTarget && close()}
        className={dialogClass}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{isEdit ? "Sửa giao dịch" : "Thêm giao dịch"}</h2>
            <button type="button" onClick={close} aria-label="Đóng" className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100">
              <X className="size-5" aria-hidden />
            </button>
          </div>

          {/* Chi / Thu */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-100 p-1">
            {(["expense", "income"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => changeType(t)}
                aria-pressed={type === t}
                className={`rounded-lg py-2 text-sm font-medium ${
                  type === t ? `bg-white shadow ${t === "expense" ? "text-rose-600" : "text-emerald-600"}` : "text-zinc-500"
                }`}
              >
                {t === "expense" ? "Chi" : "Thu"}
              </button>
            ))}
          </div>

          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Số tiền</span>
            <MoneyInput value={amountText} onChange={setAmountText} error={errors.amount} autoFocus={!isEdit} />
          </label>

          {/* Danh mục */}
          <fieldset>
            <legend className="text-sm font-medium text-zinc-600">Danh mục</legend>
            <div className="mt-1 grid max-h-52 grid-cols-4 gap-2 overflow-y-auto">
              {categories.map((c) => {
                const selected = c.id === categoryId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryId(c.id)}
                    aria-pressed={selected}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-xs ${
                      selected ? "border-brand-500 bg-brand-50 font-medium" : "border-zinc-200 hover:bg-zinc-50"
                    }`}
                  >
                    <span className="text-xl">{c.icon}</span>
                    <span className="w-full truncate text-center">{c.name}</span>
                  </button>
                );
              })}
            </div>
            <FieldError message={errors.categoryId} />
          </fieldset>

          {/* Ví: chỉ hiện khi đã tạo ít nhất 1 ví ở trang /wallets */}
          {wallets.length > 0 && (
            <fieldset>
              <legend className="text-sm font-medium text-zinc-600">
                {type === "expense" ? "Trả bằng ví" : "Nhận vào ví"}
              </legend>
              <WalletPicker wallets={wallets} value={walletId} onChange={setWalletId} />
              <FieldError message={errors.walletId} />
            </fieldset>
          )}

          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Ngày</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-invalid={Boolean(errors.occurredOn)}
              className={inputClass}
            />
            <FieldError message={errors.occurredOn} />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Ghi chú</span>
            <input
              type="text"
              placeholder="VD: Ăn trưa"
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={inputClass}
            />
            <FieldError message={errors.note} />
          </label>

          {errors.form && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {errors.form}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {isPending ? "Đang lưu…" : "Lưu"}
          </button>
        </form>
      </dialog>
    </>
  );
}
