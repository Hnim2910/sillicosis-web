"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/common/Input";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/common/Button";
import { Alert } from "@/components/common/Feedback";
import { authService } from "@/services/authService";
import { errorMessage } from "@/utils/format";
import { setFlashToast } from "@/utils/flashToast";
import { validEmail, validPassword, validVnMobile } from "@/utils/validation";

export function RegisterForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const valid =
    form.name.trim().length >= 2 &&
    validEmail(form.email.trim()) &&
    validVnMobile(form.phone) &&
    validPassword(form.password) &&
    form.password === form.confirm;
  const change = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: event.target.value });
  return (
    <div className="auth-form">
      <p className="eyebrow">BẮT ĐẦU HÀNH TRÌNH</p>
      <h2>Tạo tài khoản</h2>
      <p className="auth-description">
        Tạo tài khoản bệnh nhân để lưu và theo dõi kết quả chẩn đoán.
      </p>
      <form
        className="stack auth-compact"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError("");
          try {
            // No automatic sign-in: the new patient signs in on the login page, which shows this notice.
            await authService.register(form);
            setFlashToast({
              tone: "success",
              message: "Tạo tài khoản thành công. Vui lòng đăng nhập để tiếp tục.",
            });
            router.replace("/login");
          } catch (reason) {
            setError(errorMessage(reason));
            setBusy(false);
          }
        }}
      >
        {error && <Alert>{error}</Alert>}
        <Input
          label="Họ và tên"
          placeholder="VD: Nguyễn Văn A"
          value={form.name}
          onChange={change("name")}
          required
          maxLength={150}
          autoComplete="name"
        />
        <Input
          label="Email"
          type="email"
          placeholder="VD: ten@example.com"
          value={form.email}
          onChange={change("email")}
          required
          autoComplete="email"
          error={form.email && !validEmail(form.email.trim()) ? "Email không hợp lệ." : undefined}
        />
        <Input
          label="Số điện thoại (không bắt buộc)"
          type="tel"
          inputMode="numeric"
          maxLength={10}
          placeholder="VD: 0912345678"
          value={form.phone}
          onChange={(event) =>
            setForm({ ...form, phone: event.target.value.replace(/\D/g, "").slice(0, 10) })
          }
          autoComplete="tel"
          error={
            !validVnMobile(form.phone) ? "Số di động Việt Nam không hợp lệ (10 chữ số)." : undefined
          }
        />
        <PasswordInput
          label="Mật khẩu"
          value={form.password}
          onChange={change("password")}
          maxLength={72}
          required
          autoComplete="new-password"
          error={
            form.password && !validPassword(form.password)
              ? "Cần 8–72 ký tự gồm chữ hoa, chữ thường, số và ký tự đặc biệt."
              : undefined
          }
        />
        <PasswordInput
          label="Xác nhận mật khẩu"
          value={form.confirm}
          onChange={change("confirm")}
          required
          autoComplete="new-password"
          error={
            form.confirm && form.confirm !== form.password
              ? "Mật khẩu xác nhận chưa khớp."
              : undefined
          }
        />
        <Button type="submit" disabled={!valid} busy={busy}>
          Tạo tài khoản bệnh nhân
        </Button>
      </form>
      <p className="auth-switch">
        Đã có tài khoản? <Link href="/login">Đăng nhập</Link>
      </p>
    </div>
  );
}
