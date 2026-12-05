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
import { FileDown, Plus } from "lucide-react";
import api from "@/lib/api";

const PROMO_PILLS = ["Semua", "Aktif", "Non Aktif"];

interface PromoRow {
  id: string;
  code: string;
  title: string;
  discountType: string;
  discountValue: number;
  validUntil: string;
  isActive: boolean;
}

export default function InfoPromo() {
  const [promos, setPromos] = useState<PromoRow[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [selectedPill, setSelectedPill] = useState("Semua");
  const [page, setPage] = useState(1);
  const perPage = 5;

  useEffect(() => {
    let mounted = true;
    async function loadPromos() {
      try {
        const [listRes, statsRes] = await Promise.all([
          api.get("/promos"),
          api.get("/promos/stats"),
        ]);
        if (mounted && Array.isArray(listRes?.data)) setPromos(listRes.data);
        if (mounted && statsRes?.data) setStats(statsRes.data);
      } catch (err) {
        console.warn("Gagal memuat promo:", err);
      }
    }
    loadPromos();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredPromos = promos.filter((promo) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      promo.title.toLowerCase().includes(q) ||
      promo.code.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (selectedPill === "Semua") return true;
    if (selectedPill === "Aktif") return promo.isActive;
    return !promo.isActive;
  });

  const visiblePromos = filteredPromos.slice((page - 1) * perPage, page * perPage);

  return (
    <>
      <Header
        title="Info Promo"
        subtitle="Kelola kupon diskon, voucher pelanggan, dan periode promosi laundry"
      />

      <section className="content">
        {/* STATISTIK PROMO */}
        <div className="promo-stat-grid">
          <StatCard
            label={<>TOTAL PROMO<br />AKTIF</>}
            value={stats?.totalActivePromos?.value ?? `${promos.filter((p) => p.isActive).length} Promo`}
            note={stats?.totalActivePromos?.note ?? "Sinkron dengan Mobile"}
            icon="megaphone"
          />
          <StatCard
            label={<>TOTAL KLAIM<br />VOUCHER</>}
            value={stats?.totalClaims?.value ?? "0 x"}
            note={stats?.totalClaims?.note ?? "Total klaim"}
            icon="ticket"
          />
          <StatCard
            label={<>ESTIMASI HEMAT<br />PELANGGAN</>}
            value={stats?.estimatedCustomerSavings?.value ?? "Rp 0"}
            note={stats?.estimatedCustomerSavings?.note ?? "Total subsidi diskon"}
            icon="percent"
          />
          <StatCard
            label={<>PROMO<br />TERPOPULER</>}
            value={stats?.mostUsedCoupon?.value ?? "-"}
            note={stats?.mostUsedCoupon?.note ?? "-"}
            icon="percent"
          />
        </div>

        {/* TOOLBAR */}
        <div className="toolbar promo-toolbar">
          <SearchBox
            placeholder="Cari promo atau kode voucher..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <div className="button-group">
            <SecondaryButton icon={FileDown}>EXPORT LAPORAN</SecondaryButton>
            <SecondaryButton icon={Plus}>PROMO BARU</SecondaryButton>
          </div>
        </div>

        {/* FILTER */}
        <Pills
          items={PROMO_PILLS}
          active={PROMO_PILLS.indexOf(selectedPill)}
          onChange={(index) => {
            setSelectedPill(PROMO_PILLS[index]);
            setPage(1);
          }}
        />

        {/* TABLE */}
        <EmptyTable
          headers={["NAMA PROMO", "KODE PROMO", "DISKON", "PERIODE BERLAKU", "STATUS"]}
          rows={0}
        >
          {visiblePromos.length > 0 ? (
            visiblePromos.map((promo) => (
              <tr key={promo.id}>
                <td style={{ textAlign: "left", paddingLeft: "20px" }}>
                  <strong>{promo.title}</strong>
                  <small>ID: {promo.id}</small>
                </td>
                <td>
                  <span className="promo-code-tag">{promo.code}</span>
                </td>
                <td>
                  <strong>
                    {promo.discountType === "percentage"
                      ? `${promo.discountValue}%`
                      : `Rp ${Number(promo.discountValue || 0).toLocaleString("id-ID")}`}
                  </strong>
                </td>
                <td>
                  <strong style={{ fontSize: "12px" }}>s/d {promo.validUntil}</strong>
                </td>
                <td>
                  <span className={`status ${promo.isActive ? "aktif" : "non-aktif"}`}>
                    {promo.isActive ? "Aktif" : "Non Aktif"}
                  </span>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={5} style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
                Tidak ada data promo yang sesuai.
              </td>
            </tr>
          )}
        </EmptyTable>

        <Pagination
          total={filteredPromos.length}
          perPage={perPage}
          page={page}
          onPageChange={setPage}
        />
      </section>
    </>
  );
}