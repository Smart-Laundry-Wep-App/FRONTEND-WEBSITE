"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import { authApi, clearAuthSession } from "@/lib/api";
import { loginSchema, type LoginFormValues } from "@/lib/schemas";

interface LoginFormProps {
  outletHint?: string;
}

export default function LoginForm({ outletHint }: LoginFormProps) {
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setError(null);
    setSuccess(null);

    try {
      const res = await authApi.login({
        identifier: values.email,
        email: values.email,
        password: values.password,
      });

      const role = String(res.data?.user?.role || "").toLowerCase();
      const isAdmin =
        role.includes("admin") || role.includes("kasir") || role.includes("operator");
      if (!isAdmin) {
        clearAuthSession();
        setError("Akun ini bukan akun Super Admin / Admin. Gunakan aplikasi mobile untuk pelanggan.");
        return;
      }

      setSuccess("Login Super Admin berhasil! Mengalihkan ke dashboard...");
      router.replace("/dashboard");
    } catch (err: any) {
      setError(err?.message || "Gagal masuk. Periksa kembali email dan password Super Admin Anda.");
    }
  };

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Image
          src="/logo.png"
          alt="Logo SCA Smart Laundry"
          width={52}
          height={52}
          className="auth-logo"
          priority
        />

        <span className="admin-pill">● &nbsp;Super Admin</span>

        <h1>SCA Smart Laundry</h1>

        <p className="auth-tag">CUCI BERSIH, CEPAT &amp; TEPAT WAKTU</p>

        <p className="auth-welcome">
          Selamat Datang Kembali! Silahkan
          <br />
          Masukan Email Super Admin Anda
        </p>

        {error && (
          <div
            role="alert"
            style={{
              backgroundColor: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#991b1b",
              padding: "10px 14px",
              borderRadius: "8px",
              fontSize: "13px",
              marginBottom: "14px",
              textAlign: "left",
              lineHeight: 1.4,
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            style={{
              backgroundColor: "#f0fdf4",
              border: "1px solid #bbf7d0",
              color: "#166534",
              padding: "10px 14px",
              borderRadius: "8px",
              fontSize: "13px",
              marginBottom: "14px",
              textAlign: "center",
              fontWeight: 600,
            }}
          >
            ✓ {success}
          </div>
        )}

        <label htmlFor="login-email">EMAIL SUPER ADMIN</label>
        <div className="auth-field">
          <Mail size={20} />
          <input
            id="login-email"
            type="email"
            placeholder="admin@scalaundry.id"
            disabled={isSubmitting}
            autoComplete="email"
            {...register("email")}
          />
        </div>
        {errors.email?.message && (
          <p style={{ color: "#b91c1c", fontSize: "12px", textAlign: "left", marginTop: "4px", marginBottom: "8px" }}>
            {errors.email.message}
          </p>
        )}

        <label htmlFor="login-password">PASSWORD</label>
        <div className="auth-field">
          <Lock size={20} />
          <input
            id="login-password"
            type={show ? "text" : "password"}
            placeholder="Masukan Password"
            disabled={isSubmitting}
            autoComplete="current-password"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
          >
            {show ? <Eye size={20} /> : <EyeOff size={20} />}
          </button>
        </div>
        {errors.password?.message && (
          <p style={{ color: "#b91c1c", fontSize: "12px", textAlign: "left", marginTop: "4px", marginBottom: "8px" }}>
            {errors.password.message}
          </p>
        )}

        <button
          type="submit"
          className="auth-submit"
          disabled={isSubmitting}
          style={{
            marginTop: "18px",
            opacity: isSubmitting ? 0.75 : 1,
            cursor: isSubmitting ? "wait" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          {isSubmitting ? (
            <>
              <Loader2 size={18} className="spin-infinite" />
              <span>MEMPROSES...</span>
            </>
          ) : (
            <span>MASUK</span>
          )}
        </button>

        <div
          style={{
            marginTop: "12px",
            fontSize: "11px",
            color: "#64748b",
            background: "#f1f5f9",
            padding: "8px 10px",
            borderRadius: "6px",
          }}
        >
          Masuk menggunakan akun Super Admin yang terdaftar di database sistem.
          {outletHint ? <div style={{ marginTop: "4px", color: "#475569" }}>{outletHint}</div> : null}
        </div>
      </form>
    </main>
  );
}
