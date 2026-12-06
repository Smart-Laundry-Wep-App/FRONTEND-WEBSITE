"use client";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      style={{
        margin: "24px",
        padding: "24px",
        borderRadius: "14px",
        background: "#fef2f2",
        border: "1px solid #fecaca",
        color: "#991b1b",
      }}
      role="alert"
    >
      <h3 style={{ marginBottom: "6px", fontSize: "16px" }}>Gagal Memuat Halaman Admin</h3>
      <p style={{ fontSize: "13px", marginBottom: "14px" }}>
        {error.message || "Terjadi kesalahan saat merender modul dashboard."}
      </p>
      <button
        type="button"
        onClick={reset}
        style={{
          background: "#1b22a7",
          color: "#fff",
          border: "none",
          borderRadius: "8px",
          padding: "8px 14px",
          fontSize: "13px",
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        Coba Lagi
      </button>
    </div>
  );
}
