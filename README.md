# Latihan UAS Basis Data 2025 (FMIPA UGM KOM B)

Aplikasi web statis interaktif untuk berlatih menjawab seluruh 4 soal UAS Basis Data Tahun Akademik 2025/2026 (Drs. Medi, M.Kom, 100 menit, Buku Terbuka).

## Fitur Latihan

- **Timer Ujian 100 Menit & Pelacak Progres**: Simulasi waktu ujian dan status penyelesaian 4 soal yang tersimpan di browser (`localStorage`), dilengkapi mode terang dan mode gelap.
- **Soal 1 (Superkey & Candidate Key)**: Kuis pilihan Candidate Key (termasuk koreksi `{B,C}`), simulator algoritma closure (`X+`) langkah demi langkah, dan penjelajah 27 Superkey dengan filter ukuran serta pencarian.
- **Soal 2 (Bukti Formal FD)**: Latihan menyusun urutan 5 langkah bukti deduktif aturan Augmentation dan Decomposition.
- **Soal 3 (Uji Dekomposisi)**: Kuis diagnosis Lossless dan Dependency Preservation, simulasi Tabel Chase langkah demi langkah (Langkah 0 sampai 3), serta inspektor uji Ullman untuk proyeksi FD.
- **Soal 4 (Normalisasi KHS)**: Latihan menyaring 5 atribut turunan dan penjelajah 5 tahap normalisasi (UNF, 1NF, 2NF, 3NF, BCNF) beserta diagram skema relasional akhir.

## Menjalankan Secara Lokal

Cukup buka `index.html` di browser, atau jalankan server statis lokal:

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

## Cara Deploy ke GitHub Pages

1. Buat repository baru di GitHub (misalnya `latihan-uas-basdat-2025`), lalu inisialisasi git dan push file proyek dari folder ini:

```bash
git init
git add index.html styles.css app.js .nojekyll .gitignore .github/ README.md
git commit -m "Tambah web latihan UAS Basis Data 2025"
git branch -M main
git remote add origin https://github.com/<username>/<nama-repo>.git
git push -u origin main
```

2. Di GitHub repository, buka **Settings > Pages**.
3. Pada bagian **Build and deployment > Source**, pilih **GitHub Actions** (atau pilih **Deploy from a branch** -> `main` -> `/ (root)` jika tidak memakai workflow). Workflow `.github/workflows/deploy.yml` akan otomatis mempublikasikan situs statis ke `https://<username>.github.io/<nama-repo>/`.
