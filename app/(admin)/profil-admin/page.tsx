"use client";

import { useState, useEffect } from "react";
import Header from "@/components/Header";
import { ProfileIcon, InputField } from "@/components/UI";
import { Mail, UserRound, Phone, MapPin, Shield, Check, Lock } from "lucide-react";
import api, { getAuthUser, setAuthUser } from "@/lib/api";

export default function ProfilAdmin() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Super Admin");
  const [phone, setPhone] = useState("");
  const [branch, setBranch] = useState("");
  const [lastUpdated, setLastUpdated] = useState("-");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [passwordError, setPasswordError] = useState("");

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
        setAuthUser(res.data);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err?.message || "Gagal menyimpan profil admin.");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    if (!currentPassword || !newPassword) {
      setPasswordError("Kata sandi saat ini dan kata sandi baru wajib diisi.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    try {
      await api.put("/profile/change-password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSaved(true);
      setTimeout(() => setPasswordSaved(false), 2500);
    } catch (err: any) {
      setPasswordError(err?.message || "Gagal mengubah kata sandi.");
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

          <form className="profile-form card" onSubmit={handleChangePassword} style={{ marginTop: "20px" }}>
            <div className="profile-card-heading">
              <h3>Keamanan Akun &amp; Kata Sandi</h3>
              <p>Perbarui kata sandi administrator secara berkala</p>
            </div>

            {passwordError && (
              <p style={{ color: "#b91c1c", fontSize: "13px", marginBottom: "12px" }}>{passwordError}</p>
            )}

            <InputField
              label="Kata Sandi Saat Ini"
              icon={Lock}
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Masukkan kata sandi saat ini"
            />

            <div className="two-fields">
              <InputField
                label="Kata Sandi Baru"
                icon={Lock}
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
              />
              <InputField
                label="Konfirmasi Kata Sandi Baru"
                icon={Lock}
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi baru"
              />
            </div>

            <div className="profile-actions-row">
              <button type="submit" className="save-button">
                {passwordSaved ? (
                  <>
                    <Check size={18} /> &nbsp; Kata Sandi Diperbarui!
                  </>
                ) : (
                  <>Ubah Kata Sandi</>
                )}
              </button>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
