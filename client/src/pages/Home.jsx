
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  FileSpreadsheet,
  File,
  FileType,
  Search
} from 'lucide-react';
import { API_URL } from '../config';
import { useAuth } from '../context/AuthContext';
import './Home.css';
import SiteFooter from '../components/SiteFooter';
import DocumentVersionEntry from '../components/DocumentVersionEntry';

// Menentukan ikon berdasarkan ekstensi file
const getFileIcon = (fileName) => {
  const cleanFileName = fileName?.split(/[?#]/)[0] || '';
  const extension = cleanFileName.split('.').pop()?.toLowerCase();

  switch (extension) {
    case 'pdf':
      return { icon: FileType, className: 'pdf' };

    case 'doc':
    case 'docx':
      return { icon: FileText, className: 'word' };

    case 'xls':
    case 'xlsx':
      return { icon: FileSpreadsheet, className: 'excel' };

    default:
      return { icon: File, className: 'other' };
  }
};

// Logo kecil di pojok kiri atas
const Logo = () => (
  <div className="home-logo">
    <img src="/logo-cbijak.png" alt="Logo C-BIJAK" className="logo" />
    <span>Basis Informasi dan Jejak Aplikasi Kemayoran</span>
  </div>
);

/* ---------- Data fitur ---------- */
const fitur = [
  {
    icon: 'dokumen',
    judul: 'Kelola Dokumen dengan Mudah',
    teks: 'Upload, cari, dan kelola dokumen dengan cepat.'
  },
  {
    icon: 'divisi',
    judul: 'Akses Sesuai Divisi',
    teks: 'Hanya dapat mengakses dokumen dari divisi sendiri.'
  },
  {
    icon: 'info',
    judul: 'Informasi Umum',
    teks: 'Dapatkan informasi penting yang dapat diakses oleh semua.'
  }
];

/* ---------- Halaman Homepage ---------- */
export default function Home() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [publicDocuments, setPublicDocuments] = useState([]);
  const [search, setSearch] = useState('');
  const [publicDocumentsError, setPublicDocumentsError] = useState('');
  const [previewDocument, setPreviewDocument] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [versionHistory, setVersionHistory] = useState([]);
  const [versionHistoryLoading, setVersionHistoryLoading] = useState(false);
  const [versionHistoryError, setVersionHistoryError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      const params = new URLSearchParams();
      const searchTerm = search.trim();

      if (searchTerm) {
        params.set('search', searchTerm);
      }

      const queryString = params.toString();

      try {
        const response = await fetch(
          `${API_URL}/api/public/documents${queryString ? `?${queryString}` : ''}`,
          { signal: controller.signal }
        );
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Gagal memuat informasi umum.');
        }

        setPublicDocuments(data.dokumen || []);
        setPublicDocumentsError('');
      } catch (error) {
        if (error.name === 'AbortError') return;

        setPublicDocuments([]);
        setPublicDocumentsError(
          error.message || 'Gagal memuat informasi umum.'
        );
      }
    }, 250);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [search]);

  const masuk = () => {
    if (user) {
      const enteredAt = Number(
        sessionStorage.getItem('cbijak_landing_started_at') || 0
      );

      if (enteredAt && Date.now() - enteredAt <= 2 * 60 * 1000) {
        navigate('/dashboard');
        return;
      }

      logout();
    }

    navigate('/login');
  };

  useEffect(() => {
    if (!previewDocument?.id) return undefined;

    const controller = new AbortController();

    const loadVersionHistory = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/dokumen/public/${encodeURIComponent(
            previewDocument.id,
          )}/versions`,
          { signal: controller.signal },
        );
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Gagal memuat riwayat versi.');
        }

        setVersionHistory(data.versions || []);
      } catch (error) {
        if (!controller.signal.aborted) {
          setVersionHistoryError(
            error.message || 'Gagal memuat riwayat versi.',
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setVersionHistoryLoading(false);
        }
      }
    };

    loadVersionHistory();
    return () => controller.abort();
  }, [previewDocument?.id]);

  const openPreview = async (document) => {
    setPreviewDocument(document);
    setPreview(null);
    setPreviewError('');
    setPreviewLoading(true);
    setVersionHistory([]);
    setVersionHistoryError('');
    setVersionHistoryLoading(Boolean(document.id));

    const extension = document.fileName?.split('.').pop()?.toLowerCase();
    const fileUrl = `${API_URL}${document.fileUrl}`;

    try {
      if (extension === 'pdf') {
        setPreview({ type: 'pdf', url: fileUrl });
      } else if (
        extension === 'docx' ||
        extension === 'xls' ||
        extension === 'xlsx'
      ) {
        const response = await fetch(fileUrl);

        if (!response.ok) {
          throw new Error('File tidak dapat dibaca.');
        }

        const buffer = await response.arrayBuffer();

        if (extension === 'docx') {
          const mammoth = await import('mammoth');
          const result = await mammoth.convertToHtml({
            arrayBuffer: buffer
          });

          setPreview({ type: 'html', value: result.value });
        } else {
          const XLSX = await import('xlsx');
          const workbook = XLSX.read(buffer, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const html = XLSX.utils.sheet_to_html(
            workbook.Sheets[sheetName] || {}
          );

          setPreview({ type: 'html', value: html });
        }
      } else {
        throw new Error('Format file belum didukung untuk pratinjau.');
      }
    } catch (error) {
      setPreviewError(
        error.message || 'File tidak dapat dipratinjau.'
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const downloadPreview = async () => {
    if (!previewDocument?.fileUrl) return;

    const fileUrl = `${API_URL}${previewDocument.fileUrl}`;

    try {
      const response = await fetch(fileUrl);

      if (!response.ok) {
        throw new Error('File tidak dapat diunduh.');
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = objectUrl;
      link.download =
        previewDocument.fileName ||
        previewDocument.judul ||
        'dokumen';

      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      setPreviewError(
        error.message || 'File tidak dapat diunduh.'
      );
    }
  };

  return (
    <div className="home">
      {/* Header */}
      <header className="home-header">
        <Logo />
      </header>

      {/* Bagian utama */}
      <main className="hero">
        <div className="hero-text">
          <h1>Selamat Datang di Pusat Pengetahuan PPK Kemayoran</h1>

          <p>
            Temukan, kelola, dan manfaatkan berbagai dokumentasi,
            panduan, serta informasi terbaru di lingkungan PPK Kemayoran.
          </p>

          <button className="btn-masuk" onClick={masuk}>
            Masuk
          </button>
        </div>

        <div className="hero-art-wrap">
          <div className="hero-art" aria-hidden="true">
            <div className="hero-orbit hero-orbit-one">
              <span className="orbit-document" />
            </div>

            <div className="hero-orbit hero-orbit-two">
              <span className="orbit-folder" />
            </div>

            <div className="hero-orbit hero-orbit-three">
              <span className="orbit-document orbit-document-small" />
            </div>
          </div>

          {/* Informasi Umum Publik */}
          <section
            className="home-public-info"
            aria-labelledby="informasi-umum-title"
          >
            <h2 id="informasi-umum-title">Informasi Umum</h2>

            <p>Informasi publik yang dapat langsung diakses</p>

            <div className="home-public-list">
              {publicDocuments.map((document) => {
                const fileInfo = getFileIcon(
                  document.fileName ||
                  document.storedFileName ||
                  document.fileUrl
                );

                const FileIcon = fileInfo.icon;

                return (
                  <button
                    type="button"
                    className="home-public-document"
                    key={document.id}
                    onClick={() => openPreview(document)}
                  >
                    <span
                      className={`home-public-document-icon ${fileInfo.className}`}
                      aria-hidden="true"
                    >
                      <FileIcon size={22} strokeWidth={1.8} />
                    </span>

                    <span>
                      <strong>{document.judul}</strong>
                      <small>
                        • Oleh {document.pengunggah || 'C-bijak'}
                      </small>
                    </span>
                  </button>
                );
              })}

              {publicDocumentsError && (
                <p className="home-public-empty" role="status">
                  {publicDocumentsError}
                </p>
              )}

              {!publicDocumentsError && publicDocuments.length === 0 && (
                <p className="home-public-empty">
                  Belum ada informasi yang dipublikasikan.
                </p>
              )}
            </div>

            <label className="home-public-search">
              <Search size={19} strokeWidth={1.8} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari judul atau isi dokumen"
                aria-label="Cari judul atau isi dokumen"
              />
            </label>
          </section>
        </div>
      </main>

      {/* Fitur */}
      <section className="features">
        {fitur.map((f) => (
          <div className="feat" key={f.judul}>
            <div
              className={`feat-ico feat-ico-${f.icon}`}
              aria-hidden="true"
            />

            <div>
              <h3>{f.judul}</h3>
              <p>{f.teks}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Modal Pratinjau */}
      {previewDocument && (
        <div
          className="home-preview-backdrop"
          onClick={() => setPreviewDocument(null)}
        >
          <section
            className="home-preview-modal"
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <h2>{previewDocument.judul}</h2>

              <button
                type="button"
                onClick={() => setPreviewDocument(null)}
              >
                Tutup
              </button>
            </header>

            {previewLoading && (
              <p className="home-preview-message">
                Memuat pratinjau...
              </p>
            )}

            {previewError && (
              <p className="home-preview-message error">
                {previewError}
              </p>
            )}

            {!previewLoading &&
              !previewError &&
              preview?.type === 'pdf' && (
                <iframe
                  title={`Pratinjau ${previewDocument.judul}`}
                  src={preview.url}
                />
              )}

            {!previewLoading &&
              !previewError &&
              preview?.type === 'html' && (
                <div
                  className="home-preview-html"
                  dangerouslySetInnerHTML={{ __html: preview.value }}
                />
              )}

            <section
              className="home-preview-version-history"
              aria-label="Riwayat versi dokumen"
            >
              <h3>Riwayat Versi</h3>
              {versionHistoryLoading && <p>Memuat riwayat versi...</p>}
              {versionHistoryError && (
                <p className="error">{versionHistoryError}</p>
              )}
              {!versionHistoryLoading &&
                !versionHistoryError &&
                versionHistory.length === 0 && (
                  <p>Belum ada riwayat versi.</p>
                )}
              {versionHistory.map((version) => (
                <article key={version.id}>
                  <DocumentVersionEntry version={version} />
                </article>
              ))}
            </section>

            {previewDocument && (
              <button
                type="button"
                className="home-preview-download"
                onClick={downloadPreview}
              >
                Unduh File
              </button>
            )}
          </section>
        </div>
      )}

      <SiteFooter />
    </div>
  );
}
