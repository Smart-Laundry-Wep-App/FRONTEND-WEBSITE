"use client";

import { useState, useEffect } from "react";
import Header from "@/components/Header";
import { SearchBox, PrimaryButton, Pills, EmptyTable, Pagination } from "@/components/UI";
import { Plus, X, Send, Bell, CheckSquare, Square } from "lucide-react";
import api from "@/lib/api";

interface NotificationRow {
  id: string;
  orderId: string;
  title: string;
  message: string;
  recipient?: string;
  status: string;
  createdAt: string;
}

interface OrderOption {
  id: string;
  customer: string;
  phone: string;
  service: string;
  status: string;
}

export default function Notifikasi() {
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [orders, setOrders] = useState<OrderOption[]>([]);
  const [search, setSearch] = useState("");
  const [selectedPill, setSelectedPill] = useState("Semua");
  const [page, setPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sendMode, setSendMode] = useState<"orders" | "all">("orders");
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");
  const perPage = 5;

  async function loadData() {
    try {
      const [notifRes, orderRes] = await Promise.all([
        api.get("/notifications", { params: { limit: 100 } }),
        api.get("/orders", { params: { limit: 100 } }),
      ]);
      if (Array.isArray(notifRes?.data?.notifications)) {
        setNotifications(notifRes.data.notifications);
      }
      if (Array.isArray(orderRes?.data?.orders)) {
        setOrders(orderRes.data.orders);
      }
    } catch (err) {
      console.warn("Gagal memuat data notifikasi:", err);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openSendModal() {
    setFormError("");
    setSelectedOrderIds([]);
    setSendMode(orders.length > 0 ? "orders" : "all");
    setNewTitle("");
    setNewMessage("");
    setIsModalOpen(true);
    loadData();
  }

  function applySuggestedTemplate(nextIds: string[]) {
    if (nextIds.length === 1) {
      const ord = orders.find((o) => o.id === nextIds[0]);
      if (ord) {
        setNewTitle(`Update Pesanan #${ord.id}`);
        setNewMessage(
          `Halo ${ord.customer}, pesanan #${ord.id} (${ord.service}) Anda saat ini berstatus: ${ord.status}.`
        );
      }
    } else if (nextIds.length > 1) {
      setNewTitle("Update Pesanan #{orderId}");
      setNewMessage(
        "Halo {nama}, pesanan #{orderId} ({layanan}) Anda saat ini berstatus: {status}."
      );
    }
  }

  function toggleOrderSelection(orderId: string) {
    setFormError("");
    setSelectedOrderIds((prev) => {
      const exists = prev.includes(orderId);
      const next = exists ? prev.filter((id) => id !== orderId) : [...prev, orderId];
      if (!newTitle.trim() || newTitle.startsWith("Update Pesanan #")) {
        applySuggestedTemplate(next);
      }
      return next;
    });
  }

  function toggleSelectAllOrders() {
    setFormError("");
    if (selectedOrderIds.length === orders.length) {
      setSelectedOrderIds([]);
      return;
    }
    const allIds = orders.map((o) => o.id);
    setSelectedOrderIds(allIds);
    if (!newTitle.trim() || newTitle.startsWith("Update Pesanan #")) {
      applySuggestedTemplate(allIds);
    }
  }

  const notifPillOptions = ["Semua", "Terkirim", "Gagal"];
  const notifPillItems = notifPillOptions.map((pill) => {
    const count =
      pill === "Semua"
        ? notifications.length
        : notifications.filter((item) => String(item.status || "").toLowerCase() === pill.toLowerCase()).length;
    return `${pill} (${count})`;
  });

  const filtered = notifications.filter((item) => {
    if (selectedPill !== "Semua" && String(item.status || "").toLowerCase() !== selectedPill.toLowerCase()) {
      return false;
    }
    const q = search.trim().toLowerCase();
    return (
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.message.toLowerCase().includes(q) ||
      String(item.orderId || "").toLowerCase().includes(q) ||
      String(item.recipient || "").toLowerCase().includes(q) ||
      item.status.toLowerCase().includes(q)
    );
  });

  const visibleNotifications = filtered.slice((page - 1) * perPage, page * perPage);

  async function handleAddNotification(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    if (sendMode === "orders" && selectedOrderIds.length === 0) {
      setFormError("Pilih minimal satu Order ID atau ubah ke mode Broadcast Semua.");
      return;
    }
    if (!newTitle.trim() || !newMessage.trim()) {
      setFormError("Judul dan isi pesan notifikasi wajib diisi.");
      return;
    }

    setSending(true);
    try {
      const payload =
        sendMode === "orders"
          ? {
              orderIds: selectedOrderIds,
              title: newTitle.trim(),
              message: newMessage.trim(),
            }
          : {
              orderId: "ALL",
              title: newTitle.trim(),
              message: newMessage.trim(),
            };

      const res = await api.post("/notifications/send", payload);
      if (Array.isArray(res?.data?.notifications)) {
        setNotifications((prev) => [...res.data.notifications, ...prev]);
      } else if (res?.data) {
        setNotifications((prev) => [res.data, ...prev]);
      }
      setNewTitle("");
      setNewMessage("");
      setSelectedOrderIds([]);
      setIsModalOpen(false);
      setPage(1);
    } catch (err: any) {
      setFormError(err?.message || "Gagal mengirim notifikasi.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <Header
        title="Kelola Notifikasi"
        subtitle="Kelola pesan notifikasi otomatis, status pesanan, dan promo pelanggan"
      />
      <section className="content notification-content">
        <div className="toolbar notification-toolbar">
          <SearchBox
            placeholder="Cari Judul, Order ID, Pesan, atau Pelanggan..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <PrimaryButton icon={Plus} onClick={openSendModal}>
            Kirim Notifikasi
          </PrimaryButton>
        </div>

        <Pills
          items={notifPillItems}
          active={notifPillOptions.indexOf(selectedPill)}
          onChange={(index) => {
            setSelectedPill(notifPillOptions[index]);
            setPage(1);
          }}
        />

        <EmptyTable headers={["JUDUL & ORDER ID", "PESAN NOTIFIKASI", "TANGGAL", "STATUS"]} rows={0}>
          {visibleNotifications.length > 0 ? (
            visibleNotifications.map((r) => (
              <tr key={r.id}>
                <td style={{ minWidth: "200px" }}>
                  <strong>{r.title}</strong>
                  <small>
                    {r.orderId && r.orderId !== "ALL" ? `#${r.orderId} · ` : "Broadcast · "}
                    {r.recipient || `ID: ${r.id}`}
                  </small>
                </td>
                <td style={{ textAlign: "left", padding: "12px 20px", maxWidth: "420px" }}>
                  <p style={{ margin: 0, lineHeight: 1.4, color: "#334155" }}>{r.message}</p>
                </td>
                <td style={{ minWidth: "130px" }}>
                  <strong>
                    {new Date(r.createdAt).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    }).toUpperCase()}
                  </strong>
                </td>
                <td style={{ minWidth: "130px" }}>
                  <span className={`status ${r.status.toLowerCase().replaceAll(" ", "-")}`}>
                    {r.status}
                  </span>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={4} style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
                Belum ada data notifikasi.
              </td>
            </tr>
          )}
        </EmptyTable>

        <Pagination
          total={filtered.length}
          perPage={perPage}
          page={page}
          onPageChange={setPage}
        />
      </section>

      {isModalOpen && (
        <div
          className="om-overlay om-overlay--open"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div className="om-card om-card--open" role="dialog" style={{ maxWidth: "540px" }}>
            <div className="om-header">
              <div className="om-header-icon">
                <Bell size={22} />
              </div>
              <div className="om-header-copy">
                <h2>Kirim Notifikasi Pelanggan</h2>
                <p>Pilih Order ID tujuan atau broadcast ke semua pelanggan</p>
              </div>
              <button
                className="om-close"
                type="button"
                aria-label="Tutup"
                onClick={() => setIsModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddNotification} style={{ padding: "20px 24px" }}>
              {/* Mode Pemilihan Target */}
              <div style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
                <button
                  type="button"
                  onClick={() => setSendMode("orders")}
                  style={{
                    flex: 1,
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: sendMode === "orders" ? "#1e299d" : "#f8fafc",
                    color: sendMode === "orders" ? "#fff" : "#334155",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Pilih Order ID ({selectedOrderIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSendMode("all");
                    if (newTitle.startsWith("Update Pesanan #")) {
                      setNewTitle("");
                      setNewMessage("");
                    }
                  }}
                  style={{
                    flex: 1,
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: sendMode === "all" ? "#1e299d" : "#f8fafc",
                    color: sendMode === "all" ? "#fff" : "#334155",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Broadcast Semua
                </button>
              </div>

              {/* Daftar Order ID yang bisa dipilih */}
              {sendMode === "orders" && (
                <div style={{ marginBottom: "14px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "6px",
                    }}
                  >
                    <label style={{ fontSize: "13px", fontWeight: 600 }}>
                      Pilih Order ID Tujuan
                    </label>
                    {orders.length > 0 && (
                      <button
                        type="button"
                        onClick={toggleSelectAllOrders}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#1e299d",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                          padding: 0,
                        }}
                      >
                        {selectedOrderIds.length === orders.length
                          ? "Batal Pilih Semua"
                          : "Pilih Semua Order"}
                      </button>
                    )}
                  </div>
                  <div
                    style={{
                      maxHeight: "145px",
                      overflowY: "auto",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      padding: "6px",
                      background: "#f8fafc",
                    }}
                  >
                    {orders.length === 0 ? (
                      <div style={{ padding: "12px", fontSize: "12.5px", color: "#64748b", textAlign: "center" }}>
                        Belum ada pesanan dari pelanggan.
                      </div>
                    ) : (
                      orders.map((ord) => {
                        const checked = selectedOrderIds.includes(ord.id);
                        return (
                          <button
                            key={ord.id}
                            type="button"
                            onClick={() => toggleOrderSelection(ord.id)}
                            style={{
                              width: "100%",
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              padding: "7px 8px",
                              marginBottom: "4px",
                              borderRadius: "6px",
                              border: checked ? "1px solid #1e299d" : "1px solid transparent",
                              background: checked ? "#eef2ff" : "#fff",
                              textAlign: "left",
                              cursor: "pointer",
                            }}
                          >
                            {checked ? (
                              <CheckSquare size={16} color="#1e299d" />
                            ) : (
                              <Square size={16} color="#94a3b8" />
                            )}
                            <div style={{ flex: 1, fontSize: "12.5px", color: "#1e293b" }}>
                              <strong>{ord.id}</strong> · {ord.customer}{" "}
                              <span style={{ color: "#64748b" }}>
                                ({ord.service} · {ord.status})
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                  Judul Notifikasi
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Update Pesanan #ORD-8925"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontSize: "14px",
                  }}
                />
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                  Isi Pesan Notifikasi
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Tulis isi pesan notifikasi untuk pelanggan..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontSize: "14px",
                    fontFamily: "inherit",
                    resize: "vertical",
                  }}
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    color: "#991b1b",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    fontSize: "12.5px",
                    marginBottom: "14px",
                  }}
                >
                  {formError}
                </div>
              )}

              <div className="om-actions" style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="om-btn-cancel"
                  onClick={() => setIsModalOpen(false)}
                >
                  Batal
                </button>
                <button type="submit" className="om-btn-submit" disabled={sending}>
                  <Send size={16} />
                  {sending ? "Mengirim..." : "Kirim Sekarang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
