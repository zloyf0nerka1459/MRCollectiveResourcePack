import { app, safeStorage } from 'electron';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const TOKEN_FILENAME = 'token.enc';
// Sentinel prefix marks files written without OS encryption (fallback path).
const PLAINTEXT_PREFIX = 'plain:';

function tokenPath(): string {
  return path.join(app.getPath('userData'), TOKEN_FILENAME);
}

export interface SaveResult {
  ok: boolean;
  /** True when we had to fall back to plaintext because OS encryption was unavailable. */
  fallback?: boolean;
}

export async function saveToken(token: string): Promise<SaveResult> {
  const trimmed = token.trim();
  if (!trimmed) {
    return { ok: false };
  }

  const target = tokenPath();
  await fs.mkdir(path.dirname(target), { recursive: true });

  if (safeStorage.isEncryptionAvailable()) {
    const encrypted = safeStorage.encryptString(trimmed);
    await fs.writeFile(target, encrypted, { mode: 0o600 });
    return { ok: true };
  }

  // Fallback: keep the app functional even when the OS keychain is missing
  // (e.g. headless Linux without libsecret). The caller is expected to surface
  // a warning so the user knows the token isn't encrypted at rest.
  await fs.writeFile(target, PLAINTEXT_PREFIX + trimmed, {
    encoding: 'utf8',
    mode: 0o600,
  });
  return { ok: true, fallback: true };
}

export async function loadToken(): Promise<string | null> {
  const target = tokenPath();
  let buffer: Buffer;
  try {
    buffer = await fs.readFile(target);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }
    throw err;
  }

  const asText = buffer.toString('utf8');
  if (asText.startsWith(PLAINTEXT_PREFIX)) {
    return asText.slice(PLAINTEXT_PREFIX.length);
  }

  if (!safeStorage.isEncryptionAvailable()) {
    return null;
  }

  try {
    return safeStorage.decryptString(buffer);
  } catch {
    // Corrupt or written under a different OS key — treat as missing.
    return null;
  }
}

export async function clearToken(): Promise<void> {
  const target = tokenPath();
  try {
    await fs.unlink(target);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw err;
    }
  }
}

export function isEncryptionAvailable(): boolean {
  return safeStorage.isEncryptionAvailable();
}
