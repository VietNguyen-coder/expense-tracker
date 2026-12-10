// PROXY: chạy trên server TRƯỚC khi trả về bất kỳ trang nào.
// (Next.js 16 đổi tên file "middleware.ts" thành "proxy.ts" — tài liệu cũ trên mạng vẫn gọi là middleware.)
// Chi tiết xem src/lib/supabase/proxy.ts
import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Chạy cho mọi đường dẫn, TRỪ file tĩnh (JS/CSS của Next.js, ảnh, favicon).
  // Nếu không loại trừ, người chưa đăng nhập sẽ bị chặn tải cả CSS của trang /login.
  // manifest.webmanifest cũng phải mở công khai: trình duyệt tải nó KHÔNG kèm cookie đăng nhập,
  // nếu bị chuyển sang /login thì điện thoại không nhận ra app để cài.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
