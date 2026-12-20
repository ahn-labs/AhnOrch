import { access, mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Concert } from './types.ts';

const CONTENT_TYPE_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function sanitizeBaseName(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function guessExtFromUrl(url: string): string {
  const pathOnly = url.split('?')[0].toLowerCase();
  if (pathOnly.endsWith('.png')) return '.png';
  if (pathOnly.endsWith('.webp')) return '.webp';
  if (pathOnly.endsWith('.gif')) return '.gif';
  return '.jpg';
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function downloadSinglePoster(
  concert: Concert,
  postersDir: string,
  existingByBase: Map<string, string>,
): Promise<string | undefined> {
  const remoteUrl = concert.posterUrl?.trim();
  if (!remoteUrl) return undefined;

  // Already localized
  if (remoteUrl.startsWith('./posters/')) {
    const fileName = remoteUrl.slice('./posters/'.length);
    if (await fileExists(resolve(postersDir, fileName))) {
      return remoteUrl;
    }
    return undefined;
  }

  const baseName = sanitizeBaseName(concert.id);
  const cachedFile = existingByBase.get(baseName);
  if (cachedFile) {
    return `./posters/${cachedFile}`;
  }

  try {
    const res = await fetch(remoteUrl, {
      headers: { 'User-Agent': 'AhnOrch-Bot/1.0 (+https://github.com)' },
    });
    if (!res.ok) {
      console.warn(`[POSTER] HTTP ${res.status} for ${concert.id}`);
      return remoteUrl;
    }

    const contentType = res.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? '';
    if (contentType && !contentType.startsWith('image/')) {
      console.warn(`[POSTER] Non-image (${contentType}) for ${concert.id}`);
      return remoteUrl;
    }

    const ext = CONTENT_TYPE_EXT[contentType] ?? guessExtFromUrl(remoteUrl);
    const fileName = `${baseName}${ext}`;
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.byteLength === 0) return remoteUrl;

    await writeFile(resolve(postersDir, fileName), buffer);
    existingByBase.set(baseName, fileName);
    return `./posters/${fileName}`;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[POSTER] Failed ${concert.id}: ${msg}`);
    return remoteUrl;
  }
}

/**
 * Downloads missing poster images into public/posters/, rewrites posterUrl
 * to local relative paths (./posters/...), and prunes posters no longer
 * referenced by any active concert.
 */
export async function syncLocalPosters(concerts: Concert[], postersDir: string): Promise<number> {
  await mkdir(postersDir, { recursive: true });

  const entries = await readdir(postersDir);
  const existingByBase = new Map<string, string>();
  for (const file of entries) {
    const dot = file.lastIndexOf('.');
    const base = dot > 0 ? file.slice(0, dot) : file;
    existingByBase.set(base, file);
  }

  const activeFiles = new Set<string>();
  const batchSize = 6;
  let localCount = 0;

  for (let i = 0; i < concerts.length; i += batchSize) {
    const slice = concerts.slice(i, i + batchSize);
    const results = await Promise.all(
      slice.map((c) => downloadSinglePoster(c, postersDir, existingByBase)),
    );

    slice.forEach((concert, idx) => {
      const nextUrl = results[idx];
      concert.posterUrl = nextUrl;
      if (nextUrl?.startsWith('./posters/')) {
        activeFiles.add(nextUrl.slice('./posters/'.length));
        localCount++;
      }
    });
  }

  // Prune expired/unused poster files
  for (const file of entries) {
    if (!activeFiles.has(file)) {
      await unlink(resolve(postersDir, file)).catch(() => {});
    }
  }

  return localCount;
}
