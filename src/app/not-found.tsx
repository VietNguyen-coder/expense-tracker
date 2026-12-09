// Trang 404: gõ sai đường dẫn (VD /abc) thì hiện trang này thay cho trang lỗi mặc định tiếng Anh.
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-5xl">🧭</p>
      <h1 className="text-xl font-semibold">Không tìm thấy trang</h1>
      <p className="text-zinc-500">Đường dẫn này không tồn tại.</p>
      <Link href="/" className="mt-2 rounded-xl bg-brand-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700">
        Về trang chủ
      </Link>
    </main>
  );
}
