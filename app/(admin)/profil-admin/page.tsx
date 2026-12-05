"use client";

import { useState, useEffect } from "react";
import Header from "@/components/Header";
import { ProfileIcon, InputField } from "@/components/UI";
import { Mail, UserRound, Phone, MapPin, Shield, Check } from "lucide-react";
import api, { getAuthUser, setAuthSession, getAuthToken } from "@/lib/api";

export default function ProfilAdmin() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Super Admin");
  const [phone, setPhone] = useState("");
  const [branch, setBranch] = useState("");
  const [lastUpdated, setLastUpdated] = useState("-");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    async function loadProfile() {
      try {
        const res = await api.get("/profile");
        const p = res?.data;
        if (mounted && p) {
          setName(p.name || "");
          setEmail(p.email || "");
          setRole(p.role || "Super Admin");
          setPhone(p.phone || "");
          setBranch(p.branch || "");
          setLastUpdated(p.lastUpdated || "Hari ini");
        }
      } catch (err: any) {
        const fallback = getAuthUser();
        if (mounted && fallback) {
          setName(fallback.name || "");
          setEmail(fallback.email || "");
          setRole(fallback.role || "Super Admin");
          setPhone(fallback.phone || "");
          setBranch(fallback.branch || "");
        } else if (mounted) {
          setError(err?.message || "Gagal memuat profil admin.");
        }
      }
    }
    loadProfile();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await api.put("/profile", { name, email, phone, branch });
      if (res?.data) {
        const token = getAuthToken();
        if (token) setAuthSession(token, res.data);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err?.message || "Gagal menyimpan profil admin.");
    }
  };

  return (
    <>
      <Header
        title="Profil Admin"
        subtitle="Kelola informasi akun, peran akses, dan kontak operasional administrator."
      />
      <section className="content profile-content">
        <div className="profile-container">
          <div className="profile-summary card">
            <div className="profile-summary-left">
              <div className="profile-wrap">
                <ProfileIcon />
                <span className="online-dot" />
              </div>
              <div className="profile-info">
                <div className="profile-name-row">
                  <h2>{name || "Super Admin"}</h2>
                  <span className="profile-status-pill">Aktif</span>
                </div>
                <p>
                  <Mail size={16} /> {email || "-"}
                </p>
                <small>Terakhir diperbarui: {lastUpdated}</small>
              </div>
            </div>
          </div>

          <form className="profile-form card" onSubmit={handleSave}>
            <div className="profile-card-heading">
              <h3>Informasi Pribadi &amp; Kontak</h3>
              <p>Perbarui data akun admin dan penugasan operasional outlet</p>
            </div>

            {error && (
              <p style={{ color: "#b91c1c", fontSize: "13px", marginBottom: "12px" }}>{error}</p>
            )}

            <div className="two-fields">
              <InputField
                label="Nama Lengkap"
                icon={UserRound}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama lengkap admin"
              />
              <InputField
                label="Email"
                icon={Mail}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@scalaundry.id"
              />
            </div>

            <label className="form-label">
              Role
              <div className="role-field">
                <Shield size={20} />
                {role}
              </div>
            </label>

            <div className="two-fields">
              <InputField
                label="Nomor WhatsApp / Kontak"
                icon={Phone}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
              />
              <InputField
                label="Outlet"
                icon={MapPin}
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="Nama cabang outlet"
              />
            </div>

            <div className="profile-actions-row">
              <button type="submit" className="save-button">
                {saved ? (
                  <>
                    <Check size={18} /> &nbsp; Perubahan Berhasil Disimpan!
                  </>
                ) : (
                  <>Simpan Perubahan</>
                )}
              </button>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
