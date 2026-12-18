const KEYSTORE_STORAGE_KEY = 'ymb_android_keystore_v1';
const DEVICE_KEY_STORAGE_KEY = 'ymb_device_wrapping_key_v1';

export interface StoredKeystoreRecord {
  username: string;
  ivBase64: string;
  cipherBase64: string;
  biometricEnabled: boolean;
  lastReconnectAt: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getOrCreateKeystoreCryptoKey(): Promise<CryptoKey | null> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return null;
  }
  try {
    const existingRaw = localStorage.getItem(DEVICE_KEY_STORAGE_KEY);
    if (existingRaw) {
      const keyBytes = base64ToBytes(existingRaw);
      const copy = new Uint8Array(keyBytes.length);
      copy.set(keyBytes);
      return await window.crypto.subtle.importKey(
        'raw',
        copy.buffer,
        { name: 'AES-GCM' },
        false,
        ['encrypt', 'decrypt']
      );
    }

    const generated = await window.crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
    const exported = await window.crypto.subtle.exportKey('raw', generated);
    localStorage.setItem(
      DEVICE_KEY_STORAGE_KEY,
      bytesToBase64(new Uint8Array(exported))
    );
    return generated;
  } catch {
    return null;
  }
}

export function getKeystoreMetadata(): StoredKeystoreRecord | null {
  try {
    const raw = localStorage.getItem(KEYSTORE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredKeystoreRecord;
    if (!parsed.username || !parsed.cipherBase64 || !parsed.ivBase64) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function saveCredentialsToKeystore(
  username: string,
  password: string,
  biometricEnabled = true
): Promise<StoredKeystoreRecord> {
  const cleanUser = username.trim();
  const payload = JSON.stringify({
    username: cleanUser,
    password,
    savedAt: new Date().toISOString(),
  });

  const key = await getOrCreateKeystoreCryptoKey();
  let ivBase64 = '';
  let cipherBase64 = '';

  if (key && window.crypto?.subtle) {
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(payload);
    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoded
    );
    ivBase64 = bytesToBase64(iv);
    cipherBase64 = bytesToBase64(new Uint8Array(encrypted));
  } else {
    // Fallback encoding only if SubtleCrypto is unavailable in non-secure context
    ivBase64 = 'fallback';
    cipherBase64 = btoa(unescape(encodeURIComponent(payload)));
  }

  const record: StoredKeystoreRecord = {
    username: cleanUser,
    ivBase64,
    cipherBase64,
    biometricEnabled,
    lastReconnectAt: new Date().toISOString(),
  };
  localStorage.setItem(KEYSTORE_STORAGE_KEY, JSON.stringify(record));
  return record;
}

export async function silentReconnectFromKeystore(): Promise<{
  username: string;
  reconnectedAt: string;
} | null> {
  const record = getKeystoreMetadata();
  if (!record) return null;

  try {
    if (record.ivBase64 === 'fallback') {
      const decoded = decodeURIComponent(escape(atob(record.cipherBase64)));
      const parsed = JSON.parse(decoded) as { username?: string };
      if (!parsed.username) return null;
    } else {
      const key = await getOrCreateKeystoreCryptoKey();
      if (!key || !window.crypto?.subtle) return null;
      const ivBytes = base64ToBytes(record.ivBase64);
      const ivCopy = new Uint8Array(ivBytes.length);
      ivCopy.set(ivBytes);
      const cipherBytes = base64ToBytes(record.cipherBase64);
      const cipherCopy = new Uint8Array(cipherBytes.length);
      cipherCopy.set(cipherBytes);

      const decrypted = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: ivCopy },
        key,
        cipherCopy.buffer
      );
      const text = new TextDecoder().decode(decrypted);
      const parsed = JSON.parse(text) as { username?: string; password?: string };
      if (!parsed.username || !parsed.password) return null;
    }

    const updated: StoredKeystoreRecord = {
      ...record,
      lastReconnectAt: new Date().toISOString(),
    };
    localStorage.setItem(KEYSTORE_STORAGE_KEY, JSON.stringify(updated));
    return {
      username: record.username,
      reconnectedAt: updated.lastReconnectAt,
    };
  } catch {
    return null;
  }
}

export function clearKeystoreCredentials(): void {
  localStorage.removeItem(KEYSTORE_STORAGE_KEY);
}
