"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import Header from "@/components/Header";
import { StatCard, SearchBox, SecondaryButton, Pills, EmptyTable, Pagination } from "@/components/UI";
import { CalendarDays, Download, ChevronLeft, ChevronRight, X } from "lucide-react";
import api from "@/lib/api";

const MONTHS = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const DAYS   = ["Min","Sen","Sel","Rab","Kam","Jum","Sab"];

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
         a.getMonth()    === b.getMonth()    &&
         a.getDate()     === b.getDate();
}
function inRange(d: Date, start: Date | null, end: Date | null) {
  if (!start || !end) return false;
  const t = d.getTime();
  return t > Math.min(start.getTime(), end.getTime()) &&
         t < Math.max(start.getTime(), end.getTime());
}
function fmt(d: Date | null) {
  if (!d) return "";
  return `${String(d.getDate()).padStart(2,"0")} ${MONTHS[d.getMonth()].slice(0,3)} ${d.getFullYear()}`;
}

interface CalendarPopupProps {
  anchorRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onApplyRange: (start: Date | null, end: Date | null) => void;
}

function CalendarPopup({ anchorRef, onClose, onApplyRange }: CalendarPopupProps) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [start, setStart] = useState<Date | null>(null);
  const [end, setEnd] = useState<Date | null>(null);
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
      aria-label="Pilih rentang tanggal riwayat transaksi"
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
            const isMid = inRange(date, start, effectiveEnd);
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
              {start ? fmt(start) : "Dari tanggal"}
            </span>
            <span className="cal-range-arrow">→</span>
            <span className={`cal-range-chip${end ? " cal-range-chip--filled" : ""}`}>
              {end ? fmt(end) : "Sampai tanggal"}
            </span>
          </div>
          <div className="cal-footer-actions">
            <button
              type="button"
              className="cal-btn-cancel"
              onClick={() => {
                onApplyRange(null, null);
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
                onApplyRange(start, end);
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

interface TransactionRow {
  id: string;
  orderId: string;
  customer: string;
  phone: string;
  service: string;
  weight: number;
  amount: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  date: string;
}

interface ChartPoint {
  day: string;
  x: number;
  y: number;
  value: number;
  orders: number;
}

function buildSmoothCurvePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

  // Monotone Cubic Hermite (Fritsch-Carlson) so the curve passes through all points
  // without dipping below Rp 0 or overshooting peaks.
  const n = points.length;
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = points[i + 1].x - points[i].x;
    slopes.push(dx === 0 ? 0 : (points[i + 1].y - points[i].y) / dx);
  }

  const tangents: number[] = new Array(n).fill(0);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];

  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i++) {
    if (slopes[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / slopes[i];
      const b = tangents[i + 1] / slopes[i];
      const s = Math.hypot(a, b);
      if (s > 3) {
        const t = 3 / s;
        tangents[i] = t * a * slopes[i];
        tangents[i + 1] = t * b * slopes[i];
      }
    }
  }

  const d: string[] = [`M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`];
  for (let i = 0; i < n - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const dx = (p2.x - p1.x) / 3;
    const cp1x = p1.x + dx;
    const cp1y = Math.max(18, Math.min(132, p1.y + tangents[i] * dx));
    const cp2x = p2.x - dx;
    const cp2y = Math.max(18, Math.min(132, p2.y - tangents[i + 1] * dx));
    d.push(
      `C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
    );
  }
  return d.join(" ");
}

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

const TX_PILLS = ["Semua", "Belum Bayar", "Menunggu Konfirmasi", "Lunas", "Gagal"];

export default function RiwayatTransaksi() {
  const [calOpen, setCalOpen] = useState(false);
  const calendarAnchorRef = useRef<HTMLDivElement>(null);
  const closeCalendar = useCallback(() => setCalOpen(false), []);
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [chartPoints, setChartPoints] = useState<ChartPoint[]>([]);
  const [hoveredPoint, setHoveredPoint] = useState<ChartPoint | null>(null);
  const [dateRange, setDateRange] = useState<{ start: Date | null; end: Date | null }>({ start: null, end: null });
  const [search, setSearch] = useState("");
  const [selectedPill, setSelectedPill] = useState("Semua");
  const [page, setPage] = useState(1);
  const perPage = 5;

  useEffect(() => {
    let mounted = true;
    async function loadTransactions() {
      try {
        const [txRes, chartRes] = await Promise.all([
          api.get("/transactions", { params: { limit: 200 } }),
          api.get("/transactions/chart"),
        ]);
        if (mounted && Array.isArray(txRes?.data?.transactions)) {
          setTransactions(txRes.data.transactions);
        }
        if (mounted && chartRes?.data) {
          if (Array.isArray(chartRes.data.points)) {
            setChartPoints(chartRes.data.points);
          }
        }
      } catch (err) {
        console.warn("Gagal memuat riwayat transaksi:", err);
      }
    }
    loadTransactions();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredTransactions = transactions.filter((tx) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      tx.id.toLowerCase().includes(q) ||
      tx.orderId.toLowerCase().includes(q) ||
      tx.customer.toLowerCase().includes(q) ||
      String(tx.phone || "").includes(q) ||
      String(tx.paymentMethod || "").toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (selectedPill !== "Semua" && tx.paymentStatus.toLowerCase() !== selectedPill.toLowerCase()) {
      return false;
    }

    if (dateRange.start) {
      const txTime = new Date(tx.date).getTime();
      const startTime = new Date(dateRange.start).setHours(0, 0, 0, 0);
      const endTime = dateRange.end
        ? new Date(dateRange.end).setHours(23, 59, 59, 999)
        : new Date(dateRange.start).setHours(23, 59, 59, 999);
      if (txTime < startTime || txTime > endTime) return false;
    }

    return true;
  });

  const totalRevenue = transactions
    .filter((t) => t.paymentStatus === "Lunas")
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const highestAmount = transactions.reduce(
    (max, t) => Math.max(max, Number(t.amount) || 0),
    0,
  );

  const visibleTransactions = filteredTransactions.slice((page - 1) * perPage, page * perPage);

  // Bangun titik kurva halus membentang penuh (34..786 pada viewBox 820x155)
  const displayPoints: ChartPoint[] = (() => {
    if (chartPoints.length === 0) return [];
    const maxVal = Math.max(...chartPoints.map((p) => Number(p.value) || 0), 1);
    const total = chartPoints.length;
    return chartPoints.map((pt, idx) => {
      const x = total === 1 ? 410 : 34 + (idx / (total - 1)) * (786 - 34);
      const ratio = (Number(pt.value) || 0) / maxVal;
      const y = Number((132 - ratio * 108).toFixed(2));
      return { ...pt, x, y };
    });
  })();
  const smoothCurvePath = buildSmoothCurvePath(displayPoints);
  const smoothAreaPath =
    displayPoints.length >= 2
      ? `${smoothCurvePath} L ${displayPoints[displayPoints.length - 1].x.toFixed(2)} 138 L ${displayPoints[0].x.toFixed(2)} 138 Z`
      : "";
  const chartPeak = displayPoints.reduce((m, p) => Math.max(m, Number(p.value) || 0), 0);
  const txPillItems = TX_PILLS.map((pill) => {
    const count =
      pill === "Semua"
        ? transactions.length
        : transactions.filter((t) => t.paymentStatus.toLowerCase() === pill.toLowerCase()).length;
    return `${pill} (${count})`;
  });

  function handleDownload() {
    const headers = ["Tanggal", "No Transaksi", "No Order", "Pelanggan", "Telepon", "Metode", "Total", "Status"];
    const rows = filteredTransactions.map((t) => [
      new Date(t.date).toLocaleDateString("id-ID"),
      t.id,
      t.orderId,
      t.customer,
      t.phone || "-",
      t.paymentMethod,
      t.amount,
      t.paymentStatus,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `laporan-transaksi-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <>
      <Header title="Riwayat Transaksi" subtitle="Rekap lengkap arus kas, metode pembayaran, dan log transaksi pelanggan." />
      <section className="content history-content">
        <div className="stat-grid history-stats">
          <StatCard label="TOTAL OMSET LUNAS" value={formatRupiah(totalRevenue)} icon="hand" />
          <StatCard label="TOTAL TRANSAKSI" value={`${transactions.length} Transaksi`} icon="receipt" />
          <StatCard label="TRANSAKSI TERBESAR" value={formatRupiah(highestAmount)} icon="dollar" />
        </div>

        <div className="toolbar history-toolbar" style={{ position: "relative" }}>
          <SearchBox
            placeholder="Cari Riwayat Transaksi, No Pembayaran, Pelanggan..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <div className="payment-calendar-anchor" ref={calendarAnchorRef}>
            <SecondaryButton
              icon={CalendarDays}
              onClick={() => setCalOpen((v) => !v)}
              aria-expanded={calOpen}
              aria-haspopup="dialog"
            >
              TANGGAL
            </SecondaryButton>
            {calOpen && (
              <CalendarPopup
                anchorRef={calendarAnchorRef}
                onClose={closeCalendar}
                onApplyRange={(start, end) => {
                  setDateRange({ start, end });
                  setPage(1);
                }}
              />
            )}
          </div>

          <SecondaryButton icon={Download} onClick={handleDownload}>
            DOWNLOAD
          </SecondaryButton>
        </div>

        <div className="chart-card">
          <div className="chart-card-header">
            <div className="chart-label">TOTAL OMSET / PENDAPATAN</div>
            <div className="chart-header-badges">
              {chartPeak > 0 && (
                <span className="chart-peak-badge">Puncak: {formatRupiah(chartPeak)}</span>
              )}
              <span className="chart-badge">Grafik Arus Kas</span>
            </div>
          </div>
          <div className="chart">
            <div className="chart-y">
              <span>{chartPeak > 0 ? formatRupiah(chartPeak) : "Tinggi"}</span>
              <span>{chartPeak > 0 ? formatRupiah(Math.round(chartPeak * 0.66)) : "Sedang"}</span>
              <span>{chartPeak > 0 ? formatRupiah(Math.round(chartPeak * 0.33)) : "Rendah"}</span>
              <span>Rp 0</span>
            </div>
            <div className="chart-plot-col">
              <div className="chart-svg-wrap">
                <svg viewBox="0 0 820 155" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="txAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgba(37, 49, 182, 0.16)" />
                      <stop offset="100%" stopColor="rgba(37, 49, 182, 0.0)" />
                    </linearGradient>
                  </defs>
                  {/* Horizontal reference gridlines */}
                  {[24, 60, 96, 132].map((gy) => (
                    <line
                      key={gy}
                      x1="16"
                      y1={gy}
                      x2="804"
                      y2={gy}
                      stroke={gy === 132 ? "#dbe3f0" : "#edf1f7"}
                      strokeWidth="1"
                      strokeDasharray={gy === 132 ? undefined : "4 4"}
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  {hoveredPoint && (
                    <line
                      x1={hoveredPoint.x}
                      y1="16"
                      x2={hoveredPoint.x}
                      y2="138"
                      stroke="rgba(37, 49, 182, 0.25)"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                  {smoothAreaPath && (
                    <path
                      className="chart-area-reveal"
                      d={smoothAreaPath}
                      fill="url(#txAreaGrad)"
                    />
                  )}
                  {smoothCurvePath && (
                    <path
                      className="chart-line"
                      d={smoothCurvePath}
                      fill="none"
                      stroke="#2531b6"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                </svg>
                {displayPoints.map((pt, idx) => {
                  const prevVal = idx > 0 ? displayPoints[idx - 1].value : pt.value;
                  const isDip = pt.value <= 0 || (idx > 0 && pt.value < prevVal);
                  return (
                    <button
                      key={pt.day}
                      type="button"
                      className={`chart-dot ${isDip ? "chart-dot--dip" : "chart-dot--up"}`}
                      style={{
                        left: `${(pt.x / 820) * 100}%`,
                        top: `${(pt.y / 155) * 100}%`,
                      }}
                      aria-label={`${pt.day}: ${formatRupiah(pt.value)} (${pt.orders} transaksi)`}
                      onMouseEnter={() => setHoveredPoint(pt)}
                      onMouseLeave={() => setHoveredPoint(null)}
                      onFocus={() => setHoveredPoint(pt)}
                      onBlur={() => setHoveredPoint(null)}
                    />
                  );
                })}
                {hoveredPoint && (
                  <div
                    className="chart-tooltip"
                    style={{
                      left: `${Math.min(86, Math.max(14, (hoveredPoint.x / 820) * 100))}%`,
                      top: `${Math.max(22, (hoveredPoint.y / 155) * 100)}%`,
                    }}
                  >
                    <strong>{hoveredPoint.day}</strong> · {formatRupiah(hoveredPoint.value)} ({hoveredPoint.orders} order)
                  </div>
                )}
              </div>
              {displayPoints.length > 0 && (
                <div className="chart-x-labels">
                  {displayPoints.map((pt) => (
                    <span
                      key={pt.day}
                      style={{ left: `${(pt.x / 820) * 100}%` }}
                    >
                      {pt.day}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <Pills
          items={txPillItems}
          active={TX_PILLS.indexOf(selectedPill)}
          onChange={(index) => {
            setSelectedPill(TX_PILLS[index]);
            setPage(1);
          }}
        />

        <EmptyTable headers={["TANGGAL", "NO. TRANSAKSI", "PELANGGAN", "METODE PEMBAYARAN", "STATUS"]} rows={0}>
          {visibleTransactions.length > 0 ? (
            visibleTransactions.map((tx) => (
              <tr key={tx.id}>
                <td>
                  <strong>
                    {new Date(tx.date).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </strong>
                  <small>
                    {new Date(tx.date).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    WIB
                  </small>
                </td>
                <td>
                  <strong>{tx.id}</strong>
                  <small>Order: {tx.orderId}</small>
                </td>
                <td>
                  <strong>{tx.customer}</strong>
                  <small>{tx.phone || "-"}</small>
                </td>
                <td>
                  <strong>{tx.paymentMethod}</strong>
                  <small>{formatRupiah(tx.amount)}</small>
                </td>
                <td>
                  <span className={`status ${tx.paymentStatus.toLowerCase().replaceAll(" ", "-")}`}>
                    {tx.paymentStatus}
                  </span>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={5} style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
                Belum ada riwayat transaksi.
              </td>
            </tr>
          )}
        </EmptyTable>

        <Pagination
          total={filteredTransactions.length}
          perPage={perPage}
          page={page}
          onPageChange={setPage}
        />
      </section>
    </>
  );
}
