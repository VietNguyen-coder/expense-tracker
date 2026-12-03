// Trang ĐĂNG NHẬP ("/login"). Trang chỉ là Server Component mỏng,
// phần cần bấm/gõ nằm trong AuthForm (Client Component).
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

// Tiêu đề hiện trên tab trình duyệt
export const metadata: Metadata = { title: "Đăng nhập — Chi Tiêu" };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
