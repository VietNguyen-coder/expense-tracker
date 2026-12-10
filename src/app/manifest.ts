// Web App Manifest: cho phép "cài" web lên điện thoại như một app riêng
// (icon trên màn hình chính, mở toàn màn hình, không có thanh địa chỉ).
// Next.js tự phục vụ file này ở /manifest.webmanifest và tự chèn <link rel="manifest">.
// Icon nằm trong public/icons/ — bản "maskable" là nền tràn viền để Android tự bo theo hình của máy.
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Chi Tiêu",
    short_name: "Chi Tiêu",
    description: "Ghi chép thu chi và xem tiền của bạn đi đâu",
    lang: "vi",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
