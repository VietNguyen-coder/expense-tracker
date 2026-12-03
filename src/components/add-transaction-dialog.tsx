"use client";
// Nút "+" nổi + hộp thoại "Thêm giao dịch" — xem wireframe số 4 trong docs/THIET-KE.md.
//
// "use client" ở dòng đầu: component này chạy ở TRÌNH DUYỆT, vì cần:
// - useState: nhớ người dùng đang chọn Chi hay Thu, danh mục nào...
// - onClick, onSubmit: phản ứng khi bấm, khi gõ
// Server Component (mặc định) không làm được những việc này.
//
// Hôm nay (ngày 5) bấm "Lưu" chỉ kiểm tra dữ liệu rồi đóng hộp thoại.
// Ngày 9 sẽ gửi lên server bằng Server Action để lưu vào database thật.
import { useRef, useState } from "react";
import { formatVND } from "@/lib/format";
import { mockCategories } from "@/lib/mock-data";
import type { TransactionType } from "@/lib/types";

// Ngày hôm nay dạng "YYYY-MM-DD" theo giờ máy người dùng (ô <input type="date"> cần đúng dạng này)
function todayISO() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function AddTransactionDialog() {
  // <dialog> là thẻ HTML có sẵn: tự làm tối nền, bấm Esc để đóng, giữ phím Tab trong hộp thoại.
  // useRef giữ "tay cầm" trỏ tới thẻ đó để gọi .showModal() / .close().
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [type, setType] = useState<TransactionType>("expense");
  const [amountText, setAmountText] = useState(""); // chuỗi đã định dạng: "45.000"
  const [categoryId, setCategoryId] = useState<string | null>(null);
  // Để trống lúc đầu, chỉ điền "hôm nay" khi bấm "+" (trong hàm open).
  // Nếu gọi new Date() ngay ở đây, Next.js sẽ tính sẵn lúc build → mọi người thấy cùng 1 ngày cũ.
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Chỉ hiện danh mục đúng loại: đang chọn "Chi" thì không hiện "Lương"
  const categories = mockCategories.filter((c) => c.type === type);
  // "45.000" → 45000 (bỏ hết ký tự không phải số)
  const amount = Number(amountText.replace(/\D/g, ""));

  function open() {
    // Mở lại thì xoá dữ liệu cũ
    setType("expense");
    setAmountText("");
    setCategoryId(null);
    setDate(todayISO());
    setNote("");
    setError(null);
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  function changeType(next: TransactionType) {
    setType(next);
    setCategoryId(null); // danh mục cũ thuộc loại kia → bỏ chọn
  }

  // Gõ "45000" → ô hiện "45.000" cho dễ đọc
  function changeAmount(text: string) {
    const digits = text.replace(/\D/g, "").replace(/^0+/, "").slice(0, 12);
    setAmountText(digits ? new Intl.NumberFormat("vi-VN").format(Number(digits)) : "");
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // chặn trình duyệt tự tải lại trang khi gửi form

    // Kiểm tra đơn giản. Ngày 13 sẽ dùng thư viện zod và kiểm tra cả ở server.
    if (amount <= 0) return setError("Vui lòng nhập số tiền lớn hơn 0.");
    if (!categoryId) return setError("Vui lòng chọn danh mục.");
    if (!date) return setError("Vui lòng chọn ngày.");

    const category = categories.find((c) => c.id === categoryId);
    close();
    setMessage(`Đã ghi ${category?.icon} ${formatVND(amount)} (dữ liệu giả — ngày 9 mới lưu thật)`);
    setTimeout(() => setMessage(null), 4000);
  }

  return (
    <>
      {/* Nút "+" nổi ở góc dưới phải */}
      <button
        type="button"
        onClick={open}
        aria-label="Thêm giao dịch"
        className="fixed right-6 bottom-6 z-20 flex size-14 items-center justify-center rounded-full bg-blue-600 text-3xl text-white shadow-lg hover:bg-blue-700"
      >
        +
      </button>

      {/* Thông báo nhỏ sau khi lưu */}
      {message && (
        <p
          role="status"
          className="fixed bottom-24 left-1/2 z-20 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl bg-zinc-900 px-4 py-3 text-center text-sm text-white shadow-lg"
        >
          {message}
        </p>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="add-transaction-title"
        // Bấm ra vùng tối bên ngoài thì đóng (khi đó e.target chính là thẻ <dialog>)
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl p-0 backdrop:bg-black/40"
      >
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 id="add-transaction-title" className="text-lg font-semibold">
              Thêm giao dịch
            </h2>
            <button type="button" onClick={close} aria-label="Đóng" className="rounded-lg p-1.5 hover:bg-zinc-100">
              ✕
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
                  type === t ? `bg-white shadow ${t === "expense" ? "text-red-600" : "text-green-600"}` : "text-zinc-500"
                }`}
              >
                {t === "expense" ? "Chi" : "Thu"}
              </button>
            ))}
          </div>

          {/* Số tiền: type="text" + inputMode="numeric" → điện thoại hiện bàn phím số,
              mà vẫn cho phép hiển thị dấu chấm ngăn cách (type="number" không làm được) */}
          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Số tiền</span>
            <div className="mt-1 flex items-center rounded-xl border border-zinc-300 px-3 focus-within:border-blue-500">
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                placeholder="0"
                value={amountText}
                onChange={(e) => changeAmount(e.target.value)}
                className="w-full py-2.5 text-lg font-semibold outline-none"
              />
              <span className="text-zinc-500">đ</span>
            </div>
          </label>

          {/* Danh mục */}
          <fieldset>
            <legend className="text-sm font-medium text-zinc-600">Danh mục</legend>
            <div className="mt-1 grid grid-cols-4 gap-2">
              {categories.map((c) => {
                const selected = c.id === categoryId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryId(c.id)}
                    aria-pressed={selected}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-xs ${
                      selected ? "border-blue-500 bg-blue-50 font-medium" : "border-zinc-200 hover:bg-zinc-50"
                    }`}
                  >
                    <span className="text-xl">{c.icon}</span>
                    {c.name}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Ngày</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 outline-none focus:border-blue-500"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-zinc-600">Ghi chú</span>
            <input
              type="text"
              placeholder="VD: Ăn trưa"
              maxLength={100}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 outline-none focus:border-blue-500"
            />
          </label>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button type="submit" className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700">
            Lưu
          </button>
        </form>
      </dialog>
    </>
  );
}
