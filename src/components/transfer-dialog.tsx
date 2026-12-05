"use client";
// Hộp thoại CHUYỂN TIỀN giữa 2 ví, VD: rút 2.000.000 từ Vietcombank ra Tiền mặt, nạp MoMo...
// Chuyển tiền không phải thu hay chi → không tính vào tổng thu/chi của tháng,
// chỉ làm số dư ví này giảm, ví kia tăng.
import { useRef, useState, useTransition } from "react";
import { saveTransfer } from "@/app/(app)/actions";
import { dialogClass, FieldError, inputClass, MoneyInput, parseMoneyText, WalletPicker } from "@/components/form-parts";
import { useToast } from "@/components/toast";
import type { WalletRef } from "@/lib/types";
import { fieldErrors, transferSchema } from "@/lib/validation";

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function TransferDialog({ wallets }: { wallets: WalletRef[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const toast = useToast();

  const [fromId, setFromId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);
  const [amountText, setAmountText] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  // Cần ít nhất 2 ví mới chuyển được
  if (wallets.length < 2) return null;

  function open() {
    setFromId(wallets[0].id);
    setToId(wallets[1].id);
    setAmountText("");
    setDate(todayISO());
    setNote("");
    setErrors({});
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  // Đổi chiều: ví đi ⇄ ví nhận
  function swap() {
    setFromId(toId);
    setToId(fromId);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = {
      fromWalletId: fromId ?? "",
      toWalletId: toId ?? "",
      amount: parseMoneyText(amountText),
      occurredOn: date,
      note,
    };

    const parsed = transferSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));

    startTransition(async () => {
      const result = await saveTransfer(input);
      if (!result.ok) return setErrors(result.fieldErrors ?? { form: result.error });
      close();
      toast(result.message);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="rounded-xl px-4 py-2 text-sm font-semibold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-50"
      >
        ⇄ Chuyển tiền
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Chuyển tiền giữa các ví"
        onClick={(e) => e.target === e.currentTarget && close()}
        className={dialogClass}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Chuyển tiền giữa các ví</h2>
            <button type="button" onClick={close} aria-label="Đóng" className="rounded-lg p-2 hover:bg-zinc-100">
              ✕
            </button>
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-zinc-600">Từ ví</legend>
            <WalletPicker wallets={wallets} value={fromId} onChange={setFromId} />
            <FieldError message={errors.fromWalletId} />
          </fieldset>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={swap}
              aria-label="Đổi chiều chuyển"
              className="rounded-full px-3 py-1 text-sm text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100"
            >
              ⇅ Đổi chiều
            </button>
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-zinc-600">Sang ví</legend>
            <WalletPicker wallets={wallets} value={toId} onChange={setToId} />
            <FieldError message={errors.toWalletId} />
          </fieldset>

          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Số tiền</span>
            <MoneyInput value={amountText} onChange={setAmountText} error={errors.amount} />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Ngày</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
            <FieldError message={errors.occurredOn} />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Ghi chú</span>
            <input
              type="text"
              placeholder="VD: Rút tiền ATM"
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={inputClass}
            />
          </label>

          {errors.form && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {errors.form}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {isPending ? "Đang lưu…" : "Chuyển"}
          </button>
        </form>
      </dialog>
    </>
  );
}
