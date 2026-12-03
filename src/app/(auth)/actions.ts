"use server";
// SERVER ACTIONS cho đăng nhập / đăng ký / đăng xuất.
//
// "use server" ở đầu file: mọi hàm trong file chỉ chạy trên SERVER.
// Form ở trình duyệt gọi hàm này như gọi hàm bình thường; Next.js tự lo việc gửi dữ liệu qua mạng.
// Lợi ích: mật khẩu đi thẳng từ form → server → Supabase, code trình duyệt không đụng tới.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Kết quả trả về cho form: thông báo lỗi / thành công, và email để điền lại vào ô (đỡ phải gõ lại)
export type AuthState = {
  error?: string;
  success?: string;
  email?: string;
};

// Supabase trả lỗi bằng tiếng Anh kèm mã lỗi → đổi sang tiếng Việt dễ hiểu
function toVietnamese(code: string | undefined) {
  switch (code) {
    case "invalid_credentials":
      return "Email hoặc mật khẩu không đúng.";
    case "email_not_confirmed":
      return "Email chưa được xác nhận. Hãy mở hộp thư và bấm vào link xác nhận.";
    case "user_already_exists":
    case "email_exists":
      return "Email này đã được đăng ký. Hãy đăng nhập.";
    case "weak_password":
      return "Mật khẩu quá yếu, hãy dùng ít nhất 6 ký tự.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.";
    default:
      return "Có lỗi xảy ra, vui lòng thử lại.";
  }
}

// formData.get() có thể trả về File hoặc null → ép về chuỗi cho chắc
function readForm(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  };
}

// useActionState gọi hàm với 2 tham số: kết quả lần trước (không dùng tới) và dữ liệu form
export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readForm(formData);
  // Kiểm tra lại ở server dù form đã có "required": ai cũng có thể gửi yêu cầu không qua form
  if (!email || !password) return { error: "Vui lòng nhập email và mật khẩu.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: toVietnamese(error.code), email };

  // Đăng nhập xong: Supabase đã ghi cookie phiên đăng nhập → chuyển về trang chủ
  redirect("/");
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password, confirmPassword } = readForm(formData);
  if (!email || !password) return { error: "Vui lòng nhập email và mật khẩu.", email };
  if (password.length < 6) return { error: "Mật khẩu cần ít nhất 6 ký tự.", email };
  if (password !== confirmPassword) return { error: "Hai mật khẩu không khớp.", email };

  // Địa chỉ web hiện tại (localhost:3000 hoặc link Vercel) để Supabase gửi link xác nhận đúng chỗ
  const origin = (await headers()).get("origin");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) return { error: toVietnamese(error.code), email };

  // Supabase mặc định BẮT xác nhận email: khi đó chưa có phiên đăng nhập (session = null)
  if (!data.session) {
    return { success: `Đã gửi email xác nhận tới ${email}. Mở hộp thư và bấm vào link để hoàn tất.`, email };
  }
  // Nếu đã tắt xác nhận email trong Supabase thì đăng nhập luôn
  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
