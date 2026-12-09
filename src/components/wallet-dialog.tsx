"use client";
// Hộp thoại THÊM / SỬA ví — cùng cách làm với transaction-dialog.tsx.
//
// Ô "Số dư hiện tại": gõ đúng số đang thấy trong app ngân hàng / ví điện tử.
// Khi sửa ví, gõ lại số đúng → app tự điều chỉnh (xem saveWallet trong actions.ts).
import { Pencil, X } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { saveWallet } from "@/app/(app)/actions";
import { dialogClass, FieldError, inputClass, MoneyInput, parseMoneyText, toMoneyText } from "@/components/form-parts";
import { useToast } from "@/components/toast";
import type { Wallet } from "@/lib/types";
import { fieldErrors, walletSchema } from "@/lib/validation";

// Loại ví hay gặp: bấm chọn để điền sẵn biểu tượng + gợi ý tên
const PRESETS = [
  { icon: "💵", name: "Tiền mặt", color: "#22c55e" },
  { icon: "🏦", name: "Ngân hàng", color: "#3b82f6" },
  { icon: "📱", name: "Ví điện tử", color: "#ec4899" },
  { icon: "💳", name: "Thẻ tín dụng", color: "#f97316" },
  { icon: "🐷", name: "Tiết kiệm", color: "#8b5cf6" },
] as const;
const COLORS = ["#22c55e", "#3b82f6", "#ec4899", "#f97316", "#8b5cf6", "#06b6d4", "#eab308", "#ef4444", "#64748b"];

export function WalletDialog({ wallet }: { wallet?: Wallet }) {
  const isEdit = Boolean(wallet);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const toast = useToast();

  const [name, setName] = useState("");
  const [icon, setIcon] = useState<string>(PRESETS[0].icon);
  const [color, setColor] = useState<string>(PRESETS[0].color);
  const [balanceText, setBalanceText] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  function open() {
    setName(wallet?.name ?? "");
    setIcon(wallet?.icon ?? PRESETS[0].icon);
    setColor(wallet?.color ?? PRESETS[0].color);
    setBalanceText(toMoneyText(wallet?.balance));
    setErrors({});
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  // Bấm 1 loại ví: đổi biểu tượng + màu; nếu chưa gõ tên thì điền tên gợi ý
  function choosePreset(preset: (typeof PRESETS)[number]) {
    setIcon(preset.icon);
    setColor(preset.color);
    if (!name.trim() || PRESETS.some((p) => p.name === name)) setName(preset.name);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = { id: wallet?.id, name, icon, color, balance: parseMoneyText(balanceText) };

    const parsed = walletSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));

    startTransition(async () => {
      const result = await saveWallet(input);
      if (!result.ok) return setErrors(result.fieldErrors ?? { form: result.error });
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
          aria-label={`Sửa ví ${wallet?.name}`}
          className="flex size-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
        >
          <Pencil className="size-4" aria-hidden />
        </button>
      ) : (
        <button
          type="button"
          onClick={open}
          className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          + Thêm ví
        </button>
      )}

      <dialog
        ref={dialogRef}
        aria-label={isEdit ? "Sửa ví" : "Thêm ví"}
        onClick={(e) => e.target === e.currentTarget && close()}
        className={dialogClass}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{isEdit ? "Sửa ví" : "Thêm ví"}</h2>
            <button type="button" onClick={close} aria-label="Đóng" className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100">
              <X className="size-5" aria-hidden />
            </button>
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-zinc-600">Loại</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.icon}
                  type="button"
                  onClick={() => choosePreset(p)}
                  aria-pressed={icon === p.icon}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${
                    icon === p.icon ? "border-brand-500 bg-brand-50 font-medium" : "border-zinc-200 hover:bg-zinc-50"
                  }`}
                >
                  {p.icon} {p.name}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Tên ví</span>
            <input
              type="text"
              placeholder="VD: Vietcombank, MoMo, Tiền mặt"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(errors.name)}
              className={inputClass}
            />
            {/* Nhắc người dùng: app không cần (và không nên giữ) thông tin nhạy cảm */}
            <span className="mt-1 block text-xs text-zinc-500">
              Chỉ cần tên để phân biệt. Đừng nhập số tài khoản, số thẻ hay mật khẩu.
            </span>
            <FieldError message={errors.name} />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Số dư hiện tại</span>
            <MoneyInput value={balanceText} onChange={setBalanceText} error={errors.balance} allowNegative />
            <span className="mt-1 block text-xs text-zinc-500">
              {isEdit
                ? "Số trong app lệch với ngân hàng? Gõ lại số đúng, app sẽ tự điều chỉnh."
                : "Xem trong app ngân hàng / ví điện tử. Thẻ tín dụng đang nợ thì gõ dấu trừ, VD: -2.000.000"}
            </span>
          </label>

          <fieldset>
            <legend className="text-sm font-medium text-zinc-600">Màu</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Màu ${c}`}
                  aria-pressed={color === c}
                  className={`size-8 rounded-full ${color === c ? "ring-2 ring-zinc-900 ring-offset-2" : ""}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </fieldset>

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
