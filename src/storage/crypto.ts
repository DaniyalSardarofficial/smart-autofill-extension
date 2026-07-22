/**
 * AES-GCM 256-bit encryption layer with PBKDF2 master-password key derivation.
 *
 * Security model:
 * - The encryption key is NEVER stored persistently on disk.
 * - A user-provided master password is used to derive the key via PBKDF2 (600k iterations).
 * - The derived key is cached in chrome.storage.session (memory-only, cleared on browser close).
 * - A random salt and verification token are stored in chrome.storage.local.
 * - On each browser session, the user must re-enter their password to unlock.
 */

const ALGO = 'AES-GCM';
const KEY_LENGTH = 256;
const PBKDF2_ITERATIONS = 600_000;
const SALT_KEY = '__saf_salt__';
const VERIFY_KEY = '__saf_verify__';
const SESSION_KEY_NAME = '__saf_sk__';
const LEGACY_KEY = '__saf_ck__';
const VERIFY_PLAINTEXT = '__SMART_AUTOFILL_OK__';

/** Storage keys that contain encrypted data (for migration and re-encryption). */
const ENCRYPTED_STORAGE_KEYS = ['profiles', 'fieldDefinitions', 'userProfile'];

const isExtension =
  typeof chrome !== 'undefined' && !!chrome.storage?.local;
const hasSessionStorage =
  typeof chrome !== 'undefined' && !!chrome.storage?.session;

// In-memory fallback for dev / sandbox environments without chrome.storage.session
let memorySessionKey: string | null = null;

// ─── Utility ────────────────────────────────────────────────────────────────

function buf2b64(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

function b642buf(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf.buffer as ArrayBuffer;
}

// ─── Low-level storage helpers ──────────────────────────────────────────────

async function localGet(key: string): Promise<unknown> {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.get([key], (r) => resolve(r[key] ?? null));
    });
  }
  return localStorage.getItem(key);
}

async function localSet(key: string, value: unknown): Promise<void> {
  if (isExtension) {
    return new Promise((resolve) =>
      chrome.storage.local.set({ [key]: value }, resolve)
    );
  }
  localStorage.setItem(
    key,
    typeof value === 'string' ? value : JSON.stringify(value)
  );
}

async function localRemove(keys: string[]): Promise<void> {
  if (isExtension) {
    return new Promise((resolve) =>
      chrome.storage.local.remove(keys, resolve)
    );
  }
  keys.forEach((k) => localStorage.removeItem(k));
}

async function sessionGet(key: string): Promise<string | null> {
  if (hasSessionStorage) {
    return new Promise((resolve) => {
      chrome.storage.session.get([key], (r) =>
        resolve((r[key] as string) ?? null)
      );
    });
  }
  return memorySessionKey;
}

async function sessionSet(key: string, value: string): Promise<void> {
  if (hasSessionStorage) {
    return new Promise((resolve) =>
      chrome.storage.session.set({ [key]: value }, resolve)
    );
  }
  memorySessionKey = value;
}

async function sessionRemove(key: string): Promise<void> {
  if (hasSessionStorage) {
    return new Promise((resolve) =>
      chrome.storage.session.remove([key], resolve)
    );
  }
  memorySessionKey = null;
}

// ─── Key derivation ─────────────────────────────────────────────────────────

function generateSalt(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(16));
}

async function deriveKey(
  password: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: ALGO, length: KEY_LENGTH },
    true, // extractable so we can cache in session
    ['encrypt', 'decrypt']
  );
}

// ─── Session key management ─────────────────────────────────────────────────

async function cacheKeyInSession(key: CryptoKey): Promise<void> {
  const exported = await crypto.subtle.exportKey('raw', key);
  await sessionSet(SESSION_KEY_NAME, buf2b64(exported));
}

async function getSessionKey(): Promise<CryptoKey> {
  const b64 = await sessionGet(SESSION_KEY_NAME);
  if (!b64) throw new Error('LOCKED');
  const raw = b642buf(b64);
  return crypto.subtle.importKey('raw', raw, { name: ALGO }, false, [
    'encrypt',
    'decrypt',
  ]);
}

// ─── Public API: Setup & Auth ───────────────────────────────────────────────

/** Returns true if a master password has been configured. */
export async function isSetup(): Promise<boolean> {
  const salt = await localGet(SALT_KEY);
  return salt !== null && salt !== undefined;
}

/** Returns true if the extension is currently unlocked (session key cached). */
export async function isUnlocked(): Promise<boolean> {
  const b64 = await sessionGet(SESSION_KEY_NAME);
  return b64 !== null;
}

