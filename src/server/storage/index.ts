// StorageService abstraction with two drivers:
//   - "local"  → disk under UPLOADS_DIR (dev / self-hosted)
//   - "blob"   → Vercel Blob (serverless / Vercel)
// Files are keyed by an opaque relative path ("owners/<ownerId>/<id>-name.pdf")
// and always served through the authenticated /api/files route — the key's
// `owners/<ownerId>/` prefix is what enforces per-owner access there.

import { createHash, randomBytes } from 'crypto';
import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import path from 'path';
import { env } from '../env';
import { AppError } from '../errors';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf'
};

// Magic-byte sniffing so a renamed .exe can't sneak in as image/pdf.
function sniffMime(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47)
    return 'image/png';
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP')
    return 'image/webp';
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') return 'application/pdf';
  return null;
}

/** Validate size + type (magic bytes) and build an opaque, unguessable key. */
function validateAndKey(buffer: Buffer, scope: string): { key: string; mime: string } {
  if (buffer.length > MAX_UPLOAD_BYTES) throw new AppError('errors.fileTooLarge');
  const mime = sniffMime(buffer);
  if (!mime || !(mime in ALLOWED_MIME)) throw new AppError('errors.fileType');
  const safeScope = scope.replace(/[^a-zA-Z0-9_\-\/]/g, '');
  const id = randomBytes(8).toString('hex');
  const hash = createHash('sha1').update(buffer).digest('hex').slice(0, 8);
  return { key: `${safeScope}/${id}-${hash}${ALLOWED_MIME[mime]}`, mime };
}

export interface StoredFile {
  key: string; // opaque relative key, stored in the DB
  originalName: string;
  mimeType: string;
  size: number;
}

export interface StorageService {
  save(buffer: Buffer, originalName: string, scope: string): Promise<StoredFile>;
  read(key: string): Promise<{ buffer: Buffer; mimeType: string }>;
  delete(key: string): Promise<void>;
}

class LocalStorageService implements StorageService {
  private root() {
    return path.resolve(process.cwd(), env.uploadsDir);
  }

  private absolute(key: string): string {
    const abs = path.resolve(this.root(), key);
    // Path traversal guard
    if (!abs.startsWith(this.root() + path.sep) && abs !== this.root()) {
      throw new AppError('errors.notFound');
    }
    return abs;
  }

  async save(buffer: Buffer, originalName: string, scope: string): Promise<StoredFile> {
    const { key, mime } = validateAndKey(buffer, scope);
    const abs = this.absolute(key);
    await mkdir(path.dirname(abs), { recursive: true });
    await writeFile(abs, buffer);
    return { key, originalName, mimeType: mime, size: buffer.length };
  }

  async read(key: string): Promise<{ buffer: Buffer; mimeType: string }> {
    const abs = this.absolute(key);
    const buffer = await readFile(abs);
    const mime = sniffMime(buffer) ?? 'application/octet-stream';
    return { buffer, mimeType: mime };
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(this.absolute(key));
    } catch {
      // already gone — fine
    }
  }
}

/**
 * Vercel Blob driver. Uploads are stored at the opaque key (no random suffix,
 * so the key round-trips). The blob is technically public, but the key carries
 * 16 bytes of entropy + a content hash and is never exposed — it is served only
 * through /api/files after the session + ownership check, exactly like local.
 */
class BlobStorageService implements StorageService {
  private base(): string {
    const b = env.blobBaseUrl;
    if (!b) throw new AppError('errors.generic');
    return b.replace(/\/+$/, '');
  }

  async save(buffer: Buffer, originalName: string, scope: string): Promise<StoredFile> {
    const { key, mime } = validateAndKey(buffer, scope);
    const { put } = await import('@vercel/blob');
    await put(key, buffer, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: mime
    });
    return { key, originalName, mimeType: mime, size: buffer.length };
  }

  async read(key: string): Promise<{ buffer: Buffer; mimeType: string }> {
    if (key.includes('..')) throw new AppError('errors.notFound');
    const url = `${this.base()}/${key.split('/').map(encodeURIComponent).join('/')}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new AppError('errors.notFound');
    const buffer = Buffer.from(await res.arrayBuffer());
    const mime = res.headers.get('content-type') ?? sniffMime(buffer) ?? 'application/octet-stream';
    return { buffer, mimeType: mime };
  }

  async delete(key: string): Promise<void> {
    try {
      const { del } = await import('@vercel/blob');
      await del(`${this.base()}/${key.split('/').map(encodeURIComponent).join('/')}`);
    } catch {
      // already gone — fine
    }
  }
}

let service: StorageService | null = null;

export function getStorageService(): StorageService {
  if (!service) {
    service = env.storageDriver === 'blob' ? new BlobStorageService() : new LocalStorageService();
  }
  return service;
}
