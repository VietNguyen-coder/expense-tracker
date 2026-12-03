// Layout GỐC: bọc MỌI trang (kể cả /login, /signup sau này).
// Chỉ đặt những thứ dùng chung cho toàn bộ web: font, thẻ <html>, <body>.
import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

// Font thiết kế cho tiếng Việt: dấu thanh hiển thị đẹp, không bị lệch.
// next/font tự tải font về lúc build → trình duyệt không phải gọi tới Google.
const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Chi Tiêu",
  description: "Ghi chép thu chi và xem tiền của bạn đi đâu",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${beVietnam.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50 font-sans text-zinc-900">
        {children}
      </body>
    </html>
  );
}