/**
 * First-time setup: create a master password.
 *
 * Generates a salt, derives the key via PBKDF2, stores a verification token,
 * and caches the key in session storage.
 *
 * If legacy data exists (old stored-key model), migrates it transparently.
 */
export async function setupPassword(password: string): Promise<void> {
  if (password.length < 4) {
    throw new Error('Password must be at least 4 characters.');
  }

  const salt = generateSalt();
  const key = await deriveKey(password, salt);

  // Create verification token
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(VERIFY_PLAINTEXT);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: ALGO, iv },
    key,
    encoded
  );
  const verifyToken = buf2b64(iv.buffer as ArrayBuffer) + '.' + buf2b64(cipherBuf);

  // ── Migrate legacy stored-key data ──────────────────────────────────────
  const legacyKeyB64 = await localGet(LEGACY_KEY);
  if (legacyKeyB64 && typeof legacyKeyB64 === 'string') {
    try {
      const legacyRaw = b642buf(legacyKeyB64);
      const legacyKey = await crypto.subtle.importKey(
        'raw',
        legacyRaw,
        { name: ALGO },
        false,
        ['encrypt', 'decrypt']
      );

      for (const storageKey of ENCRYPTED_STORAGE_KEYS) {
        const raw = await localGet(storageKey);
        if (raw && typeof raw === 'string' && raw.includes('.')) {
          try {
            const [oldIvB64, oldDatB64] = raw.split('.');
            if (oldIvB64 && oldDatB64) {
              const oldIv = b642buf(oldIvB64);
              const oldData = b642buf(oldDatB64);
              const plainBuf = await crypto.subtle.decrypt(
                { name: ALGO, iv: oldIv },
                legacyKey,
                oldData
              );

              // Re-encrypt with new key
              const newIv = crypto.getRandomValues(new Uint8Array(12));
              const newCipher = await crypto.subtle.encrypt(
                { name: ALGO, iv: newIv },
                key,
                plainBuf
              );
              await localSet(
                storageKey,
                buf2b64(newIv.buffer as ArrayBuffer) + '.' + buf2b64(newCipher)
              );
            }
          } catch {
            // Skip keys that fail (may be plaintext or corrupt)
          }
        }
      }
    } catch {
      // Legacy key import failed — proceed without migration
    }

    await localRemove([LEGACY_KEY]);
  }

  // Persist salt + verification token
  await localSet(SALT_KEY, buf2b64(salt.buffer as ArrayBuffer));
  await localSet(VERIFY_KEY, verifyToken);

  // Cache key in session
  await cacheKeyInSession(key);
}

/**
 * Unlock the extension with the master password.
 * Derives the key and verifies it against the stored verification token.
 */
export async function unlock(password: string): Promise<void> {
  const saltB64 = await localGet(SALT_KEY);
  if (!saltB64 || typeof saltB64 !== 'string') {
    throw new Error(
      'Extension is not set up. Please set a master password first.'
    );
  }

  const salt = new Uint8Array(b642buf(saltB64));
  const key = await deriveKey(password, salt);

  // Verify
  const verifyToken = await localGet(VERIFY_KEY);
  if (
    !verifyToken ||
    typeof verifyToken !== 'string' ||
    !verifyToken.includes('.')
  ) {
    throw new Error('Verification data is corrupted. Please reset the extension.');
  }

  const [ivB64, datB64] = verifyToken.split('.');
  if (!ivB64 || !datB64) {
    throw new Error('Verification data is corrupted.');
  }

  try {
    const iv = b642buf(ivB64);
    const data = b642buf(datB64);
    const plainBuf = await crypto.subtle.decrypt(
      { name: ALGO, iv },
      key,
      data
    );
    const plainText = new TextDecoder().decode(plainBuf);

    if (plainText !== VERIFY_PLAINTEXT) {
      throw new Error('Incorrect password.');
    }
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'Incorrect password.') {
      throw err;
    }
    // AES-GCM authentication tag mismatch = wrong password
    throw new Error('Incorrect password.');
  }

  // Password verified — cache key in session
  await cacheKeyInSession(key);
}

/** Lock the extension by clearing the session key. */
export async function lock(): Promise<void> {
  await sessionRemove(SESSION_KEY_NAME);
}

/**
 * Change the master password. Requires the current password for verification.
 * Re-derives a new key and re-encrypts all stored data.
 */
