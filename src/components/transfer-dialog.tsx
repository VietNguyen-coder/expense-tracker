"use client";
// Hộp thoại CHUYỂN TIỀN giữa 2 ví, VD: rút 2.000.000 từ Vietcombank ra Tiền mặt, nạp MoMo...
// Chuyển tiền không phải thu hay chi → không tính vào tổng thu/chi của tháng,
// chỉ làm số dư ví này giảm, ví kia tăng.
import { ArrowLeftRight, ArrowUpDown, X } from "lucide-react";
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
        className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50"
      >
        <ArrowLeftRight className="size-4" aria-hidden />
        Chuyển tiền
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
            <button type="button" onClick={close} aria-label="Đóng" className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100">
              <X className="size-5" aria-hidden />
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
              className="flex items-center gap-1 rounded-full px-3 py-1 text-sm text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100"
            >
              <ArrowUpDown className="size-4" aria-hidden />
              Đổi chiều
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
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {errors.form}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {isPending ? "Đang lưu…" : "Chuyển"}
          </button>
        </form>
      </dialog>
    </>
  );
}
