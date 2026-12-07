"use client";

import { useState, useMemo, useEffect } from "react";
import Header from "@/components/Header";
import { StatCard, Pills, EmptyTable, Pagination } from "@/components/UI";
import { QrCode, Hourglass, Clock3, SquareCheckBig, Truck } from "lucide-react";
import api from "@/lib/api";

const PILL_OPTIONS = ["Semua", "Pending", "Diterima", "Dicuci", "Disetrika", "Siap Diambil", "Diantar", "Selesai"];

function getOrderIcon(status: string, index: number) {
  if (status === "Dicuci" || status === "Sedang Cuci") return <Hourglass size={20} />;
  if (status === "Disetrika" || status === "Pengeringan") return <Clock3 size={20} />;
  if (status === "Siap Diambil" || status === "Selesai") return <SquareCheckBig size={20} />;
  if (status === "Diantar" || status === "Pengantaran" || status === "Antaran") return <Truck size={20} />;
  return index % 2 === 0 ? <QrCode size={20} /> : <Clock3 size={20} />;
}

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function matchesDashboardFilter(order: any, filter: string): boolean {
  const st = String(order?.status || "").trim().toLowerCase();
  const f = filter.trim().toLowerCase();
  if (f === "semua") return true;
  if (f === "pending") {
    return st === "pending" || st === "antrean" || st === "menunggu" || st === "konfirmasi";
  }
  if (f === "dicuci") return st === "dicuci" || st === "sedang cuci";
  if (f === "disetrika") return st === "disetrika" || st === "pengeringan";
  if (f === "diantar") return st === "diantar" || st === "pengantaran" || st === "antaran";
  return st === f;
}

export default function Dashboard() {
  const [selectedFilter, setSelectedFilter] = useState("Semua");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const perPage = 5;

  useEffect(() => {
    let mounted = true;
    async function loadDashboard() {
      try {
        const [statsRes, ordersRes] = await Promise.all([
          api.get("/dashboard/stats"),
          api.get("/orders", { params: { limit: 100 } }),
        ]);
        if (mounted && statsRes?.data) setStats(statsRes.data);
        if (mounted && Array.isArray(ordersRes?.data?.orders)) {
          setOrders(ordersRes.data.orders);
        }
      } catch (err) {
        console.warn("Gagal memuat dashboard:", err);
      }
    }
    loadDashboard();
    const intervalId = window.setInterval(loadDashboard, 10000);
    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => matchesDashboardFilter(order, selectedFilter));
  }, [orders, selectedFilter]);

  const pillItems = useMemo(() => {
    return PILL_OPTIONS.map((filter) => {
      const count = orders.filter((order) => matchesDashboardFilter(order, filter)).length;
      return `${filter} (${count})`;
    });
  }, [orders]);

  const currentOrders = filteredOrders.slice((page - 1) * perPage, page * perPage);

  return (
    <>
      <Header title="Dashboard" subtitle="Ringkasan & Aktivitas Operasional Laundry" />
      <section className="content dashboard-content">
        <div className="stat-grid dashboard-stats">
          <StatCard
            label="TOTAL PESANAN"
            value={<><b>{stats?.totalOrders?.value ?? orders.length}</b> {stats?.totalOrders?.unit ?? "Pesanan"}</>}
            note={stats?.totalOrders?.note ?? "Data real-time backend"}
            icon="receipt"
          />
          <StatCard
            label="PESANAN DIPROSES"
            value={<><b>{stats?.inProcess?.value ?? 0}</b> {stats?.inProcess?.unit ?? "Pesanan"}</>}
            note={
              <>
                <span>{stats?.inProcess?.breakdown?.[0] ?? "● 0 Cuci"}</span>
                <br />
                <span>{stats?.inProcess?.breakdown?.[1] ?? "● 0 Setrika"}</span>
              </>
            }
            badge={stats?.inProcess?.badge ?? "Aktif"}
            icon="wash"
          />
          <StatCard
            label="SELESAI"
            value={<><b>{stats?.completed?.value ?? 0}</b> {stats?.completed?.unit ?? "Paket"}</>}
            note={
              <>
                <span>{stats?.completed?.breakdown?.[0] ?? "● 0 Selesai"}</span>
                <br />
                <span>{stats?.completed?.breakdown?.[1] ?? "● 0 Siap/Antar"}</span>
              </>
            }
            badge={stats?.completed?.badge ?? "On-Time"}
            icon="receipt"
          />
          <StatCard
            label="PENDING/ANTREAN"
            value={<><b>{stats?.pending?.value ?? 0}</b> {stats?.pending?.unit ?? "Antrean"}</>}
            note={
              <>
                <span>{stats?.pending?.breakdown?.[0] ?? "● 0 Konfirmasi"}</span>
                <br />
                <span>{stats?.pending?.breakdown?.[1] ?? "● 0 Timbang"}</span>
              </>
            }
            badge={stats?.pending?.badge ?? "Prioritas"}
            icon="clock"
          />
        </div>

        <div className="section-heading">
          <h2>Pesanan Terbaru</h2>
          <p>Daftar transaksi laundry terkini yang tercatat pada sistem</p>
        </div>

        <Pills
          items={pillItems}
          active={PILL_OPTIONS.indexOf(selectedFilter)}
          onChange={(index) => {
            setSelectedFilter(PILL_OPTIONS[index]);
            setPage(1);
          }}
        />

        <div className="dashboard-table">
          <EmptyTable headers={["PRE-ORDER", "PELANGGAN", "LAYANAN", "STATUS", "TANGGAL"]} rows={0}>
            {currentOrders.length > 0 ? (
              currentOrders.map((order, i) => (
                <tr key={order.id}>
                  <td>
                    <span className="order-id-badge">
                      {getOrderIcon(order.status, i)}
                      <strong>{order.id}</strong>
                    </span>
                  </td>
                  <td>
                    <strong>{order.customer}</strong>
                    <small>{order.phone}</small>
                  </td>
                  <td>
                    <strong>{order.service}</strong>
                    <small>
                      {order.weight} kg · {formatRupiah(order.totalAmount)}
                    </small>
                  </td>
                  <td>
                    <span className={`status ${order.status.toLowerCase().replaceAll(" ", "-")}`}>
                      {order.status}
                    </span>
                  </td>
                  <td>
                    <strong>
                      {new Date(order.createdAt).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </strong>
                    <small>
                      {new Date(order.createdAt).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      WIB
                    </small>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
                  Tidak ada pesanan dengan status "{selectedFilter}".
                </td>
              </tr>
            )}
          </EmptyTable>
        </div>

        <Pagination
          total={filteredOrders.length}
          perPage={perPage}
          page={page}
          onPageChange={setPage}
        />
      </section>
    </>
  );
}