export async function changePassword(
  oldPassword: string,
  newPassword: string
): Promise<void> {
  if (newPassword.length < 4) {
    throw new Error('New password must be at least 4 characters.');
  }

  // Verify old password
  await unlock(oldPassword);
  const oldKey = await getSessionKey();

  // New key
  const newSalt = generateSalt();
  const newKey = await deriveKey(newPassword, newSalt);

  // Re-encrypt all data
  for (const storageKey of ENCRYPTED_STORAGE_KEYS) {
    const raw = await localGet(storageKey);
    if (raw && typeof raw === 'string' && raw.includes('.')) {
      try {
        const [ivB64, datB64] = raw.split('.');
        if (ivB64 && datB64) {
          const oldIv = b642buf(ivB64);
          const oldData = b642buf(datB64);
          const plainBuf = await crypto.subtle.decrypt(
            { name: ALGO, iv: oldIv },
            oldKey,
            oldData
          );

          const newIv = crypto.getRandomValues(new Uint8Array(12));
          const newCipherBuf = await crypto.subtle.encrypt(
            { name: ALGO, iv: newIv },
            newKey,
            plainBuf
          );
          await localSet(
            storageKey,
            buf2b64(newIv.buffer as ArrayBuffer) + '.' + buf2b64(newCipherBuf)
          );
        }
      } catch {
        // Skip keys that fail
      }
    }
  }

  // Update verification token
  const verifyIv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(VERIFY_PLAINTEXT);
  const verifyCipherBuf = await crypto.subtle.encrypt(
    { name: ALGO, iv: verifyIv },
    newKey,
    encoded
  );
  await localSet(
    VERIFY_KEY,
    buf2b64(verifyIv.buffer as ArrayBuffer) + '.' + buf2b64(verifyCipherBuf)
  );
  await localSet(SALT_KEY, buf2b64(newSalt.buffer as ArrayBuffer));

  // Cache new key
  await cacheKeyInSession(newKey);
}

/**
 * Nuclear reset: wipe ALL extension data and return to fresh-install state.
 * This is the password-recovery escape hatch — all data is permanently lost.
 */
export async function resetEverything(): Promise<void> {
  const keysToRemove = [
    SALT_KEY,
    VERIFY_KEY,
    LEGACY_KEY,
    ...ENCRYPTED_STORAGE_KEYS,
    'activeProfileId',
  ];

  await localRemove(keysToRemove);
  await sessionRemove(SESSION_KEY_NAME);
  memorySessionKey = null;
}

// ─── Encrypt / Decrypt (uses session key) ───────────────────────────────────

export async function encryptData(data: unknown): Promise<string> {
  const key = await getSessionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const cipherBuf = await crypto.subtle.encrypt(
    { name: ALGO, iv },
    key,
    encoded
  );
  return buf2b64(iv.buffer as ArrayBuffer) + '.' + buf2b64(cipherBuf);
}

export async function decryptData<T>(ciphertext: string): Promise<T> {
  const [ivB64, datB64] = ciphertext.split('.');
  if (!ivB64 || !datB64) throw new Error('Invalid ciphertext format');

  const key = await getSessionKey();
  const iv = b642buf(ivB64);
  const data = b642buf(datB64);

  const plainBuf = await crypto.subtle.decrypt(
    { name: ALGO, iv },
    key,
    data
  );
  const plainText = new TextDecoder().decode(plainBuf);
  return JSON.parse(plainText) as T;
}

export interface EncryptedBackup {
  encrypted: true;
  salt: string;
  iv: string;
  ciphertext: string;
}

export async function encryptBackup(data: unknown, password: string): Promise<EncryptedBackup> {
  const salt = generateSalt();
  const key = await deriveKey(password, salt);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const cipherBuf = await crypto.subtle.encrypt(
    { name: ALGO, iv },
    key,
    encoded
  );
  return {
    encrypted: true,
    salt: buf2b64(salt.buffer as ArrayBuffer),
    iv: buf2b64(iv.buffer as ArrayBuffer),
    ciphertext: buf2b64(cipherBuf),
  };
}

export async function decryptBackup<T>(backup: EncryptedBackup, password: string): Promise<T> {
  const salt = new Uint8Array(b642buf(backup.salt));
  const key = await deriveKey(password, salt);
  const iv = b642buf(backup.iv);
  const data = b642buf(backup.ciphertext);
  const plainBuf = await crypto.subtle.decrypt(
    { name: ALGO, iv },
    key,
    data
  );
  const plainText = new TextDecoder().decode(plainBuf);
  return JSON.parse(plainText) as T;
}
