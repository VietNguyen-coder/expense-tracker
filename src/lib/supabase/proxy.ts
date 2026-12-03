// Phần việc Supabase trong proxy (src/proxy.ts gọi hàm này cho MỌI yêu cầu).
//
// Hai nhiệm vụ:
// 1. LÀM MỚI phiên đăng nhập: "vé" đăng nhập (access token) hết hạn sau ~1 giờ.
//    Supabase đổi vé mới rồi ghi vào cookie. Server Component không ghi được cookie
//    (xem src/lib/supabase/server.ts), nên việc này phải làm ở proxy.
// 2. CHẶN TRANG: chưa đăng nhập mà vào trang trong app → chuyển sang /login.
//    Đã đăng nhập mà vào /login, /signup → chuyển về trang chủ.
//
// Lưu ý bảo mật: proxy chỉ là lớp bảo vệ ĐẦU TIÊN, giúp người dùng không thấy trang trống.
// Lớp bảo vệ THẬT là Row Level Security trong database: kể cả ai đó lách qua proxy,
// database vẫn không trả dữ liệu của người khác.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Những trang ai cũng vào được, không cần đăng nhập
const PUBLIC_PATHS = ["/login", "/signup", "/auth"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        // Khi Supabase đổi vé mới: ghi cookie vào CẢ yêu cầu (để trang phía sau đọc được vé mới)
        // lẫn phản hồi (để trình duyệt lưu lại).
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // getClaims(): kiểm tra chữ ký của vé đăng nhập (và tự đổi vé mới nếu sắp hết hạn).
  // KHÔNG dùng getSession() ở server: hàm đó tin cookie mà không kiểm tra, ai cũng làm giả được.
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims);

  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!isLoggedIn && !isPublic) {
    return redirectTo(request, "/login", response);
  }
  if (isLoggedIn && (pathname === "/login" || pathname === "/signup")) {
    return redirectTo(request, "/", response);
  }

  return response;
}

// Chuyển hướng nhưng GIỮ LẠI cookie vừa làm mới, nếu không người dùng sẽ bị đăng xuất bất ngờ
function redirectTo(request: NextRequest, path: string, from: NextResponse) {
  const url = request.nextUrl.clone();
  url.pathname = path;
  url.search = "";
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
