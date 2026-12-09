"use client"; // Error boundary bắt buộc là Client Component
// Trạng thái LỖI: khi một trang trong nhóm (app) ném lỗi (VD: mất mạng, database không trả lời),
// Next.js hiện component này THAY CHO trang hỏng — header và nút "+" vẫn còn nguyên.
// Không có file này, người dùng sẽ thấy trang lỗi trắng xoá khó hiểu.
import { useEffect } from "react";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Ghi lỗi ra console để lập trình viên xem (F12 → Console). Người dùng chỉ thấy lời nhắn dễ hiểu.
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
      <p className="text-4xl">😵</p>
      <h2 className="mt-3 font-semibold">Không tải được dữ liệu</h2>
      <p className="mt-1 text-sm text-zinc-500">Có thể do mạng chập chờn. Kiểm tra kết nối rồi thử lại nhé.</p>
      {/* retry(): tải lại phần bị lỗi mà không tải lại cả trang */}
      <button
        type="button"
        onClick={() => retry()}
        className="mt-4 rounded-xl bg-brand-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700"
      >
        Thử lại
      </button>
    </div>
  );
}
