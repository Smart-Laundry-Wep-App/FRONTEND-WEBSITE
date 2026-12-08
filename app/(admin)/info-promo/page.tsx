"use client";

import { useState, useEffect, type FormEvent } from "react";
import Header from "@/components/Header";
import {
  StatCard,
  SearchBox,
  SecondaryButton,
  Pills,
  EmptyTable,
  Pagination,
} from "@/components/UI";
import { FileDown, Plus, Pencil, Trash2, X, Percent, ChevronDown } from "lucide-react";
import api from "@/lib/api";

const PROMO_PILLS = ["Semua", "Aktif", "Non Aktif"];

interface PromoRow {
  id: string;
  code: string;
  title: string;
  discountType: string;
  discountValue: number;
  minTransaction?: number;
  maxDiscount?: number;
  validUntil: string;
  claimCount?: number;
  description?: string;
  isActive: boolean;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number | boolean)[][]) {
  const escape = (val: string | number | boolean) =>
    `"${String(val ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function InfoPromo() {
  const [promos, setPromos] = useState<PromoRow[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [selectedPill, setSelectedPill] = useState("Semua");
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState("");
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingPromo, setEditingPromo] = useState<PromoRow | null>(null);
  const [formCode, setFormCode] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formType, setFormType] = useState("percentage");
  const [formValue, setFormValue] = useState("10");
  const [formMinTx, setFormMinTx] = useState("0");
  const [formMaxDiscount, setFormMaxDiscount] = useState("0");
  const [formValidUntil, setFormValidUntil] = useState("2026-12-31");
  const [formDescription, setFormDescription] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const perPage = 5;

  async function loadPromos() {
    try {
      const [listRes, statsRes] = await Promise.all([
        api.get("/promos"),
        api.get("/promos/stats"),
      ]);
      if (Array.isArray(listRes?.data)) setPromos(listRes.data);
      if (statsRes?.data) setStats(statsRes.data);
    } catch (err: any) {
      setActionError(err?.message || "Gagal memuat promo.");
    }
  }

  useEffect(() => {
    loadPromos();
  }, []);

  function openCreateModal() {
    setEditingPromo(null);
    setFormCode("");
    setFormTitle("");
    setFormType("percentage");
    setFormValue("10");
    setFormMinTx("0");
    setFormMaxDiscount("0");
    setFormValidUntil("2026-12-31");
    setFormDescription("");
    setFormIsActive(true);
    setFormError("");
    setModalMode("create");
  }

  function openEditModal(promo: PromoRow) {
    setEditingPromo(promo);
    setFormCode(promo.code);
    setFormTitle(promo.title);
    setFormType(promo.discountType || "percentage");
    setFormValue(String(promo.discountValue ?? 10));
    setFormMinTx(String(promo.minTransaction ?? 0));
    setFormMaxDiscount(String(promo.maxDiscount ?? 0));
    setFormValidUntil(promo.validUntil || "2026-12-31");
    setFormDescription(promo.description || "");
    setFormIsActive(Boolean(promo.isActive));
    setFormError("");
    setModalMode("edit");
  }

  async function handleSavePromo(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    const discountValue = Number(formValue);
    const minTransaction = Number(formMinTx);
    const maxDiscount = Number(formMaxDiscount);

    if (!formCode.trim() || !formTitle.trim()) {
      setFormError("Kode promo dan nama promo wajib diisi.");
      return;
    }
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      setFormError("Nilai diskon harus lebih besar dari 0.");
      return;
    }
    if (formType === "percentage" && discountValue > 100) {
      setFormError("Diskon persentase maksimal 100%.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        code: formCode.trim().toUpperCase(),
        title: formTitle.trim(),
        discountType: formType,
        discountValue,
        minTransaction: Number.isFinite(minTransaction) ? Math.max(0, minTransaction) : 0,
        maxDiscount: Number.isFinite(maxDiscount) ? Math.max(0, maxDiscount) : 0,
        validUntil: formValidUntil.trim() || "2026-12-31",
        description: formDescription.trim(),
        isActive: formIsActive,
      };
      if (modalMode === "edit" && editingPromo) {
        await api.put(`/promos/${encodeURIComponent(editingPromo.id)}`, payload);
      } else {
        await api.post("/promos", payload);
      }
      setModalMode(null);
      await loadPromos();
    } catch (err: any) {
      setFormError(err?.message || "Gagal menyimpan promo.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(promo: PromoRow) {
    setActionError("");
    try {
      await api.put(`/promos/${encodeURIComponent(promo.id)}`, {
        isActive: !promo.isActive,
      });
      await loadPromos();
    } catch (err: any) {
      setActionError(err?.message || "Gagal memperbarui status promo.");
    }
  }

  async function handleDeletePromo(promo: PromoRow) {
    if (!window.confirm(`Hapus promo "${promo.title}" (${promo.code})?`)) return;
    setActionError("");
    try {
      await api.delete(`/promos/${encodeURIComponent(promo.id)}`);
      await loadPromos();
    } catch (err: any) {
      setActionError(err?.message || "Gagal menghapus promo.");
    }
  }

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

  function handleExportCsv() {
    downloadCsv(
      `laporan-promo-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ID", "Kode Promo", "Judul", "Tipe", "Nilai Diskon", "Min. Transaksi", "Berlaku s/d", "Klaim", "Status"],
      filteredPromos.map((p) => [
        p.id,
        p.code,
        p.title,
        p.discountType,
        p.discountValue,
        p.minTransaction ?? 0,
        p.validUntil,
        p.claimCount ?? 0,
        p.isActive ? "Aktif" : "Non Aktif",
      ])
    );
  }

  return (
    <>
      <Header
        title="Info Promo"
        subtitle="Kelola kupon diskon, voucher pelanggan, dan periode promosi laundry"
      />

      <section className="content">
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
            <SecondaryButton icon={FileDown} onClick={handleExportCsv}>
              EXPORT LAPORAN
            </SecondaryButton>
            <SecondaryButton icon={Plus} onClick={openCreateModal}>
              PROMO BARU
            </SecondaryButton>
          </div>
        </div>

        {actionError && (
          <p className="order-error" role="alert" style={{ marginBottom: "12px" }}>
            {actionError}
          </p>
        )}

        <Pills
          items={PROMO_PILLS}
          active={PROMO_PILLS.indexOf(selectedPill)}
          onChange={(index) => {
            setSelectedPill(PROMO_PILLS[index]);
            setPage(1);
          }}
        />

        <EmptyTable
          headers={["NAMA PROMO", "KODE PROMO", "DISKON", "PERIODE BERLAKU", "STATUS & AKSI"]}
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
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap", justifyContent: "center" }}>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(promo)}
                      className={`status ${promo.isActive ? "aktif" : "non-aktif"}`}
                      style={{ border: "none", cursor: "pointer" }}
                      title="Klik untuk aktif/non-aktifkan"
                    >
                      {promo.isActive ? "Aktif" : "Non Aktif"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(promo)}
                      title="Edit Promo"
                      aria-label={`Edit promo ${promo.code}`}
                      style={{ background: "none", border: "none", color: "#1b22a7", cursor: "pointer", padding: "6px" }}
                    >
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePromo(promo)}
                      title="Hapus Promo"
                      aria-label={`Hapus promo ${promo.code}`}
                      style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer", padding: "6px" }}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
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

      {modalMode && (
        <div className="om-overlay om-overlay--open" onClick={() => setModalMode(null)}>
          <div className="om-card om-card--open" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="om-header">
              <div className="om-header-icon"><Percent size={20} /></div>
              <div className="om-header-copy">
                <h2>{modalMode === "edit" ? "Edit Promo" : "Buat Promo Baru"}</h2>
                <p>Kupon diskon akan tersinkronisasi dengan aplikasi mobile</p>
              </div>
              <button type="button" className="om-close" onClick={() => setModalMode(null)} aria-label="Tutup modal">
                <X size={18} />
              </button>
            </div>
            <form className="om-form" onSubmit={handleSavePromo}>
              <div className="om-row">
                <div className="om-field">
                  <label htmlFor="prm-code">Kode Promo</label>
                  <div className="om-input-wrap">
                    <input id="prm-code" value={formCode} onChange={(e) => setFormCode(e.target.value)} required placeholder="HEMAT20" />
                  </div>
                </div>
                <div className="om-field">
                  <label htmlFor="prm-title">Nama Promo</label>
                  <div className="om-input-wrap">
                    <input id="prm-title" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} required placeholder="Diskon Akhir Pekan" />
                  </div>
                </div>
              </div>
              <div className="om-row">
                <div className="om-field">
                  <label htmlFor="prm-type">Tipe Diskon</label>
                  <div className="om-input-wrap om-select-wrap">
                    <select id="prm-type" value={formType} onChange={(e) => setFormType(e.target.value)}>
                      <option value="percentage">Persentase (%)</option>
                      <option value="fixed">Potongan Tetap (Rp)</option>
                    </select>
                    <span className="om-select-arrow"><ChevronDown size={16} /></span>
                  </div>
                </div>
                <div className="om-field">
                  <label htmlFor="prm-val">Nilai Diskon</label>
                  <div className="om-input-wrap">
                    <input id="prm-val" type="number" min="1" value={formValue} onChange={(e) => setFormValue(e.target.value)} required />
                  </div>
                </div>
              </div>
              <div className="om-row">
                <div className="om-field">
                  <label htmlFor="prm-min">Min. Transaksi (Rp)</label>
                  <div className="om-input-wrap">
                    <input id="prm-min" type="number" min="0" value={formMinTx} onChange={(e) => setFormMinTx(e.target.value)} />
                  </div>
                </div>
                <div className="om-field">
                  <label htmlFor="prm-max">Maks. Potongan (Rp)</label>
                  <div className="om-input-wrap">
                    <input id="prm-max" type="number" min="0" value={formMaxDiscount} onChange={(e) => setFormMaxDiscount(e.target.value)} />
                  </div>
                </div>
              </div>
              <div className="om-row">
                <div className="om-field">
                  <label htmlFor="prm-valid">Berlaku Sampai</label>
                  <div className="om-input-wrap">
                    <input id="prm-valid" type="date" value={formValidUntil} onChange={(e) => setFormValidUntil(e.target.value)} />
                  </div>
                </div>
                <div className="om-field">
                  <label htmlFor="prm-active">Status</label>
                  <div className="om-input-wrap om-select-wrap">
                    <select id="prm-active" value={formIsActive ? "true" : "false"} onChange={(e) => setFormIsActive(e.target.value === "true")}>
                      <option value="true">Aktif</option>
                      <option value="false">Non Aktif</option>
                    </select>
                    <span className="om-select-arrow"><ChevronDown size={16} /></span>
                  </div>
                </div>
              </div>
              <div className="om-field">
                <label htmlFor="prm-desc">Deskripsi / Syarat</label>
                <div className="om-input-wrap">
                  <input id="prm-desc" value={formDescription} onChange={(e) => setFormDescription(e.target.value)} placeholder="Syarat & ketentuan promo" />
                </div>
              </div>
              {formError && <div className="om-error" role="alert"><span>{formError}</span></div>}
              <div className="om-actions">
                <button type="button" className="om-btn-cancel" onClick={() => setModalMode(null)}>Batal</button>
                <button type="submit" className="om-btn-submit" disabled={saving}>
                  <Plus size={18} />
                  {saving ? "Menyimpan..." : "Simpan Promo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
