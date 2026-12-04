import './DocumentVersionEntry.css';

function formatVersionDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';

  return date.toLocaleString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function DocumentVersionEntry({ version }) {
  return (
    <div className="document-version-entry-content">
      <strong>
        V{version.version}. Deskripsi: {version.description || 'Tidak ada deskripsi.'}
      </strong>
      {version.hasChanges && (
        <div className="document-version-differences">
          <strong>
            Perubahan dibanding V{version.version - 1}:
          </strong>
          {version.changes?.length > 0 && (
            <ul>
              {version.changes.map((change, index) => (
                <li key={`${index}-${change}`}>{change}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <small>
        {version.uploader || 'Pengguna tidak diketahui'} ·{' '}
        {formatVersionDate(version.createdAt)}
      </small>
    </div>
  );
}
