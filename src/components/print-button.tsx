"use client";
// Nút "In / Lưu PDF": gọi hộp thoại in có sẵn của trình duyệt.
// Trong hộp thoại đó chọn máy in "Lưu dưới dạng PDF" (Save as PDF) là có file PDF để lưu trữ / gửi người khác.
// Những phần không cần in (header, nút bấm...) được ẩn bằng class "print:hidden" của Tailwind.
import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 print:hidden"
    >
      <Printer className="size-4" aria-hidden />
      In / Lưu PDF
    </button>
  );
}
