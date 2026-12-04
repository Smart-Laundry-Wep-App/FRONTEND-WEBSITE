"use client";

import { useEffect, useMemo, useState, useRef, type FormEvent } from "react";
import Link from "next/link";
import { X, User, Phone, WashingMachine, Scale, Coins, AlertCircle, ClipboardList, ChevronDown, Pencil, Trash2 } from "lucide-react";
import Header from "@/components/Header";
import {
  SearchBox,
  PrimaryButton,
  Pills,
  EmptyTable,
  Pagination,
} from "@/components/UI";
import api from "@/lib/api";

const STATUSES = ["Sedang Cuci", "Siap Diambil", "Pengantaran", "Selesai"];
const ITEMS_PER_PAGE = 5;

interface LaundryOrder {
  id: string;
  customer: string;
  phone: string;
  serviceId?: string | null;
  service: string;
  unit?: string;
  weight: number;
  pricePerKg: number;
  status: string;
  createdAt: string;
  notes?: string;
}

interface CatalogService {
  id: string;
  name: string;
  price: number;
  unit: string;
}

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getStatusClassName(status: string) {
  switch (status) {
    case "Sedang Cuci":
      return "order-row-status--washing";
    case "Siap Diambil":
      return "order-row-status--ready";
    case "Pengantaran":
      return "order-row-status--delivery";
    case "Selesai":
      return "order-row-status--delivered";
    default:
      return "order-row-status--unknown";
  }
}

function normalizeOrderStatus(status: string) {
  if (status === "Antaran") return "Selesai";
  if (status === "Pengeringan") return "Sedang Cuci";
  return status;
}

type AddOrderField = "customer" | "phone" | "service" | "weight" | "pricePerKg";

function getAddOrderFieldError(field: AddOrderField, value: string, unit = "kg") {
  const trimmedValue = value.trim();
  switch (field) {
    case "customer":
      if (trimmedValue.length < 2) return "Nama pelanggan minimal 2 karakter.";
      if (trimmedValue.length > 120) return "Nama pelanggan maksimal 120 karakter.";
      return "";
    case "phone":
      if (!/^[0-9+\s-]+$/.test(trimmedValue)) return "Nomor telepon hanya boleh berisi angka, spasi, +, atau -.";
      if (trimmedValue.replace(/\D/g, "").length < 8) return "Nomor telepon minimal 8 digit.";
      if (trimmedValue.length > 32) return "Nomor telepon maksimal 32 karakter.";
      return "";
    case "service":
      return trimmedValue ? "" : "Jenis layanan wajib dipilih.";
    case "weight": {
      const weight = Number(value);
      if (!Number.isFinite(weight) || weight < 1) return `Jumlah minimal 1 ${unit}.`;
      if (weight > 500) return "Jumlah maksimal 500.";
      if (unit.toLowerCase() === "kg" && Math.abs(weight * 10 - Math.round(weight * 10)) > 1e-8) {
        return "Berat hanya dapat menggunakan satu angka desimal.";
      }
      if (unit.toLowerCase() !== "kg" && !Number.isInteger(weight)) {
        return `Jumlah dalam ${unit} harus berupa bilangan bulat.`;
      }
      return "";
    }
    case "pricePerKg":
      if (!Number.isFinite(Number(value)) || Number(value) <= 0) {
        return "Tarif per kg harus lebih besar dari 0.";
      }
      return "";
  }
}

/* ─── ORDER FORM MODAL ─── */
interface OrderModalProps {
  onClose: () => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  formError: string;
  saving: boolean;
  services: CatalogService[];
  order?: LaundryOrder;
}

