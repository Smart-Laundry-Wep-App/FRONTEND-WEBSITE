export default function RootLoading() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f4f6fb",
        color: "#1b22a7",
        fontSize: "15px",
        fontWeight: 600,
      }}
      role="status"
      aria-live="polite"
    >
      Memuat SCA Smart Laundry...
    </div>
  );
}
