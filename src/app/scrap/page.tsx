"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell, { CurrentUser } from "@/components/AppShell";
import { formatIdr, formatNumber } from "@/lib/ttc";
import { AlertTriangle, Camera, CheckCircle2, Image as ImageIcon, Printer } from "lucide-react";

interface DamageCode {
  id: string;
  code: string;
  name: string;
  category: string;
  isPremature: boolean;
}

interface ScrapEligibleTyre {
  id: string;
  serialNumber: string;
  brand: string;
  size: string;
  pattern: string;
  status: string;
  currentRtd: number;
  currentUnit: { unitCode: string; currentHm: number } | null;
  currentPosition: number | null;
}

interface ScrapItem {
  id: string;
  scrapDate: string;
  finalRtd: number;
  finalHm: number;
  finalCphIdr: number;
  isPremature: boolean;
  rootCause: string;
  photoUrl: string | null;
  position: number | null;
  tyre: { serialNumber: string; brand: string; size: string; pattern: string };
  damageCode: DamageCode;
  unit: { unitCode: string } | null;
  recordedBy: { name: string };
}

interface ParetoItem {
  code: string;
  name: string;
  count: number;
  isPremature: boolean;
  totalLossIdr: number;
}

export default function ScrapPage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [scraps, setScraps] = useState<ScrapItem[]>([]);
  const [pareto, setPareto] = useState<ParetoItem[]>([]);
  const [damageCodes, setDamageCodes] = useState<DamageCode[]>([]);
  const [eligibleTyres, setEligibleTyres] = useState<ScrapEligibleTyre[]>([]);

  // Form
  const [tyreId, setTyreId] = useState("");
  const [damageCodeId, setDamageCodeId] = useState("");
  const [unitHm, setUnitHm] = useState("");
  const [finalRtd, setFinalRtd] = useState("");
  const [rootCause, setRootCause] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const loadAll = useCallback(async () => {
    const [sRes, dRes, tRes] = await Promise.all([
      fetch("/api/scrap"),
      fetch("/api/damage-codes"),
      fetch("/api/tyres"),
    ]);
    const sData = await sRes.json();
    const dData = await dRes.json();
    const tData = await tRes.json();

    if (sData.scraps) setScraps(sData.scraps);
    if (sData.pareto) setPareto(sData.pareto);
    if (dData.damageCodes) {
      setDamageCodes(dData.damageCodes);
      if (!damageCodeId && dData.damageCodes.length > 0) {
        setDamageCodeId(dData.damageCodes[0].id);
      }
    }
    if (tData.tyres) {
      setEligibleTyres(
        tData.tyres.filter((t: ScrapEligibleTyre) => t.status !== "SCRAP")
      );
    }
  }, [damageCodeId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const canOperate = user?.role === "ADMIN" || user?.role === "TYREMAN";
  const selectedTyre = eligibleTyres.find((t) => t.id === tyreId);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const data = await res.json();
    setUploading(false);
    if (!res.ok) {
      alert(data.error || "Gagal upload foto.");
      return;
    }
    setPhotoUrl(data.url);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await fetch("/api/scrap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tyreId,
        damageCodeId,
        unitHm: unitHm ? Number(unitHm) : undefined,
        finalRtd: Number(finalRtd),
        rootCause,
        photoUrl: photoUrl || undefined,
      }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ type: "err", msg: data.error || "Gagal mencatat scrap." });
      return;
    }
    setFeedback({ type: "ok", msg: "Data Scrap & Failure Analysis berhasil dicatat." });
    setTyreId("");
    setFinalRtd("");
    setUnitHm("");
    setRootCause("");
    setPhotoUrl("");
    loadAll();
  }

  return (
    <AppShell onUserLoaded={setUser}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Scrap &amp; Failure Analysis
          </h1>
          <p className="text-sm text-slate-400">
            Pencatatan ban scrap, kode kerusakan OTR, dokumentasi foto, deteksi premature failure, dan analisa Pareto.
          </p>
        </div>

        {/* Pareto Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {pareto.slice(0, 3).map((p) => (
            <div
              key={p.code}
              className="p-4 rounded-2xl bg-slate-900 border border-slate-800"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400">{p.code}</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                    p.isPremature
                      ? "bg-red-500/20 text-red-300"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {p.isPremature ? "PREMATURE" : "NORMAL WEAR"}
                </span>
              </div>
              <p className="text-sm font-bold text-white mt-1">{p.name}</p>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>
                  Jumlah: <strong className="text-white">{p.count} Ban</strong>
                </span>
                {p.totalLossIdr > 0 && (
                  <span className="text-red-400 font-semibold">
                    Est. Loss {formatIdr(p.totalLossIdr)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form Scrap */}
          {canOperate && (
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-5 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 h-fit"
            >
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                <h2 className="text-base font-bold text-white">
                  Catat Ban Scrap Baru
                </h2>
              </div>

              {feedback && (
                <div
                  className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                    feedback.type === "ok"
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-red-500/15 border-red-500/40 text-red-300"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{feedback.msg}</span>
                </div>
              )}

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">
                    Pilih Ban (Aktif / Repair / Stok)
                  </label>
                  <select
                    required
                    value={tyreId}
                    onChange={(e) => {
                      setTyreId(e.target.value);
                      const found = eligibleTyres.find(
                        (x) => x.id === e.target.value
                      );
                      if (found) {
                        setFinalRtd(String(found.currentRtd));
                        setUnitHm(
                          found.currentUnit
                            ? String(found.currentUnit.currentHm)
                            : ""
                        );
                      }
                    }}
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="">-- Pilih Serial Number --</option>
                    {eligibleTyres.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.serialNumber} ({t.brand} {t.size} •{" "}
                        {t.currentUnit
                          ? `${t.currentUnit.unitCode} POS ${t.currentPosition}`
                          : t.status}
                        )
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">
                    Kode Kerusakan OTR
                  </label>
                  <select
                    required
                    value={damageCodeId}
                    onChange={(e) => setDamageCodeId(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    {damageCodes.map((dc) => (
                      <option key={dc.id} value={dc.id}>
                        {dc.code} — {dc.name} ({dc.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">
                      RTD Akhir (mm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={finalRtd}
                      onChange={(e) => setFinalRtd(e.target.value)}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  {selectedTyre?.currentUnit && (
                    <div>
                      <label className="block text-slate-400 mb-1">
                        HM Unit Saat Lepas
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={unitHm}
                        onChange={(e) => setUnitHm(e.target.value)}
                        className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">
                    Analisa Penyebab (Root Cause)
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={rootCause}
                    onChange={(e) => setRootCause(e.target.value)}
                    placeholder="Jelaskan lokasi kejadian, kondisi jalan/front, dan penyebab kerusakan..."
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">
                    Foto Kerusakan (Opsional, max 5MB)
                  </label>
                  <label className="cursor-pointer flex items-center justify-center gap-2 w-full p-3 rounded-xl border border-dashed border-slate-700 bg-slate-950 hover:border-amber-500 text-slate-300">
                    <Camera className="w-4 h-4 text-amber-400" />
                    <span>
                      {uploading
                        ? "Mengupload foto..."
                        : photoUrl
                        ? "Foto terupload — klik untuk ganti"
                        : "Ambil / Pilih Foto Kerusakan"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {photoUrl && (
                    <img
                      src={photoUrl}
                      alt="Preview kerusakan"
                      className="mt-2 w-full h-36 object-cover rounded-lg border border-slate-700"
                    />
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !tyreId}
                className="w-full py-2.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-sm"
              >
                {submitting ? "Menyimpan..." : "Konfirmasi Ban Scrap"}
              </button>
            </form>
          )}

          {/* Scrap History */}
          <div
            className={`${
              canOperate ? "lg:col-span-7" : "lg:col-span-12"
            } space-y-3`}
          >
            <h2 className="text-sm font-bold text-white">
              Daftar Ban Scrap ({scraps.length})
            </h2>
            {scraps.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row gap-4"
              >
                {s.photoUrl ? (
                  <a
                    href={s.photoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0"
                  >
                    <img
                      src={s.photoUrl}
                      alt={s.tyre.serialNumber}
                      className="w-full sm:w-28 h-28 object-cover rounded-xl border border-slate-700"
                    />
                  </a>
                ) : (
                  <div className="hidden sm:flex shrink-0 w-24 h-24 rounded-xl bg-slate-950 border border-slate-800 items-center justify-center text-slate-600">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white text-sm">
                        {s.tyre.serialNumber}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                          s.isPremature
                            ? "bg-red-500/20 text-red-300 border border-red-500/30"
                            : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        }`}
                      >
                        {s.isPremature ? "PREMATURE FAILURE" : "NORMAL WEAR"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">
                        {s.scrapDate.slice(0, 10)}
                      </span>
                      <a
                        href={`/scrap/${s.id}/print`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                      >
                        <Printer className="w-3 h-3" />
                        Berita Acara (PDF)
                      </a>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300">
                    {s.tyre.brand} {s.tyre.pattern} ({s.tyre.size}) •{" "}
                    <strong className="text-amber-400">
                      {s.damageCode.code} {s.damageCode.name}
                    </strong>
                  </p>

                  <p className="text-xs text-slate-400">{s.rootCause}</p>

                  <div className="pt-1 flex flex-wrap gap-3 text-[11px]">
                    <span className="text-slate-300">
                      Final HM:{" "}
                      <strong className="text-white">
                        {formatNumber(s.finalHm)} HM
                      </strong>
                    </span>
                    <span className="text-slate-300">
                      Final RTD:{" "}
                      <strong className="text-white">{s.finalRtd} mm</strong>
                    </span>
                    <span className="text-slate-300">
                      Final CPH:{" "}
                      <strong className="text-amber-400">
                        {formatIdr(s.finalCphIdr)}/HM
                      </strong>
                    </span>
                    {s.unit && (
                      <span className="text-slate-400">
                        Unit terakhir: {s.unit.unitCode} POS {s.position}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
