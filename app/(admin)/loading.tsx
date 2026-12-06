export default function AdminLoading() {
  return (
    <div
      style={{
        padding: "32px",
        color: "#475569",
        fontSize: "14px",
        fontWeight: 500,
      }}
      role="status"
      aria-live="polite"
    >
      Memuat modul administrator...
    </div>
  );
}
