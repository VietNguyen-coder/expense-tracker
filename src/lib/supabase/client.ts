// Kết nối Supabase dùng trong TRÌNH DUYỆT (Client Component, file có "use client").
// Ví dụ: form đăng nhập, nút bấm cần gọi Supabase trực tiếp.
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
