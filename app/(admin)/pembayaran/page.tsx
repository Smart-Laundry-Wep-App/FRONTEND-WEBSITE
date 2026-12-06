"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Header from "@/components/Header";
import {
  SearchBox,
  StatCard,
  Pills,
  EmptyTable,
  Pagination,
} from "@/components/UI";
import { Trash2, CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

function isBetween(day: Date, start: Date | null, end: Date | null) {
  if (!start || !end) return false;
  return day > start && day < end;
}

function formatDate(date: Date | null) {
  if (!date) return "";
  return `${String(date.getDate()).padStart(2, "0")} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`;
}

interface PaymentCalendarProps {
  anchorRef: RefObject<HTMLDivElement | null>;
  initialStart?: Date | null;
  initialEnd?: Date | null;
  onApply: (start: Date | null, end: Date | null) => void;
  onClose: () => void;
}

function PaymentCalendar({
  anchorRef,
  initialStart = null,
  initialEnd = null,
  onApply,
  onClose,
}: PaymentCalendarProps) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [start, setStart] = useState<Date | null>(initialStart);
  const [end, setEnd] = useState<Date | null>(initialEnd);
  const [hover, setHover] = useState<Date | null>(null);
  const [visible, setVisible] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (!anchorRef.current?.contains(event.target as Node)) onClose();
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [anchorRef, onClose]);

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => new Date(viewYear, viewMonth, index + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  function changeMonth(offset: number) {
    const date = new Date(viewYear, viewMonth + offset, 1);
    setViewYear(date.getFullYear());
    setViewMonth(date.getMonth());
  }

  function selectDay(date: Date) {
    if (!start || end) {
      setStart(date);
      setEnd(null);
      setHover(null);
    } else if (date < start) {
      setEnd(start);
      setStart(date);
    } else {
      setEnd(date);
    }
  }

  const effectiveEnd = end ?? hover;

  return (
    <div
      ref={popupRef}
      className={`cal-popup payment-calendar-popup${visible ? " cal-popup--open" : ""}`}
      role="dialog"
      aria-label="Pilih rentang tanggal pembayaran"
    >
      <div className="cal-main">
        <div className="cal-nav">
          <button type="button" className="cal-nav-btn" onClick={() => changeMonth(-1)} aria-label="Bulan sebelumnya">
            <ChevronLeft size={16} />
          </button>
          <span className="cal-nav-title">{MONTHS[viewMonth]} {viewYear}</span>
          <button type="button" className="cal-nav-btn" onClick={() => changeMonth(1)} aria-label="Bulan berikutnya">
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="cal-grid cal-dow-row">
          {DAYS.map((day) => <span key={day} className="cal-dow">{day}</span>)}
        </div>

        <div className="cal-grid">
          {cells.map((date, index) => {
            if (!date) return <span key={`empty-${index}`} className="cal-cell cal-cell--empty" />;
            const isStart = !!start && sameDay(date, start);
            const isEnd = !!end && sameDay(date, end);
            const isToday = sameDay(date, today);
            const isHoverEnd = !end && !!hover && sameDay(date, hover);
            const isMid = isBetween(date, start, effectiveEnd);
            return (
              <button
                key={date.toISOString()}
                type="button"
                className={[
                  "cal-cell",
                  isToday ? "cal-cell--today" : "",
                  isStart ? "cal-cell--start" : "",
                  isEnd || isHoverEnd ? "cal-cell--end" : "",
                  isMid ? "cal-cell--mid" : "",
                  isStart && (end || hover) ? "cal-cell--cap-left" : "",
                  isEnd || isHoverEnd ? "cal-cell--cap-right" : "",
                ].filter(Boolean).join(" ")}
                onClick={() => selectDay(date)}
                onMouseEnter={() => { if (start && !end) setHover(date); }}
                onMouseLeave={() => setHover(null)}
                aria-label={`${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`}
                aria-pressed={isStart || isEnd}
              >
                <span className="cal-day-num">{date.getDate()}</span>
              </button>
            );
          })}
        </div>

        <div className="cal-footer">
          <div className="cal-range-display">
            <span className={`cal-range-chip${start ? " cal-range-chip--filled" : ""}`}>
              {start ? formatDate(start) : "Dari tanggal"}
            </span>
            <span className="cal-range-arrow">→</span>
            <span className={`cal-range-chip${end ? " cal-range-chip--filled" : ""}`}>
              {end ? formatDate(end) : "Sampai tanggal"}
            </span>
          </div>
          <div className="cal-footer-actions">
            <button
              type="button"
              className="cal-btn-cancel"
              onClick={() => {
                onApply(null, null);
                onClose();
              }}
            >
              Reset
            </button>
            <button
              type="button"
              className="cal-btn-apply"
              disabled={!start}
              onClick={() => {
                onApply(start, end || start);
                onClose();
              }}
            >
              Terapkan
            </button>
          </div>
        </div>
      </div>
      <button type="button" className="cal-close" aria-label="Tutup kalender" onClick={onClose}>
        <X size={14} />
      </button>
    </div>
  );
}

