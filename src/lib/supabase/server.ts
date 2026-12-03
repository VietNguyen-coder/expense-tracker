// Kết nối Supabase dùng trên SERVER (Server Component, Server Action).
// Phần lớn việc đọc/ghi dữ liệu sẽ dùng file này.
//
// Vì sao cần "cookies"? Khi người dùng đăng nhập, Supabase lưu phiên đăng nhập
// trong cookie của trình duyệt. Server đọc cookie đó để biết "ai đang gửi yêu cầu",
// nhờ vậy Row Level Security trong database mới biết trả dữ liệu của người nào.
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Component không được ghi cookie — bỏ qua.
            // Ngày 7 sẽ thêm file proxy để làm mới phiên đăng nhập đúng cách.
          }
        },
      },
    },
  );
}
