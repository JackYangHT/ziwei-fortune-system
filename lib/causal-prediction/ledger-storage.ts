/**
 * 本機事前預測與事後雙欄對帳紀錄庫（遵守第十二節第 9、10 條鎖定死規律）：
 * - 每天睡前先對帳前一日，再事先預測隔日
 * - 事前寫入紀錄後鎖定（事後不改口、不覆蓋原預測、錯誤保留）
 * - 與系統架構文件完全分離，僅保存於使用者本機瀏覽器 localStorage
 */

export interface StoredBedtimePrediction {
  /** 不可變更的紀錄編號 */
  readonly id: string;
  /** 對應命盤識別鍵（不含完整敏感結構，僅做分人對帳） */
  readonly chartKey: string;
  /** 預測目標日期（YYYY-MM-DD） */
  readonly forecastDate: string;
  /** 事前鎖定寫入時間戳（ISO） */
  readonly lockedAt: string;
  /** 居住／工作方位 */
  readonly residenceDirection: string;
  readonly workDirection: string;
  /** 事前總判摘要（鎖定後不可修改） */
  readonly summaryHeadline: string;
  /** 事前信心程度（%） */
  readonly confidenceScore: number;
  readonly confidenceLevel: '高' | '中' | '低';
  /** 事前完整九段預測原文（鎖定後不可修改，事後不改口） */
  readonly sections: Record<number, string>;
  /** 事後雙欄對帳結果（只可追加寫入，原預測保留不動） */
  reconciliation: {
    reconciledAt: string;
    conditionOccurred: 'yes' | 'partial' | 'no';
    consciousActionTaken: 'yes' | 'partial' | 'no';
    hitStatus: 'hit' | 'partial' | 'miss';
    note: string;
  } | null;
}

const STORAGE_KEY = 'ziwei_causal_bedtime_ledger_v2';

export function loadBedtimeLedger(chartKey: string): StoredBedtimePrediction[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as StoredBedtimePrediction[];
    if (!Array.isArray(all)) return [];
    return all
      .filter((r) => r && r.chartKey === chartKey)
      .sort((a, b) => (b.forecastDate > a.forecastDate ? 1 : -1));
  } catch {
    return [];
  }
}

function loadAllLedgers(): StoredBedtimePrediction[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredBedtimePrediction[]) : [];
  } catch {
    return [];
  }
}

/**
 * 事前鎖定寫入預測紀錄。若同一命盤與同一 forecastDate 已寫入過，直接回傳原紀錄（絕不改口覆蓋）。
 */
export function lockPreEventPrediction(
  entry: Omit<StoredBedtimePrediction, 'id' | 'lockedAt' | 'reconciliation'>,
): { record: StoredBedtimePrediction; alreadyLocked: boolean } {
  const all = loadAllLedgers();
  const existing = all.find(
    (r) => r.chartKey === entry.chartKey && r.forecastDate === entry.forecastDate,
  );
  if (existing) {
    return { record: existing, alreadyLocked: true };
  }
  const created: StoredBedtimePrediction = {
    ...entry,
    id: `ledger_${entry.forecastDate}_${Date.now().toString(36)}`,
    lockedAt: new Date().toISOString(),
    reconciliation: null,
  };
  const next = [created, ...all].slice(0, 120);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return { record: created, alreadyLocked: false };
}

/**
 * 事後雙欄對帳：只補寫 reconciliation 欄位，絕不修改原預測內容、絕不刪除錯誤紀錄。
 */
export function reconcileBedtimeRecord(
  id: string,
  payload: {
    conditionOccurred: 'yes' | 'partial' | 'no';
    consciousActionTaken: 'yes' | 'partial' | 'no';
    note: string;
  },
): StoredBedtimePrediction | null {
  const all = loadAllLedgers();
  const idx = all.findIndex((r) => r.id === id);
  if (idx === -1) return null;

  const hitStatus: 'hit' | 'partial' | 'miss' =
    payload.conditionOccurred === 'yes'
      ? 'hit'
      : payload.conditionOccurred === 'partial'
        ? 'partial'
        : 'miss';

  const updated: StoredBedtimePrediction = {
    ...all[idx],
    reconciliation: {
      reconciledAt: new Date().toISOString(),
      conditionOccurred: payload.conditionOccurred,
      consciousActionTaken: payload.consciousActionTaken,
      hitStatus,
      note: payload.note.trim(),
    },
  };
  all[idx] = updated;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
  return updated;
}
