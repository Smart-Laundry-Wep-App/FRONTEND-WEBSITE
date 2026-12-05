"use client";

import { useState, useEffect } from "react";
import Header from "@/components/Header";
import {
  StatCard,
  SearchBox,
  SecondaryButton,
  Pills,
  EmptyTable,
  Pagination,
} from "@/components/UI";
import { FileDown, ReceiptText } from "lucide-react";
import api from "@/lib/api";

const SERVICE_PILLS = [
  "Semua Layanan",
  "Kiloan",
  "Satuan",
  "Express",
  "Khusus",
];

interface ServiceRow {
  id: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  estimatedHours: number;
  isActive: boolean;
}

export default function LayananHarga() {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [selectedPill, setSelectedPill] = useState("Semua Layanan");
  const [page, setPage] = useState(1);
  const perPage = 5;

  useEffect(() => {
    let mounted = true;
    async function loadServices() {
      try {
        const [listRes, statsRes] = await Promise.all([
          api.get("/services"),
          api.get("/services/stats"),
        ]);
        if (mounted && Array.isArray(listRes?.data)) setServices(listRes.data);
        if (mounted && statsRes?.data) setStats(statsRes.data);
      } catch (err) {
        console.warn("Gagal memuat layanan:", err);
      }
    }
    loadServices();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredServices = services.filter((service) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      service.name.toLowerCase().includes(q) ||
      service.category.toLowerCase().includes(q) ||
      String(service.price).includes(q);

    if (!matchesSearch) return false;
    if (selectedPill === "Semua Layanan") return true;
    return service.category.toLowerCase() === selectedPill.toLowerCase();
  });

  const visibleServices = filteredServices.slice((page - 1) * perPage, page * perPage);

  return (
    <>
      <Header
        title="Layanan dan Harga"
        subtitle="Kelola data katalog, layanan cuci, kategori laundry, serta harga laundry"
      />

      <section className="content">
        {/* STATISTIK LAYANAN */}
        <div className="service-stat-grid">
          <StatCard
            label={<>TOTAL LAYANAN<br />AKTIF</>}
            value={`${services.filter((s) => s.isActive).length} Layanan`}
            note="Sinkron dengan Mobile App"
            icon="hand"
          />
          <StatCard
            label={<>KATEGORI<br />LAYANAN</>}
            value={stats?.categoriesCount?.value ?? "4 Kategori"}
            note={stats?.categoriesCount?.note ?? "Kiloan, Satuan, Express, Khusus"}
            icon="wash"
          />
          <StatCard
            label={<>RATA-RATA TARIF<br />KILOAN</>}
            value={stats?.avgKiloanPrice?.value ?? "Rp 9.500/kg"}
            note={stats?.avgKiloanPrice?.note ?? "Standar Harga SCA Smart Laundry"}
            icon="dollar"
          />
          <StatCard
            label={<>LAYANAN<br />TERLARIS</>}
            value={stats?.bestSellerService?.value ?? "Cuci Kering Setrika"}
            note={stats?.bestSellerService?.note ?? "68% Total Order Masuk"}
            icon="shirt"
          />
        </div>

        {/* TOOLBAR */}
        <div className="toolbar service-toolbar">
          <SearchBox
            placeholder="Cari layanan laundry..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <SecondaryButton icon={FileDown}>EXPORT CSV</SecondaryButton>
          <SecondaryButton icon={ReceiptText}>TAMBAH LAYANAN</SecondaryButton>
        </div>

        {/* FILTER */}
        <Pills
          items={SERVICE_PILLS}
          active={SERVICE_PILLS.indexOf(selectedPill)}
          onChange={(index) => {
            setSelectedPill(SERVICE_PILLS[index]);
            setPage(1);
          }}
        />

        {/* TABLE */}
        <EmptyTable
          headers={[
            "NAMA LAYANAN",
            "KATEGORI LAUNDRY",
            "ESTIMASI WAKTU",
            "TARIF/HARGA",
            "STATUS",
          ]}
          rows={0}
        >
          {visibleServices.length > 0 ? (
            visibleServices.map((service) => (
              <tr key={service.id}>
                <td style={{ textAlign: "left", paddingLeft: "20px" }}>
                  <strong>{service.name}</strong>
                  <small>ID: {service.id}</small>
                </td>
                <td>
                  <span
                    className="promo-code-tag"
                    style={{
                      background: "#f0fdf4",
                      color: "#166534",
                      borderColor: "#86efac",
                      fontFamily: "inherit",
                      fontWeight: 600,
                    }}
                  >
                    {service.category}
                  </span>
                </td>
                <td>
                  <strong>{service.estimatedHours} Jam</strong>
                </td>
                <td>
                  <strong style={{ color: "#1d4ed8", fontSize: "14px" }}>
                    Rp {Number(service.price || 0).toLocaleString("id-ID")}/{service.unit}
                  </strong>
                </td>
                <td>
                  <span className={`status ${service.isActive ? "aktif" : "non-aktif"}`}>
                    {service.isActive ? "Aktif" : "Non Aktif"}
                  </span>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={5} style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
                Tidak ada layanan yang sesuai pencarian.
              </td>
            </tr>
          )}
        </EmptyTable>

        <Pagination
          total={filteredServices.length}
          perPage={perPage}
          page={page}
          onPageChange={setPage}
        />
      </section>
    </>
  );
}