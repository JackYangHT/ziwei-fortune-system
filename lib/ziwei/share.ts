import type { BirthFormState } from '@/components/BirthForm';
import type { BirthInfo } from './types';
import { CITY_GEO_DB, PROVINCES } from './cities';
import { findWorldTimezoneById, findWorldTimezoneByStorageOrOffset } from './world-timezones';
import {
  calculateTrueSolarTime,
  resolveZiweiDayOffset,
  shiftGregorianDate,
  type TrueSolarTimeResult,
} from './true-solar-time';

function isValidLongitude(longitude: number): boolean {
  return longitude >= -180 && longitude <= 180;
}

/**
 * 根據世界國家／時區 ID、儲存名稱或舊版省份／城市查找標準時區偏移（分鐘）。
 * 台灣與中國為 480（UTC+8）；泰國為 420（UTC+7）。
 */
export function resolveFormUtcOffsetMinutes(form: {
  province?: string;
  city?: string;
  timezoneId?: string;
  utcOffsetMinutes?: number;
}): number | undefined {
  if (typeof form.utcOffsetMinutes === 'number' && Number.isFinite(form.utcOffsetMinutes)) {
    return form.utcOffsetMinutes;
  }
  if (form.timezoneId) {
    const byId = findWorldTimezoneById(form.timezoneId);
    if (byId) return byId.utcOffsetMinutes;
  }
  if (form.province) {
    const worldTz = findWorldTimezoneByStorageOrOffset(form.province);
    if (worldTz) return worldTz.utcOffsetMinutes;
  }
  if (form.city && CITY_GEO_DB[form.city]?.utcOffsetMinutes !== undefined) {
    return CITY_GEO_DB[form.city].utcOffsetMinutes;
  }
  if (form.province) {
    const prov = PROVINCES.find(p => p.name === form.province);
    const cityInfo = form.city ? prov?.cities.find(c => c.name === form.city) : prov?.cities[0];
    if (cityInfo?.utcOffsetMinutes !== undefined) {
      return cityInfo.utcOffsetMinutes;
    }
  }
  return undefined;
}

/**
 * 表單預覽和提交共用：一律依「出生地當地真太陽時」計算（不轉換為中國或台灣時間）。
 * 地方真太陽時 = 當地鐘錶時間 + (出生地經度 − 當地時區中央經線) × 4 分鐘 + 均時差。
 */
export function formToTrueSolarTime(
  form: Pick<BirthFormState, 'year' | 'month' | 'day' | 'clockHour' | 'clockMinute' | 'province' | 'longitude'> & {
    city?: string;
    timezoneId?: string;
    utcOffsetMinutes?: number;
  },
): TrueSolarTimeResult {
  const worldTz =
    findWorldTimezoneById(form.timezoneId) ??
    (form.province ? findWorldTimezoneByStorageOrOffset(form.province, form.utcOffsetMinutes) : undefined);

  const hasLocation = Boolean(form.timezoneId || form.province || form.utcOffsetMinutes !== undefined);
  const longitude = hasLocation
    ? (typeof form.longitude === 'number' && Number.isFinite(form.longitude) ? form.longitude : worldTz?.longitude)
    : undefined;
  const utcOffsetMinutes = hasLocation ? resolveFormUtcOffsetMinutes(form) : undefined;

  return calculateTrueSolarTime({
    year: parseInt(form.year) || 0,
    month: parseInt(form.month) || 0,
    day: parseInt(form.day) || 0,
    clockHour: parseInt(form.clockHour) || 0,
    clockMinute: parseInt(form.clockMinute) || 0,
    longitude,
    utcOffsetMinutes,
  });
}

/**
 * BirthFormState → BirthInfo
 * 依出生地當地真太陽時判定時辰與晚子時換日（23:00–23:59 按次日排盤）。
 */
export function formToBirthInfo(form: BirthFormState): BirthInfo {
  let y = parseInt(form.year) || 0;
  let m = parseInt(form.month) || 0;
  let d = parseInt(form.day) || 0;
  let hour = 0;

  if (!form.unknownTime) {
    const solar = formToTrueSolarTime(form);
    hour = solar.branch;
    const dayOffset = resolveZiweiDayOffset(solar);
    if (dayOffset !== 0 && solar.dateValid) {
      ({ year: y, month: m, day: d } = shiftGregorianDate({ year: y, month: m, day: d }, dayOffset));
    }
  }

  return {
    year: y,
    month: m,
    day: d,
    hour,
    gender: form.gender,
    name: form.name || undefined,
    province: form.province || undefined,
    city: form.city || undefined,
    longitude: form.province || form.timezoneId ? form.longitude : undefined,
  };
}

/** BirthFormState → URLSearchParams（用於分享連結） */
export function formToSearchParams(form: BirthFormState): URLSearchParams {
  const p = new URLSearchParams();
  if (form.name) p.set('n', form.name);
  p.set('y', form.year);
  p.set('m', form.month);
  p.set('d', form.day);
  if (form.unknownTime) {
    p.set('u', '1');
  } else {
    p.set('h', form.clockHour);
    p.set('mi', form.clockMinute);
  }
  if (form.timezoneId) p.set('tz', form.timezoneId);
  if (typeof form.utcOffsetMinutes === 'number' && Number.isFinite(form.utcOffsetMinutes)) {
    p.set('uo', String(form.utcOffsetMinutes));
  }
  if (form.province) p.set('p', form.province);
  if (form.city) p.set('c', form.city);
  if (form.longitude !== 120 && isValidLongitude(form.longitude)) p.set('lo', String(form.longitude));
  p.set('g', form.gender === 'male' ? 'm' : 'f');
  return p;
}

/** URLSearchParams → Partial<BirthFormState>，不完整時返回 null */
export function searchParamsToForm(params: URLSearchParams): Partial<BirthFormState> | null {
  const year = params.get('y');
  const month = params.get('m');
  const day = params.get('d');
  if (!year || !month || !day) return null;
  const rawLongitude = params.get('lo')?.trim();
  const longitude = rawLongitude ? Number(rawLongitude) : 120;
  const rawUtcOffset = params.get('uo')?.trim();
  const parsedUtcOffset = rawUtcOffset ? Number(rawUtcOffset) : undefined;
  return {
    name: params.get('n') || '',
    year,
    month,
    day,
    unknownTime: params.get('u') === '1',
    clockHour: params.get('h') || '8',
    clockMinute: params.get('mi') || '0',
    timezoneId: params.get('tz') || undefined,
    utcOffsetMinutes:
      parsedUtcOffset !== undefined && Number.isFinite(parsedUtcOffset) ? parsedUtcOffset : undefined,
    province: params.get('p') || '',
    city: params.get('c') || '',
    longitude: isValidLongitude(longitude) ? longitude : 120,
    gender: params.get('g') === 'f' ? 'female' : 'male',
  };
}