import api from "@/lib/api";

interface PaymentItem {
  id: string;
  orderId: string;
  customer: string;
  amount: number;
  method: string;
  status: string;
  paidAt: string | null;
  referenceNumber?: string;
}

interface PaymentStats {
  formattedRevenue: string;
  formattedPending: string;
  paidCount: number;
  pendingCount: number;
}

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getPaymentStatusPillClass(status: string): string {
  switch (String(status || "").trim().toLowerCase()) {
    case "lunas":
      return "order-row-status--delivery";
    case "menunggu konfirmasi":
    case "menunggu pembayaran":
      return "order-row-status--ready";
    case "gagal":
      return "order-row-status--washing";
    case "belum bayar":
    default:
      return "order-row-status--pending";
  }
}

const PAYMENT_PILLS = ["Semua", "Belum Bayar", "Menunggu Konfirmasi", "Lunas", "Gagal"];

export default function Pembayaran() {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const calendarAnchorRef = useRef<HTMLDivElement>(null);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [stats, setStats] = useState<PaymentStats>({
    formattedRevenue: "Rp 0",
    formattedPending: "Rp 0",
    paidCount: 0,
    pendingCount: 0,
  });
  const [search, setSearch] = useState("");
  const [selectedPill, setSelectedPill] = useState("Semua");
  const [dateRange, setDateRange] = useState<{ start: Date | null; end: Date | null }>({
    start: null,
    end: null,
  });
  const [actionError, setActionError] = useState("");
  const [page, setPage] = useState(1);
  const perPage = 5;

  async function loadPayments(range = dateRange) {
    try {
      const params: Record<string, any> = { limit: 100 };
      if (range.start) {
        const s = new Date(range.start);
        s.setHours(0, 0, 0, 0);
        params.startDate = s.toISOString();
      }
      if (range.end) {
        const e = new Date(range.end);
        e.setHours(23, 59, 59, 999);
        params.endDate = e.toISOString();
      }
      const [listRes, statsRes] = await Promise.all([
        api.get("/payments", { params }),
        api.get("/payments/stats"),
      ]);
      if (Array.isArray(listRes?.data?.payments)) {
        setPayments(listRes.data.payments);
      }
      if (statsRes?.data) {
        setStats(statsRes.data);
      }
    } catch (err: any) {
      setActionError(err?.message || "Gagal memuat data pembayaran.");
    }
  }

  useEffect(() => {
    loadPayments();
  }, []);

  async function handleStatusChange(paymentId: string, newStatus: string) {
    setActionError("");
    try {
      await api.patch(`/payments/${encodeURIComponent(paymentId)}/status`, {
        status: newStatus,
      });
      await loadPayments();
    } catch (err: any) {
      setActionError(err?.message || "Gagal memperbarui status pembayaran.");
    }
  }

  async function handleDeletePayment(payment: PaymentItem) {
    setActionError("");
    if (!window.confirm(`Hapus data pembayaran ${payment.id} (${payment.orderId})?`)) return;
    try {
      await api.delete(`/payments/${encodeURIComponent(payment.id)}`);
      await loadPayments();
    } catch (err: any) {
      setActionError(err?.message || "Gagal menghapus data pembayaran.");
    }
  }

  const filteredPayments = payments.filter((payment) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      payment.id.toLowerCase().includes(q) ||
      payment.orderId.toLowerCase().includes(q) ||
      payment.customer.toLowerCase().includes(q) ||
      payment.method.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (selectedPill === "Semua") return true;
    return payment.status.toLowerCase() === selectedPill.toLowerCase();
  });

  const visiblePayments = filteredPayments.slice((page - 1) * perPage, page * perPage);

  return (
    <>
      <Header
        title="Pembayaran"
        subtitle="Verifikasi tagihan pelanggan dan pembayaran laundry"
      />

      <section className="content">
        <div className="payment-stats-row">
          <StatCard
            label="MENUNGGU PELUNASAN"
            value={stats.formattedPending}
            note={`${stats.pendingCount} Order`}
            icon="clock"
          />

          <StatCard
            label="LUNAS HARI INI"
            value={stats.formattedRevenue}
            note={`${stats.paidCount} Order`}
            icon="hand"
          />
        </div>

        <div className="payment-search-row">
          <SearchBox
            placeholder="Cari No Pembayaran, Nama Pelanggan"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <div className="payment-calendar-anchor" ref={calendarAnchorRef}>
            <button
              type="button"
              className="secondary-button payment-filter-btn"
              onClick={() => setCalendarOpen((open) => !open)}
              aria-expanded={calendarOpen}
              aria-haspopup="dialog"
            >
              <CalendarDays size={18} />
              {dateRange.start
                ? `${formatDate(dateRange.start)} - ${formatDate(dateRange.end || dateRange.start)}`
                : "Filter Tanggal"}
            </button>
            {calendarOpen && (
              <PaymentCalendar
                anchorRef={calendarAnchorRef}
                initialStart={dateRange.start}
                initialEnd={dateRange.end}
                onApply={(start, end) => {
                  const nextRange = { start, end };
                  setDateRange(nextRange);
                  setPage(1);
                  loadPayments(nextRange);
                }}
                onClose={() => setCalendarOpen(false)}
              />
            )}
          </div>
        </div>

        <Pills
          items={[
            `Semua (${payments.length})`,
            ...PAYMENT_PILLS.slice(1).map(
              (pill) =>
                `${pill} (${payments.filter((item) => item.status.toLowerCase() === pill.toLowerCase()).length})`
            ),
          ]}
          active={Math.max(0, PAYMENT_PILLS.indexOf(selectedPill))}
          onChange={(index) => {
            setSelectedPill(PAYMENT_PILLS[index]);
            setPage(1);
          }}
        />

        {actionError && (
          <p className="order-error" role="alert" style={{ marginBottom: "12px" }}>
            {actionError}
          </p>
        )}

        <EmptyTable
          headers={[
            "NO. ORDER",
            "PELANGGAN",
            "TOTAL",
            "STATUS",
            "PEMBAYARAN",
            "AKSI",
          ]}
          rows={0}
        >
          {visiblePayments.length > 0 ? (
            visiblePayments.map((p) => (
              <tr key={p.id}>
                <td>
                  <strong>{p.orderId}</strong>
                  <small>{p.paidAt ? new Date(p.paidAt).toLocaleString("id-ID") : "Menunggu konfirmasi"}</small>
                </td>
                <td>
                  <strong>{p.customer}</strong>
                  <small>{p.referenceNumber || "-"}</small>
                </td>
                <td>
                  <strong>{formatRupiah(p.amount)}</strong>
                </td>
                <td>
                  <select
                    className={`order-row-status ${getPaymentStatusPillClass(p.status)}`}
                    aria-label={`Status pembayaran ${p.id}`}
                    value={p.status}
                    onChange={(e) => handleStatusChange(p.id, e.target.value)}
                  >
                    {["Belum Bayar", "Menunggu Konfirmasi", "Lunas", "Gagal"].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <strong>{p.method}</strong>
                  <small>{p.id}</small>
                </td>
                <td>
                  <button
                    type="button"
                    className="order-delete-btn"
                    onClick={() => handleDeletePayment(p)}
                    aria-label={`Hapus pembayaran ${p.id}`}
                  >
                    <Trash2 size={14} strokeWidth={2} />
                    <span>Delete</span>
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
                Tidak ada data pembayaran yang sesuai kriteria pencarian.
              </td>
            </tr>
          )}
        </EmptyTable>

        <Pagination
          total={filteredPayments.length}
          perPage={perPage}
          page={page}
          onPageChange={setPage}
        />
      </section>
    </>
  );
}