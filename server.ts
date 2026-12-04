import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  deleteAllManagedFiles,
  deleteSingleManagedFile,
  ensureStorageSeeded,
  hashPasscode,
  listManagedFiles,
  saveManagedFile,
  signAdminToken,
  verifyAdminToken,
  verifyPasscodeHash,
  verifyPlainPasscode,
} from './server/adminStorage.ts';

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORAGE_DIR = path.join(DATA_DIR, 'managed-files');
const ADMIN_HASH_FILE = path.join(DATA_DIR, '.admin-hash.json');

const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET
  ? crypto.createHash('sha256').update(process.env.ADMIN_SESSION_SECRET).digest()
  : crypto.randomBytes(32);

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

async function readClaimedHash(): Promise<string | null> {
  try {
    const raw = await fs.readFile(ADMIN_HASH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as { hash?: string };
    return typeof parsed.hash === 'string' && parsed.hash.length > 0
      ? parsed.hash
      : null;
  } catch {
    return null;
  }
}

async function isAdminConfigured(): Promise<boolean> {
  if (getEnvPasscode().length > 0) {
    return true;
  }
  const claimed = await readClaimedHash();
  return claimed !== null;
}

function extractBearerToken(req: Request): string | null {
  const header = req.header('authorization');
  if (!header) {
    return null;
  }
  const [scheme, token] = header.split(' ');
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
    return null;
  }
  return token.trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token || !verifyAdminToken(token, SESSION_SECRET)) {
    res.status(401).json({ error: 'غير مصرّح: يرجى تسجيل الدخول للإدارة' });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  await ensureStorageSeeded(STORAGE_DIR);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/admin/status', async (req: Request, res: Response) => {
    const configured = await isAdminConfigured();
    const token = extractBearerToken(req);
    const authenticated = Boolean(token && verifyAdminToken(token, SESSION_SECRET));
    res.json({ configured, authenticated });
  });

  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    if (getEnvPasscode().length > 0) {
      res.status(409).json({ error: 'تم تكوين رمز الإدارة عبر متغيرات البيئة' });
      return;
    }

    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 128) {
      res
        .status(400)
        .json({ error: 'يجب أن يتكون رمز الإدارة من 6 أحرف على الأقل' });
      return;
    }

    await fs.mkdir(DATA_DIR, { recursive: true });
    const hash = hashPasscode(passcode);

    try {
      await fs.writeFile(
        ADMIN_HASH_FILE,
        JSON.stringify({ hash, createdAt: new Date().toISOString() }),
        { encoding: 'utf8', flag: 'wx', mode: 0o600 }
      );
    } catch (err: unknown) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'EEXIST') {
        res.status(409).json({ error: 'تم إعداد رمز الإدارة مسبقاً' });
        return;
      }
      throw err;
    }

    const token = signAdminToken(SESSION_SECRET);
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const passcode =
      typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'يرجى إدخال رمز الإدارة' });
      return;
    }

    const envPasscode = getEnvPasscode();
    let valid = false;

    if (envPasscode.length > 0) {
      valid = verifyPlainPasscode(passcode, envPasscode);
    } else {
      const storedHash = await readClaimedHash();
      if (!storedHash) {
        res.status(400).json({ error: 'لم يتم إعداد رمز الإدارة بعد' });
        return;
      }
      valid = verifyPasscodeHash(passcode, storedHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'رمز الإدارة غير صحيح' });
      return;
    }

    const token = signAdminToken(SESSION_SECRET);
    res.json({ token });
  });

  app.get('/api/files', requireAdmin, async (_req: Request, res: Response) => {
    const files = await listManagedFiles(STORAGE_DIR);
    res.json({ files });
  });

  app.post('/api/files', requireAdmin, async (req: Request, res: Response) => {
    const filename =
      typeof req.body?.filename === 'string' ? req.body.filename.trim() : '';
    const content =
      typeof req.body?.content === 'string' ? req.body.content : '';

    if (!filename || !content || content.length > 500_000) {
      res.status(400).json({ error: 'اسم الملف أو المحتوى غير صالح' });
      return;
    }

    const saved = await saveManagedFile(STORAGE_DIR, filename, content);
    if (!saved) {
      res.status(400).json({ error: 'اسم الملف غير مسموح به' });
      return;
    }

    res.status(201).json({ file: saved });
  });

  app.delete('/api/files', requireAdmin, async (_req: Request, res: Response) => {
    const deletedCount = await deleteAllManagedFiles(STORAGE_DIR);
    res.json({ deletedCount, files: [] });
  });

  app.delete(
    '/api/files/:name',
    requireAdmin,
    async (req: Request, res: Response) => {
      const filename = String(req.params.name ?? '').trim();
      const deleted = await deleteSingleManagedFile(STORAGE_DIR, filename);
      if (!deleted) {
        res.status(404).json({ error: 'الملف غير موجود' });
        return;
      }
      res.json({ deleted: true });
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
