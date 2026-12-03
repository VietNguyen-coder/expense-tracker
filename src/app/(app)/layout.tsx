// Layout cho NHÓM trang "(app)": Tổng quan, Giao dịch, Danh mục.
//
// Thư mục có dấu ngoặc tròn "(app)" gọi là Route Group:
// - KHÔNG xuất hiện trên đường dẫn: src/app/(app)/page.tsx vẫn là trang "/".
// - Dùng để gom các trang dùng chung 1 layout (có header).
// Ngày 6 sẽ tạo nhóm "(auth)" cho /login, /signup — những trang đó KHÔNG có header này.
import { AppHeader } from "@/components/app-header";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-24">{children}</main>
    </>
  );
}
