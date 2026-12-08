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
import { FileDown, ReceiptText, Pencil, Trash2, X, Plus } from "lucide-react";
import api from "@/lib/api";

const SERVICE_PILLS = [
  "Semua Layanan",
  "Kiloan",
  "Satuan",
  "Express",
  "Khusus",
];

const CATEGORIES = ["Kiloan", "Satuan", "Express", "Khusus"];

interface ServiceRow {
  id: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  estimatedHours: number;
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

export default function LayananHarga() {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [selectedPill, setSelectedPill] = useState("Semua Layanan");
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState("");
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingService, setEditingService] = useState<ServiceRow | null>(null);
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("Kiloan");
  const [formPrice, setFormPrice] = useState("10000");
  const [formUnit, setFormUnit] = useState("kg");
  const [formHours, setFormHours] = useState("24");
  const [formDescription, setFormDescription] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const perPage = 5;

  async function loadServices() {
    try {
      const [listRes, statsRes] = await Promise.all([
        api.get("/services"),
        api.get("/services/stats"),
      ]);
      if (Array.isArray(listRes?.data)) setServices(listRes.data);
      if (statsRes?.data) setStats(statsRes.data);
    } catch (err: any) {
      setActionError(err?.message || "Gagal memuat data layanan.");
    }
  }

  useEffect(() => {
    loadServices();
  }, []);

  function openCreateModal() {
    setEditingService(null);
    setFormName("");
    setFormCategory("Kiloan");
    setFormPrice("10000");
    setFormUnit("kg");
    setFormHours("24");
    setFormDescription("");
    setFormIsActive(true);
    setFormError("");
    setModalMode("create");
  }

  function openEditModal(service: ServiceRow) {
    setEditingService(service);
    setFormName(service.name);
    setFormCategory(service.category || "Kiloan");
    setFormPrice(String(service.price ?? 0));
    setFormUnit(service.unit || "kg");
    setFormHours(String(service.estimatedHours ?? 24));
    setFormDescription(service.description || "");
    setFormIsActive(Boolean(service.isActive));
    setFormError("");
    setModalMode("edit");
  }

