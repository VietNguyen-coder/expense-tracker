"use client";
// Nút 🗑 dùng chung cho giao dịch và danh mục.
// Hỏi lại trước khi xoá (xoá rồi không lấy lại được), xong hiện thông báo.
import { Trash } from "lucide-react";
import { useTransition } from "react";
import type { ActionResult } from "@/app/(app)/actions";
import { useToast } from "@/components/toast";

type Props = {
  // Server Action xoá, VD: () => deleteTransaction(id)
  action: () => Promise<ActionResult>;
  confirmText: string;
  label: string; // cho trình đọc màn hình: "Xoá giao dịch Ăn trưa"
};

export function DeleteButton({ action, confirmText, label }: Props) {
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function handleClick() {
    // window.confirm: hộp thoại có sẵn của trình duyệt, đơn giản mà đủ dùng
    if (!window.confirm(confirmText)) return;
    startTransition(async () => {
      const result = await action();
      toast(result.ok ? result.message : result.error, result.ok ? "success" : "error");
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-label={label}
      className="flex size-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-rose-50 hover:text-rose-600 disabled:animate-pulse disabled:opacity-50"
    >
      <Trash className="size-4" aria-hidden />
    </button>
  );
}
