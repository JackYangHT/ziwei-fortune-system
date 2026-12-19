import type { BirthFormState } from '@/components/BirthForm';
import type { BirthInfo } from './types';
import { CITY_GEO_DB, PROVINCES } from './cities';
import { findWorldTimezoneById, findWorldTimezoneByStorageOrOffset } from './world-timezones';
import {
  branchFromSolarMinutes,
  calculateTrueSolarTime,
  isValidGregorianDate,
  resolveZiweiDayOffset,
  shiftGregorianDate,
  type TrueSolarTimeResult,
} from './true-solar-time';

const CHINA_STANDARD_UTC_OFFSET_MINUTES = 480; // UTC+8（中國標準時間）

function isValidLongitude(longitude: number): boolean {
  return longitude >= -180 && longitude <= 180;
}

/**
 * 根據世界國家／時區 ID、儲存名稱或舊版省份／城市查找標準時區偏移（分鐘）。
 * 台灣與中國皆為 480（UTC+8）；泰國為 420（UTC+7）。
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
 * 將任意國家／時區的當地出生時間，精確換算為中國標準時間（UTC+8）供紫微斗數與八字排盤使用。
 */
export function convertLocalTimeToChinaStandardTime(input: {
  year: number;
  month: number;
  day: number;
  clockHour: number;
  clockMinute: number;
  utcOffsetMinutes: number;
}): TrueSolarTimeResult {
  const dateValid = isValidGregorianDate(input.year, input.month, input.day);
  const deltaMinutes = CHINA_STANDARD_UTC_OFFSET_MINUTES - input.utcOffsetMinutes;
  const rawMinutes = input.clockHour * 60 + input.clockMinute + deltaMinutes;
  const dayOffset = Math.floor(rawMinutes / 1440);
  const normalizedMinutes = ((rawMinutes % 1440) + 1440) % 1440;
  const hour = Math.floor(normalizedMinutes / 60);
  const minute = Math.floor(normalizedMinutes % 60);

  return {
    dateValid,
    corrected: deltaMinutes !== 0,
    longitudeCorrectionMinutes: deltaMinutes,
    equationOfTimeMinutes: 0,
    totalCorrectionMinutes: deltaMinutes,
    rawMinutes,
    normalizedMinutes,
    dayOffset,
    hour,
    minute,
    second: 0,
    branch: branchFromSolarMinutes(normalizedMinutes),
  };
}

/**
 * 表單預覽和提交共用：
 * - 若有設定世界國家／時區（timezoneId 或 utcOffsetMinutes），一律依「紫微斗數與八字以中國時間 UTC+8 為準」精確換算；
 * - 若為舊版自訂經度資料（未指定 timezoneId / utcOffsetMinutes），保留原有真太陽時計算以完全相容舊檔案與回歸測試。
 */
export function formToTrueSolarTime(
  form: Pick<BirthFormState, 'year' | 'month' | 'day' | 'clockHour' | 'clockMinute' | 'province' | 'longitude'> & {
    city?: string;
    timezoneId?: string;
    utcOffsetMinutes?: number;
  },
): TrueSolarTimeResult {
  const explicitUtcOffset =
    typeof form.utcOffsetMinutes === 'number' && Number.isFinite(form.utcOffsetMinutes)
      ? form.utcOffsetMinutes
      : form.timezoneId
        ? findWorldTimezoneById(form.timezoneId)?.utcOffsetMinutes
        : form.province
          ? findWorldTimezoneByStorageOrOffset(form.province)?.utcOffsetMinutes
          : undefined;

  if (explicitUtcOffset !== undefined) {
    return convertLocalTimeToChinaStandardTime({
      year: parseInt(form.year) || 0,
      month: parseInt(form.month) || 0,
      day: parseInt(form.day) || 0,
      clockHour: parseInt(form.clockHour) || 0,
      clockMinute: parseInt(form.clockMinute) || 0,
      utcOffsetMinutes: explicitUtcOffset,
    });
  }

  return calculateTrueSolarTime({
    year: parseInt(form.year) || 0,
    month: parseInt(form.month) || 0,
    day: parseInt(form.day) || 0,
    clockHour: parseInt(form.clockHour) || 0,
    clockMinute: parseInt(form.clockMinute) || 0,
    longitude: form.province ? form.longitude : undefined,
    utcOffsetMinutes: form.province ? resolveFormUtcOffsetMinutes(form) : undefined,
  });
}

/**
 * BirthFormState → BirthInfo
 * 紫微斗數與八字一律以中國時間（UTC+8）為準，並於 23:00–23:59（晚子時）按次日排盤。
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
    longitude: form.province ? form.longitude : undefined,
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
