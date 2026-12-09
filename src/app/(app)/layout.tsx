// Layout cho NHÓM trang "(app)": Tổng quan, Giao dịch, Danh mục.
//
// Thư mục có dấu ngoặc tròn "(app)" gọi là Route Group:
// - KHÔNG xuất hiện trên đường dẫn: src/app/(app)/page.tsx vẫn là trang "/".
// - Dùng để gom các trang dùng chung 1 layout (có header).
// Nhóm "(auth)" (/login, /signup) có layout riêng, KHÔNG có header này.
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/nav-links";
import { ToastProvider } from "@/components/toast";
import { TransactionDialog } from "@/components/transaction-dialog";
import { getCategories, getWallets } from "@/lib/data";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    // ToastProvider là Client Component, nhưng vẫn bọc được các trang Server Component bên trong (children)
    <ToastProvider>
      <AppHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-3 pt-4 pb-28 sm:px-4 print:max-w-none print:p-0">{children}</main>
      {/* Đặt ở layout → trang nào trong nhóm (app) cũng có nút "+" thêm giao dịch.
          Nút cần danh sách danh mục (đọc từ database) → bọc Suspense, chưa tải xong thì chưa hiện nút. */}
      <Suspense fallback={null}>
        <AddTransactionButton />
      </Suspense>
      {/* Điện thoại: thanh tab dưới đáy (nút "+" ở trên nằm đè vào ô trống giữa thanh) */}
      <BottomNav />
    </ToastProvider>
  );
}

// Server Component đọc danh mục + ví rồi đưa cho hộp thoại (Client Component) qua props
async function AddTransactionButton() {
  // Promise.all: đọc 2 thứ cùng lúc
  const [categories, wallets] = await Promise.all([getCategories(), getWallets()]);
  return <TransactionDialog categories={categories} wallets={wallets} />;
}
