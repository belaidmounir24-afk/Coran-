import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export interface ManagedFileEntry {
  name: string;
  sizeBytes: number;
  updatedAt: string;
}

export interface AdminAuthConfig {
  sessionSecret: Buffer;
  adminHashFile: string;
  storageDir: string;
}

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
const TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

export function resolveSafeFilePath(
  storageDir: string,
  filename: string
): string | null {
  if (!SAFE_FILENAME_REGEX.test(filename) || filename.includes('..')) {
    return null;
  }
  const baseDir = path.resolve(storageDir);
  const resolved = path.resolve(baseDir, filename);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscodeHash(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) {
    return false;
  }
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return false;
  }
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = crypto.scryptSync(passcode, salt, 64);
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyPlainPasscode(input: string, expected: string): boolean {
  const inputHash = crypto.createHash('sha256').update(input).digest();
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(inputHash, expectedHash);
}

export function signAdminToken(secret: Buffer): string {
  const payload = JSON.stringify({
    role: 'admin',
    exp: Date.now() + TOKEN_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyAdminToken(token: string, secret: Buffer): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }
  const [encoded, signature] = parts;
  if (!encoded || !signature) {
    return false;
  }
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    return (
      parsed.role === 'admin' &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
  }
}

export async function ensureStorageSeeded(storageDir: string): Promise<void> {
  const baseDir = path.resolve(storageDir);
  await fs.mkdir(baseDir, { recursive: true });

  const markerFile = path.join(baseDir, '.seeded');
  try {
    await fs.access(markerFile);
    return;
  } catch {
    // Seed initial sample files once for immediate verification
  }

  const samples: Array<{ name: string; content: string }> = [
    {
      name: 'surah-al-fatiha.txt',
      content:
        '1. سُورَةُ ٱلْفَاتِحَةِ\nبِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ (1)\nٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ (2)\n',
    },
    {
      name: 'surah-ar-rahman-excerpt.txt',
      content:
        '55. سُورَةُ الرَّحْمَٰن\nالرَّحْمَٰنُ (1) عَلَّمَ الْقُرْآنَ (2) خَلَقَ الْإِنسَانَ (3)\n',
    },
    {
      name: 'reading-notes.json',
      content: JSON.stringify(
        {
          title: 'ملاحظات القراءة',
          totalSurahs: 114,
          script: 'quran-uthmani',
        },
        null,
        2
      ),
    },
  ];

  for (const sample of samples) {
    const target = resolveSafeFilePath(baseDir, sample.name);
    if (target) {
      await fs.writeFile(target, sample.content, 'utf8');
    }
  }
  await fs.writeFile(markerFile, new Date().toISOString(), 'utf8');
}

export async function listManagedFiles(
  storageDir: string
): Promise<ManagedFileEntry[]> {
  const baseDir = path.resolve(storageDir);
  await fs.mkdir(baseDir, { recursive: true });
  const entries = await fs.readdir(baseDir, { withFileTypes: true });
  const results: ManagedFileEntry[] = [];

  for (const entry of entries) {
    if (!entry.isFile() || entry.name.startsWith('.')) {
      continue;
    }
    const target = resolveSafeFilePath(baseDir, entry.name);
    if (!target) {
      continue;
    }
    const stat = await fs.stat(target);
    results.push({
      name: entry.name,
      sizeBytes: stat.size,
      updatedAt: stat.mtime.toISOString(),
    });
  }

  return results.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveManagedFile(
  storageDir: string,
  filename: string,
  content: string
): Promise<ManagedFileEntry | null> {
  const target = resolveSafeFilePath(storageDir, filename);
  if (!target) {
    return null;
  }
  await fs.mkdir(path.resolve(storageDir), { recursive: true });
  await fs.writeFile(target, content, 'utf8');
  const stat = await fs.stat(target);
  return {
    name: filename,
    sizeBytes: stat.size,
    updatedAt: stat.mtime.toISOString(),
  };
}

export async function deleteSingleManagedFile(
  storageDir: string,
  filename: string
): Promise<boolean> {
  const target = resolveSafeFilePath(storageDir, filename);
  if (!target) {
    return false;
  }
  try {
    await fs.unlink(target);
    return true;
  } catch {
    return false;
  }
}

export async function deleteAllManagedFiles(
  storageDir: string
): Promise<number> {
  const baseDir = path.resolve(storageDir);
  await fs.mkdir(baseDir, { recursive: true });
  const entries = await fs.readdir(baseDir, { withFileTypes: true });
  let deletedCount = 0;

  for (const entry of entries) {
    if (!entry.isFile() || entry.name.startsWith('.')) {
      continue;
    }
    const target = resolveSafeFilePath(baseDir, entry.name);
    if (!target) {
      continue;
    }
    await fs.unlink(target);
    deletedCount += 1;
  }

  return deletedCount;
}
