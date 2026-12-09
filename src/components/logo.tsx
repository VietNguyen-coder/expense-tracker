// Logo của app: ô vuông bo góc màu chủ đạo + icon heo đất, kèm chữ "Chi Tiêu".
// Dùng ở header và trang đăng nhập/đăng ký → đổi logo chỉ cần sửa 1 chỗ.
import { PiggyBank } from "lucide-react";

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const big = size === "lg";
  return (
    <span className={`flex items-center gap-2 font-bold tracking-tight ${big ? "text-2xl" : "text-lg"}`}>
      <span
        className={`flex items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm ${
          big ? "size-10" : "size-8"
        }`}
      >
        <PiggyBank className={big ? "size-6" : "size-5"} aria-hidden />
      </span>
      Chi Tiêu
    </span>
  );
}
