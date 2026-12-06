"use client";

import { useEffect, useMemo, useState, useRef, type FormEvent } from "react";
import Link from "next/link";
import { X, User, Phone, WashingMachine, Scale, Coins, CheckCircle2, AlertCircle, Plus, ClipboardList, ChevronDown, Trash2 } from "lucide-react";
import Header from "@/components/Header";
import {
  SearchBox,
  PrimaryButton,
  Pills,
  EmptyTable,
  Pagination,
} from "@/components/UI";
import api from "@/lib/api";

const STATUSES = [
  "Pending",
  "Diterima",
  "Dicuci",
  "Disetrika",
  "Siap Diambil",
  "Diantar",
  "Selesai",
  "Dibatalkan",
];
const ITEMS_PER_PAGE = 5;

interface LaundryOrder {
  id: string;
  customer: string;
  phone: string;
  service: string;
  weight: number;
  unit?: string;
  pricePerKg: number;
  totalAmount?: number;
  status: string;
  paymentStatus?: string;
  weighing_method?: string;
  createdAt: string;
}

function getStatusPillClass(status: string): string {
  switch (String(status || "").trim().toLowerCase()) {
    case "pending":
    case "menunggu":
      return "order-row-status--pending";
    case "diterima":
      return "order-row-status--received";
    case "dicuci":
    case "sedang cuci":
      return "order-row-status--washing";
    case "disetrika":
      return "order-row-status--ironing";
    case "siap diambil":
      return "order-row-status--ready";
    case "diantar":
    case "pengantaran":
      return "order-row-status--delivery";
    case "selesai":
      return "order-row-status--done";
    case "dibatalkan":
      return "order-row-status--cancelled";
    default:
      return "order-row-status--pending";
  }
}

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/* ─── ADD ORDER MODAL ─── */
interface AddOrderModalProps {
  onClose: () => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  formError: string;
}

