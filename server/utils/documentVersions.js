const crypto = require('crypto');

function countChangedLines(previousText, currentText) {
  const countLines = (text) => {
    const counts = new Map();
    for (const line of String(text || '').split(/\r?\n/)) {
      if (!line.trim()) continue;
      counts.set(line, (counts.get(line) || 0) + 1);
    }
    return counts;
  };

  const previousLines = countLines(previousText);
  const currentLines = countLines(currentText);
  let added = 0;
  let removed = 0;
  const addedLines = [];
  const removedLines = [];

  for (const [line, count] of currentLines) {
    const difference = Math.max(0, count - (previousLines.get(line) || 0));
    added += difference;
    if (difference) addedLines.push(line);
  }
  for (const [line, count] of previousLines) {
    const difference = Math.max(0, count - (currentLines.get(line) || 0));
    removed += difference;
    if (difference) removedLines.push(line);
  }

  return { added, removed, addedLines, removedLines };
}

function formatChangedLines(label, lines) {
  if (lines.length === 0) return [];

  const samples = lines.slice(0, 3).map((line) => {
    const normalizedLine = line.replace(/\s+/g, ' ').trim();
    const snippet = normalizedLine.length > 120
      ? `${normalizedLine.slice(0, 117)}...`
      : normalizedLine;
    return snippet ? `"${snippet}"` : '(baris kosong)';
  });
  const remaining = lines.length > samples.length ? ', dan lainnya' : '';

  return [`${label}: ${samples.join('; ')}${remaining}`];
}

function fingerprintExtractedText(text) {
  const normalizedText = String(text || '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
  return normalizedText
    ? crypto.createHash('sha256').update(normalizedText).digest('hex')
    : null;
}

function compareDocumentVersions(previous, current) {
  const changes = [];

  if (previous.title !== current.title) changes.push('Judul berubah.');
  if (previous.category !== current.category) changes.push('Kategori berubah.');
  if (previous.fileName !== current.fileName) changes.push('Nama file berubah.');

  const previousText = String(previous.extractedText || '');
  const currentText = String(current.extractedText || '');
  const hasPreviousContent = Boolean(previous.contentKey || previous.contentHash || previousText);
  const hasCurrentContent = Boolean(current.contentKey || current.contentHash || currentText);
  const contentComparable = hasPreviousContent && hasCurrentContent;
  let fileChanged = false;

  if (contentComparable) {
    const textChanged = previous.contentKey && current.contentKey
      ? previous.contentKey !== current.contentKey
      : previousText !== currentText;
    const rawFileChanged = Boolean(
      previous.contentHash &&
      current.contentHash &&
      previous.contentHash !== current.contentHash,
    );

    if (textChanged) {
      fileChanged = true;
      const { added, removed, addedLines, removedLines } = countChangedLines(
        previousText,
        currentText,
      );
      changes.push(
        added || removed
          ? `Isi teks berubah: ${added} baris ditambahkan, ${removed} baris dihapus.`
          : 'Isi teks berubah pada urutan atau formatnya.',
      );
      changes.push(...formatChangedLines('Baris ditambahkan', addedLines));
      changes.push(...formatChangedLines('Baris dihapus', removedLines));
    } else if (rawFileChanged) {
      fileChanged = true;
      changes.push('File berubah, tetapi teks yang dapat dibaca tetap sama.');
    }
  }

  return {
    hasChanges: changes.length > 0 || fileChanged,
    contentComparable,
    fileChanged,
    changes,
  };
}

module.exports = { compareDocumentVersions, fingerprintExtractedText };
