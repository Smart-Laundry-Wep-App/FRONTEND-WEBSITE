"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Header from "@/components/Header";
import { ProfileIcon, InputField } from "@/components/UI";
import { Mail, UserRound, Phone, MapPin, Shield, Check, Lock, Upload } from "lucide-react";
import api, { getAuthUser, setAuthUser } from "@/lib/api";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_FILE_BYTES,
  changePasswordSchema,
  profileSchema,
  type ChangePasswordFormValues,
  type ProfileFormValues,
} from "@/lib/schemas";

export default function ProfilAdmin() {
  const [role, setRole] = useState("Super Admin");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState("-");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", email: "", phone: "", branch: "" },
  });

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  useEffect(() => {
    let mounted = true;
    async function loadProfile() {
      try {
        const res = await api.get("/profile");
        const p = res?.data;
        if (mounted && p) {
          profileForm.reset({
            name: p.name || "",
            email: p.email || "",
            phone: p.phone || "",
            branch: p.branch || "",
          });
          setRole(p.role || "Super Admin");
          setAvatarUrl(p.avatar || null);
          setLastUpdated(p.lastUpdated || "Hari ini");
        }
      } catch (err: any) {
        const fallback = getAuthUser();
        if (mounted && fallback) {
          profileForm.reset({
            name: fallback.name || "",
            email: fallback.email || "",
            phone: fallback.phone || "",
            branch: fallback.branch || "",
          });
          setRole(fallback.role || "Super Admin");
          setAvatarUrl(fallback.avatar || null);
        } else if (mounted) {
          setError(err?.message || "Gagal memuat profil admin.");
        }
      }
    }
    loadProfile();
    return () => {
      mounted = false;
    };
  }, [profileForm]);

  const handleSave = async (values: ProfileFormValues) => {
    setError("");
    try {
      const res = await api.put("/profile", values);
      if (res?.data) {
        setAuthUser(res.data);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err?.message || "Gagal menyimpan profil admin.");
    }
  };

  const handleChangePassword = async (values: ChangePasswordFormValues) => {
    setPasswordError("");
    try {
      await api.put("/profile/change-password", {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.reset();
      setPasswordSaved(true);
      setTimeout(() => setPasswordSaved(false), 2500);
    } catch (err: any) {
      setPasswordError(err?.message || "Gagal mengubah kata sandi.");
    }
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadError("");
    setUploadMessage("");

    if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.type as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number])) {
      setUploadError("Format berkas harus JPG, PNG, atau WEBP.");
      return;
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_FILE_BYTES) {
      setUploadError("Ukuran berkas maksimum adalah 2 MB.");
      return;
    }

    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        credentials: "include",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
        },
        body: formData,
      });

      const uploadJson = await uploadRes.json().catch(() => null);
      if (!uploadRes.ok || !uploadJson?.data?.url) {
        throw new Error(uploadJson?.message || "Gagal mengunggah foto ke cloud storage.");
      }

      const cloudUrl = String(uploadJson.data.url);
      const profileRes = await api.put("/profile", { avatar: cloudUrl });
      setAvatarUrl(cloudUrl);
      if (profileRes?.data) {
        setAuthUser(profileRes.data);
      }
      setUploadMessage("Foto profil berhasil diunggah ke Vercel Blob dan disimpan.");
    } catch (err: any) {
      setUploadError(err?.message || "Gagal mengunggah foto profil.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const watchedName = profileForm.watch("name");
  const watchedEmail = profileForm.watch("email");

  return (
    <>
      <Header
        title="Profil Admin"
        subtitle="Kelola informasi akun, peran akses, foto profil cloud, dan kontak operasional administrator."
      />
      <section className="content profile-content">
        <div className="profile-container">
          <div className="profile-summary card">
            <div className="profile-summary-left">
              <div className="profile-wrap">
                <ProfileIcon avatarUrl={avatarUrl} />
                <span className="online-dot" />
              </div>
              <div className="profile-info">
                <div className="profile-name-row">
                  <h2>{watchedName || "Super Admin"}</h2>
                  <span className="profile-status-pill">Aktif</span>
                </div>
                <p>
                  <Mail size={16} /> {watchedEmail || "-"}
                </p>
                <small>Terakhir diperbarui: {lastUpdated}</small>

                <div style={{ marginTop: "10px", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarFileChange}
                    style={{ display: "none" }}
                    aria-label="Pilih berkas foto profil"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#1b22a7",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: uploadingAvatar ? "wait" : "pointer",
                    }}
                  >
                    <Upload size={14} />
                    {uploadingAvatar ? "Mengunggah..." : "Unggah Foto Profil (JPG/PNG/WEBP, maks 2 MB)"}
                  </button>
                </div>
                {uploadError && (
                  <p style={{ color: "#b91c1c", fontSize: "12px", marginTop: "6px" }}>{uploadError}</p>
                )}
                {uploadMessage && (
                  <p style={{ color: "#15803d", fontSize: "12px", marginTop: "6px" }}>{uploadMessage}</p>
                )}
              </div>
            </div>
          </div>

          <form className="profile-form card" onSubmit={profileForm.handleSubmit(handleSave)} noValidate>
            <div className="profile-card-heading">
              <h3>Informasi Pribadi &amp; Kontak</h3>
              <p>Perbarui data akun admin dan penugasan operasional outlet</p>
            </div>

            {error && (
              <p style={{ color: "#b91c1c", fontSize: "13px", marginBottom: "12px" }}>{error}</p>
            )}

            <div className="two-fields">
              <div>
                <InputField
                  label="Nama Lengkap"
                  icon={UserRound}
                  placeholder="Nama lengkap admin"
                  {...profileForm.register("name")}
                />
                {profileForm.formState.errors.name?.message && (
                  <p style={{ color: "#b91c1c", fontSize: "12px", marginTop: "4px" }}>
                    {profileForm.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div>
                <InputField
                  label="Email"
                  icon={Mail}
                  type="email"
                  placeholder="admin@scalaundry.id"
                  {...profileForm.register("email")}
                />
                {profileForm.formState.errors.email?.message && (
                  <p style={{ color: "#b91c1c", fontSize: "12px", marginTop: "4px" }}>
                    {profileForm.formState.errors.email.message}
                  </p>
                )}
              </div>
            </div>

            <label className="form-label">
              Role
              <div className="role-field">
                <Shield size={20} />
                {role}
              </div>
            </label>

            <div className="two-fields">
              <div>
                <InputField
                  label="Nomor WhatsApp / Kontak"
                  icon={Phone}
                  placeholder="0812xxxxxxxx"
                  {...profileForm.register("phone")}
                />
                {profileForm.formState.errors.phone?.message && (
                  <p style={{ color: "#b91c1c", fontSize: "12px", marginTop: "4px" }}>
                    {profileForm.formState.errors.phone.message}
                  </p>
                )}
              </div>
              <div>
                <InputField
                  label="Outlet"
                  icon={MapPin}
                  placeholder="Nama cabang outlet"
                  {...profileForm.register("branch")}
                />
                {profileForm.formState.errors.branch?.message && (
                  <p style={{ color: "#b91c1c", fontSize: "12px", marginTop: "4px" }}>
                    {profileForm.formState.errors.branch.message}
                  </p>
                )}
              </div>
            </div>

            <div className="profile-actions-row">
              <button type="submit" className="save-button" disabled={profileForm.formState.isSubmitting}>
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

          <form
            className="profile-form card"
            onSubmit={passwordForm.handleSubmit(handleChangePassword)}
            style={{ marginTop: "20px" }}
            noValidate
          >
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
              placeholder="Masukkan kata sandi saat ini"
              {...passwordForm.register("currentPassword")}
            />
            {passwordForm.formState.errors.currentPassword?.message && (
              <p style={{ color: "#b91c1c", fontSize: "12px", marginTop: "4px" }}>
                {passwordForm.formState.errors.currentPassword.message}
              </p>
            )}

            <div className="two-fields">
              <div>
                <InputField
                  label="Kata Sandi Baru"
                  icon={Lock}
                  type="password"
                  placeholder="Minimal 6 karakter"
                  {...passwordForm.register("newPassword")}
                />
                {passwordForm.formState.errors.newPassword?.message && (
                  <p style={{ color: "#b91c1c", fontSize: "12px", marginTop: "4px" }}>
                    {passwordForm.formState.errors.newPassword.message}
                  </p>
                )}
              </div>
              <div>
                <InputField
                  label="Konfirmasi Kata Sandi Baru"
                  icon={Lock}
                  type="password"
                  placeholder="Ulangi kata sandi baru"
                  {...passwordForm.register("confirmPassword")}
                />
                {passwordForm.formState.errors.confirmPassword?.message && (
                  <p style={{ color: "#b91c1c", fontSize: "12px", marginTop: "4px" }}>
                    {passwordForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>

            <div className="profile-actions-row">
              <button type="submit" className="save-button" disabled={passwordForm.formState.isSubmitting}>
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
