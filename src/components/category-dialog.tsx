"use client";
// Hộp thoại THÊM / SỬA danh mục tự tạo — giống cách làm của transaction-dialog.tsx.
// - Không truyền `category` → nút "+ Thêm"
// - Có `category`           → nút ✏️ (không cho đổi Thu/Chi: giao dịch cũ trong danh mục sẽ bị lệch loại)
import { Pencil, X } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { saveCategory } from "@/app/(app)/actions";
import { useToast } from "@/components/toast";
import { FieldError } from "@/components/form-parts";
import type { Category, TransactionType } from "@/lib/types";
import { categorySchema, fieldErrors } from "@/lib/validation";

// Gợi ý sẵn để bấm chọn, đỡ phải tự tìm emoji
const ICONS = ["☕", "🍔", "🧋", "🍺", "⛽", "🚕", "🅿️", "📱", "💡", "💧", "🌐", "👕", "💄", "🎬", "✈️", "🏋️", "🐶", "👶", "🎓", "🎁", "❤️", "💳", "🏦", "📈", "🧧", "🪙", "🛒", "🔧"];
const COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899", "#64748b"];

export function CategoryDialog({ category }: { category?: Category }) {
  const isEdit = Boolean(category);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const toast = useToast();

  const [type, setType] = useState<TransactionType>("expense");
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(ICONS[0]);
  const [color, setColor] = useState(COLORS[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  function open() {
    setType(category?.type ?? "expense");
    setName(category?.name ?? "");
    setIcon(category?.icon ?? ICONS[0]);
    setColor(category?.color ?? COLORS[0]);
    setErrors({});
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = { id: category?.id, name, type, icon, color };

    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));

    startTransition(async () => {
      const result = await saveCategory(input);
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
          aria-label={`Sửa danh mục ${category?.name}`}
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
          + Thêm
        </button>
      )}

      <dialog
        ref={dialogRef}
        aria-label={isEdit ? "Sửa danh mục" : "Thêm danh mục"}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md rounded-2xl p-0 backdrop:bg-black/40 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{isEdit ? "Sửa danh mục" : "Thêm danh mục"}</h2>
            <button type="button" onClick={close} aria-label="Đóng" className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100">
              <X className="size-5" aria-hidden />
            </button>
          </div>

          {/* Xem trước danh mục sẽ trông thế nào */}
          <div className="flex items-center gap-3 rounded-xl bg-zinc-50 p-3">
            <span
              className="flex size-12 items-center justify-center rounded-full text-2xl"
              style={{ backgroundColor: `${color}22` }}
            >
              {icon}
            </span>
            <span className="font-medium">{name || "Tên danh mục"}</span>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-100 p-1">
            {(["expense", "income"] as const).map((t) => (
              <button
                key={t}
                type="button"
                disabled={isEdit}
                onClick={() => setType(t)}
                aria-pressed={type === t}
                className={`rounded-lg py-2 text-sm font-medium disabled:cursor-not-allowed ${
                  type === t ? `bg-white shadow ${t === "expense" ? "text-rose-600" : "text-emerald-600"}` : "text-zinc-500"
                }`}
              >
                {t === "expense" ? "Chi" : "Thu"}
              </button>
            ))}
          </div>

          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Tên</span>
            <input
              type="text"
              autoFocus
              placeholder="VD: Cà phê"
              maxLength={50}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(errors.name)}
              className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-base outline-none focus:border-brand-500"
            />
            <FieldError message={errors.name} />
          </label>

          <fieldset>
            <legend className="text-sm font-medium text-zinc-600">Biểu tượng</legend>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {ICONS.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIcon(i)}
                  aria-pressed={icon === i}
                  className={`rounded-lg p-1.5 text-xl ${icon === i ? "bg-brand-100 ring-2 ring-brand-500" : "hover:bg-zinc-100"}`}
                >
                  {i}
                </button>
              ))}
            </div>
            <FieldError message={errors.icon} />
          </fieldset>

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
