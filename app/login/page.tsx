"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import { authApi, clearAuthSession } from "@/lib/api";

export default function Login() {
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("admin@scalaundry.id");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Email Super Admin dan Password wajib diisi");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.login({
        identifier: cleanEmail,
        email: cleanEmail,
        password,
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
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        {/* LOGO SCA SMART LAUNDRY */}
        <Image
          src="/logo.png"
          alt="Logo SCA Smart Laundry"
          width={52}
          height={52}
          className="auth-logo"
          priority
        />

        {/* SUPER ADMIN */}
        <span className="admin-pill">
          ● &nbsp;Super Admin
        </span>

        {/* TITLE */}
        <h1>SCA Smart Laundry</h1>

        <p className="auth-tag">
          CUCI BERSIH, CEPAT &amp; TEPAT WAKTU
        </p>

        {/* WELCOME */}
        <p className="auth-welcome">
          Selamat Datang Kembali! Silahkan
          <br />
          Masukan Email Super Admin Anda
        </p>

        {/* ERROR / SUCCESS ALERTS */}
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

        {/* EMAIL SUPER ADMIN */}
        <label htmlFor="login-email">EMAIL SUPER ADMIN</label>

        <div className="auth-field">
          <Mail size={20} />

          <input
            id="login-email"
            type="email"
            placeholder="admin@scalaundry.id"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            required
            autoComplete="email"
          />
        </div>

        {/* PASSWORD */}
        <label htmlFor="login-password">PASSWORD</label>

        <div className="auth-field">
          <Lock size={20} />

          <input
            id="login-password"
            type={show ? "text" : "password"}
            placeholder="Masukan Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            required
            autoComplete="current-password"
          />

          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={
              show
                ? "Sembunyikan password"
                : "Tampilkan password"
            }
          >
            {show ? <Eye size={20} /> : <EyeOff size={20} />}
          </button>
        </div>

        {/* LOGIN SUBMIT */}
        <button
          type="submit"
          className="auth-submit"
          disabled={loading}
          style={{
            marginTop: "18px",
            opacity: loading ? 0.75 : 1,
            cursor: loading ? "wait" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          {loading ? (
            <>
              <Loader2 size={18} className="spin-infinite" />
              <span>MEMPROSES...</span>
            </>
          ) : (
            <span>MASUK</span>
          )}
        </button>

        {/* SUPER ADMIN INFO */}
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
          Akun Super Admin: <strong>admin@scalaundry.id</strong> / <strong>admin123</strong>
        </div>
      </form>
    </main>
  );
}
