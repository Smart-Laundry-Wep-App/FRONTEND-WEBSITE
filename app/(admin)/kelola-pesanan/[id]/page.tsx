import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Header from "@/components/Header";
import { getAuthorizedOrderById } from "@/lib/dal";
import { getBackendBaseUrl, normalizeAppRole } from "@/lib/auth-request";

export const dynamic = "force-dynamic";

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("sca_session")?.value;

  if (!sessionCookie) {
    redirect("/login");
  }

  let sessionUser: {
    userId: string;
    email: string;
    name?: string;
    role: string;
    normalizedRole: "ADMIN" | "USER";
  } | null = null;

  try {
    const meRes = await fetch(`${getBackendBaseUrl()}/api/auth/me`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Cookie: `sca_session=${sessionCookie}`,
      },
      cache: "no-store",
    });

    if (meRes.ok) {
      const meJson = await meRes.json();
      if (meJson?.data?.id) {
        const normalizedRole = normalizeAppRole(
          meJson.data.normalizedRole || meJson.data.role
        );
        sessionUser = {
          userId: String(meJson.data.id),
          email: String(meJson.data.email || ""),
          name: meJson.data.name,
          role: String(meJson.data.role || normalizedRole),
          normalizedRole,
        };
      }
    }
  } catch {
    sessionUser = null;
  }

  if (!sessionUser) {
    redirect("/login");
  }

  const bundle = await getAuthorizedOrderById(id, sessionUser, sessionCookie);

  if (!bundle) {
    return (
      <>
        <Header
          title={`Detail Pesanan ${id}`}
          subtitle="Informasi rinci pesanan, pelacakan driver, dan status pembayaran"
        />
        <section className="content" style={{ padding: "24px" }}>
          <div className="card" style={{ padding: "24px" }}>
            <h2 style={{ marginBottom: "8px" }}>Pesanan Tidak Ditemukan</h2>
            <p style={{ color: "#64748b", marginBottom: "16px" }}>
              Pesanan dengan kode <strong>{id}</strong> tidak ditemukan atau Anda tidak memiliki hak akses.
            </p>
            <Link href="/kelola-pesanan" style={{ color: "#1b22a7", fontWeight: 600 }}>
              &larr; Kembali ke Kelola Pesanan
            </Link>
          </div>
        </section>
      </>
    );
  }

  const { order, tracking, payment } = bundle;

  return (
    <>
      <Header
        title={`Detail Pesanan ${order.id}`}
        subtitle="Rincian pesanan dari Data Access Layer (SSR + Filter Hak Akses)"
      />
      <section className="content" style={{ padding: "24px" }}>
        <div style={{ marginBottom: "16px" }}>
          <Link href="/kelola-pesanan" style={{ color: "#1b22a7", fontWeight: 600, textDecoration: "none" }}>
            &larr; Kembali ke Kelola Pesanan
          </Link>
        </div>

        <div className="card" style={{ padding: "24px", marginBottom: "20px" }}>
          <h2 style={{ marginBottom: "16px", fontSize: "18px" }}>Informasi Pesanan</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
            <div>
              <small style={{ color: "#64748b" }}>ID Pesanan</small>
              <div style={{ fontWeight: 700 }}>{order.id}</div>
            </div>
            <div>
              <small style={{ color: "#64748b" }}>Pelanggan</small>
              <div style={{ fontWeight: 600 }}>{order.customer || order.customerName || "-"}</div>
            </div>
            <div>
              <small style={{ color: "#64748b" }}>Layanan</small>
              <div style={{ fontWeight: 600 }}>{order.service || order.serviceName || "-"}</div>
            </div>
            <div>
              <small style={{ color: "#64748b" }}>Berat / Jumlah</small>
              <div style={{ fontWeight: 600 }}>
                {Number(order.weight || 0)} {order.unit || "kg"}
              </div>
            </div>
            <div>
              <small style={{ color: "#64748b" }}>Total Tagihan</small>
              <div style={{ fontWeight: 700, color: "#1b22a7" }}>
                {formatRupiah(Number(order.totalAmount || 0))}
              </div>
            </div>
            <div>
              <small style={{ color: "#64748b" }}>Status Pengerjaan</small>
              <div style={{ fontWeight: 600 }}>{order.status || "-"}</div>
            </div>
            <div>
              <small style={{ color: "#64748b" }}>Status Pembayaran</small>
              <div style={{ fontWeight: 600 }}>{order.paymentStatus || payment?.status || "Belum Bayar"}</div>
            </div>
            <div>
              <small style={{ color: "#64748b" }}>Alamat Antar</small>
              <div style={{ fontWeight: 500 }}>{order.deliveryAddress || order.delivery_address || "-"}</div>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: "24px" }}>
          <h2 style={{ marginBottom: "12px", fontSize: "18px" }}>Status Pelacakan</h2>
          <p style={{ fontSize: "14px", color: "#334155" }}>
            Status terkini: <strong>{tracking?.status || order.status || "-"}</strong>
            {tracking?.estimated_delivery ? ` · Estimasi: ${tracking.estimated_delivery}` : ""}
          </p>
        </div>
      </section>
    </>
  );
}
