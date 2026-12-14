"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell, { CurrentUser } from "@/components/AppShell";
import {
  Users,
  ShieldAlert,
  Plus,
  KeyRound,
  Power,
  CheckCircle2,
  AlertTriangle,
  X,
  Building2,
  Upload,
} from "lucide-react";

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

interface DamageCodeItem {
  id: string;
  code: string;
  name: string;
  category: string;
  isPremature: boolean;
  description: string | null;
}

export default function SettingsPage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [damageCodes, setDamageCodes] = useState<DamageCodeItem[]>([]);

  // Own Change Password Form
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwdMsg, setPwdMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [pwdSaving, setPwdSaving] = useState(false);

  // Admin: Company Profile (White-Label)
  const [companyForm, setCompanyForm] = useState({
    companyName: "PT Mining Operations",
    siteName: "Main Pit Site",
    address: "",
    logoUrl: "" as string | null,
  });
  const [companyMsg, setCompanyMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [companySaving, setCompanySaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);

  // Admin: New User Form
  const [uForm, setUForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "TYREMAN",
  });
  const [userMsg, setUserMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Admin: Reset Password Modal
  const [resetTarget, setResetTarget] = useState<UserItem | null>(null);
  const [resetPwd, setResetPwd] = useState("");
  const [resetSaving, setResetSaving] = useState(false);

  // Admin: New Damage Code Form
  const [dForm, setDForm] = useState({
    code: "",
    name: "",
    category: "OPERATIONAL",
    isPremature: true,
    description: "",
  });

  const loadData = useCallback(async () => {
    const [uRes, dRes, cRes] = await Promise.all([
      fetch("/api/users"),
      fetch("/api/damage-codes"),
      fetch("/api/company"),
    ]);
    if (uRes.ok) {
      const uData = await uRes.json();
      setUsers(uData.users || []);
    }
    if (dRes.ok) {
      const dData = await dRes.json();
      setDamageCodes(dData.damageCodes || []);
    }
    if (cRes.ok) {
      const cData = await cRes.json();
      if (cData.company) {
        setCompanyForm({
          companyName: cData.company.companyName || "",
          siteName: cData.company.siteName || "",
          address: cData.company.address || "",
          logoUrl: cData.company.logoUrl || null,
        });
      }
    }
  }, []);

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    setCompanyMsg(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "company");
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const data = await res.json();
    setLogoUploading(false);
    if (!res.ok) {
      setCompanyMsg({ type: "err", text: data.error || "Gagal upload logo." });
      return;
    }
    setCompanyForm((prev) => ({ ...prev, logoUrl: data.url }));
  }

  async function handleSaveCompany(e: React.FormEvent) {
    e.preventDefault();
    setCompanySaving(true);
    setCompanyMsg(null);
    const res = await fetch("/api/company", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(companyForm),
    });
    const data = await res.json();
    setCompanySaving(false);
    if (!res.ok) {
      setCompanyMsg({ type: "err", text: data.error || "Gagal menyimpan profil perusahaan." });
      return;
    }
    setCompanyMsg({
      type: "ok",
      text: "Profil & logo perusahaan berhasil disimpan (akan tampil di Login, Sidebar, dan Kop Berita Acara Scrap).",
    });
  }

  useEffect(() => {
    if (user?.role === "ADMIN") {
      loadData();
    }
  }, [user, loadData]);

  async function handleChangeOwnPassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdMsg(null);
    if (pwdForm.newPassword.length < 6) {
      setPwdMsg({ type: "err", text: "Password baru minimal 6 karakter." });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdMsg({ type: "err", text: "Konfirmasi password baru tidak cocok." });
      return;
    }
    setPwdSaving(true);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      }),
    });
    const data = await res.json();
    setPwdSaving(false);
    if (!res.ok) {
      setPwdMsg({ type: "err", text: data.error || "Gagal mengganti password." });
      return;
    }
    setPwdMsg({ type: "ok", text: "Password akun Anda berhasil diperbarui." });
    setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
  }

  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    setUserMsg(null);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(uForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setUserMsg({ type: "err", text: data.error || "Gagal menambah user." });
      return;
    }
    setUserMsg({ type: "ok", text: `User ${uForm.name} berhasil ditambahkan.` });
    setUForm({ name: "", email: "", password: "", role: "TYREMAN" });
    loadData();
  }

  async function handleToggleActive(target: UserItem) {
    setUserMsg(null);
    const nextActive = !target.active;
    const res = await fetch(`/api/users/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: nextActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setUserMsg({ type: "err", text: data.error || "Gagal mengubah status user." });
      return;
    }
    setUserMsg({
      type: "ok",
      text: `Akun ${target.name} berhasil ${nextActive ? "diaktifkan kembali" : "dinonaktifkan"}.`,
    });
    loadData();
  }

  async function handleResetUserPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setResetSaving(true);
    setUserMsg(null);
    const res = await fetch(`/api/users/${resetTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: resetPwd }),
    });
    const data = await res.json();
    setResetSaving(false);
    if (!res.ok) {
      setUserMsg({ type: "err", text: data.error || "Gagal reset password." });
      return;
    }
    setUserMsg({
      type: "ok",
      text: `Password untuk ${resetTarget.name} berhasil direset.`,
    });
    setResetTarget(null);
    setResetPwd("");
  }

  async function handleAddDamageCode(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/damage-codes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dForm),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Gagal menambah kode kerusakan.");
      return;
    }
    setDForm({
      code: "",
      name: "",
      category: "OPERATIONAL",
      isPremature: true,
      description: "",
    });
    loadData();
  }

  return (
    <AppShell onUserLoaded={setUser}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Pengaturan Akun &amp; Sistem
          </h1>
          <p className="text-sm text-slate-400">
            Ubah password akun Anda, serta (khusus Admin) kelola pengguna dan kode kerusakan OTR.
          </p>
        </div>

        {/* Own Password Change (All Roles) */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 max-w-2xl">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <KeyRound className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold text-white">
              Ganti Password Saya
            </h2>
          </div>

          {pwdMsg && (
            <div
              className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                pwdMsg.type === "ok"
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                  : "bg-red-500/15 border-red-500/40 text-red-300"
              }`}
            >
              {pwdMsg.type === "ok" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{pwdMsg.text}</span>
            </div>
          )}

          <form
            onSubmit={handleChangeOwnPassword}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
          >
            <div>
              <label className="block text-slate-400 mb-1">Password Lama</label>
              <input
                type="password"
                required
                value={pwdForm.currentPassword}
                onChange={(e) =>
                  setPwdForm({ ...pwdForm, currentPassword: e.target.value })
                }
                placeholder="••••••••"
                className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">
                Password Baru (min 6)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={pwdForm.newPassword}
                onChange={(e) =>
                  setPwdForm({ ...pwdForm, newPassword: e.target.value })
                }
                placeholder="••••••••"
                className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">
                Ulangi Password Baru
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={pwdForm.confirmPassword}
                onChange={(e) =>
                  setPwdForm({ ...pwdForm, confirmPassword: e.target.value })
                }
                placeholder="••••••••"
                className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={pwdSaving}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold"
              >
                {pwdSaving ? "Menyimpan..." : "Simpan Password Baru"}
              </button>
            </div>
          </form>
        </div>

        {/* Admin Only Sections */}
        {user?.role === "ADMIN" && (
          <div className="space-y-6">
            {/* Company Branding / White-Label */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Building2 className="w-5 h-5 text-amber-400" />
                <div>
                  <h2 className="text-base font-bold text-white">
                    Profil &amp; Logo Perusahaan (White-Label)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Tampil otomatis pada Halaman Login, Sidebar, dan Kop Surat Berita Acara Scrap (PDF).
                  </p>
                </div>
              </div>

              {companyMsg && (
                <div
                  className={`p-3 rounded-xl border text-xs font-medium ${
                    companyMsg.type === "ok"
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-red-500/15 border-red-500/40 text-red-300"
                  }`}
                >
                  {companyMsg.text}
                </div>
              )}

              <form
                onSubmit={handleSaveCompany}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs"
              >
                {/* Logo Uploader */}
                <div className="md:col-span-4 flex flex-col items-center justify-center p-4 rounded-xl bg-slate-950 border border-slate-800 gap-3">
                  {companyForm.logoUrl ? (
                    <img
                      src={companyForm.logoUrl}
                      alt="Logo Perusahaan"
                      className="w-24 h-24 object-contain bg-white rounded-xl p-2 border border-slate-700"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-xl bg-slate-900 border border-dashed border-slate-700 flex items-center justify-center text-slate-500 text-[11px] text-center p-2">
                      Belum ada logo
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      {logoUploading ? "Mengupload..." : "Upload Logo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                    {companyForm.logoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setCompanyForm((prev) => ({ ...prev, logoUrl: null }))
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-red-500/15 text-red-300 font-semibold"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>

                {/* Company Fields */}
                <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">
                      Nama Perusahaan
                    </label>
                    <input
                      required
                      value={companyForm.companyName}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, companyName: e.target.value })
                      }
                      placeholder="Contoh: PT Tambang Sejahtera"
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">
                      Nama Site / Project
                    </label>
                    <input
                      required
                      value={companyForm.siteName}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, siteName: e.target.value })
                      }
                      placeholder="Contoh: Site Kalimantan Selatan"
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-400 mb-1">
                      Alamat / Keterangan Kop Surat (Opsional)
                    </label>
                    <input
                      value={companyForm.address}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, address: e.target.value })
                      }
                      placeholder="Jl. Hauling KM 12, Kec. ..., Kab. ..."
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end items-end">
                    <button
                      type="submit"
                      disabled={companySaving}
                      className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold"
                    >
                      {companySaving ? "Menyimpan..." : "Simpan Profil Perusahaan"}
                    </button>
                  </div>
                </div>
              </form>
            </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* User Management */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Users className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-bold text-white">
                  Manajemen Pengguna &amp; Role
                </h2>
              </div>

              {userMsg && (
                <div
                  className={`p-3 rounded-xl border text-xs font-medium ${
                    userMsg.type === "ok"
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-red-500/15 border-red-500/40 text-red-300"
                  }`}
                >
                  {userMsg.text}
                </div>
              )}

              <form onSubmit={handleAddUser} className="grid grid-cols-2 gap-2.5 text-xs">
                <input
                  required
                  placeholder="Nama Lengkap"
                  value={uForm.name}
                  onChange={(e) => setUForm({ ...uForm, name: e.target.value })}
                  className="p-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
                <input
                  required
                  type="email"
                  placeholder="Email"
                  value={uForm.email}
                  onChange={(e) => setUForm({ ...uForm, email: e.target.value })}
                  className="p-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
                <input
                  required
                  type="password"
                  minLength={6}
                  placeholder="Password (min 6)"
                  value={uForm.password}
                  onChange={(e) =>
                    setUForm({ ...uForm, password: e.target.value })
                  }
                  className="p-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
                <select
                  value={uForm.role}
                  onChange={(e) => setUForm({ ...uForm, role: e.target.value })}
                  className="p-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                >
                  <option value="ADMIN">ADMIN (Tyre Engineer)</option>
                  <option value="TYREMAN">TYREMAN (Inspector)</option>
                  <option value="VIEWER">VIEWER (Manager)</option>
                </select>
                <button
                  type="submit"
                  className="col-span-2 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Tambah User
                </button>
              </form>

              <div className="space-y-2 pt-2">
                {users.map((u) => {
                  const isSelf = u.id === user.id;
                  return (
                    <div
                      key={u.id}
                      className={`p-3 rounded-xl bg-slate-950 border text-xs space-y-2 ${
                        u.active ? "border-slate-800" : "border-red-500/30 opacity-75"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-white truncate">{u.name}</p>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                u.active
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : "bg-red-500/20 text-red-300"
                              }`}
                            >
                              {u.active ? "AKTIF" : "NONAKTIF"}
                            </span>
                          </div>
                          <p className="text-slate-400 truncate">{u.email}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-400 font-bold text-[10px] shrink-0">
                          {u.role}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 pt-1 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setResetPwd("");
                          }}
                          className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1"
                        >
                          <KeyRound className="w-3 h-3 text-amber-400" />
                          Reset Password
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 ${
                              u.active
                                ? "bg-red-500/15 hover:bg-red-500/25 text-red-300"
                                : "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300"
                            }`}
                          >
                            <Power className="w-3 h-3" />
                            {u.active ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* OTR Damage Codes */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 h-fit">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <ShieldAlert className="w-5 h-5 text-red-400" />
                <h2 className="text-base font-bold text-white">
                  Kode Kerusakan OTR (Scrap Codes)
                </h2>
              </div>

              <form
                onSubmit={handleAddDamageCode}
                className="grid grid-cols-2 gap-2.5 text-xs"
              >
                <input
                  required
                  placeholder="Kode (cth: OTR-10)"
                  value={dForm.code}
                  onChange={(e) => setDForm({ ...dForm, code: e.target.value })}
                  className="p-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
                <input
                  required
                  placeholder="Nama Kerusakan"
                  value={dForm.name}
                  onChange={(e) => setDForm({ ...dForm, name: e.target.value })}
                  className="p-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
                <select
                  value={dForm.category}
                  onChange={(e) =>
                    setDForm({ ...dForm, category: e.target.value })
                  }
                  className="p-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                >
                  <option value="OPERATIONAL">OPERATIONAL</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                  <option value="NORMAL_WEAR">NORMAL_WEAR</option>
                  <option value="MANUFACTURING">MANUFACTURING</option>
                </select>
                <label className="flex items-center gap-2 px-2 text-slate-300">
                  <input
                    type="checkbox"
                    checked={dForm.isPremature}
                    onChange={(e) =>
                      setDForm({ ...dForm, isPremature: e.target.checked })
                    }
                  />
                  Premature Failure
                </label>
                <button
                  type="submit"
                  className="col-span-2 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Kode Kerusakan
                </button>
              </form>

              <div className="space-y-2 pt-2 max-h-80 overflow-y-auto pr-1">
                {damageCodes.map((dc) => (
                  <div
                    key={dc.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">
                        <span className="text-amber-400">{dc.code}</span> —{" "}
                        {dc.name}
                      </p>
                      <p className="text-[11px] text-slate-400">{dc.category}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        dc.isPremature
                          ? "bg-red-500/20 text-red-300"
                          : "bg-emerald-500/20 text-emerald-300"
                      }`}
                    >
                      {dc.isPremature ? "Premature" : "Normal"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          </div>
        )}

        {/* Reset Password Modal (Admin) */}
        {resetTarget && (
          <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setResetTarget(null)}
          >
            <form
              onSubmit={handleResetUserPassword}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">
                  Reset Password User
                </h3>
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-400">
                Masukkan password baru untuk{" "}
                <strong className="text-white">{resetTarget.name}</strong> (
                {resetTarget.email}).
              </p>
              <input
                type="password"
                required
                minLength={6}
                autoFocus
                value={resetPwd}
                onChange={(e) => setResetPwd(e.target.value)}
                placeholder="Password baru (min 6 karakter)"
                className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resetSaving}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                >
                  {resetSaving ? "Menyimpan..." : "Simpan Password"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
