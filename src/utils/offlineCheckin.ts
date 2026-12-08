export interface OfflineRosterEntry {
  registrationNumber: string;
  ticketId: string;
  qrTokenHash: string;
  delegateName: string;
  institution: string;
  countryName: string;
  categoryEn: string;
  checkedInAt: string | null;
  checkedInBy: string | null;
}

interface PendingOfflineScan {
  qrPayload?: string;
  registrationNumber?: string;
  officerName: string;
  scannedAt: string;
}

interface StoredVault {
  iv: number[];
  salt: number[];
  ciphertext: number[];
  count: number;
  cachedAt: string;
}

const DB_NAME = 'appc2026_offline_checkin_v1';
const STORE_NAME = 'vault';
const ROSTER_KEY = 'encrypted_roster';
const QUEUE_KEY = 'pending_sync_queue';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const keyMat = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100_000, hash: 'SHA-256' },
    keyMat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function saveEncryptedOfflineRoster(
  roster: OfflineRosterEntry[],
  passphrase: string,
): Promise<{ count: number; cachedAt: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const encoded = new TextEncoder().encode(JSON.stringify(roster));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

  const cachedAt = new Date().toISOString();
  const vault: StoredVault = {
    iv: Array.from(iv),
    salt: Array.from(salt),
    ciphertext: Array.from(new Uint8Array(encrypted)),
    count: roster.length,
    cachedAt,
  };
  await idbSet(ROSTER_KEY, vault);
  return { count: roster.length, cachedAt };
}

async function loadEncryptedOfflineRoster(passphrase: string): Promise<OfflineRosterEntry[] | null> {
  const vault = await idbGet<StoredVault>(ROSTER_KEY);
  if (!vault) return null;
  const key = await deriveAesKey(passphrase, new Uint8Array(vault.salt));
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(vault.iv) },
    key,
    new Uint8Array(vault.ciphertext),
  );
  return JSON.parse(new TextDecoder().decode(decrypted)) as OfflineRosterEntry[];
}

export async function getOfflineCacheStats(): Promise<{
  cachedCount: number;
  cachedAt: string | null;
  pendingSyncCount: number;
}> {
  try {
    const [vault, queue] = await Promise.all([
      idbGet<StoredVault>(ROSTER_KEY),
      idbGet<PendingOfflineScan[]>(QUEUE_KEY),
    ]);
    return {
      cachedCount: vault?.count ?? 0,
      cachedAt: vault?.cachedAt ?? null,
      pendingSyncCount: queue?.length ?? 0,
    };
  } catch {
    return { cachedCount: 0, cachedAt: null, pendingSyncCount: 0 };
  }
}

export async function verifyAndQueueOfflineCheckin(params: {
  qrPayload?: string;
  registrationNumber?: string;
  officerName: string;
  passphrase: string;
}): Promise<{
  result: 'VALID' | 'DUPLICATE' | 'INVALID';
  message: string;
  delegateName?: string;
  institution?: string;
  countryName?: string;
  registrationNumber?: string;
  checkedInAt?: string;
  checkedInBy?: string;
  latencyMs: number;
}> {
  const start = performance.now();
  const roster = await loadEncryptedOfflineRoster(params.passphrase);
  if (!roster) {
    return {
      result: 'INVALID',
      message: 'Offline encrypted cache is empty. Download roster while online first.',
      latencyMs: Math.round(performance.now() - start),
    };
  }

  let match: OfflineRosterEntry | undefined;
  if (params.qrPayload) {
    const hash = await sha256Hex(params.qrPayload.trim());
    match = roster.find((r) => r.qrTokenHash === hash);
  } else if (params.registrationNumber) {
    const target = params.registrationNumber.trim().toUpperCase();
    match = roster.find((r) => r.registrationNumber.toUpperCase() === target);
  }

  if (!match) {
    return {
      result: 'INVALID',
      message: 'Offline verification failed: ticket not found in encrypted venue roster.',
      latencyMs: Math.round(performance.now() - start),
    };
  }

  if (match.checkedInAt) {
    return {
      result: 'DUPLICATE',
      message: 'Offline duplicate blocked: delegate already checked in.',
      delegateName: match.delegateName,
      registrationNumber: match.registrationNumber,
      checkedInAt: match.checkedInAt,
      checkedInBy: match.checkedInBy ?? undefined,
      latencyMs: Math.round(performance.now() - start),
    };
  }

  const now = new Date().toISOString();
  match.checkedInAt = now;
  match.checkedInBy = `${params.officerName} (Offline)`;
  await saveEncryptedOfflineRoster(roster, params.passphrase);

  const queue = (await idbGet<PendingOfflineScan[]>(QUEUE_KEY)) ?? [];
  queue.push({
    qrPayload: params.qrPayload,
    registrationNumber: params.registrationNumber,
    officerName: params.officerName,
    scannedAt: now,
  });
  await idbSet(QUEUE_KEY, queue);

  return {
    result: 'VALID',
    message: 'Validated offline via Encrypted IndexedDB (queued for server sync).',
    delegateName: match.delegateName,
    institution: match.institution,
    countryName: match.countryName,
    registrationNumber: match.registrationNumber,
    checkedInAt: now,
    checkedInBy: match.checkedInBy,
    latencyMs: Math.max(2, Math.round(performance.now() - start)),
  };
}

export async function syncPendingOfflineCheckins(
  submitOne: (item: { qrPayload?: string; registrationNumber?: string; officerName: string }) => Promise<boolean>,
): Promise<{ synced: number; remaining: number }> {
  const queue = (await idbGet<PendingOfflineScan[]>(QUEUE_KEY)) ?? [];
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const remaining: PendingOfflineScan[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const ok = await submitOne({
        qrPayload: item.qrPayload,
        registrationNumber: item.registrationNumber,
        officerName: item.officerName,
      });
      if (ok) synced += 1;
      else remaining.push(item);
    } catch {
      remaining.push(item);
    }
  }

  await idbSet(QUEUE_KEY, remaining);
  return { synced, remaining: remaining.length };
}
