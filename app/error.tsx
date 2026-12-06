"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled application error:", error);
  }, [error]);

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "#f4f6fb",
        textAlign: "center",
      }}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: "16px",
          padding: "32px",
          maxWidth: "440px",
          boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
        }}
      >
        <h2 style={{ color: "#991b1b", marginBottom: "8px", fontSize: "20px" }}>
          Terjadi Kesalahan Sistem
        </h2>
        <p style={{ color: "#475569", fontSize: "14px", marginBottom: "20px" }}>
          {error.message || "Halaman mengalami gangguan tak terduga."}
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            background: "#1b22a7",
            color: "#fff",
            border: "none",
            borderRadius: "10px",
            padding: "10px 18px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Muat Ulang Halaman
        </button>
      </div>
    </main>
  );
}
