"use client";
// Form dùng chung cho Đăng nhập và Đăng ký — 2 form gần giống nhau,
// chỉ khác: đăng ký có thêm ô "Nhập lại mật khẩu" và chữ trên nút.
//
// Hôm nay (ngày 6) chỉ có GIAO DIỆN: bấm nút sẽ hiện thông báo.
// Ngày 7 sẽ nối với Supabase Auth để đăng nhập/đăng ký thật.
import Link from "next/link";
import { useState } from "react";

type Mode = "login" | "signup";

const TEXT = {
  login: {
    title: "Đăng nhập",
    submit: "Đăng nhập",
    switchText: "Chưa có tài khoản?",
    switchLink: "Đăng ký",
    switchHref: "/signup",
  },
  signup: {
    title: "Tạo tài khoản",
    submit: "Đăng ký",
    switchText: "Đã có tài khoản?",
    switchLink: "Đăng nhập",
    switchHref: "/login",
  },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
  const text = TEXT[mode];
  const [message, setMessage] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("Giao diện thôi — ngày 7 mới đăng nhập thật.");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h1 className="text-xl font-semibold">{text.title}</h1>

      {/* name="email": ngày 7, server sẽ đọc giá trị bằng formData.get("email")
          autoComplete: giúp trình duyệt / trình quản lý mật khẩu tự điền đúng ô */}
      <Field label="Email" name="email" type="email" autoComplete="email" placeholder="ban@email.com" />
      <Field
        label="Mật khẩu"
        name="password"
        type="password"
        // "new-password" → trình duyệt gợi ý tạo mật khẩu mạnh khi đăng ký
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        minLength={6}
      />
      {mode === "signup" && (
        <Field label="Nhập lại mật khẩu" name="confirmPassword" type="password" autoComplete="new-password" minLength={6} />
      )}

      {message && (
        <p role="status" className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700">
          {message}
        </p>
      )}

      <button type="submit" className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700">
        {text.submit}
      </button>

      <p className="text-center text-sm text-zinc-500">
        {text.switchText}{" "}
        <Link href={text.switchHref} className="font-medium text-blue-600 hover:underline">
          {text.switchLink}
        </Link>
      </p>
    </form>
  );
}

// Một ô nhập có nhãn. "...rest" gom các thuộc tính còn lại (type, autoComplete...) để truyền thẳng vào <input>.
function Field({ label, ...rest }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-600">{label}</span>
      <input
        required
        {...rest}
        className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 outline-none focus:border-blue-500"
      />
    </label>
  );
}
