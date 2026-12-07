import type {
  AthleticsEvent,
  AthleticsRecord,
  CustomLandingSection,
  GalleryPhoto,
  InterIitEdition,
  SiteBranding,
  SiteContentConfig,
  SiteLandingConfig,
  TeamMember,
} from '../types/athletics';

export interface CachedAthleticsDataset {
  events: AthleticsEvent[];
  interIitEditions: InterIitEdition[];
  records: AthleticsRecord[];
  teamMembers: TeamMember[];
  galleryPhotos: GalleryPhoto[];
  branding: SiteBranding;
  landingConfig: SiteLandingConfig;
  siteContent: SiteContentConfig;
  customSections: CustomLandingSection[];
}

export interface AthleticsCacheEntry {
  version: number;
  savedAt: number;
  includeDrafts: boolean;
  data: CachedAthleticsDataset;
}

export const ATHLETICS_CACHE_VERSION = 1;
export const PUBLIC_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const ADMIN_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

const DB_NAME = 'iitmandi_athletics_cache_v1';
const STORE_NAME = 'snapshots';
const CACHE_KEY = 'latest_dataset';

/**
 * Detects whether a Firestore error indicates daily free-tier read/write quota exhaustion.
 */
export function isFirestoreQuotaError(error: unknown): boolean {
  const raw =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'object' && error !== null
        ? JSON.stringify(error)
        : String(error);
  const normalized = raw.toLowerCase();
  return (
    normalized.includes('firestorequotaerror') ||
    normalized.includes('quota limit exceeded') ||
    normalized.includes('quota exceeded') ||
    normalized.includes('quota reached') ||
    normalized.includes('resource-exhausted') ||
    normalized.includes('resource_exhausted') ||
    normalized.includes('free daily read units') ||
    normalized.includes('free daily write units')
  );
}

/**
 * Determines whether a cached Firestore snapshot is fresh enough to serve without
 * hitting Firestore again (saving ~2,000-3,500 read units per page load).
 */
export function isCacheEntryFresh(
  entry: Pick<AthleticsCacheEntry, 'version' | 'savedAt' | 'includeDrafts'> | null,
  includeDrafts: boolean,
  nowMs = Date.now()
): boolean {
  if (!entry || entry.version !== ATHLETICS_CACHE_VERSION) return false;
  if (includeDrafts && !entry.includeDrafts) return false;
  const ttl = includeDrafts ? ADMIN_CACHE_TTL_MS : PUBLIC_CACHE_TTL_MS;
  const age = nowMs - entry.savedAt;
  return age >= 0 && age < ttl;
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function readCachedAthleticsDataset(): Promise<AthleticsCacheEntry | null> {
  const database = await openCacheDb();
  if (!database) return null;
  return new Promise((resolve) => {
    try {
      const tx = database.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(CACHE_KEY);
      req.onsuccess = () => {
        const val = req.result as AthleticsCacheEntry | undefined;
        database.close();
        if (val && val.version === ATHLETICS_CACHE_VERSION && val.data) {
          resolve(val);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        database.close();
        resolve(null);
      };
    } catch {
      database.close();
      resolve(null);
    }
  });
}

export interface StaticBackupSnapshot {
  version: number;
  hasBackup: boolean;
  exportedAt: string;
  data: CachedAthleticsDataset | null;
}

export function serializeBackupSnapshot(
  data: CachedAthleticsDataset,
  exportedAt = new Date().toISOString()
): string {
  const payload: StaticBackupSnapshot = {
    version: ATHLETICS_CACHE_VERSION,
    hasBackup: true,
    exportedAt,
    data,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseStaticBackupSnapshot(raw: unknown): CachedAthleticsDataset | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<StaticBackupSnapshot>;
  if (candidate.version !== ATHLETICS_CACHE_VERSION || candidate.hasBackup !== true) {
    return null;
  }
  const d = candidate.data;
  if (
    !d ||
    typeof d !== 'object' ||
    !Array.isArray(d.events) ||
    !Array.isArray(d.interIitEditions) ||
    !Array.isArray(d.teamMembers)
  ) {
    return null;
  }
  return d;
}

export async function fetchStaticBackupSnapshot(): Promise<CachedAthleticsDataset | null> {
  if (typeof fetch === 'undefined') return null;
  try {
    const res = await fetch('./backup-snapshot.json', { cache: 'no-cache' });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('json')) return null;
    const json: unknown = await res.json();
    return parseStaticBackupSnapshot(json);
  } catch {
    return null;
  }
}

export async function writeCachedAthleticsDataset(
  data: CachedAthleticsDataset,
  includeDrafts: boolean
): Promise<void> {
  const database = await openCacheDb();
  if (!database) return;
  return new Promise((resolve) => {
    try {
      const tx = database.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const entry: AthleticsCacheEntry = {
        version: ATHLETICS_CACHE_VERSION,
        savedAt: Date.now(),
        includeDrafts,
        data,
      };
      store.put(entry, CACHE_KEY);
      tx.oncomplete = () => {
        database.close();
        resolve();
      };
      tx.onerror = () => {
        database.close();
        resolve();
      };
    } catch {
      database.close();
      resolve();
    }
  });
}
