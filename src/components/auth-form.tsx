"use client";
// Form dùng chung cho Đăng nhập và Đăng ký — 2 form gần giống nhau,
// chỉ khác: đăng ký có thêm ô "Nhập lại mật khẩu", chữ trên nút, và Server Action được gọi.
//
// Luồng chạy khi bấm nút:
//   trình duyệt gom dữ liệu form → gửi lên server → chạy login()/signup() trong (auth)/actions.ts
//   → server trả về { error } hoặc chuyển hướng về trang chủ.
import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type AuthState } from "@/app/(auth)/actions";

type Mode = "login" | "signup";

const TEXT = {
  login: {
    title: "Đăng nhập",
    submit: "Đăng nhập",
    pending: "Đang đăng nhập…",
    switchText: "Chưa có tài khoản?",
    switchLink: "Đăng ký",
    switchHref: "/signup",
  },
  signup: {
    title: "Tạo tài khoản",
    submit: "Đăng ký",
    pending: "Đang tạo tài khoản…",
    switchText: "Đã có tài khoản?",
    switchLink: "Đăng nhập",
    switchHref: "/login",
  },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
  const text = TEXT[mode];

  // useActionState (React 19) nối form với Server Action:
  // - state:      kết quả action trả về lần gần nhất ({ error, success, email })
  // - formAction: truyền vào <form action={...}>
  // - pending:    true trong lúc chờ server trả lời → dùng để khoá nút, tránh bấm 2 lần
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    mode === "login" ? login : signup,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <h1 className="text-xl font-semibold">{text.title}</h1>

      {/* name="email": server đọc giá trị bằng formData.get("email")
          autoComplete: giúp trình duyệt / trình quản lý mật khẩu tự điền đúng ô
          defaultValue: sau khi gửi, React xoá trắng form → điền lại email cho người dùng đỡ phải gõ */}
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="ban@email.com"
        defaultValue={state.email}
      />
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

      {state.error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.success}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? text.pending : text.submit}
      </button>

      <p className="text-center text-sm text-zinc-500">
        {text.switchText}{" "}
        <Link href={text.switchHref} className="font-medium text-brand-600 hover:underline">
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
        className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 outline-none focus:border-brand-500"
      />
    </label>
  );
}
