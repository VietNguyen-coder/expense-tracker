"use client";
// THÔNG BÁO NHỎ (toast) hiện ở cuối màn hình vài giây: "Đã thêm giao dịch", "Có lỗi xảy ra"...
//
// Dùng React Context: <ToastProvider> bọc ngoài cùng (trong layout), component nào ở bên trong
// cũng gọi được useToast() để hiện thông báo, không phải truyền props qua từng tầng.
import { createContext, useCallback, useContext, useRef, useState } from "react";

type Toast = { message: string; kind: "success" | "error" };
type ShowToast = (message: string, kind?: Toast["kind"]) => void;

const ToastContext = createContext<ShowToast>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  // Nhớ hẹn giờ đang chạy để huỷ khi có thông báo mới (tránh thông báo mới bị tắt sớm)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // useCallback: giữ nguyên hàm giữa các lần vẽ lại → component dùng nó không bị vẽ lại thừa
  const show = useCallback<ShowToast>((message, kind = "success") => {
    clearTimeout(timer.current);
    setToast({ message, kind });
    timer.current = setTimeout(() => setToast(null), kind === "error" ? 6000 : 3000);
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      {/* aria-live: trình đọc màn hình (cho người khiếm thị) tự đọc thông báo khi nó xuất hiện */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4">
        {toast && (
          <p
            role={toast.kind === "error" ? "alert" : "status"}
            className={`max-w-md rounded-xl px-4 py-3 text-center text-sm text-white shadow-lg ${
              toast.kind === "error" ? "bg-rose-600" : "bg-zinc-900"
            }`}
          >
            {toast.kind === "success" ? "✓ " : "⚠ "}
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext>
  );
}
