
import React from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import { AuthProvider, useAuth } from './context/AuthContext';

import Home from './pages/Home';
import Login from './pages/Login';
import Beranda from './pages/Beranda';
import Profile from './pages/Profile';
import DokumenSaya from './pages/DokumenSaya';
import UnggahDokumen from './pages/UnggahDokumen';
import Application from './pages/Aplikasi';
import Notifications from './pages/Notifications';
import DetailAplikasi from './pages/DetailAplikasi';
import Layout from './components/Layout';
import PersetujuanDokumen from './pages/PersetujuanDokumen';
import HakAkses from './pages/HakAkses';
import DokumenDivisi from './pages/DokumenDivisi';
import InformasiUmum from './pages/InformasiUmum';
import KelolaKategori from './pages/KelolaKategori';

function RoleRoute({ permission, permissions, children }) {
  const { user } = useAuth();
  const required = permissions || (permission ? [permission] : []);
  const allowedByPermission = required.length === 0 || required.some((item) => user?.permissions?.includes(item));
  return allowedByPermission
    ? children
    : <Navigate to="/profile" replace />;
}

// Mengatur route berdasarkan status login pengguna.
function AppRoutes() {
  const { user, loading } = useAuth();
  // Tunggu sampai status sesi login selesai diperiksa.
  if (loading) {
    return (
      <div
        style={{
          display: 'grid',
          placeItems: 'center',
          minHeight: '100vh'
        }}
      >
        Memuat sistem C-BIJAK...
      </div>
    );
  }

  return (
    <Routes>
      {/* Homepage: bisa diakses sebelum login */}
      <Route
        path="/"
        element={
          <Home />
        }
      />

      {/* Login: pengguna yang sudah login langsung ke beranda */}
      <Route
        path="/login"
        element={
          user
            ? <Navigate to="/dashboard" replace />
            : <Login />
        }
      />

      {/* Halaman setelah login menggunakan Layout dan sidebar */}
      <Route
        element={
          user
            ? <Layout />
            : <Navigate to="/" replace />
        }
      >
        <Route path="/dashboard" element={<Beranda />} />
        <Route path="/dokumen" element={<DokumenSaya />} />
        <Route path="/dokumen/upload" element={<RoleRoute permission="dokumen.unggah"><UnggahDokumen /></RoleRoute>} />
        <Route path="/dokumen-divisi" element={<DokumenDivisi />} />
        <Route path="/informasi" element={<InformasiUmum />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/notifikasi" element={<Notifications />} />
        <Route path="/aplikasi" element={<Application />} />
        <Route path="/aplikasi/:id" element={<DetailAplikasi />} />
        <Route
          path="/persetujuan-dokumen"
          element={
            <RoleRoute permissions={['review_dokumen', 'dokumen.acc_final']}>
              <PersetujuanDokumen />
            </RoleRoute>
          }
        />
        <Route
          path="/kelola-kategori"
          element={
            <RoleRoute permission="kelola_kategori">
              <KelolaKategori />
            </RoleRoute>
          }
        />
        <Route
          path="/hak-akses"
          element={
            <RoleRoute permission="hak_akses.kelola">
              <HakAkses />
            </RoleRoute>
          }
        />
      </Route>

      {/* Alamat yang tidak dikenal diarahkan sesuai status login */}
      <Route
        path="*"
        element={
          <Navigate
            to={user ? '/dashboard' : '/'}
            replace
          />
        }
      />
    </Routes>
  );
}

// Provider autentikasi membungkus seluruh aplikasi.
export default function App() {
  return (
    <AuthProvider>
      <Router basename={import.meta.env.BASE_URL}>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}