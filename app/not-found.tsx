import Link from "next/link";

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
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
          maxWidth: "420px",
          boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
        }}
      >
        <h1 style={{ fontSize: "36px", color: "#1b22a7", marginBottom: "8px" }}>404</h1>
        <h2 style={{ fontSize: "18px", marginBottom: "10px" }}>Halaman Tidak Ditemukan</h2>
        <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "20px" }}>
          Rute yang Anda buka tidak tersedia di Admin Dashboard SCA Smart Laundry.
        </p>
        <Link
          href="/dashboard"
          style={{
            display: "inline-block",
            background: "#1b22a7",
            color: "#fff",
            textDecoration: "none",
            borderRadius: "10px",
            padding: "10px 18px",
            fontWeight: 600,
            fontSize: "14px",
          }}
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </main>
  );
}