  async function handleSaveService(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    const parsedPrice = Number(formPrice);
    const parsedHours = Number(formHours);
    if (!formName.trim()) {
      setFormError("Nama layanan wajib diisi.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError("Tarif harga harus berupa angka >= 0.");
      return;
    }
    if (!Number.isFinite(parsedHours) || parsedHours < 1) {
      setFormError("Estimasi waktu minimal 1 jam.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formName.trim(),
        category: formCategory,
        price: parsedPrice,
        unit: formUnit.trim() || "kg",
        estimatedHours: parsedHours,
        description: formDescription.trim(),
        isActive: formIsActive,
      };
      if (modalMode === "edit" && editingService) {
        await api.put(`/services/${encodeURIComponent(editingService.id)}`, payload);
      } else {
        await api.post("/services", payload);
      }
      setModalMode(null);
      await loadServices();
    } catch (err: any) {
      setFormError(err?.message || "Gagal menyimpan layanan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(service: ServiceRow) {
    setActionError("");
    try {
      await api.put(`/services/${encodeURIComponent(service.id)}`, {
        isActive: !service.isActive,
      });
      await loadServices();
    } catch (err: any) {
      setActionError(err?.message || "Gagal mengubah status layanan.");
    }
  }

  async function handleDeleteService(service: ServiceRow) {
    if (!window.confirm(`Hapus layanan "${service.name}" (${service.id})?`)) return;
    setActionError("");
    try {
      await api.delete(`/services/${encodeURIComponent(service.id)}`);
      await loadServices();
    } catch (err: any) {
      setActionError(err?.message || "Gagal menghapus layanan.");
    }
  }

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

  function handleExportCsv() {
    downloadCsv(
      `layanan-harga-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ID", "Nama Layanan", "Kategori", "Estimasi (Jam)", "Harga", "Satuan", "Status"],
      filteredServices.map((s) => [
        s.id,
        s.name,
        s.category,
        s.estimatedHours,
        s.price,
        s.unit,
        s.isActive ? "Aktif" : "Non Aktif",
      ])
    );
  }

  return (
    <>
      <Header
        title="Layanan dan Harga"
        subtitle="Kelola data katalog, layanan cuci, kategori laundry, serta harga laundry"
      />

      <section className="content">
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
            value={stats?.avgKiloanPrice?.value ?? "Rp 0/kg"}
            note={stats?.avgKiloanPrice?.note ?? "Standar Harga SCA Smart Laundry"}
            icon="dollar"
          />
          <StatCard
            label={<>LAYANAN<br />TERLARIS</>}
            value={stats?.bestSellerService?.value ?? "-"}
            note={stats?.bestSellerService?.note ?? "-"}
            icon="shirt"
          />
        </div>

        <div className="toolbar service-toolbar">
          <SearchBox
            placeholder="Cari layanan laundry..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <SecondaryButton icon={FileDown} onClick={handleExportCsv}>
            EXPORT CSV
          </SecondaryButton>
          <SecondaryButton icon={ReceiptText} onClick={openCreateModal}>
            TAMBAH LAYANAN
          </SecondaryButton>
        </div>

        {actionError && (
          <p className="order-error" role="alert" style={{ marginBottom: "12px" }}>
            {actionError}
          </p>
        )}

        <Pills
          items={SERVICE_PILLS}
          active={SERVICE_PILLS.indexOf(selectedPill)}
          onChange={(index) => {
            setSelectedPill(SERVICE_PILLS[index]);
            setPage(1);
          }}
        />

        <EmptyTable
          headers={[
            "NAMA LAYANAN",
            "KATEGORI LAUNDRY",
            "ESTIMASI WAKTU",
            "TARIF/HARGA",
            "STATUS & AKSI",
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
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap", justifyContent: "center" }}>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(service)}
                      className={`status ${service.isActive ? "aktif" : "non-aktif"}`}
                      style={{ border: "none", cursor: "pointer" }}
                      title="Klik untuk ubah status aktif"
                    >
                      {service.isActive ? "Aktif" : "Non Aktif"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(service)}
                      title="Edit Layanan"
                      aria-label={`Edit layanan ${service.name}`}
                      style={{ background: "none", border: "none", color: "#1b22a7", cursor: "pointer", padding: "6px" }}
                    >
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteService(service)}
                      title="Hapus Layanan"
                      aria-label={`Hapus layanan ${service.name}`}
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

      {modalMode && (
        <div className="om-overlay om-overlay--open" onClick={() => setModalMode(null)}>
          <div className="om-card om-card--open" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="om-header">
              <div className="om-header-icon"><ReceiptText size={20} /></div>
              <div className="om-header-copy">
                <h2>{modalMode === "edit" ? "Edit Layanan" : "Tambah Layanan Baru"}</h2>
                <p>Sinkron langsung ke database &amp; aplikasi pelanggan</p>
              </div>
              <button type="button" className="om-close" onClick={() => setModalMode(null)} aria-label="Tutup modal">
                <X size={18} />
              </button>
            </div>
            <form className="om-form" onSubmit={handleSaveService}>
              <div className="om-row">
                <div className="om-field">
                  <label htmlFor="srv-name">Nama Layanan</label>
                  <div className="om-input-wrap">
                    <input id="srv-name" value={formName} onChange={(e) => setFormName(e.target.value)} required placeholder="Contoh: Cuci Kering Setrika" />
                  </div>
                </div>
                <div className="om-field">
                  <label htmlFor="srv-cat">Kategori</label>
                  <div className="om-input-wrap om-select-wrap">
                    <select id="srv-cat" value={formCategory} onChange={(e) => setFormCategory(e.target.value)}>
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="om-row">
                <div className="om-field">
                  <label htmlFor="srv-price">Tarif (Rp)</label>
                  <div className="om-input-wrap">
                    <input id="srv-price" type="number" min="0" step="500" value={formPrice} onChange={(e) => setFormPrice(e.target.value)} required />
                  </div>
                </div>
                <div className="om-field">
                  <label htmlFor="srv-unit">Satuan</label>
                  <div className="om-input-wrap">
                    <input id="srv-unit" value={formUnit} onChange={(e) => setFormUnit(e.target.value)} required placeholder="kg / pcs / pasang" />
                  </div>
                </div>
              </div>
              <div className="om-row">
                <div className="om-field">
                  <label htmlFor="srv-hours">Estimasi (Jam)</label>
                  <div className="om-input-wrap">
                    <input id="srv-hours" type="number" min="1" value={formHours} onChange={(e) => setFormHours(e.target.value)} required />
                  </div>
                </div>
                <div className="om-field">
                  <label htmlFor="srv-active">Status</label>
                  <div className="om-input-wrap om-select-wrap">
                    <select id="srv-active" value={formIsActive ? "true" : "false"} onChange={(e) => setFormIsActive(e.target.value === "true")}>
                      <option value="true">Aktif</option>
                      <option value="false">Non Aktif</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="om-field">
                <label htmlFor="srv-desc">Deskripsi</label>
                <div className="om-input-wrap">
                  <input id="srv-desc" value={formDescription} onChange={(e) => setFormDescription(e.target.value)} placeholder="Keterangan singkat layanan" />
                </div>
              </div>
              {formError && <div className="om-error" role="alert"><span>{formError}</span></div>}
              <div className="om-actions">
                <button type="button" className="om-btn-cancel" onClick={() => setModalMode(null)}>Batal</button>
                <button type="submit" className="om-btn-submit" disabled={saving}>
                  <Plus size={18} />
                  {saving ? "Menyimpan..." : "Simpan Layanan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
