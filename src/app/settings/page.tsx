"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell, { CurrentUser } from "@/components/AppShell";
import { Users, ShieldAlert, Plus } from "lucide-react";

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

  // New User Form
  const [uForm, setUForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "TYREMAN",
  });

  // New Damage Code Form
  const [dForm, setDForm] = useState({
    code: "",
    name: "",
    category: "OPERATIONAL",
    isPremature: true,
    description: "",
  });

  const loadData = useCallback(async () => {
    const [uRes, dRes] = await Promise.all([
      fetch("/api/users"),
      fetch("/api/damage-codes"),
    ]);
    if (uRes.ok) {
      const uData = await uRes.json();
      setUsers(uData.users || []);
    }
    if (dRes.ok) {
      const dData = await dRes.json();
      setDamageCodes(dData.damageCodes || []);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(uForm),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Gagal menambah user.");
      return;
    }
    setUForm({ name: "", email: "", password: "", role: "TYREMAN" });
    loadData();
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
            Pengaturan Sistem (Admin)
          </h1>
          <p className="text-sm text-slate-400">
            Kelola akun pengguna (Admin, Tyreman, Viewer) dan kustomisasi kode kerusakan OTR.
          </p>
        </div>

        {user && user.role !== "ADMIN" ? (
          <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            Halaman ini khusus untuk role ADMIN / Tyre Engineer.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* User Management */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Users className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-bold text-white">
                  Manajemen Pengguna &amp; Role
                </h2>
              </div>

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
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{u.name}</p>
                      <p className="text-slate-400">{u.email}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-400 font-bold text-[10px]">
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* OTR Damage Codes */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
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
        )}
      </div>
    </AppShell>
  );
}
