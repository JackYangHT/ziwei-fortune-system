'use client';

import type { BirthInfo, ZiweiChart } from './ziwei/types';
import type { BaziChart } from './bazi/types';
import type { BirthFormState } from '@/components/BirthForm';
import type { HemingRelationType } from './ai-client';
import { formToBirthInfo } from './ziwei/share';
import { generateChart } from './ziwei/algorithm';
import { computeBazi } from './bazi/chart';

export interface ProfileMessage {
  role: 'user' | 'assistant';
  content: string;
  hidden?: boolean;
  createdAt?: number;
}

export interface ProfileBirthInfo extends BirthInfo {
  /** 可選：完整表單快照（省份／城市／原始鐘錶時間等），僅保存在本機瀏覽器 */
  formSnapshot?: BirthFormState;
}

export interface Profile {
  /** 唯一識別碼 */
  id: string;
  /** 檔案名稱（用戶輸入的名字或自動生成） */
  name: string;
  /** 出生資訊（年月日時、性別、經緯度等） */
  birthInfo: ProfileBirthInfo;
  /** 生成的紫微命盤 */
  chartData: ZiweiChart;
  /** 生成的四柱八字盤 */
  baziData: BaziChart;
  /** 該檔案對應的所有 AI 問診與對話歷史 */
  messages: ProfileMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface HemingRecord {
  /** 唯一識別碼 */
  id: string;
  /** 自動依關係命名：如「甲和乙的感情」「甲和乙的合夥問題」 */
  title: string;
  /** 關係類型 */
  relationType: HemingRelationType;
  /** 甲方名稱（用戶本人） */
  nameA: string;
  /** 乙方名稱（對方） */
  nameB: string;
  /** 雙方生辰表單快照 */
  formA: BirthFormState;
  formB: BirthFormState;
  /** 雙方紫微命盤 */
  chartA: ZiweiChart;
  chartB: ZiweiChart;
  /** 完整多輪合盤對話紀錄 */
  messages: ProfileMessage[];
  createdAt: number;
  updatedAt: number;
}

const DB_NAME = 'ziwei_local_profiles_db';
const DB_VERSION = 2;
const PROFILE_STORE = 'profiles';
const HEMING_STORE = 'heming_records';
const FALLBACK_PROFILES_KEY = 'ziwei_local_profiles_v1';
const FALLBACK_HEMING_KEY = 'ziwei_local_heming_v1';
const LEGACY_HISTORY_KEY = 'ziwei_history';
const LEGACY_HISTORY_RESCUED_KEY = 'ziwei_legacy_history_rescued_v1';
const ACTIVE_PROFILE_KEY = 'ziwei_active_profile_name';
const ACTIVE_HEMING_KEY = 'ziwei_active_heming_id';
export const PROFILES_CHANGED_EVENT = 'ziwei-profiles-changed';

function normalizeName(name: string): string {
  return name.trim();
}

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function hasIndexedDb(): boolean {
  return isBrowser() && typeof window.indexedDB !== 'undefined';
}

function emitProfilesChanged(): void {
  if (!isBrowser()) return;
  try {
    window.dispatchEvent(new CustomEvent(PROFILES_CHANGED_EVENT));
  } catch {
    // ignore event errors
  }
}

export function generateProfileId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `prof_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * 依合盤關係類型自動命名：
 * - 夫妻/伴侶 → 「甲和乙的感情」
 * - 合夥人/同事 → 「甲和乙的合夥問題」
 * - 父母/長輩 → 「甲和乙的長輩關係」
 * - 兄弟姊妹 → 「甲和乙的手足關係」
 * - 朋友 → 「甲和乙的友情」
 */
export function buildHemingRecordTitle(
  rawNameA: string | undefined,
  rawNameB: string | undefined,
  relationType: HemingRelationType,
): string {
  const a = (rawNameA ?? '').trim() || '甲方';
  const b = (rawNameB ?? '').trim() || '乙方';
  switch (relationType) {
    case '夫妻/伴侶':
      return `${a}和${b}的感情`;
    case '合夥人/同事':
      return `${a}和${b}的合夥問題`;
    case '父母/長輩':
      return `${a}和${b}的長輩關係`;
    case '兄弟姊妹':
      return `${a}和${b}的手足關係`;
    case '朋友':
      return `${a}和${b}的友情`;
    default:
      return `${a}和${b}的合盤`;
  }
}

// ─── localStorage 降級與備援讀寫 ───────────────────────────────────

function hydrateProfile(raw: Profile): Profile {
  if (raw.chartData && raw.baziData) return raw;
  const chartData = raw.chartData || generateChart(raw.birthInfo);
  const baziData =
    raw.baziData ||
    computeBazi({
      chart: chartData,
      gender: raw.birthInfo.gender === 'male' ? 'M' : 'F',
      referenceYear: new Date().getFullYear(),
    });
  return {
    ...raw,
    messages: Array.isArray(raw.messages) ? raw.messages : [],
    chartData,
    baziData,
  };
}

function hydrateHemingRecord(raw: HemingRecord): HemingRecord {
  const chartA = raw.chartA || (raw.formA ? generateChart(formToBirthInfo(raw.formA)) : raw.chartA);
  const chartB = raw.chartB || (raw.formB ? generateChart(formToBirthInfo(raw.formB)) : raw.chartB);
  return {
    ...raw,
    messages: Array.isArray(raw.messages) ? raw.messages : [],
    chartA,
    chartB,
  };
}

function readFallbackList<T>(key: string): T[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    if (key === FALLBACK_PROFILES_KEY) {
      return parsed.map(item => hydrateProfile(item as Profile)) as unknown as T[];
    }
    if (key === FALLBACK_HEMING_KEY) {
      return parsed.map(item => hydrateHemingRecord(item as HemingRecord)) as unknown as T[];
    }
    return parsed as T[];
  } catch {
    return [];
  }
}

function writeFallbackList<T>(key: string, items: T[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
    return;
  } catch {
    // 空間不足時逐步精簡備份筆數，並優先保留對話紀錄（messages），命盤可於讀取時由生辰重算
  }

  const limits = [10, 5, 3, 1];
  for (const limit of limits) {
    try {
      window.localStorage.setItem(key, JSON.stringify(items.slice(0, limit)));
      return;
    } catch {
      // continue trimming
    }
  }

  if (key === FALLBACK_PROFILES_KEY) {
    try {
      const compact = (items as unknown as Profile[]).slice(0, 10).map(p => ({
        id: p.id,
        name: p.name,
        birthInfo: p.birthInfo,
        messages: p.messages,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      }));
      window.localStorage.setItem(key, JSON.stringify(compact));
    } catch {
      // 忽略最終容量上限錯誤，避免阻塞主流程
    }
  } else if (key === FALLBACK_HEMING_KEY) {
    try {
      const compact = (items as unknown as HemingRecord[]).slice(0, 10).map(r => ({
        id: r.id,
        title: r.title,
        relationType: r.relationType,
        nameA: r.nameA,
        nameB: r.nameB,
        formA: r.formA,
        formB: r.formB,
        messages: r.messages,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      }));
      window.localStorage.setItem(key, JSON.stringify(compact));
    } catch {
      // 忽略最終容量上限錯誤，避免阻塞主流程
    }
  }
}

// ─── 原生 IndexedDB 封裝（純瀏覽器端本地持久化，零外部依賴） ─────────

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!hasIndexedDb()) {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      dbPromise = null;
      reject(new Error('IndexedDB open timeout'));
    }, 1500);

    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PROFILE_STORE)) {
          const store = db.createObjectStore(PROFILE_STORE, { keyPath: 'id' });
          store.createIndex('by_name', 'name', { unique: false });
          store.createIndex('by_updatedAt', 'updatedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(HEMING_STORE)) {
          const store = db.createObjectStore(HEMING_STORE, { keyPath: 'id' });
          store.createIndex('by_title', 'title', { unique: false });
          store.createIndex('by_updatedAt', 'updatedAt', { unique: false });
        }
      };
      req.onsuccess = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        dbPromise = null;
        reject(req.error ?? new Error('Failed to open IndexedDB'));
      };
      req.onblocked = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        dbPromise = null;
        reject(new Error('IndexedDB blocked'));
      };
    } catch (err) {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        dbPromise = null;
        reject(err);
      }
    }
  });

  return dbPromise;
}

function sortByUpdatedDesc<T extends { updatedAt?: number }>(list: T[]): T[] {
  return [...list].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

function pickRicherRecord<T extends { messages?: ProfileMessage[]; updatedAt?: number }>(a: T, b: T): T {
  const aMsgs = Array.isArray(a.messages) ? a.messages.length : 0;
  const bMsgs = Array.isArray(b.messages) ? b.messages.length : 0;
  if (aMsgs !== bMsgs) {
    return aMsgs > bMsgs ? a : b;
  }
  return (a.updatedAt || 0) >= (b.updatedAt || 0) ? a : b;
}

function mergeProfileLists(primary: Profile[], secondary: Profile[]): { merged: Profile[]; needsSyncToIdb: Profile[] } {
  const byKey = new Map<string, Profile>();
  const primaryIds = new Set(primary.map(p => p.id));

  for (const p of primary) {
    const key = normalizeName(p.name) || p.id;
    const prev = byKey.get(key);
    byKey.set(key, prev ? pickRicherRecord(prev, p) : p);
  }

  const needsSyncToIdb: Profile[] = [];
  for (const p of secondary) {
    const key = normalizeName(p.name) || p.id;
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, p);
      if (!primaryIds.has(p.id)) {
        needsSyncToIdb.push(p);
      }
    } else {
      const winner = pickRicherRecord(prev, p);
      if (winner === p) {
        byKey.set(key, p);
        needsSyncToIdb.push(p);
      }
    }
  }

  return {
    merged: sortByUpdatedDesc(Array.from(byKey.values())),
    needsSyncToIdb,
  };
}

function mergeHemingLists(
  primary: HemingRecord[],
  secondary: HemingRecord[],
): { merged: HemingRecord[]; needsSyncToIdb: HemingRecord[] } {
  const byId = new Map<string, HemingRecord>();
  const primaryIds = new Set(primary.map(r => r.id));

  for (const r of primary) {
    byId.set(r.id, r);
  }

  const needsSyncToIdb: HemingRecord[] = [];
  for (const r of secondary) {
    const prev = byId.get(r.id);
    if (!prev) {
      byId.set(r.id, r);
      if (!primaryIds.has(r.id)) {
        needsSyncToIdb.push(r);
      }
    } else {
      const winner = pickRicherRecord(prev, r);
      if (winner === r) {
        byId.set(r.id, r);
        needsSyncToIdb.push(r);
      }
    }
  }

  return {
    merged: sortByUpdatedDesc(Array.from(byId.values())),
    needsSyncToIdb,
  };
}

interface LegacyHistoryEntry {
  id: string;
  label?: string;
  form?: BirthFormState;
  savedAt?: number;
}

function isSameBirthRecord(a: ProfileBirthInfo, form: BirthFormState): boolean {
  const y = Number(form.year);
  const m = Number(form.month);
  const d = Number(form.day);
  const h = form.unknownTime ? 12 : Number(form.clockHour || 0);
  if (a.year !== y || a.month !== m || a.day !== d || a.gender !== form.gender) {
    return false;
  }
  if (a.formSnapshot) {
    return (
      a.formSnapshot.clockHour === form.clockHour &&
      a.formSnapshot.clockMinute === form.clockMinute &&
      Boolean(a.formSnapshot.unknownTime) === Boolean(form.unknownTime)
    );
  }
  return a.hour === h;
}

/**
 * 救援舊版 localStorage `ziwei_history` 中的排盤紀錄，轉存為完整本機檔案（不刪除原資料）。
 */
async function rescueLegacyHistoryProfiles(existing: Profile[], force = false): Promise<Profile[]> {
  if (!isBrowser()) return [];
  try {
    if (!force && window.localStorage.getItem(LEGACY_HISTORY_RESCUED_KEY) === '1') {
      // 仍快速檢查 ziwei_history 是否有尚未匯入的新舊紀錄
      const quickRaw = window.localStorage.getItem(LEGACY_HISTORY_KEY);
      if (!quickRaw) return [];
    }
    const raw = window.localStorage.getItem(LEGACY_HISTORY_KEY);
    if (!raw) {
      window.localStorage.setItem(LEGACY_HISTORY_RESCUED_KEY, '1');
      return [];
    }
    const entries = JSON.parse(raw) as LegacyHistoryEntry[];
    if (!Array.isArray(entries) || entries.length === 0) {
      window.localStorage.setItem(LEGACY_HISTORY_RESCUED_KEY, '1');
      return [];
    }

    const rescued: Profile[] = [];
    for (const entry of entries) {
      if (!entry?.form || !entry.form.year || !entry.form.month || !entry.form.day) continue;
      const alreadyExists = existing.some(p => isSameBirthRecord(p.birthInfo, entry.form!));
      if (alreadyExists) continue;

      try {
        const birthInfo = formToBirthInfo(entry.form);
        const chartData = generateChart(birthInfo);
        const baziData = computeBazi({
          chart: chartData,
          gender: birthInfo.gender === 'male' ? 'M' : 'F',
          referenceYear: new Date().getFullYear(),
        });
        const cleanName =
          entry.form.name?.trim() ||
          entry.label?.trim() ||
          `命主（${birthInfo.year}-${birthInfo.month}-${birthInfo.day} ${birthInfo.gender === 'male' ? '男' : '女'}）`;
        const ts = typeof entry.savedAt === 'number' && entry.savedAt > 0 ? entry.savedAt : Date.now();
        const profile: Profile = {
          id: entry.id ? `legacy_${entry.id}` : generateProfileId(),
          name: cleanName,
          birthInfo: {
            ...birthInfo,
            name: cleanName,
            formSnapshot: entry.form,
          },
          chartData,
          baziData,
          messages: [],
          createdAt: ts,
          updatedAt: ts,
        };
        rescued.push(profile);
        existing.push(profile);
      } catch {
        // 單筆舊紀錄格式異常時略過，不影響其餘救援
      }
    }

    if (rescued.length > 0) {
      if (hasIndexedDb()) {
        try {
          const db = await openDb();
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(PROFILE_STORE, 'readwrite');
            const store = tx.objectStore(PROFILE_STORE);
            for (const rec of rescued) {
              store.put(rec);
            }
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          });
        } catch {
          // ignore
        }
      }
      const prevLs = readFallbackList<Profile>(FALLBACK_PROFILES_KEY);
      const { merged } = mergeProfileLists(rescued, prevLs);
      writeFallbackList(FALLBACK_PROFILES_KEY, merged.slice(0, 20));
    }

    window.localStorage.setItem(LEGACY_HISTORY_RESCUED_KEY, '1');
    return rescued;
  } catch {
    return [];
  }
}

// ============================================================================
// 個人命盤檔案 (Profile) CRUD
// ============================================================================

export async function getAllProfiles(): Promise<Profile[]> {
  if (!isBrowser()) return [];

  const lsItems = readFallbackList<Profile>(FALLBACK_PROFILES_KEY);
  let idbItems: Profile[] = [];

  if (hasIndexedDb()) {
    try {
      const db = await openDb();
      idbItems = await new Promise<Profile[]>((resolve, reject) => {
        const tx = db.transaction(PROFILE_STORE, 'readonly');
        const store = tx.objectStore(PROFILE_STORE);
        const req = store.getAll();
        req.onsuccess = () => resolve((req.result as Profile[]) ?? []);
        req.onerror = () => reject(req.error);
      });
    } catch {
      // 自動降級至 localStorage
    }
  }

  const { merged, needsSyncToIdb } = mergeProfileLists(idbItems, lsItems);

  if (needsSyncToIdb.length > 0 && hasIndexedDb()) {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(PROFILE_STORE, 'readwrite');
        const store = tx.objectStore(PROFILE_STORE);
        for (const rec of needsSyncToIdb) {
          store.put(rec);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // ignore sync error
    }
  }

  const rescued = await rescueLegacyHistoryProfiles([...merged]);
  if (rescued.length > 0) {
    return sortByUpdatedDesc([...merged, ...rescued]);
  }

  return merged;
}

export async function loadProfile(name: string): Promise<Profile | null> {
  const target = normalizeName(name);
  if (!target) return null;
  const all = await getAllProfiles();
  return all.find(p => normalizeName(p.name) === target) ?? null;
}

export async function loadProfileById(id: string): Promise<Profile | null> {
  if (!id) return null;
  const all = await getAllProfiles();
  return all.find(p => p.id === id) ?? null;
}

export async function saveProfile(profile: Profile): Promise<Profile> {
  const cleanName = normalizeName(profile.name);
  if (!cleanName) {
    throw new Error('檔案名稱不能為空');
  }

  const now = Date.now();
  const existing = await loadProfile(cleanName);
  const record: Profile = {
    ...profile,
    id: profile.id || existing?.id || generateProfileId(),
    name: cleanName,
    createdAt: profile.createdAt || existing?.createdAt || now,
    updatedAt: now,
  };

  if (existing && existing.id !== record.id) {
    await deleteProfileById(existing.id);
  }

  // 同步寫入 IndexedDB 與 localStorage 輕量備份（確保在任何瀏覽器檢視都能穩定讀寫）
  let savedToIdb = false;
  if (hasIndexedDb()) {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(PROFILE_STORE, 'readwrite');
        const store = tx.objectStore(PROFILE_STORE);
        store.put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      savedToIdb = true;
    } catch {
      // fallback below
    }
  }

  // 即使 IndexedDB 成功，也嘗試同步寫入 localStorage 備援（小容量上限失敗會靜默略過）
  const list = readFallbackList<Profile>(FALLBACK_PROFILES_KEY).filter(
    p => p.id !== record.id && normalizeName(p.name) !== cleanName,
  );
  writeFallbackList(FALLBACK_PROFILES_KEY, [record, ...list].slice(0, 20));

  if (!savedToIdb) {
    // 已由上方 localStorage 寫入完成
  }

  emitProfilesChanged();
  return record;
}

async function deleteProfileById(id: string): Promise<boolean> {
  if (!isBrowser() || !id) return false;

  if (hasIndexedDb()) {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(PROFILE_STORE, 'readwrite');
        const store = tx.objectStore(PROFILE_STORE);
        store.delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // ignore
    }
  }

  const prev = readFallbackList<Profile>(FALLBACK_PROFILES_KEY);
  const next = prev.filter(p => p.id !== id);
  writeFallbackList(FALLBACK_PROFILES_KEY, next);
  return next.length !== prev.length;
}

export async function deleteProfile(name: string): Promise<boolean> {
  const target = normalizeName(name);
  if (!target) return false;
  const all = await getAllProfiles();
  const matches = all.filter(p => normalizeName(p.name) === target);
  if (matches.length === 0) return false;

  for (const m of matches) {
    await deleteProfileById(m.id);
  }
  if (getActiveProfileName() === target) {
    setActiveProfileName(null);
  }
  emitProfilesChanged();
  return true;
}

// ============================================================================
// 多維合盤紀錄 (HemingRecord) CRUD — 支援夫妻／父母／手足／合夥／朋友
// ============================================================================

export async function getAllHemingRecords(): Promise<HemingRecord[]> {
  if (!isBrowser()) return [];

  const lsItems = readFallbackList<HemingRecord>(FALLBACK_HEMING_KEY);
  let idbItems: HemingRecord[] = [];

  if (hasIndexedDb()) {
    try {
      const db = await openDb();
      idbItems = await new Promise<HemingRecord[]>((resolve, reject) => {
        const tx = db.transaction(HEMING_STORE, 'readonly');
        const store = tx.objectStore(HEMING_STORE);
        const req = store.getAll();
        req.onsuccess = () => resolve((req.result as HemingRecord[]) ?? []);
        req.onerror = () => reject(req.error);
      });
    } catch {
      // 自動降級至 localStorage
    }
  }

  const { merged, needsSyncToIdb } = mergeHemingLists(idbItems, lsItems);

  if (needsSyncToIdb.length > 0 && hasIndexedDb()) {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(HEMING_STORE, 'readwrite');
        const store = tx.objectStore(HEMING_STORE);
        for (const rec of needsSyncToIdb) {
          store.put(rec);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // ignore sync error
    }
  }

  return merged;
}

export async function loadHemingRecord(title: string): Promise<HemingRecord | null> {
  const target = normalizeName(title);
  if (!target) return null;
  const all = await getAllHemingRecords();
  return all.find(r => normalizeName(r.title) === target) ?? null;
}

export async function loadHemingRecordById(id: string): Promise<HemingRecord | null> {
  if (!id) return null;
  const all = await getAllHemingRecords();
  return all.find(r => r.id === id) ?? null;
}

export async function saveHemingRecord(recordInput: HemingRecord): Promise<HemingRecord> {
  const cleanTitle =
    normalizeName(recordInput.title) ||
    buildHemingRecordTitle(recordInput.nameA, recordInput.nameB, recordInput.relationType);

  const now = Date.now();
  const existingById = recordInput.id ? await loadHemingRecordById(recordInput.id) : null;
  const existingByTitle = existingById ?? (await loadHemingRecord(cleanTitle));

  const record: HemingRecord = {
    ...recordInput,
    id: recordInput.id || existingByTitle?.id || generateProfileId(),
    title: cleanTitle,
    nameA: normalizeName(recordInput.nameA) || '甲方',
    nameB: normalizeName(recordInput.nameB) || '乙方',
    createdAt: recordInput.createdAt || existingByTitle?.createdAt || now,
    updatedAt: now,
  };

  if (hasIndexedDb()) {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(HEMING_STORE, 'readwrite');
        const store = tx.objectStore(HEMING_STORE);
        store.put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // fallback below
    }
  }

  const list = readFallbackList<HemingRecord>(FALLBACK_HEMING_KEY).filter(
    r => r.id !== record.id && normalizeName(r.title) !== cleanTitle,
  );
  writeFallbackList(FALLBACK_HEMING_KEY, [record, ...list].slice(0, 20));

  emitProfilesChanged();
  return record;
}

export async function deleteHemingRecord(idOrTitle: string): Promise<boolean> {
  if (!isBrowser() || !idOrTitle) return false;
  const all = await getAllHemingRecords();
  const matches = all.filter(
    r => r.id === idOrTitle || normalizeName(r.title) === normalizeName(idOrTitle),
  );
  if (matches.length === 0) return false;

  for (const m of matches) {
    if (hasIndexedDb()) {
      try {
        const db = await openDb();
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(HEMING_STORE, 'readwrite');
          const store = tx.objectStore(HEMING_STORE);
          store.delete(m.id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } catch {
        // ignore
      }
    }
    if (getActiveHemingId() === m.id) {
      setActiveHemingId(null);
    }
  }

  const removeIds = new Set(matches.map(m => m.id));
  const prev = readFallbackList<HemingRecord>(FALLBACK_HEMING_KEY);
  writeFallbackList(
    FALLBACK_HEMING_KEY,
    prev.filter(r => !removeIds.has(r.id)),
  );
  emitProfilesChanged();
  return true;
}

/** 記錄／讀取最近開啟的個人檔案名與合盤 ID（持久化至本機 localStorage，並同步 sessionStorage 供跨頁銜接） */
export function setActiveProfileName(name: string | null): void {
  if (!isBrowser()) return;
  try {
    if (name && normalizeName(name)) {
      const clean = normalizeName(name);
      window.localStorage.setItem(ACTIVE_PROFILE_KEY, clean);
      window.sessionStorage.setItem(ACTIVE_PROFILE_KEY, clean);
    } else {
      window.localStorage.removeItem(ACTIVE_PROFILE_KEY);
      window.sessionStorage.removeItem(ACTIVE_PROFILE_KEY);
    }
  } catch {
    // ignore
  }
}

export function getActiveProfileName(): string | null {
  if (!isBrowser()) return null;
  try {
    return (
      window.localStorage.getItem(ACTIVE_PROFILE_KEY) ||
      window.sessionStorage.getItem(ACTIVE_PROFILE_KEY)
    );
  } catch {
    return null;
  }
}

export function setActiveHemingId(id: string | null): void {
  if (!isBrowser()) return;
  try {
    if (id && id.trim()) {
      const clean = id.trim();
      window.localStorage.setItem(ACTIVE_HEMING_KEY, clean);
      window.sessionStorage.setItem(ACTIVE_HEMING_KEY, clean);
    } else {
      window.localStorage.removeItem(ACTIVE_HEMING_KEY);
      window.sessionStorage.removeItem(ACTIVE_HEMING_KEY);
    }
  } catch {
    // ignore
  }
}

export function getActiveHemingId(): string | null {
  if (!isBrowser()) return null;
  try {
    return (
      window.localStorage.getItem(ACTIVE_HEMING_KEY) ||
      window.sessionStorage.getItem(ACTIVE_HEMING_KEY)
    );
  } catch {
    return null;
  }
}

export interface RescueSummary {
  profilesCount: number;
  hemingCount: number;
  rescuedCount: number;
  totalMessages: number;
}

/**
 * 主動重新掃描並合併本機 IndexedDB、localStorage 備援與舊版 ziwei_history 紀錄。
 */
export async function rescueAllLocalData(): Promise<RescueSummary> {
  if (!isBrowser()) {
    return { profilesCount: 0, hemingCount: 0, rescuedCount: 0, totalMessages: 0 };
  }
  try {
    window.localStorage.removeItem(LEGACY_HISTORY_RESCUED_KEY);
  } catch {
    // ignore
  }

  const beforeProfiles = await getAllProfiles();
  const rescued = await rescueLegacyHistoryProfiles([...beforeProfiles], true);
  const [profiles, hemingRecords] = await Promise.all([getAllProfiles(), getAllHemingRecords()]);

  // 確保最新合併結果同步回 localStorage 備援
  writeFallbackList(FALLBACK_PROFILES_KEY, profiles.slice(0, 20));
  writeFallbackList(FALLBACK_HEMING_KEY, hemingRecords.slice(0, 20));

  const totalMessages =
    profiles.reduce((sum, p) => sum + (p.messages?.filter(m => !m.hidden).length || 0), 0) +
    hemingRecords.reduce((sum, r) => sum + (r.messages?.filter(m => !m.hidden).length || 0), 0);

  emitProfilesChanged();
  return {
    profilesCount: profiles.length,
    hemingCount: hemingRecords.length,
    rescuedCount: rescued.length,
    totalMessages,
  };
}

export interface LibraryBackupPayload {
  version: 1;
  exportedAt: number;
  profiles: Profile[];
  hemingRecords: HemingRecord[];
}

/**
 * 匯出本機所有個人命盤、合盤與完整對話紀錄為 JSON 字串（供跨瀏覽器／手機／電腦備份轉移）。
 */
export async function exportAllLibraryData(): Promise<string> {
  const [profiles, hemingRecords] = await Promise.all([getAllProfiles(), getAllHemingRecords()]);
  const payload: LibraryBackupPayload = {
    version: 1,
    exportedAt: Date.now(),
    profiles,
    hemingRecords,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * 從備份 JSON 匯入並合併個人命盤與合盤紀錄（自動保留對話較完整者，不覆蓋既有對話）。
 */
export async function importAllLibraryData(
  jsonText: string,
): Promise<{ profilesImported: number; hemingImported: number }> {
  const parsed = JSON.parse(jsonText) as Partial<LibraryBackupPayload> | Profile[];
  let incomingProfiles: Profile[] = [];
  let incomingHeming: HemingRecord[] = [];

  if (Array.isArray(parsed)) {
    incomingProfiles = parsed.filter(item => item && item.birthInfo && item.name);
  } else if (parsed && typeof parsed === 'object') {
    if (Array.isArray(parsed.profiles)) incomingProfiles = parsed.profiles;
    if (Array.isArray(parsed.hemingRecords)) incomingHeming = parsed.hemingRecords;
  }

  let profilesImported = 0;
  for (const raw of incomingProfiles) {
    if (!raw?.name || !raw?.birthInfo) continue;
    try {
      const hydrated = hydrateProfile(raw);
      const existing = await loadProfile(hydrated.name);
      const winner = existing ? pickRicherRecord(existing, hydrated) : hydrated;
      await saveProfile({
        ...winner,
        id: existing?.id || hydrated.id || generateProfileId(),
      });
      profilesImported += 1;
    } catch {
      // skip invalid item
    }
  }

  let hemingImported = 0;
  for (const raw of incomingHeming) {
    if (!raw?.formA || !raw?.formB) continue;
    try {
      const hydrated = hydrateHemingRecord(raw);
      const existing = hydrated.id ? await loadHemingRecordById(hydrated.id) : null;
      const winner = existing ? pickRicherRecord(existing, hydrated) : hydrated;
      await saveHemingRecord({
        ...winner,
        id: existing?.id || hydrated.id || generateProfileId(),
      });
      hemingImported += 1;
    } catch {
      // skip invalid item
    }
  }

  emitProfilesChanged();
  return { profilesImported, hemingImported };
}
