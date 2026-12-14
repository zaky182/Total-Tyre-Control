# Tyre Management System — Mining / OTR

Aplikasi web manajemen siklus hidup ban OTR & Alat Berat Mining berbasis **HM (Hour Meter)** dan **CPH (IDR/HM)**.

## Fitur Utama
1. **Dashboard & Analisa Performa**: KPI stok ban, armada aktif, rata-rata CPH & umur ban, grafik perbandingan Projected CPH vs Actual CPH antar Brand, Pareto penyebab scrap, dan peringatan lapangan (Low RTD & Tekanan PSI).
2. **Unit & Diagram Posisi Ban Interaktif**: Visualisasi konfigurasi roda per tipe unit (`RIGID_DT_6`, `DT_10`, `DT_12`, `ADT_6`, `LOADER_4`, `GRADER_6`). Klik posisi roda untuk langsung **Pasang**, **Lepas**, atau **Rotasi** ban.
3. **Master Ban (Serial Number)**: Tracking OTD, RTD, Live HM, Projected Life, Actual/Projected CPH (IDR/HM), serta **Import & Export Excel (`.xlsx`)** termasuk template import.
4. **Inspeksi Rutin (Fleet Check)**: Antarmuka ramah HP untuk Tyreman mencatat tekanan angin (PSI), RTD (Kiri/Tengah/Kanan), dan temuan visual lapangan.
5. **Scrap & Failure Analysis**: Pencatatan ban scrap dengan kode kerusakan standar OTR, upload foto kerusakan, deteksi *Premature Failure*, dan analisa Pareto.
6. **Multi-user & Role**: `ADMIN` (Tyre Engineer), `TYREMAN` (Inspector), dan `VIEWER` (Plant Manager).

## Akun Demo Bawaan
- **Admin / Tyre Engineer**: `admin@ttcmining.id` / `admin123`
- **Tyreman / Inspector**: `tyreman@ttcmining.id` / `tyreman123`
- **Plant Manager (Viewer)**: `manager@ttcmining.id` / `viewer123`

## Cara Menjalankan Lokal
```bash
npm install
npm run db:setup
npm run dev
```
Buka `http://localhost:3000`.

## Deploy ke Dokploy
1. Push repository ini ke GitHub / GitLab / Gitea.
2. Di Dokploy, buat **Application** baru → pilih **Build Type: `Dockerfile`** (path: `Dockerfile`).
3. Tambahkan **Environment Variables**:
   - `DATABASE_URL=file:/app/data/ttc.db`
   - `AUTH_SECRET=ganti-dengan-string-acak-panjang`
   - `COOKIE_SECURE=true` *(set `true` jika sudah pakai domain HTTPS; `false` jika masih akses lewat IP HTTP)*
   - `DEMO_MODE=false` *(set `true` hanya untuk server Demo agar tombol login akun demo muncul; set `false` atau kosongkan di server klien produksi)*
   - `SEED_ON_BOOT=true` *(opsional, aman karena idempotent — hanya mengisi data awal jika database masih kosong)*
4. Tambahkan **2 Persistent Volumes** di menu **Advanced → Mounts** agar database dan foto scrap tidak hilang saat redeploy:
   - Volume 1: Mount Path `/app/data`
   - Volume 2: Mount Path `/app/public/uploads`
5. Di tab **Domains**, arahkan domain Anda ke Container Port `3000` (aktifkan HTTPS/Let's Encrypt), lalu klik **Deploy**.
