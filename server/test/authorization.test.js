const test = require('node:test');
const assert = require('node:assert/strict');
const { mergeEffectivePermissions, canRemoveSuperAdmin, isPublicDocumentAccessible } = require('../utils/authorization');

test('effective permissions are the union of roles followed by overrides', () => {
  const permissions = mergeEffectivePermissions(
    ['dokumen.unggah', 'dokumen.kelola', 'aplikasi.kelola'],
    [
      { perm_key: 'dokumen.acc_final', allowed: true },
      { perm_key: 'dokumen.kelola', allowed: false },
    ],
  );
  assert.deepEqual(new Set(permissions), new Set(['dokumen.unggah', 'aplikasi.kelola', 'dokumen.acc_final']));
});

test('a super admin can be removed only when another super admin remains', () => {
  assert.equal(canRemoveSuperAdmin(0, true), false);
  assert.equal(canRemoveSuperAdmin(1, true), false);
  assert.equal(canRemoveSuperAdmin(2, true), true);
  assert.equal(canRemoveSuperAdmin(1, false), true);
});

test('only approved documents with the public flag are public', () => {
  assert.equal(isPublicDocumentAccessible({ status: 'approved', isPublic: 1 }), true);
  assert.equal(isPublicDocumentAccessible({ status: 'pending', isPublic: 1 }), false);
  assert.equal(isPublicDocumentAccessible({ status: 'approved', isPublic: 0 }), false);
});