function AddOrderModal({ onClose, onSubmit, formError }: AddOrderModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [weight, setWeight] = useState(1);
  const [price, setPrice] = useState(9500);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const total = weight * price;

  return (
    <div
      ref={overlayRef}
      className={`om-overlay${visible ? " om-overlay--open" : ""}`}
      onMouseDown={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div
        className={`om-card${visible ? " om-card--open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="om-title"
      >
        {/* ── Header ── */}
        <div className="om-header">
          <div className="om-header-icon">
            <ClipboardList size={22} strokeWidth={2} />
          </div>
          <div className="om-header-copy">
            <h2 id="om-title">Tambah Pesanan</h2>
            <p>Isi data pelanggan &amp; detail layanan laundry</p>
          </div>
          <button className="om-close" type="button" aria-label="Tutup" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* ── Form ── */}
        <form className="om-form" onSubmit={onSubmit} noValidate>

          {/* Row 1: Nama + Telepon */}
          {/* Row 1: Nama + Telepon */}
          <div className="om-row">
            <div className="om-field om-field--anim" style={{ "--i": 0 } as React.CSSProperties}>
              <label htmlFor="om-customer">Nama Pelanggan</label>
              <div className="om-input-wrap">
                <span className="om-input-icon"><User size={16} /></span>
                <input
                  id="om-customer"
                  name="customer"
                  required
                  maxLength={80}
                  placeholder="Nama lengkap pelanggan"
                  autoComplete="off"
                  onKeyDown={(e) => {
                    // Tolak input angka 0-9
                    if (/^[0-9]$/.test(e.key)) {
                      e.preventDefault();
                    }
                  }}
                  onInput={(e) => {
                    // Tolak/bersihkan angka jika di-paste
                    const target = e.currentTarget;
                    target.value = target.value.replace(/[0-9]/g, "");
                  }}
                />
              </div>
            </div>
            <div className="om-field om-field--anim" style={{ "--i": 1 } as React.CSSProperties}>
              <label htmlFor="om-phone">Nomor Telepon</label>
              <div className="om-input-wrap">
                <span className="om-input-icon"><Phone size={16} /></span>
                <input
                  id="om-phone"
                  name="phone"
                  required
                  maxLength={20}
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="08xxxxxxxxxx"
                  onKeyDown={(e) => {
                    // Izinkan navigasi dan fungsi kontrol
                    if (
                      e.key === "Backspace" ||
                      e.key === "Delete" ||
                      e.key === "ArrowLeft" ||
                      e.key === "ArrowRight" ||
                      e.key === "Tab" ||
                      e.key === "Enter" ||
                      e.ctrlKey ||
                      e.metaKey
                    ) {
                      return;
                    }
                    // Tolak huruf dan karakter selain angka
                    if (!/^[0-9]$/.test(e.key)) {
                      e.preventDefault();
                    }
                  }}
                  onInput={(e) => {
                    // Hapus karakter huruf atau simbol
                    const target = e.currentTarget;
                    target.value = target.value.replace(/[^0-9]/g, "");
                  }}
                />
              </div>
            </div>
          </div>

          {/* Row 2: Layanan + Status */}
          <div className="om-row">
            <div className="om-field om-field--anim" style={{ "--i": 2 } as React.CSSProperties}>
              <label htmlFor="om-service">Jenis Layanan</label>
              <div className="om-input-wrap">
                <span className="om-input-icon"><WashingMachine size={16} /></span>
                <input
                  id="om-service"
                  name="service"
                  required
                  maxLength={80}
                  placeholder="Contoh: Cuci Kering Setrika"
                />
              </div>
            </div>
            <div className="om-field om-field--anim" style={{ "--i": 3 } as React.CSSProperties}>
              <label htmlFor="om-status">Status Pesanan</label>
              <div className="om-input-wrap om-select-wrap">
                <span className="om-input-icon"><CheckCircle2 size={16} /></span>
                <select id="om-status" name="status" defaultValue="Diterima">
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <span className="om-select-arrow"><ChevronDown size={14} /></span>
              </div>
            </div>
          </div>

          {/* Row 3: Berat + Tarif */}
          <div className="om-row">
            <div className="om-field om-field--anim" style={{ "--i": 4 } as React.CSSProperties}>
              <label htmlFor="om-weight">Berat (kg)</label>
              <div className="om-input-wrap">
                <span className="om-input-icon"><Scale size={16} /></span>
                <input
                  id="om-weight"
                  name="weight"
                  required
                  type="number"
                  min="1"
                  step="0.5"
                  value={weight}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setWeight(isNaN(val) ? 1 : Math.max(1, val));
                  }}
                />
                <span className="om-input-suffix">kg</span>
              </div>
            </div>
            <div className="om-field om-field--anim" style={{ "--i": 5 } as React.CSSProperties}>
              <label htmlFor="om-price">Tarif per kg</label>
              <div className="om-input-wrap">
                <span className="om-input-icon"><Coins size={16} /></span>
                <input
                  id="om-price"
                  name="pricePerKg"
                  required
                  type="number"
                  min="1"
                  step="500"
                  value={price}
                  onChange={(e) => setPrice(Math.max(1, Number(e.target.value)))}
                />
                <span className="om-input-suffix">/ kg</span>
              </div>
            </div>
          </div>

          {/* Live total */}
          <div className="om-total om-field--anim" style={{ "--i": 6 } as React.CSSProperties}>
            <div className="om-total-label">
              <span>Estimasi Total</span>
              <span className="om-total-formula">{weight} kg × {formatRupiah(price)}</span>
            </div>
            <div className="om-total-value">{formatRupiah(total)}</div>
          </div>

          {/* Error */}
          {formError && (
            <div className="om-error" role="alert">
              <AlertCircle size={15} />
              <span>{formError}</span>
            </div>
          )}

          {/* Actions */}
          <div className="om-actions">
            <button type="button" className="om-btn-cancel" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="om-btn-submit">
              <Plus size={18} />
              Simpan Pesanan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── UPDATE WEIGHT MODAL ─── */
interface UpdateWeightModalProps {
  order: LaundryOrder;
  onClose: () => void;
  onSave: (orderId: string, weight: number) => Promise<void>;
  error: string;
  saving: boolean;
}

function UpdateWeightModal({ order, onClose, onSave, error, saving }: UpdateWeightModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [weightInput, setWeightInput] = useState(
    String(order.weight > 0 ? order.weight : 1),
  );

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const parsedWeight = parseFloat(weightInput.replace(",", "."));
  const validWeight = !isNaN(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0;
  const unit = order.unit || "kg";
  const liveTotal = Math.round(validWeight * (order.pricePerKg || 0));

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await onSave(order.id, parsedWeight);
  }

  return (
    <div
      ref={overlayRef}
      className={`om-overlay${visible ? " om-overlay--open" : ""}`}
      onMouseDown={(e) => {
        if (e.target === overlayRef.current) onClose();
      }}
    >
      <div
        className={`om-card${visible ? " om-card--open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="uw-title"
        style={{ maxWidth: "460px" }}
      >
        <div className="om-header">
          <div className="om-header-icon">
            <Scale size={22} strokeWidth={2} />
          </div>
          <div className="om-header-copy">
            <h2 id="uw-title">Ubah Berat Cucian</h2>
            <p>
              {order.id} · {order.customer}
            </p>
          </div>
          <button className="om-close" type="button" aria-label="Tutup" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form className="om-form" onSubmit={handleSubmit} noValidate>
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "12px 14px",
              marginBottom: "14px",
              fontSize: "13px",
              color: "#334155",
            }}
          >
            <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>
              {order.service}
            </div>
            <div>
              Tarif: <strong>{formatRupiah(order.pricePerKg)}</strong> / {unit}
              {order.weighing_method === "store" ? " · Timbang di Toko" : ""}
            </div>
          </div>

          <div className="om-field">
            <label htmlFor="uw-weight">Berat / Jumlah Aktual ({unit})</label>
            <div className="om-input-wrap">
              <span className="om-input-icon"><Scale size={16} /></span>
              <input
                id="uw-weight"
                type="number"
                min="0.1"
                step="0.1"
                autoFocus
                required
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                disabled={saving}
              />
              <span className="om-input-suffix">{unit}</span>
            </div>
          </div>

          <div className="om-total">
            <div className="om-total-label">
              <span>Total Tagihan Baru</span>
              <span className="om-total-formula">
                {validWeight} {unit} × {formatRupiah(order.pricePerKg)}
              </span>
            </div>
            <div className="om-total-value">{formatRupiah(liveTotal)}</div>
          </div>

          {error && (
            <div className="om-error" role="alert">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          <div className="om-actions">
            <button type="button" className="om-btn-cancel" onClick={onClose} disabled={saving}>
              Batal
            </button>
            <button type="submit" className="om-btn-submit" disabled={saving}>
              <CheckCircle2 size={18} />
              {saving ? "Menyimpan..." : "Simpan Berat"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── PAGE ─── */
export default function KelolaPesanan() {
  const [orders, setOrders] = useState<LaundryOrder[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [weightModalOrder, setWeightModalOrder] = useState<LaundryOrder | null>(null);
  const [weightError, setWeightError] = useState("");
  const [weightSaving, setWeightSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [page, setPage] = useState(1);
  const [storageError, setStorageError] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    let isMounted = true;
    async function loadInitialOrders() {
      try {
        const response = await api.get("/orders", { params: { limit: 100 } });
        if (response?.data?.orders && Array.isArray(response.data.orders)) {
          if (isMounted) {
            setOrders(response.data.orders);
            setIsLoaded(true);
            return;
          }
        }
      } catch (err: any) {
        console.warn("Gagal memuat pesanan dari backend:", err?.message);
        if (isMounted) {
          setStorageError(err?.message || "Gagal terhubung ke backend.");
        }
      }

      if (isMounted) {
        setIsLoaded(true);
      }
    }

    loadInitialOrders();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesSearch =
        !query ||
        [order.id, order.customer, order.phone, order.service].some((value) =>
          value.toLowerCase().includes(query),
        );
      const matchesStatus = statusFilter === "Semua" || order.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const visibleOrders = filteredOrders.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE,
  );

  function selectStatus(status: string) {
    setStatusFilter(status);
    setPage(1);
  }

  async function addOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const customer = String(formData.get("customer") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const service = String(formData.get("service") ?? "").trim();
    const weight = Number(formData.get("weight"));
    const pricePerKg = Number(formData.get("pricePerKg"));
    const status = String(formData.get("status") ?? "");

    if (!customer || !phone || !service || !STATUSES.includes(status)) {
      setFormError("Lengkapi semua data pesanan dengan benar.");
      return;
    }

    // 1. Validasi Berat: di bawah 1 tidak bisa
    if (!Number.isFinite(weight) || weight < 1) {
      setFormError("Berat cucian tidak boleh di bawah 1 kg (minimal 1 kg).");
      return;
    }

    // 2. Validasi Nomor Telepon: huruf tolak, harus angka
    if (/[a-zA-Z]/.test(phone)) {
      setFormError("Nomor telepon tidak boleh mengandung huruf (hanya angka).");
      return;
    }
    if (!/^[0-9]+$/.test(phone.replace(/[\s\-+]/g, ""))) {
      setFormError("Nomor telepon hanya boleh berisi format angka yang valid.");
      return;
    }

    // 3. Validasi Nama: wajib huruf, angka tolak
    if (/[0-9]/.test(customer)) {
      setFormError("Nama pelanggan wajib berupa huruf (angka ditolak).");
      return;
    }
    if (!/^[a-zA-Z\s'.\-]+$/.test(customer)) {
      setFormError("Nama pelanggan hanya boleh berisi huruf dan tanda baca nama.");
      return;
    }

    if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) {
      setFormError("Tarif per kg harus lebih besar dari 0.");
      return;
    }

    const newOrder: LaundryOrder = {
      id: `ORD-${Date.now().toString().slice(-8)}`,
      customer,
      phone,
      service,
      weight,
      pricePerKg,
      status,
      createdAt: new Date().toISOString(),
    };

    // Kirim ke backend API
    try {
      const response = await api.post("/orders", {
        customer,
        phone,
        service,
        weight,
        pricePerKg,
        status,
      });
      const createdOrder: LaundryOrder = response?.data?.id ? response.data : newOrder;
      setOrders((current) => [createdOrder, ...current]);
    } catch (apiErr: any) {
      setFormError(apiErr?.data?.message || apiErr?.message || "Validasi data gagal.");
      return;
    }

    setSearch("");
    setStatusFilter("Semua");
    setPage(1);
    setIsFormOpen(false);
    form.reset();
  }

  async function updateStatus(id: string, status: string) {
    const previous = orders;
    setOrders((current) =>
      current.map((order) => (order.id === id ? { ...order, status } : order)),
    );
    try {
      const res = await api.patch(`/orders/${encodeURIComponent(id)}/status`, { status });
      if (res?.data) {
        setOrders((current) =>
          current.map((order) =>
            order.id === id
              ? { ...order, ...res.data, status: res.data.status || status }
              : order
          ),
        );
      }
      setStorageError("");
    } catch (err: any) {
      setOrders(previous);
      setStorageError(err?.message || "Gagal memperbarui status pesanan.");
    }
  }

  function openWeightModal(order: LaundryOrder) {
    setWeightError("");
    setWeightModalOrder(order);
  }

  async function saveOrderWeight(orderId: string, parsedWeight: number) {
    if (isNaN(parsedWeight) || parsedWeight <= 0) {
      setWeightError("Berat cucian harus lebih dari 0.");
      return;
    }
    setWeightSaving(true);
    setWeightError("");
    try {
      const res = await api.put(`/orders/${encodeURIComponent(orderId)}`, {
        weight: parsedWeight,
      });
      if (res?.data) {
        setOrders((current) =>
          current.map((item) => (item.id === orderId ? res.data : item)),
        );
      }
      setStorageError("");
      setWeightModalOrder(null);
    } catch (err: any) {
      setWeightError(err?.message || "Gagal memperbarui berat pesanan.");
    } finally {
      setWeightSaving(false);
    }
  }

  async function deleteOrder(order: LaundryOrder) {
    if (!window.confirm(`Hapus pesanan ${order.id} milik ${order.customer}?`)) return;
    setStorageError("");
    try {
      await api.delete(`/orders/${encodeURIComponent(order.id)}`);
      setOrders((current) => current.filter((item) => item.id !== order.id));
    } catch (err: any) {
      setStorageError(err?.message || "Gagal menghapus pesanan.");
    }
  }

  return (
    <>
      <Header
        title="Kelola Pesanan"
        subtitle="Kelola pesanan masuk, pantau status pengerjaan, dan atur jadwal pengantaran pelanggan"
      />

      <section className="content orders-content">
        <div className="toolbar order-toolbar">
          <SearchBox
            placeholder="Cari pesanan (No. order, nama pelanggan, layanan...)"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />

          <PrimaryButton type="button" onClick={() => {
            setFormError("");
            setIsFormOpen(true);
          }}>
            Tambah Pesanan
          </PrimaryButton>
        </div>

        {storageError && <p className="order-error" role="alert">{storageError}</p>}

        <Pills
          items={[
            `Semua (${orders.length})`,
            ...STATUSES.map(
              (status) => `${status} (${orders.filter((order) => order.status === status).length})`,
            ),
          ]}
          active={Math.max(0, STATUSES.indexOf(statusFilter) + 1)}
          onChange={(index) => selectStatus(index === 0 ? "Semua" : STATUSES[index - 1])}
        />

        <EmptyTable
          headers={["ID. PELANGGAN", "PELANGGAN", "LAYANAN STATUS", "STATUS", "AKSI"]}
          rows={0}
        >
          {visibleOrders.length ? visibleOrders.map((order) => (
            <tr key={order.id}>
              <td>
                <strong>
                  <Link
                    href={`/kelola-pesanan/${encodeURIComponent(order.id)}`}
                    className="order-id-link"
                  >
                    {order.id}
                  </Link>
                </strong>
                <small>{new Date(order.createdAt).toLocaleDateString("id-ID")}</small>
              </td>
              <td>
                <strong>{order.customer}</strong>
                <small>{order.phone}</small>
              </td>
              <td>
                <strong>{order.service}</strong>
                <small>
                  {order.weighing_method === "store" && order.weight <= 0 ? (
                    <>Timbang di Toko · Menunggu Berat</>
                  ) : (
                    <>
                      {order.weight} {order.unit || "kg"} ·{" "}
                      {formatRupiah(order.totalAmount ?? order.weight * order.pricePerKg)}
                    </>
                  )}
                  {" · "}
                  <button
                    type="button"
                    className="order-weight-btn"
                    onClick={() => openWeightModal(order)}
                  >
                    Ubah Berat
                  </button>
                </small>
              </td>
              <td>
                <select
                  className={`order-row-status ${getStatusPillClass(order.status)}`}
                  aria-label={`Status pesanan ${order.id}`}
                  value={order.status}
                  onChange={(event) => updateStatus(order.id, event.target.value)}
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </td>
              <td>
                <button
                  type="button"
                  className="order-delete-btn"
                  onClick={() => deleteOrder(order)}
                  aria-label={`Hapus pesanan ${order.id}`}
                >
                  <Trash2 size={14} strokeWidth={2} />
                  <span>Delete</span>
                </button>
              </td>
            </tr>
          )) : (
            <tr>
              <td className="order-empty" colSpan={5}>
                {orders.length
                  ? "Tidak ada pesanan yang cocok."
                  : "Belum ada pesanan. Klik \u201cTambah Pesanan\u201d untuk mulai mencatat."}
              </td>
            </tr>
          )}
        </EmptyTable>

        <Pagination
          total={filteredOrders.length}
          perPage={ITEMS_PER_PAGE}
          page={page}
          minPages={3}
          onPageChange={setPage}
        />
      </section>

      {isFormOpen && (
        <AddOrderModal
          onClose={() => setIsFormOpen(false)}
          onSubmit={addOrder}
          formError={formError}
        />
      )}

      {weightModalOrder && (
        <UpdateWeightModal
          order={weightModalOrder}
          onClose={() => setWeightModalOrder(null)}
          onSave={saveOrderWeight}
          error={weightError}
          saving={weightSaving}
        />
      )}
    </>
  );
}
