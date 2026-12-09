// Layout GỐC: bọc MỌI trang (kể cả /login, /signup sau này).
// Chỉ đặt những thứ dùng chung cho toàn bộ web: font, thẻ <html>, <body>.
import type { Metadata, Viewport } from "next";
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
  // Khi "Thêm vào màn hình chính" trên iPhone: mở như một app riêng, có tên "Chi Tiêu"
  appleWebApp: { title: "Chi Tiêu", capable: true, statusBarStyle: "default" },
};

// Cài đặt cho điện thoại:
// - themeColor: màu thanh địa chỉ trình duyệt trên điện thoại, trùng màu header
// - viewportFit "cover": cho trang tràn tới tai thỏ iPhone; các nút đã chừa chỗ bằng env(safe-area-inset-*)
export const viewport: Viewport = {
  themeColor: "#ffffff",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${beVietnam.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50 font-sans text-zinc-900 print:bg-white">
        {children}
      </body>
    </html>
  );
}