function OrderModal({ onClose, onSubmit, formError, saving, services, order }: OrderModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const originalServiceId = order?.serviceId ||
    services.find((service) => service.name === order?.service)?.id ||
    order?.service ||
    "";
  const [customer, setCustomer] = useState(order?.customer ?? "");
  const [phone, setPhone] = useState(order?.phone ?? "");
  const [notes, setNotes] = useState(order?.notes ?? "");
  const [weight, setWeight] = useState(String(order?.weight ?? 1));
  const [serviceId, setServiceId] = useState(originalServiceId || services[0]?.id || "");
  const fallbackService = order && !services.some((service) => service.id === serviceId)
    ? {
        id: serviceId,
        name: order.service,
        price: order.pricePerKg,
        unit: order.unit ?? "kg",
      }
    : undefined;
  const selectedService = services.find((service) => service.id === serviceId) ?? fallbackService;
  const [price, setPrice] = useState(order?.pricePerKg ?? services[0]?.price ?? 9500);
  const [visible, setVisible] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<AddOrderField, string>>>({});

  useEffect(() => {
    if (!serviceId && services[0]) {
      setServiceId(services[0].id);
      setPrice(services[0].price);
    }
  }, [services, serviceId]);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const weightValue = Number(weight) || 0;
  const total = weightValue * price;

  function validateField(field: AddOrderField, value: string) {
    setFieldErrors((current) => ({ ...current, [field]: getAddOrderFieldError(field, value) }));
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const errors: Partial<Record<AddOrderField, string>> = {
      customer: getAddOrderFieldError("customer", String(formData.get("customer") ?? "")),
      phone: getAddOrderFieldError("phone", String(formData.get("phone") ?? "")),
      service: getAddOrderFieldError("service", String(formData.get("serviceId") ?? "")),
      weight: getAddOrderFieldError("weight", String(formData.get("weight") ?? ""), selectedService?.unit),
      pricePerKg: getAddOrderFieldError("pricePerKg", String(formData.get("pricePerKg") ?? "")),
    };
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;
    onSubmit(event);
  }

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
            <h2 id="om-title">{order ? "Edit Pesanan" : "Tambah Pesanan"}</h2>
            <p>{order ? `Perbarui pesanan ${order.id}` : "Isi data pelanggan &amp; detail layanan laundry"}</p>
          </div>
          <button className="om-close" type="button" aria-label="Tutup" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* ── Form ── */}
        <form className="om-form" onSubmit={handleFormSubmit} noValidate>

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
                  maxLength={120}
                  placeholder="Nama lengkap pelanggan"
                  autoComplete="off"
                  value={customer}
                  onChange={(e) => {
                    setCustomer(e.currentTarget.value);
                    validateField("customer", e.currentTarget.value);
                  }}
                  onBlur={(e) => validateField("customer", e.currentTarget.value)}
                />
              </div>
              {fieldErrors.customer && <small className="om-field-error">{fieldErrors.customer}</small>}
            </div>
            <div className="om-field om-field--anim" style={{ "--i": 1 } as React.CSSProperties}>
              <label htmlFor="om-phone">Nomor Telepon</label>
              <div className="om-input-wrap">
                <span className="om-input-icon"><Phone size={16} /></span>
                <input
                  id="om-phone"
                  name="phone"
                  required
                  maxLength={32}
                  type="tel"
                  inputMode="tel"
                  placeholder="+628xxxxxxxxxx"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.currentTarget.value);
                    validateField("phone", e.currentTarget.value);
                  }}
                  onBlur={(e) => validateField("phone", e.currentTarget.value)}
                />
              </div>
              {fieldErrors.phone && <small className="om-field-error">{fieldErrors.phone}</small>}
            </div>
          </div>

          {/* Row 2: Layanan + Status */}
          <div className="om-row">
            <div className="om-field om-field--anim" style={{ "--i": 2 } as React.CSSProperties}>
              <label htmlFor="om-service">Jenis Layanan</label>
              <div className="om-input-wrap om-select-wrap">
                <span className="om-input-icon"><WashingMachine size={16} /></span>
                <select
                  id="om-service"
                  name="serviceId"
                  required
                  value={serviceId}
                  disabled={!services.length && !fallbackService}
                  onChange={(event) => {
                    const service = services.find((item) => item.id === event.target.value) ?? fallbackService;
                    setServiceId(event.target.value);
                    if (service) setPrice(service.price);
                    validateField("service", event.target.value);
                  }}
                >
                  {fallbackService && (
                    <option value={fallbackService.id}>
                      {fallbackService.name} · Rp {fallbackService.price.toLocaleString("id-ID")}/{fallbackService.unit}
                    </option>
                  )}
                  {services.length ? services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} · Rp {service.price.toLocaleString("id-ID")}/{service.unit}
                    </option>
                  )) : !fallbackService && <option value="">Tidak ada layanan aktif</option>}
                </select>
                <span className="om-select-arrow"><ChevronDown size={14} /></span>
              </div>
              {fieldErrors.service && <small className="om-field-error">{fieldErrors.service}</small>}
            </div>
            {!order && <div className="om-field om-field--anim" style={{ "--i": 3 } as React.CSSProperties}>
              <label htmlFor="om-status">Status Pesanan</label>
              <div className="om-input-wrap om-select-wrap">
                <span className="om-input-icon"><ClipboardList size={16} /></span>
                <select id="om-status" name="status" defaultValue="Sedang Cuci">
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <span className="om-select-arrow"><ChevronDown size={14} /></span>
              </div>
            </div>}
          </div>

          {/* Row 3: Berat + Tarif */}
          <div className="om-row">
            <div className="om-field om-field--anim" style={{ "--i": 4 } as React.CSSProperties}>
              <label htmlFor="om-weight">{selectedService?.unit === "kg" ? "Berat (kg)" : `Jumlah (${selectedService?.unit ?? "unit"})`}</label>
              <div className="om-input-wrap">
                <span className="om-input-icon"><Scale size={16} /></span>
                <input
                  id="om-weight"
                  name="weight"
                  required
                  type="number"
                  min="1"
                  step={selectedService?.unit === "kg" ? "0.1" : "1"}
                  value={weight}
                  onBlur={(e) => {
                    const value = e.currentTarget.value;
                    const unit = selectedService?.unit;
                    setFieldErrors((current) => ({
                      ...current,
                      weight: getAddOrderFieldError("weight", value, unit),
                    }));
                  }}
                  onChange={(e) => setWeight(e.target.value)}
                />
                <span className="om-input-suffix">{selectedService?.unit ?? "unit"}</span>
              </div>
              {fieldErrors.weight && <small className="om-field-error">{fieldErrors.weight}</small>}
            </div>
            <div className="om-field om-field--anim" style={{ "--i": 5 } as React.CSSProperties}>
              <label htmlFor="om-price">Tarif per {selectedService?.unit ?? "unit"}</label>
              <div className="om-input-wrap">
                <span className="om-input-icon"><Coins size={16} /></span>
                <input
                  id="om-price"
                  name="pricePerKg"
                  required
                  type="number"
                  min="1"
                  step="500"
                  placeholder="9500"
                  value={price}
                  onBlur={(e) => validateField("pricePerKg", e.currentTarget.value)}
                  onChange={(e) => setPrice(Math.max(1, Number(e.target.value)))}
                />
                <span className="om-input-suffix">/ {selectedService?.unit ?? "unit"}</span>
              </div>
              {fieldErrors.pricePerKg && <small className="om-field-error">{fieldErrors.pricePerKg}</small>}
            </div>
          </div>

          {order && (
            <div className="om-field om-field--anim" style={{ "--i": 6 } as React.CSSProperties}>
              <label htmlFor="om-notes">Catatan Pesanan</label>
              <textarea
                id="om-notes"
                name="notes"
                className="om-textarea"
                maxLength={2000}
                value={notes}
                onChange={(event) => setNotes(event.currentTarget.value)}
                placeholder="Catatan khusus untuk pesanan"
              />
            </div>
          )}

          {/* Live total */}
          <div className="om-total om-field--anim" style={{ "--i": 7 } as React.CSSProperties}>
            <div className="om-total-label">
              <span>Estimasi Total</span>
              <span className="om-total-formula">{weightValue.toLocaleString("id-ID", { maximumFractionDigits: 1 })} {selectedService?.unit ?? "unit"} × {formatRupiah(price)}</span>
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
            <button type="submit" className="om-btn-submit" disabled={saving}>
              {saving ? "Menyimpan..." : order ? "Simpan Perubahan" : "Simpan Pesanan"}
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
  const [catalogServices, setCatalogServices] = useState<CatalogService[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<LaundryOrder | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [page, setPage] = useState(1);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [storageError, setStorageError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadInitialOrders() {
      try {
        const response = await api.get<{ orders: LaundryOrder[] }>("/orders", {
          params: { page: 1, limit: 100 },
        });
        if (isMounted) {
          setOrders(response.data.orders.map((order) => ({
            ...order,
            status: normalizeOrderStatus(order.status),
          })));
        }
      } catch (error) {
        if (isMounted) setStorageError(error instanceof Error ? error.message : "Gagal memuat pesanan.");
      } finally {
        if (isMounted) setIsLoaded(true);
      }
    }

    loadInitialOrders();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    api.get<Array<CatalogService & { isActive: boolean }>>("/services", {
      params: { activeOnly: true },
    }).then((response) => {
      if (active) setCatalogServices(response.data);
    }).catch((error: unknown) => {
      if (active) setStorageError(error instanceof Error ? error.message : "Gagal memuat katalog layanan.");
    });
    return () => { active = false; };
  }, []);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesSearch =
        !query ||
        Object.values(order).some((value) =>
          String(value).toLowerCase().includes(query),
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
    setSelectedOrderId(null);
    setPage(1);
  }

  async function saveOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const customer = String(formData.get("customer") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const serviceId = String(formData.get("serviceId") ?? "").trim();
    const originalServiceId = editingOrder?.serviceId ||
      catalogServices.find((item) => item.name === editingOrder?.service)?.id ||
      editingOrder?.service;
    const service = catalogServices.find((item) => item.id === serviceId) ??
      (editingOrder && serviceId === originalServiceId
        ? {
            id: serviceId,
            name: editingOrder.service,
            price: editingOrder.pricePerKg,
            unit: editingOrder.unit ?? "kg",
          }
        : undefined);
    const weight = Number(formData.get("weight"));
    const pricePerKg = Number(formData.get("pricePerKg"));
    const notes = String(formData.get("notes") ?? "").trim();
    const status = String(formData.get("status") ?? "");

    if (!service || (!editingOrder && !STATUSES.includes(status))) {
      setFormError("Lengkapi semua data pesanan dengan benar.");
      return;
    }

    const customerError = getAddOrderFieldError("customer", customer);
    if (customerError) {
      setFormError(customerError);
      return;
    }

    const phoneError = getAddOrderFieldError("phone", phone);
    if (phoneError) {
      setFormError(phoneError);
      return;
    }

    const weightError = getAddOrderFieldError("weight", String(weight), service.unit);
    if (weightError) {
      setFormError(weightError);
      return;
    }

    if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) {
      setFormError(`Tarif per ${service.unit} harus lebih besar dari 0.`);
      return;
    }

    setSaving(true);
    try {
      if (editingOrder) {
        const response = await api.put<LaundryOrder>(
          `/orders/${encodeURIComponent(editingOrder.id)}`,
          {
            customer,
            phone,
            ...(
              service.id !== originalServiceId
                ? { serviceId: service.id }
                : {}
            ),
            weight,
            pricePerKg,
            notes,
          },
        );
        setOrders((current) => current.map((order) => order.id === editingOrder.id
          ? { ...response.data, status: normalizeOrderStatus(response.data.status) }
          : order));
      } else {
        const response = await api.post<LaundryOrder>("/orders", {
          customer,
          phone,
          serviceId: service.id,
          weight,
          pricePerKg,
          status,
        });
        setOrders((current) => [response.data, ...current]);
      }
      setStorageError("");
      setSearch("");
      setStatusFilter("Semua");
      setPage(1);
      setIsFormOpen(false);
      setEditingOrder(null);
      form.reset();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Pesanan gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id: string, status: string) {
    try {
      await api.patch(`/orders/${encodeURIComponent(id)}/status`, { status });
      setOrders((current) =>
        current.map((order) => (order.id === id ? { ...order, status } : order)),
      );
      setStorageError("");
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Status pesanan gagal diperbarui.");
    }
  }

  async function deleteOrder(id: string) {
    const orderToDelete = orders.find((order) => order.id === id);
    if (!orderToDelete) {
      return;
    }
    if (!window.confirm(`Hapus pesanan ${orderToDelete.id}? Tindakan ini tidak dapat dibatalkan.`)) return;

    try {
      await api.delete(`/orders/${encodeURIComponent(id)}`);
      const remainingFilteredCount = filteredOrders.filter((order) => order.id !== id).length;
      setOrders((current) => current.filter((order) => order.id !== id));
      setSelectedOrderId((current) => current === id ? null : current);
      setPage((currentPage) =>
        Math.min(currentPage, Math.max(1, Math.ceil(remainingFilteredCount / ITEMS_PER_PAGE))),
      );
      setStorageError("");
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Pesanan gagal dihapus.");
    }
  }

  function selectOrderFromRow(event: React.MouseEvent<HTMLTableRowElement>, id: string) {
    const target = event.target as HTMLElement;
    if (target.closest("select")) {
      setSelectedOrderId(id);
      return;
    }
    if (target.closest("button, a, input")) return;
    setSelectedOrderId((current) => current === id ? null : id);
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
              setSelectedOrderId(null);
              setPage(1);
            }}
          />

          <PrimaryButton type="button" onClick={() => {
            setFormError("");
            setEditingOrder(null);
            setIsFormOpen(true);
          }}>
            Tambah Pesanan
          </PrimaryButton>
        </div>

        {storageError && <p className="order-error" role="alert">{storageError}</p>}

        <div className="orders-filter-row">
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
        </div>

        <EmptyTable
          headers={["ID PELANGGAN", "PELANGGAN", "LAYANAN STATUS", "STATUS", "AKSI"]}
          rows={0}
        >
          {visibleOrders.length ? visibleOrders.map((order) => (
            <tr
              key={order.id}
              className={selectedOrderId === order.id ? "order-row-selected" : ""}
              aria-selected={selectedOrderId === order.id}
              tabIndex={0}
              onClick={(event) => selectOrderFromRow(event, order.id)}
              onKeyDown={(event) => {
                if ((event.target as HTMLElement).closest("select, button, a, input")) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelectedOrderId((current) => current === order.id ? null : order.id);
                }
              }}
            >
              <td>
                <Link
                  href={`/kelola-pesanan/${encodeURIComponent(order.id)}`}
                  style={{ color: "#2563eb", textDecoration: "none" }}
                  title="Lihat Detail Pesanan"
                >
                  <strong>{order.id}</strong>
                </Link>
                <small>{new Date(order.createdAt).toLocaleDateString("id-ID")}</small>
              </td>
              <td>
                <strong>{order.customer}</strong>
                <small>{order.phone}</small>
              </td>
              <td>
                <strong>{order.service}</strong>
                <small>{order.weight} {order.unit ?? "kg"} · {formatRupiah(order.weight * order.pricePerKg)}</small>
              </td>
              <td>
                <select
                  className={`order-row-status ${getStatusClassName(order.status)}`}
                  aria-label={`Status pesanan ${order.id}`}
                  value={order.status}
                  onChange={(event) => updateStatus(order.id, event.target.value)}
                >
                  {!STATUSES.includes(order.status) && (
                    <option value={order.status}>{order.status}</option>
                  )}
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </td>
              <td>
                <div className="order-row-actions">
                  <button
                    type="button"
                    className="order-edit-button order-edit-row"
                    aria-label={`Edit pesanan ${order.id}`}
                    onClick={() => {
                      setFormError("");
                      setEditingOrder(order);
                      setIsFormOpen(true);
                    }}
                  >
                    <Pencil size={15} />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="order-delete-button order-delete-row"
                    aria-label={`Hapus pesanan ${order.id}`}
                    onClick={() => deleteOrder(order.id)}
                  >
                    <Trash2 size={15} />
                    Hapus
                  </button>
                </div>
              </td>
            </tr>
          )) : (
            <tr>
              <td className="order-empty" colSpan={5}>
                {!isLoaded
                  ? "Memuat pesanan..."
                  : orders.length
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
        <OrderModal
          onClose={() => {
            setIsFormOpen(false);
            setEditingOrder(null);
          }}
          onSubmit={saveOrder}
          formError={formError}
          saving={saving}
          services={catalogServices}
          order={editingOrder ?? undefined}
        />
      )}
    </>
  );
}
