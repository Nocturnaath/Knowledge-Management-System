# C-BIJAK client

Frontend React + Vite untuk aplikasi C-BIJAK.

## Deployment

### GitHub Pages

Workflow `.github/workflows/deploy-pages.yml` membangun dan menerbitkan `client` saat ada perubahan ke branch `main`. Di repository settings, buka **Pages** dan pilih **GitHub Actions** sebagai build and deployment source. Jalankan workflow secara manual lewat tab **Actions** bila diperlukan.

Jika backend sudah tersedia, tambahkan repository variable `VITE_API_URL` di **Settings > Secrets and variables > Actions > Variables** dengan URL publik backend. Tanpa variable tersebut, frontend tetap bisa dibuka, tetapi fitur yang memerlukan API (misalnya login dan pengelolaan dokumen) tidak akan berfungsi.

### Vercel

Impor repository ke Vercel dan atur **Root Directory** ke `client`. Vercel akan mendeteksi Vite; `client/vercel.json` mengarahkan navigasi SPA ke `index.html`. Tambahkan environment variable `VITE_API_URL` dengan URL publik backend untuk mengaktifkan fitur API.
