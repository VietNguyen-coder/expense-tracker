// ROUTE HANDLER "/auth/callback": nơi người dùng quay về sau khi bấm link xác nhận trong email.
//
// Link trong email có dạng: /auth/callback?code=abc123
// "code" là mã dùng 1 lần → đổi lấy phiên đăng nhập (ghi vào cookie) → đưa về trang chủ.
//
// File tên route.ts (không phải page.tsx): trả về phản hồi HTTP thay vì một trang giao diện.
// Thư mục "auth" không có ngoặc tròn → nó LÀ một phần của đường dẫn.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // Link hỏng hoặc đã dùng rồi → về trang đăng nhập
  return NextResponse.redirect(new URL("/login", request.url));
}
