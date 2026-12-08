"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CircleUserRound, Clock3, ArrowRight, CheckCircle2 } from "lucide-react";
import api, { getAuthUser } from "@/lib/api";

interface HeaderProps {
  title?: string;
  subtitle?: string;
  hide?: boolean;
}

interface IncomingOrderNotification {
  id: string;
  customer: string;
  service: string;
  weight: number;
  unit?: string;
  totalAmount?: number;
  status: string;
  createdAt: string;
}

function isIncomingOrderStatus(status: string): boolean {
  const s = String(status || "").trim().toLowerCase();
  return s === "pending" || s === "antrean" || s === "menunggu" || s === "konfirmasi";
}

function formatTimeAgo(dateStr: string): string {
  const time = new Date(dateStr).getTime();
  if (Number.isNaN(time)) return "Baru saja";
  const diffMin = Math.max(0, Math.floor((Date.now() - time) / 60000));
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return new Date(dateStr).toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

export default function Header({ title, subtitle, hide = false }: HeaderProps) {
  const [adminName, setAdminName] = useState("Super Admin");
  const [incomingOrders, setIncomingOrders] = useState<IncomingOrderNotification[]>([]);
  const [notifTotal, setNotifTotal] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [hasNewPulse, setHasNewPulse] = useState(false);
  const prevCountRef = useRef<number | null>(null);
  const bellWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const user = getAuthUser();
    if (user?.name) {
      setAdminName(user.name);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function fetchRealtimeNotifications() {
      try {
        const [ordersRes, notifsRes] = await Promise.all([
          api.get("/orders", { params: { limit: 100 } }),
          api.get("/notifications", { params: { page: 1, limit: 1 } }).catch(() => null),
        ]);

        if (!mounted) return;

        const ordersList: IncomingOrderNotification[] = Array.isArray(ordersRes?.data?.orders)
          ? ordersRes.data.orders
          : [];
        const incoming = ordersList.filter((o) => isIncomingOrderStatus(o.status));
        setIncomingOrders(incoming);

        if (prevCountRef.current !== null && incoming.length > prevCountRef.current) {
          setHasNewPulse(true);
        }
        prevCountRef.current = incoming.length;

        const totalSent = Number(notifsRes?.data?.pagination?.total ?? 0);
        setNotifTotal(totalSent);
      } catch {
        // Abaikan error polling sementara agar header tetap stabil
      }
    }

    const initialTimer = window.setTimeout(fetchRealtimeNotifications, 60);
    const pollTimer = window.setInterval(fetchRealtimeNotifications, 5000);
    const onFocus = () => fetchRealtimeNotifications();
    const onOrderUpdate = () => fetchRealtimeNotifications();

    window.addEventListener("focus", onFocus);
    window.addEventListener("sca:orders-updated", onOrderUpdate);

    return () => {
      mounted = false;
      window.clearTimeout(initialTimer);
      window.clearInterval(pollTimer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("sca:orders-updated", onOrderUpdate);
    };
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (bellWrapperRef.current && !bellWrapperRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [dropdownOpen]);

  const badgeCount = incomingOrders.length;

  return (
    <header className={`page-header ${hide ? "header-empty" : ""}`}>
      {!hide && (
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      )}
      <div className="header-account">
        <div className="header-notification-wrap" ref={bellWrapperRef}>
          <button
            type="button"
            className={`header-notification-btn${hasNewPulse ? " is-pulsing" : ""}`}
            aria-label={`Notifikasi order masuk: ${badgeCount}`}
            aria-expanded={dropdownOpen}
            onClick={() => {
              setHasNewPulse(false);
              setDropdownOpen((open) => !open);
            }}
          >
            <Bell size={26} strokeWidth={1.9} />
            {badgeCount > 0 && (
              <em className="header-notification-badge">
                {badgeCount > 99 ? "99+" : badgeCount}
              </em>
            )}
          </button>

          {dropdownOpen && (
            <div className="header-notification-popover" role="dialog" aria-label="Notifikasi Order Masuk">
              <div className="header-notification-popover-head">
                <strong>Orderan Masuk Real-Time</strong>
                <span className="header-notification-count-pill">{badgeCount} Baru</span>
              </div>

              <div className="header-notification-popover-list">
                {incomingOrders.length > 0 ? (
                  incomingOrders.slice(0, 5).map((ord) => (
                    <Link
                      key={ord.id}
                      href="/kelola-pesanan"
                      className="header-notification-item"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <div className="header-notification-item-icon">
                        <Clock3 size={16} />
                      </div>
                      <div className="header-notification-item-body">
                        <div className="header-notification-item-top">
                          <strong>#{ord.id}</strong>
                          <small>{formatTimeAgo(ord.createdAt)}</small>
                        </div>
                        <p>
                          {ord.customer} · {ord.service}
                        </p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="header-notification-empty">
                    <CheckCircle2 size={20} />
                    <span>Semua orderan masuk sudah ditangani.</span>
                  </div>
                )}
              </div>

              <div className="header-notification-popover-foot">
                <Link href="/kelola-pesanan" onClick={() => setDropdownOpen(false)}>
                  Kelola Pesanan <ArrowRight size={13} />
                </Link>
                <Link href="/notifikasi" onClick={() => setDropdownOpen(false)}>
                  Notifikasi ({notifTotal}) <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          )}
        </div>

        <Link
          href="/profil-admin"
          aria-label="Buka Profil Admin"
          title="Profil Admin"
          style={{ color: "inherit", textDecoration: "none", display: "inline-flex", alignItems: "center" }}
        >
          <span><CircleUserRound size={28} strokeWidth={1.9} />{adminName}</span>
        </Link>
      </div>
    </header>
  );
}
