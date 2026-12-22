
const express = require('express');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

// Koneksi Database
const db = require('./config/db');

// Rute
const authRoutes = require('./routes/auth');
const aplikasiRoutes = require('./routes/aplikasi');
const hakAksesRoutes = require('./routes/hakakses');
const dokumenRoutes = require('./routes/dokumen');
const {
  router: informasiRoutes,
  publicRouter: publicInformasiRoutes
} = require('./routes/informasi');
const kategoriRoutes = require('./routes/kategori');
const fileRoutes = require('./routes/file');

const app = express();
const PORT = process.env.PORT || 5000;

// Daftar alamat frontend yang diizinkan mengakses backend.
const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

// Izinkan localhost hanya ketika backend berjalan di development.
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.push(
    'http://localhost:5173',
    'http://127.0.0.1:5173'
  );
}

// Middleware CORS
app.use(cors({
  origin: (origin, callback) => {
    // Permintaan tanpa Origin, misalnya dari curl atau server-to-server.
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error('Akses dari origin ini tidak diizinkan oleh CORS.'));
  }
}));

app.use(express.json());

// Foto profil yang diunggah dapat diakses lewat /uploads/<nama-file>
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/aplikasi', aplikasiRoutes);
app.use('/api/hak-akses', hakAksesRoutes);
app.use('/api/dokumen', dokumenRoutes);
app.use('/api/informasi-umum', informasiRoutes);
app.use('/api/kategori', kategoriRoutes);

// File dokumen selalu melewati validasi kepemilikan/flag publik di server.
app.use('/document-files', fileRoutes);

// Rute autentikasi
app.use('/api/auth', authRoutes);
app.use('/api/public/documents', publicInformasiRoutes);

// Rute tes utama
app.get('/', (req, res) => {
  res.send('Server C-BIJAK berjalan dengan lancar!');
});

// Penanganan error
app.use((err, req, res, next) => {
  const message = err.code === 'LIMIT_FILE_SIZE'
    ? 'Ukuran foto maksimal 2MB.'
    : err.message;

  res.status(400).json({
    success: false,
    message
  });
});

// Jalankan server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server berjalan di port ${PORT}`);
});
