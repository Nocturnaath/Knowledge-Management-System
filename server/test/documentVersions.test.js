const test = require('node:test');
const assert = require('node:assert/strict');
const {
  compareDocumentVersions,
  fingerprintExtractedText,
} = require('../utils/documentVersions');

const baseVersion = {
  title: 'Panduan',
  category: 'Dokumen',
  description: 'Versi awal',
  fileName: 'panduan.pdf',
  extractedText: 'Baris lama',
  contentHash: 'first-hash',
};

test('reports descriptive metadata and extracted text differences', () => {
  const changes = compareDocumentVersions(baseVersion, {
    ...baseVersion,
    category: 'Panduan Teknis',
    extractedText: 'Baris baru',
    contentHash: 'second-hash',
  });

  assert.deepEqual(changes, {
    hasChanges: true,
    contentComparable: true,
    fileChanged: true,
    changes: [
      'Kategori berubah.',
      'Isi teks berubah: 1 baris ditambahkan, 1 baris dihapus.',
      'Baris ditambahkan: "Baris baru"',
      'Baris dihapus: "Baris lama"',
    ],
  });
});

test('reports when identical versions have no changes', () => {
  assert.deepEqual(
    compareDocumentVersions(baseVersion, { ...baseVersion }),
    {
      hasChanges: false,
      contentComparable: true,
      fileChanged: false,
      changes: [],
    },
  );
});

test('marks legacy versions without saved content as not comparable', () => {
  assert.deepEqual(
    compareDocumentVersions(
      { ...baseVersion, extractedText: '', contentHash: null },
      { ...baseVersion, extractedText: '', contentHash: null },
    ),
    {
      hasChanges: false,
      contentComparable: false,
      fileChanged: false,
      changes: [],
    },
  );
});

test('fingerprints equivalent extracted text despite whitespace differences', () => {
  assert.equal(
    fingerprintExtractedText('Isi dokumen\nbaris kedua'),
    fingerprintExtractedText('Isi dokumen   baris kedua'),
  );
});
