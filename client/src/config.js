// Satu alamat backend untuk semua halaman. Ubah lewat client/.env (VITE_API_URL) bila perlu.
export const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://127.0.0.1:5001' : '');
