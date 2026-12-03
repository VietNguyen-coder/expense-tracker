// Trang ĐĂNG KÝ ("/signup") — dùng chung AuthForm với trang đăng nhập.
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Đăng ký — Chi Tiêu" };

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
