// Layout cho NHÓM trang "(auth)": /login và /signup.
// Khác nhóm "(app)": KHÔNG có header, nút "+" — chỉ một khung giữa màn hình.
// Hai nhóm này dùng chung layout GỐC (src/app/layout.tsx: font, <html>, <body>).
import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-6 flex justify-center">
          <Logo size="lg" />
        </Link>
        <div className="card p-6">{children}</div>
      </div>
    </main>
  );
}
