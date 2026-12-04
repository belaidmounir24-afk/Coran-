import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  deleteAllManagedFiles,
  deleteSingleManagedFile,
  hashPasscode,
  listManagedFiles,
  resolveSafeFilePath,
  saveManagedFile,
  signAdminToken,
  verifyAdminToken,
  verifyPasscodeHash,
  verifyPlainPasscode,
} from './adminStorage';

test('resolveSafeFilePath blocks path traversal and invalid filenames', () => {
  const base = '/tmp/quran-storage';
  assert.equal(resolveSafeFilePath(base, '../etc/passwd'), null);
  assert.equal(resolveSafeFilePath(base, '..\\secret.txt'), null);
  assert.equal(resolveSafeFilePath(base, '/etc/passwd'), null);
  assert.equal(resolveSafeFilePath(base, '.hidden'), null);
  assert.equal(resolveSafeFilePath(base, 'surah-55.txt'), path.resolve(base, 'surah-55.txt'));
});

test('scrypt passcode hashing and HMAC admin tokens validate and reject tampering', () => {
  const hash = hashPasscode('quran-admin-2026');
  assert.equal(verifyPasscodeHash('quran-admin-2026', hash), true);
  assert.equal(verifyPasscodeHash('wrong-pass', hash), false);

  assert.equal(verifyPlainPasscode('secret123', 'secret123'), true);
  assert.equal(verifyPlainPasscode('secret124', 'secret123'), false);

  const secret = crypto.randomBytes(32);
  const token = signAdminToken(secret);
  assert.equal(verifyAdminToken(token, secret), true);
  assert.equal(verifyAdminToken(`${token}tampered`, secret), false);
  assert.equal(verifyAdminToken(token, crypto.randomBytes(32)), false);
});

test('managed file CRUD and deleteAllManagedFiles stay confined to storageDir', async () => {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'quran-admin-test-'));
  const storageDir = path.join(tmpRoot, 'managed');
  const outsideFile = path.join(tmpRoot, 'outside.txt');
  await fs.writeFile(outsideFile, 'must-remain', 'utf8');

  try {
    const saved = await saveManagedFile(storageDir, 'surah-55.txt', 'الرَّحْمَٰنُ');
    assert.ok(saved);
    assert.equal(saved.name, 'surah-55.txt');

    await saveManagedFile(storageDir, 'notes.json', '{"ok":true}');

    const listed = await listManagedFiles(storageDir);
    assert.equal(listed.length, 2);

    const removedOne = await deleteSingleManagedFile(storageDir, 'notes.json');
    assert.equal(removedOne, true);
    assert.equal((await listManagedFiles(storageDir)).length, 1);

    const deletedCount = await deleteAllManagedFiles(storageDir);
    assert.equal(deletedCount, 1);
    assert.equal((await listManagedFiles(storageDir)).length, 0);

    // Ensure file outside storageDir was never touched
    const outsideContent = await fs.readFile(outsideFile, 'utf8');
    assert.equal(outsideContent, 'must-remain');
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  }
});
