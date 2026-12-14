"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { formatIdr, formatNumber } from "@/lib/ttc";
import { Printer, ArrowLeft, Disc3 } from "lucide-react";

interface CompanyInfo {
  companyName: string;
  siteName: string;
  logoUrl: string | null;
  address: string | null;
}

interface ScrapDetail {
  id: string;
  scrapDate: string;
  finalRtd: number;
  finalHm: number;
  finalCphIdr: number;
  isPremature: boolean;
  rootCause: string;
  photoUrl: string | null;
  position: number | null;
  tyre: {
    serialNumber: string;
    brand: string;
    size: string;
    pattern: string;
    compound: string;
    otd: number;
    minRtd: number;
    purchasePriceIdr: number;
    purchaseDate: string;
  };
  damageCode: {
    code: string;
    name: string;
    category: string;
  };
  unit: {
    unitCode: string;
    model: string;
    site: string;
  } | null;
  recordedBy: {
    name: string;
    role: string;
  };
}

export default function ScrapPrintPage() {
  const params = useParams<{ id: string }>();
  const [scrap, setScrap] = useState<ScrapDetail | null>(null);
  const [company, setCompany] = useState<CompanyInfo>({
    companyName: "PT Mining Operations",
    siteName: "Main Pit Site",
    logoUrl: null,
    address: null,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    Promise.all([
      fetch(`/api/scrap/${params.id}`).then((r) => r.json()),
      fetch("/api/company").then((r) => r.json()),
    ])
      .then(([sData, cData]) => {
        if (sData.scrap) setScrap(sData.scrap);
        else setError(sData.error || "Berita acara tidak ditemukan.");
        if (cData.company) setCompany(cData.company);
      })
      .catch(() => setError("Gagal memuat data berita acara."))
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-600 text-sm">
        Menyiapkan Berita Acara Scrap...
      </div>
    );
  }

  if (error || !scrap) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center gap-3 p-6 text-slate-700">
        <p className="text-sm font-semibold text-red-600">
          {error || "Data tidak ditemukan."}
        </p>
        <Link
          href="/scrap"
          className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
        >
          Kembali ke Halaman Scrap
        </Link>
      </div>
    );
  }

  const usableTread = Math.max(1, scrap.tyre.otd - scrap.tyre.minRtd);
  const remainingTread = Math.max(0, scrap.finalRtd - scrap.tyre.minRtd);
  const remainingPct = Math.min(100, Math.round((remainingTread / usableTread) * 100));
  const estLossIdr = scrap.isPremature
    ? Math.round((remainingTread / usableTread) * scrap.tyre.purchasePriceIdr)
    : 0;

  const docNo = `BA-SCRAP/${scrap.scrapDate.slice(0, 7).replace("-", "")}/${scrap.id
    .slice(-5)
    .toUpperCase()}`;

  return (
    <div className="min-h-screen bg-slate-200 py-6 px-4 print:bg-white print:p-0 text-slate-900">
      {/* Action Toolbar (Hidden when printing) */}
      <div className="max-w-[210mm] mx-auto mb-4 flex items-center justify-between gap-3 print:hidden">
        <Link
          href="/scrap"
          className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold flex items-center gap-1.5 shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </Link>
        <button
          onClick={() => window.print()}
          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-2 shadow-sm"
        >
          <Printer className="w-4 h-4" />
          Cetak / Simpan sebagai PDF
        </button>
      </div>

      {/* A4 Document Sheet */}
      <div className="max-w-[210mm] mx-auto bg-white shadow-xl print:shadow-none rounded-xl print:rounded-none p-8 sm:p-10 print:p-6 space-y-6 border border-slate-300 print:border-0">
        {/* Letterhead / Kop Surat */}
        <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
          <div className="flex items-center gap-3.5">
            {company.logoUrl ? (
              <img
                src={company.logoUrl}
                alt={company.companyName}
                className="w-14 h-14 object-contain rounded border border-slate-200 p-1"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-slate-900 flex items-center justify-center shrink-0">
                <Disc3 className="w-8 h-8 text-amber-400" />
              </div>
            )}
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 uppercase tracking-tight">
                {company.companyName}
              </h1>
              <p className="text-xs font-semibold text-slate-600">
                Site / Area: {company.siteName}
              </p>
              {company.address && (
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {company.address}
                </p>
              )}
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              BERITA ACARA SCRAP BAN
            </p>
            <p className="text-[11px] text-slate-500">
              Tyre Condemnation &amp; Failure Report
            </p>
            <p className="text-xs font-mono font-bold text-slate-800 mt-1">
              No: {docNo}
            </p>
            <p className="text-[11px] text-slate-600">
              Tanggal: {scrap.scrapDate.slice(0, 10)}
            </p>
          </div>
        </div>

        {/* Status Banner */}
        <div
          className={`p-3 rounded-lg border flex items-center justify-between text-xs ${
            scrap.isPremature
              ? "bg-red-50 border-red-300 text-red-900"
              : "bg-emerald-50 border-emerald-300 text-emerald-900"
          }`}
        >
          <div>
            <span className="font-bold uppercase">
              Klasifikasi:{" "}
              {scrap.isPremature
                ? "PREMATURE FAILURE (KERUSAKAN DINI)"
                : "NORMAL WEAR (HABIS NORMAL)"}
            </span>
          </div>
          <span className="font-mono font-bold">
            SN: {scrap.tyre.serialNumber}
          </span>
        </div>

        {/* Section 1: Tyre & Unit Identity */}
        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-1.5 rounded mb-2.5">
            1. Identitas Ban &amp; Unit Terakhir
          </h2>
          <table className="w-full text-xs border-collapse">
            <tbody>
              <tr className="border-b border-slate-200">
                <td className="py-1.5 text-slate-500 w-1/4">Serial Number</td>
                <td className="py-1.5 font-bold font-mono w-1/4">
                  {scrap.tyre.serialNumber}
                </td>
                <td className="py-1.5 text-slate-500 w-1/4">Unit Terakhir</td>
                <td className="py-1.5 font-bold w-1/4">
                  {scrap.unit
                    ? `${scrap.unit.unitCode} (${scrap.unit.model})`
                    : "-"}
                </td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="py-1.5 text-slate-500">Brand / Pattern</td>
                <td className="py-1.5 font-semibold">
                  {scrap.tyre.brand} / {scrap.tyre.pattern}
                </td>
                <td className="py-1.5 text-slate-500">Posisi Roda</td>
                <td className="py-1.5 font-semibold">
                  {scrap.position ? `POS ${scrap.position}` : "-"}
                </td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="py-1.5 text-slate-500">Ukuran / Compound</td>
                <td className="py-1.5 font-semibold">
                  {scrap.tyre.size} ({scrap.tyre.compound})
                </td>
                <td className="py-1.5 text-slate-500">Tanggal Beli</td>
                <td className="py-1.5 font-semibold">
                  {scrap.tyre.purchaseDate.slice(0, 10)}
                </td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="py-1.5 text-slate-500">Harga Beli (IDR)</td>
                <td className="py-1.5 font-bold">
                  {formatIdr(scrap.tyre.purchasePriceIdr)}
                </td>
                <td className="py-1.5 text-slate-500">Dicatat Oleh</td>
                <td className="py-1.5 font-semibold">{scrap.recordedBy.name}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Section 2: Performance & Financial Summary */}
        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-1.5 rounded mb-2.5">
            2. Ringkasan Performa &amp; Finansial Ban
          </h2>
          <div className="grid grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
              <span className="block text-[10px] text-slate-500 uppercase">
                Total Umur (Final HM)
              </span>
              <strong className="text-sm font-extrabold text-slate-900">
                {formatNumber(scrap.finalHm)} HM
              </strong>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
              <span className="block text-[10px] text-slate-500 uppercase">
                RTD Akhir / OTD
              </span>
              <strong className="text-sm font-extrabold text-slate-900">
                {scrap.finalRtd} / {scrap.tyre.otd} mm
              </strong>
              <span className="block text-[10px] text-slate-500">
                Sisa {remainingPct}% (Min {scrap.tyre.minRtd}mm)
              </span>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
              <span className="block text-[10px] text-slate-500 uppercase">
                Final CPH
              </span>
              <strong className="text-sm font-extrabold text-amber-700">
                {formatIdr(scrap.finalCphIdr)}/HM
              </strong>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
              <span className="block text-[10px] text-slate-500 uppercase">
                Est. Kerugian Sisa Tread
              </span>
              <strong
                className={`text-sm font-extrabold ${
                  estLossIdr > 0 ? "text-red-700" : "text-emerald-700"
                }`}
              >
                {estLossIdr > 0 ? formatIdr(estLossIdr) : "Rp 0"}
              </strong>
            </div>
          </div>
        </div>

        {/* Section 3: Failure Analysis & Photo */}
        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-1.5 rounded mb-2.5">
            3. Analisa Kerusakan &amp; Dokumentasi
          </h2>
          <div className="border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
            <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2">
              <span>
                Kode Kerusakan:{" "}
                <strong className="text-slate-900">
                  {scrap.damageCode.code} — {scrap.damageCode.name}
                </strong>
              </span>
              <span className="text-slate-500">
                Kategori: <strong>{scrap.damageCode.category}</strong>
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-bold text-slate-600 mb-1">
                Uraian Penyebab (Root Cause):
              </span>
              <p className="text-slate-800 leading-relaxed whitespace-pre-line">
                {scrap.rootCause}
              </p>
            </div>
            {scrap.photoUrl && (
              <div className="pt-2">
                <span className="block text-[11px] font-bold text-slate-600 mb-1.5">
                  Foto Bukti Kerusakan:
                </span>
                <img
                  src={scrap.photoUrl}
                  alt={`Foto kerusakan ${scrap.tyre.serialNumber}`}
                  className="max-h-64 rounded-lg border border-slate-300 object-contain"
                />
              </div>
            )}
          </div>
        </div>

        {/* Section 4: Approval Signatures */}
        <div className="pt-4">
          <p className="text-xs text-slate-600 mb-6">
            Demikian Berita Acara Scrap Ban ini dibuat dengan sebenar-benarnya
            sebagai dasar penghapusan aset ban operasional dan evaluasi
            pemeliharaan armada.
          </p>

          <div className="grid grid-cols-3 gap-6 text-center text-xs">
            <div>
              <p className="text-slate-500">Dibuat Oleh,</p>
              <p className="font-bold text-slate-800">Tyreman / Inspector</p>
              <div className="h-20 border-b border-slate-400 my-2" />
              <p className="font-semibold text-slate-900">
                {scrap.recordedBy.name}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Diperiksa Oleh,</p>
              <p className="font-bold text-slate-800">Tyre Engineer / Spv</p>
              <div className="h-20 border-b border-slate-400 my-2" />
              <p className="text-slate-500">( ................................... )</p>
            </div>
            <div>
              <p className="text-slate-500">Disetujui Oleh,</p>
              <p className="font-bold text-slate-800">Plant / Project Manager</p>
              <div className="h-20 border-b border-slate-400 my-2" />
              <p className="text-slate-500">( ................................... )</p>
            </div>
          </div>
        </div>

        {/* Document Footer */}
        <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
          <span>
            Tyre Management System — {company.companyName} ({company.siteName})
          </span>
          <span>Dicetak: {new Date().toISOString().slice(0, 10)}</span>
        </div>
      </div>
    </div>
  );
}
