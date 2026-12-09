# Data Trip — Dashboard & Sistem Rekomendasi Wisata

Website statis (HTML + CSS + JavaScript, tanpa build step) untuk Final Project ADS:
analisis data pariwisata **Bali, Yogyakarta, dan Malang** dari data TripAdvisor
(52.930 transaksi, 33.530 pengguna, 30 objek wisata, 2013–2022).

## Fitur
- **Dashboard interaktif** per rumusan masalah (RM1–RM4), dengan filter destinasi, kategori,
  jenis perjalanan, rentang tahun, dan opsi *tanpa kemungkinan duplikat*.
  - RM1: pangsa transaksi, tren tahunan, objek terpopuler
  - RM2: % puas & rata-rata rating per destinasi, sebaran rating
  - RM3: scatter ramai vs puas + korelasi Spearman (dihitung ulang sesuai filter)
  - RM4: pola bulanan, jenis perjalanan, asal wisatawan, negara asal, kategori objek
  - Tabel 30 objek wisata (bisa dicari & diurutkan)
- **Sistem rekomendasi** (bagian 14 notebook): bulan → musim, jenis perjalanan, kategori →
  skor kepuasan dengan rata-rata Bayesian (bobot *m* bisa diubah), peringkat destinasi,
  objek terbaik, label klaster, dan peringatan bila ulasan serupa < 30.
- **Tipologi objek K-Means (k = 5)** dan hasil evaluasi rekomendasi (latih 2013–2017, uji 2018–2019).
- Responsif (desktop & HP) dan mendukung mode gelap.

## Struktur
```
index.html            halaman utama
assets/style.css      tampilan
assets/app.js         logika dashboard & rekomendasi
assets/data.js        data agregat hasil pembersihan (dibuat oleh scripts/build_data.py)
scripts/build_data.py replikasi pembersihan notebook + ekspor data.js
.nojekyll             agar GitHub Pages menyajikan file apa adanya
```

## Deploy ke GitHub Pages
1. Buat repository baru di GitHub (mis. `dashboard-wisata`), lalu unggah **seluruh isi folder ini**
   ke root repository (via *Add file → Upload files*, atau git):
   ```bash
   git init
   git add .
   git commit -m "Dashboard wisata"
   git branch -M main
   git remote add origin https://github.com/USERNAME/dashboard-wisata.git
   git push -u origin main
   ```
2. Buka **Settings → Pages**. Pada *Build and deployment*, pilih **Source: Deploy from a branch**,
   **Branch: `main`**, folder **`/ (root)`**, lalu **Save**.
3. Tunggu 1–2 menit. Website tersedia di `https://USERNAME.github.io/dashboard-wisata/`.

Website juga bisa dibuka langsung dengan klik dua kali `index.html` (data dimuat lewat
`<script>`, bukan `fetch`, jadi tidak perlu server lokal). Grafik memakai Chart.js dari CDN
cdnjs, sehingga butuh koneksi internet.

## Memperbarui data
`assets/data.js` dibuat ulang dari 9 file Excel sumber (City, Continent, Country, Item, Mode,
User, Region, Transaction, Type):
```bash
pip install pandas openpyxl scikit-learn
python scripts/build_data.py PATH_KE_FOLDER_EXCEL assets/data.js
```
Skrip ini mengikuti langkah notebook: standardisasi kolom & teks, placeholder `-` → `Unknown`,
koreksi negara Georgia → United States, integrasi tabel (tanpa menghapus baris), penandaan
kemungkinan duplikat, feature engineering (Origin, Season, Satisfied, AttractionCategory),
K-Means k = 5, dan evaluasi sistem rekomendasi. Angka hasilnya sama dengan notebook
(mis. rata-rata rating 4,16; % puas Malang 85,4%, Bali 80,0%, Yogyakarta 72,9%).

## Catatan & batasan
- Pengguna unik (33.530) dihitung dari seluruh data; KPI lain mengikuti filter.
- Sistem rekomendasi memakai seluruh data (seperti notebook, `HAPUS_DUPLIKAT = False`) dan
  hanya berbasis ulasan masa lalu — tidak memperhitungkan harga, jarak, atau kapasitas objek.
- Data hanya memuat tahun & bulan kunjungan; transaksi 2020–2022 sangat sedikit (efek COVID).
