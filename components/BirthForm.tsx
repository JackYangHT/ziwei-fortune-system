'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { BirthInfo } from '@/lib/ziwei/types';
import { SHICHEN } from '@/lib/ziwei/constants';
import { useTheme } from '@/components/ThemeProvider';
import { useLanguage } from '@/components/LanguageProvider';
import {
  WORLD_TIMEZONES,
  findWorldTimezoneById,
  findWorldTimezoneByStorageOrOffset,
  formatUtcOffset,
} from '@/lib/ziwei/world-timezones';
import { formToBirthInfo, formToTrueSolarTime, resolveFormUtcOffsetMinutes } from '@/lib/ziwei/share';
import { formatTrueSolarClock, shiftGregorianDate } from '@/lib/ziwei/true-solar-time';

export interface BirthFormState {
  name: string;
  year: string;
  month: string;
  day: string;
  clockHour: string;
  clockMinute: string;
  unknownTime: boolean;
  province: string;
  city: string;
  longitude: number;
  gender: 'male' | 'female';
  timezoneId?: string;
  utcOffsetMinutes?: number;
}

interface BirthFormProps {
  onSubmit: (info: BirthInfo) => void;
  loading?: boolean;
  initialData?: Partial<BirthFormState>;
  onFormSave?: (data: BirthFormState) => void;
  /** 隱藏內部「立即起盤」按鈕（合盤等場景由父級統一觸發） */
  hideSubmit?: boolean;
}

const SHICHEN_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const SHICHEN_THAI = [
  'ยามจื่อ (子時)',
  'ยามโฉ่ว (丑時)',
  'ยามอิ๋น (寅時)',
  'ยามเหม่า (卯時)',
  'ยามเฉิน (辰時)',
  'ยามซื่อ (巳時)',
  'ยามอู่ (午時)',
  'ยามเว่ย (未時)',
  'ยามเซิน (申時)',
  'ยามโหย่ว (酉時)',
  'ยามซวี (戌時)',
  'ยามไห่ (亥時)',
];
const THAI_MONTHS = [
  '1 (ม.ค.)',
  '2 (ก.พ.)',
  '3 (มี.ค.)',
  '4 (เม.ย.)',
  '5 (พ.ค.)',
  '6 (มิ.ย.)',
  '7 (ก.ค.)',
  '8 (ส.ค.)',
  '9 (ก.ย.)',
  '10 (ต.ค.)',
  '11 (พ.ย.)',
  '12 (ธ.ค.)',
];

function isValidDate(y: number, m: number, d: number): boolean {
  if (!y || !m || !d) return false;
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

function resolveInitialTimezone(initialData: Partial<BirthFormState> | undefined, defaultId: 'TH' | 'TW') {
  const byId = findWorldTimezoneById(initialData?.timezoneId);
  if (byId) return byId;
  const byStorage = findWorldTimezoneByStorageOrOffset(initialData?.province, initialData?.utcOffsetMinutes);
  if (byStorage) return byStorage;
  return findWorldTimezoneById(defaultId) ?? WORLD_TIMEZONES[0];
}

export default function BirthForm({ onSubmit, loading, initialData, onFormSave, hideSubmit }: BirthFormProps) {
  const { theme } = useTheme();
  const { lang } = useLanguage();
  const isDark = theme === 'dark';
  const isTh = lang === 'th';

  const defaultTzId: 'TH' | 'TW' = isTh ? 'TH' : 'TW';
  const initialTz = resolveInitialTimezone(initialData, defaultTzId);

  const [form, setForm] = useState<BirthFormState>({
    name: initialData?.name ?? '',
    year: initialData?.year ?? '',
    month: initialData?.month ?? '',
    day: initialData?.day ?? '',
    clockHour: initialData?.clockHour ?? '8',
    clockMinute: initialData?.clockMinute ?? '0',
    unknownTime: initialData?.unknownTime ?? false,
    province: initialData?.province || initialTz.storageName,
    city: initialData?.city ?? '',
    longitude: initialData?.longitude ?? initialTz.longitude,
    gender: initialData?.gender ?? 'male',
    timezoneId: initialData?.timezoneId ?? initialTz.id,
    utcOffsetMinutes: initialData?.utcOffsetMinutes ?? initialTz.utcOffsetMinutes,
  });

  const [userPickedTz, setUserPickedTz] = useState(Boolean(initialData?.timezoneId || initialData?.province));
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // 當切換語言且用戶尚未手動改過出生國家時，自動切換為該語言常用預設國家（泰語→泰國 UTC+7，繁中→台灣 UTC+8）
  useEffect(() => {
    if (userPickedTz) return;
    const nextTz = findWorldTimezoneById(isTh ? 'TH' : 'TW');
    if (!nextTz) return;
    setForm(prev =>
      prev.timezoneId === nextTz.id
        ? prev
        : {
            ...prev,
            timezoneId: nextTz.id,
            utcOffsetMinutes: nextTz.utcOffsetMinutes,
            province: nextTz.storageName,
            city: '',
            longitude: nextTz.longitude,
          },
    );
  }, [isTh, userPickedTz]);

  // 外部 initialData 變化時同步
  useEffect(() => {
    if (!initialData) return;
    const tz = resolveInitialTimezone(initialData, isTh ? 'TH' : 'TW');
    if (initialData.timezoneId || initialData.province) {
      setUserPickedTz(true);
    }
    setForm(prev => ({
      name: initialData.name ?? prev.name,
      year: initialData.year ?? prev.year,
      month: initialData.month ?? prev.month,
      day: initialData.day ?? prev.day,
      clockHour: initialData.clockHour ?? prev.clockHour,
      clockMinute: initialData.clockMinute ?? prev.clockMinute,
      unknownTime: initialData.unknownTime ?? prev.unknownTime,
      province: initialData.province || tz.storageName,
      city: initialData.city ?? '',
      longitude: initialData.longitude ?? tz.longitude,
      gender: initialData.gender ?? prev.gender,
      timezoneId: initialData.timezoneId ?? tz.id,
      utcOffsetMinutes: initialData.utcOffsetMinutes ?? tz.utcOffsetMinutes,
    }));
  }, [
    initialData?.name,
    initialData?.year,
    initialData?.month,
    initialData?.day,
    initialData?.clockHour,
    initialData?.clockMinute,
    initialData?.unknownTime,
    initialData?.province,
    initialData?.city,
    initialData?.longitude,
    initialData?.gender,
    initialData?.timezoneId,
    initialData?.utcOffsetMinutes,
    isTh,
  ]);

  useEffect(() => {
    onFormSave?.({ ...form });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form]);

  const activeTz =
    findWorldTimezoneById(form.timezoneId) ??
    findWorldTimezoneByStorageOrOffset(form.province, form.utcOffsetMinutes) ??
    WORLD_TIMEZONES[0];

  const solarTime = formToTrueSolarTime(form);
  const branch = form.unknownTime ? 0 : solarTime.branch;
  const shichenInfo = SHICHEN[branch];
  const utcOffsetMin = resolveFormUtcOffsetMinutes(form) ?? activeTz.utcOffsetMinutes;
  const utcLabel = formatUtcOffset(utcOffsetMin);
  const offsetMin = Math.round(solarTime.totalCorrectionMinutes);
  const lonText = `${Math.abs(form.longitude).toFixed(1)}°${form.longitude >= 0 ? 'E' : 'W'}`;
  const solarCorrectionText = isTh
    ? `พิกัด ${lonText} · ปรับเวลาสุริยคติแท้ท้องถิ่น ${offsetMin >= 0 ? '+' : ''}${offsetMin} นาที`
    : `經度 ${lonText} · 當地真太陽時修正 ${offsetMin >= 0 ? '+' : ''}${offsetMin} 分鐘`;

  const y = parseInt(form.year) || 0;
  const m = parseInt(form.month) || 0;
  const d = parseInt(form.day) || 0;

  const solarDateText = (() => {
    if (!solarTime.dateValid) return '';
    const shifted = solarTime.dayOffset !== 0 ? shiftGregorianDate({ year: y, month: m, day: d }, solarTime.dayOffset) : { year: y, month: m, day: d };
    return `${shifted.year}-${String(shifted.month).padStart(2, '0')}-${String(shifted.day).padStart(2, '0')}`;
  })();

  const errors = {
    year: !form.year
      ? isTh
        ? 'กรุณาเลือกปีเกิด'
        : '請選擇出生年份'
      : y < 1900 || y > 2026
        ? isTh
          ? 'ช่วงปีที่รองรับ: 1900–2026'
          : '年份範圍：1900–2026'
        : '',
    month: !form.month ? (isTh ? 'กรุณาเลือกเดือน' : '請選擇月份') : '',
    day: !form.day
      ? isTh
        ? 'กรุณาเลือกวัน'
        : '請選擇日期'
      : form.year && form.month && !isValidDate(y, m, d)
        ? isTh
          ? `เดือน ${m} ไม่มีวันที่ ${d}`
          : `${m}月沒有${d}日`
        : '',
  };
  const hasError = Object.values(errors).some(Boolean);

  const steps = [
    !!form.year && !!form.month && !!form.day && !errors.year && !errors.month && !errors.day,
    !!form.timezoneId || !!form.province,
    form.unknownTime || (!!form.clockHour && !!form.clockMinute),
    true,
  ];

  const showSummary = steps[0] && steps[2] && !hasError;
  const summaryText = showSummary
    ? [
        isTh ? `${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')} (${utcLabel})` : `${y}年${m}月${d}日（${utcLabel}）`,
        form.unknownTime
          ? isTh
            ? 'ไม่ทราบเวลาเกิด (ยามจื่อ)'
            : '時辰不詳（子時）'
          : isTh
            ? `เวลาสุริยคติแท้ ${formatTrueSolarClock(solarTime)} · ${SHICHEN_THAI[branch]}`
            : `真太陽時 ${formatTrueSolarClock(solarTime)} · ${SHICHEN_NAMES[branch]}時`,
        form.gender === 'male' ? (isTh ? 'ชาย' : '男') : isTh ? 'หญิง' : '女',
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  const handleTimezoneChange = (tzId: string) => {
    const tz = findWorldTimezoneById(tzId);
    if (!tz) return;
    setUserPickedTz(true);
    setForm(prev => ({
      ...prev,
      timezoneId: tz.id,
      utcOffsetMinutes: tz.utcOffsetMinutes,
      province: tz.storageName,
      city: '',
      longitude: tz.longitude,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setTouched({ year: true, month: true, day: true });
    if (hasError) return;
    onFormSave?.({ ...form });
    onSubmit(formToBirthInfo(form));
  };

  // ─── 樣式變數 ────────────────────────────────────────────
  const bg = isDark ? 'rgba(8,16,40,0.85)' : 'rgba(255,255,255,0.92)';
  const border = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(200,160,60,0.22)';
  const labelClr = isDark ? 'rgba(180,200,225,0.92)' : 'rgba(110,72,10,0.82)';
  const inputBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,252,240,0.85)';
  const inputBorder = isDark ? 'rgba(255,255,255,0.18)' : 'rgba(200,160,60,0.28)';
  const inputClr = isDark ? '#e8eef8' : '#2a1a00';
  const focusBorder = isDark ? 'rgba(212,168,67,0.55)' : 'rgba(180,120,20,0.55)';
  const errorClr = isDark ? '#f87171' : '#dc2626';
  const panelBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,250,235,0.72)';
  const panelBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(200,160,60,0.22)';
  const goldText = isDark ? '#d4a843' : '#7a5008';
  const summaryBg = isDark ? 'rgba(37,99,235,0.12)' : 'rgba(37,99,235,0.07)';
  const summaryBorder = isDark ? 'rgba(37,99,235,0.35)' : 'rgba(37,99,235,0.25)';
  const summaryClr = isDark ? 'rgba(147,197,253,0.95)' : 'rgba(37,99,235,0.88)';

  const inputStyle: React.CSSProperties = {
    background: inputBg,
    border: `1px solid ${inputBorder}`,
    color: inputClr,
    borderRadius: '12px',
    padding: '10px 10px',
    fontSize: '13px',
    width: '100%',
    minWidth: 0,
    outline: 'none',
    transition: 'border-color 0.2s',
    scrollMarginBottom: '140px',
  };

  const handleMobileFocus = (el: HTMLElement) => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      window.setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 260);
    }
  };

  const errorInputStyle = { ...inputStyle, borderColor: errorClr };

  function FieldError({ msg }: { msg: string }) {
    return (
      <AnimatePresence>
        {msg && (
          <motion.p
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -4, height: 0 }}
            transition={{ duration: 0.18 }}
            style={{ color: errorClr, fontSize: '11px', marginTop: '4px' }}
          >
            ✕ {msg}
          </motion.p>
        )}
      </AnimatePresence>
    );
  }

  const showErr = (field: string) => touched[field] || submitAttempted;

  const primaryZones = WORLD_TIMEZONES.filter(z => z.group === 'primary');
  const asiaZones = WORLD_TIMEZONES.filter(z => z.group === 'asia');
  const europeAfricaZones = WORLD_TIMEZONES.filter(z => z.group === 'europe_africa');
  const americasZones = WORLD_TIMEZONES.filter(z => z.group === 'americas');

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="w-full min-w-0 p-4 sm:p-6"
      style={{
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: '20px',
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* 標題 */}
      <h3
        style={{
          color: goldText,
          fontSize: '12px',
          letterSpacing: isTh ? '0.06em' : '0.32em',
          textAlign: 'center',
          marginBottom: '16px',
          fontWeight: 600,
        }}
      >
        {isTh ? '── กรอกวันเดือนปีและเวลาเกิด ──' : '── 輸入生辰八字 ──'}
      </h3>

      {/* 進度條 */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '18px' }}>
        {steps.map((done, i) => (
          <motion.div
            key={i}
            animate={{
              background: done
                ? isDark
                  ? '#d4a843'
                  : '#b07820'
                : isDark
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(200,160,60,0.15)',
            }}
            transition={{ duration: 0.3 }}
            style={{ flex: 1, height: '2px', borderRadius: '2px' }}
          />
        ))}
      </div>

      {/* 姓名 */}
      <div className="mb-4">
        <label style={{ display: 'block', fontSize: '11px', color: labelClr, marginBottom: '6px' }}>
          {isTh
            ? 'ชื่อ / ชื่อเล่น (ไม่บังคับ · กรอกแล้วบันทึกเก็บในเครื่องอัตโนมัติ)'
            : '姓名（選填 · 填寫後自動保存至本機命盤庫）'}
        </label>
        <input
          type="text"
          placeholder={isTh ? 'กรอกชื่อหรือชื่อเล่น (เช่น มินท์)' : '請輸入姓名（如：小明）'}
          value={form.name}
          onChange={e => setForm({ ...form, name: e.target.value })}
          style={inputStyle}
          onFocus={e => {
            e.target.style.borderColor = focusBorder;
            handleMobileFocus(e.currentTarget);
          }}
          onBlur={e => {
            e.target.style.borderColor = inputBorder;
          }}
        />
      </div>

      {/* 出生日期（西曆） */}
      <div className="mb-4">
        <label style={{ display: 'block', fontSize: '11px', color: labelClr, marginBottom: '6px' }}>
          {isTh ? 'วันเดือนปีเกิด (ค.ศ. / เทียบ พ.ศ.)' : '出生日期（西曆）'}
        </label>
        <div className="grid grid-cols-3 gap-2">
          <div className="min-w-0">
            <select
              value={form.year}
              onChange={e => {
                setForm({ ...form, year: e.target.value });
                setTouched(t => ({ ...t, year: true }));
              }}
              onFocus={e => handleMobileFocus(e.currentTarget)}
              style={showErr('year') && errors.year ? errorInputStyle : inputStyle}
              required
            >
              <option value="">{isTh ? 'ปี ค.ศ.' : '年份'}</option>
              {Array.from({ length: 127 }, (_, i) => 2026 - i).map(yr => (
                <option key={yr} value={String(yr)}>
                  {isTh ? `${yr} (พ.ศ.${yr + 543})` : `${yr} 年`}
                </option>
              ))}
            </select>
            <FieldError msg={showErr('year') ? errors.year : ''} />
          </div>
          <div className="min-w-0">
            <select
              value={form.month}
              onChange={e => {
                setForm({ ...form, month: e.target.value });
                setTouched(t => ({ ...t, month: true }));
              }}
              onFocus={e => handleMobileFocus(e.currentTarget)}
              style={showErr('month') && errors.month ? errorInputStyle : inputStyle}
              required
            >
              <option value="">{isTh ? 'เดือน' : '月份'}</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map(mo => (
                <option key={mo} value={String(mo)}>
                  {isTh ? THAI_MONTHS[mo - 1] : `${mo} 月`}
                </option>
              ))}
            </select>
            <FieldError msg={showErr('month') ? errors.month : ''} />
          </div>
          <div className="min-w-0">
            <select
              value={form.day}
              onChange={e => {
                setForm({ ...form, day: e.target.value });
                setTouched(t => ({ ...t, day: true }));
              }}
              onFocus={e => handleMobileFocus(e.currentTarget)}
              style={showErr('day') && errors.day ? errorInputStyle : inputStyle}
              required
            >
              <option value="">{isTh ? 'วันที่' : '日期'}</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map(dy => (
                <option key={dy} value={String(dy)}>
                  {isTh ? `${dy}` : `${dy} 日`}
                </option>
              ))}
            </select>
            <FieldError msg={showErr('day') ? errors.day : ''} />
          </div>
        </div>
      </div>

      {/* 出生國家／世界時區（泰國、台灣、中國各單一時間，並涵蓋全世界時區） */}
      <div className="mb-4">
        <label style={{ display: 'block', fontSize: '11px', color: labelClr, marginBottom: '6px' }}>
          {isTh
            ? 'ประเทศ / เขตเวลาที่เกิด (รองรับทุกประเทศทั่วโลก)'
            : '出生國家／世界時區（泰國・台灣・中國各單一時間，含全球時區）'}
        </label>
        <select
          value={activeTz.id}
          onChange={e => handleTimezoneChange(e.target.value)}
          style={inputStyle}
          onFocus={e => {
            e.target.style.borderColor = focusBorder;
            handleMobileFocus(e.currentTarget);
          }}
          onBlur={e => {
            e.target.style.borderColor = inputBorder;
          }}
        >
          <optgroup label={isTh ? 'ประเทศยอดนิยม' : '常用國家'}>
            {primaryZones.map(z => (
              <option key={z.id} value={z.id}>
                {isTh ? z.labelTh : z.labelZh}
              </option>
            ))}
          </optgroup>
          <optgroup label={isTh ? 'เอเชียและแปซิฟิก' : '亞太與中東時區'}>
            {asiaZones.map(z => (
              <option key={z.id} value={z.id}>
                {isTh ? z.labelTh : z.labelZh}
              </option>
            ))}
          </optgroup>
          <optgroup label={isTh ? 'ยุโรปและแอฟริกา' : '歐洲與非洲時區'}>
            {europeAfricaZones.map(z => (
              <option key={z.id} value={z.id}>
                {isTh ? z.labelTh : z.labelZh}
              </option>
            ))}
          </optgroup>
          <optgroup label={isTh ? 'อเมริกาและแปซิฟิกตะวันตก' : '美洲與大西洋時區'}>
            {americasZones.map(z => (
              <option key={z.id} value={z.id}>
                {isTh ? z.labelTh : z.labelZh}
              </option>
            ))}
          </optgroup>
        </select>
        <p
          className="mt-1.5 leading-relaxed"
          style={{ fontSize: '10.5px', color: isDark ? 'rgba(180,210,235,0.85)' : 'rgba(100,70,10,0.72)' }}
        >
          {isTh
            ? `✦ คำนวณตามเวลาสุริยคติแท้ของประเทศที่เกิดโดยตรง (ไม่ต้องแปลงเป็นเวลาจีน/ไต้หวัน) · ${solarCorrectionText}`
            : `✦ 依出生地當地直接計算地方真太陽時（不轉換為中國／台灣時間）· ${solarCorrectionText}`}
        </p>
        {activeTz.id === 'TW' && y >= 1945 && y <= 1979 && (
          <p
            className="mt-1.5 px-2.5 py-1.5 rounded-lg leading-relaxed"
            style={{
              fontSize: '10.5px',
              background: isDark ? 'rgba(245,158,11,0.12)' : 'rgba(245,158,11,0.10)',
              border: '1px solid rgba(245,158,11,0.35)',
              color: isDark ? '#fbbf24' : '#92400e',
            }}
          >
            {isTh
              ? '⚠ หมายเหตุ (ตาราง 4): ผู้ที่เกิดในไต้หวันช่วงปี ค.ศ. 1945–1979 โปรดตรวจสอบว่าวันเกิดอยู่ในช่วงเวลาออมแสง (夏令時間) หรือไม่ หากใช่ควรลบออก 1 ชั่วโมง'
              : '⚠ 表 4 提醒：台灣 1945–1979 年間部分月份曾實施「夏令時間」，若出生於夏令時期間請確認是否須減 1 小時。'}
          </p>
        )}
      </div>

      {/* 出生時間（當地鐘錶時間 → 當地真太陽時） */}
      <div className="mb-4">
        <label style={{ display: 'block', fontSize: '11px', color: labelClr, marginBottom: '6px' }}>
          {isTh
            ? `เวลาเกิดตามเวลาท้องถิ่น (${utcLabel})`
            : `出生當地時間（${utcLabel}）`}
        </label>
        <div
          style={{
            borderRadius: '14px',
            padding: '12px',
            background: panelBg,
            border: `1px solid ${panelBorder}`,
            opacity: form.unknownTime ? 0.45 : 1,
            pointerEvents: form.unknownTime ? 'none' : 'auto',
            transition: 'opacity 0.2s',
          }}
        >
          <div className="grid grid-cols-2 gap-2 mb-2.5">
            <select
              value={form.clockHour}
              onChange={e => setForm({ ...form, clockHour: e.target.value })}
              style={inputStyle}
            >
              {Array.from({ length: 24 }, (_, i) => i).map(h => (
                <option key={h} value={String(h)}>
                  {isTh ? `${h.toString().padStart(2, '0')} น.` : `${h.toString().padStart(2, '0')} 時`}
                </option>
              ))}
            </select>
            <select
              value={form.clockMinute}
              onChange={e => setForm({ ...form, clockMinute: e.target.value })}
              style={inputStyle}
            >
              {Array.from({ length: 60 }, (_, i) => i).map(min => (
                <option key={min} value={String(min)}>
                  {isTh ? `${min.toString().padStart(2, '0')} นาที` : `${min.toString().padStart(2, '0')} 分`}
                </option>
              ))}
            </select>
          </div>

          {/* 當地真太陽時與時辰結果 */}
          <div className="text-center py-1 space-y-0.5">
            <div style={{ fontSize: '11px', color: isDark ? 'rgba(180,205,235,0.88)' : 'rgba(110,72,10,0.78)' }}>
              {isTh ? 'เวลาสุริยคติแท้ท้องถิ่น (真太陽時): ' : '當地真太陽時：'}
              <strong style={{ color: goldText }}>
                {solarDateText && solarTime.dayOffset !== 0 ? `${solarDateText} ` : ''}
                {formatTrueSolarClock(solarTime)}
              </strong>
              {solarTime.dayOffset !== 0 && (
                <span
                  className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold"
                  style={{ background: 'rgba(245,158,11,0.18)', color: isDark ? '#fbbf24' : '#b45309' }}
                >
                  {solarTime.dayOffset > 0
                    ? isTh
                      ? `+${solarTime.dayOffset} วัน`
                      : `+${solarTime.dayOffset} 天`
                    : isTh
                      ? `${solarTime.dayOffset} วัน`
                      : `${solarTime.dayOffset} 天`}
                </span>
              )}
            </div>
            <div>
              <span style={{ fontSize: '14px', color: goldText, fontWeight: 700, letterSpacing: '0.06em' }}>
                {isTh ? SHICHEN_THAI[branch] : `${SHICHEN_NAMES[branch]}時`}
              </span>
              {shichenInfo && (
                <span
                  style={{
                    fontSize: '10.5px',
                    color: isDark ? 'rgba(170,195,220,0.78)' : 'rgba(120,80,10,0.65)',
                    marginLeft: '6px',
                  }}
                >
                  ({shichenInfo.range})
                </span>
              )}
            </div>
          </div>
        </div>

        <label className="flex items-center gap-2 mt-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.unknownTime}
            onChange={e => setForm({ ...form, unknownTime: e.target.checked })}
            style={{ width: '14px', height: '14px', borderRadius: '4px', cursor: 'pointer', flexShrink: 0 }}
          />
          <span style={{ fontSize: '11px', color: isDark ? 'rgba(175,195,220,0.8)' : 'rgba(110,75,15,0.7)' }}>
            {isTh
              ? 'ไม่ทราบเวลาเกิดที่แน่นอน (ใช้ยามจื่อ 子時 23:00–01:00 แทน)'
              : '不知道出生時間，以子時（23:00–01:00）起盤'}
          </span>
        </label>
        {!form.unknownTime && form.clockHour === '23' && (
          <p
            className="mt-2 px-2.5 py-1.5 rounded-lg leading-relaxed"
            style={{
              fontSize: '10.5px',
              background: isDark ? 'rgba(56,189,248,0.10)' : 'rgba(56,189,248,0.08)',
              border: '1px solid rgba(56,189,248,0.32)',
              color: isDark ? '#7dd3fc' : '#0369a1',
            }}
          >
            {isTh
              ? 'ⓘ หมายเหตุยามจื่อดึก (23:00–24:00 晚子時): โหราศาสตร์จีนมี 2 สำนัก (เปลี่ยนวันทันทีที่ 23:00 กับเปลี่ยนที่ 00:00) โปรดตรวจสอบคู่เสาวัน (日柱) ให้ตรงตามสายที่ใช้นะครับ'
              : 'ⓘ 表 4 提醒（23:00–24:00 晚子時）：命理界有「早晚子（23:00 換時不換日）」與「23:00 換日」兩派差異，問診時可主動核對日柱與命盤感受。'}
          </p>
        )}
      </div>

      {/* 性別 */}
      <div className="mb-5">
        <label style={{ display: 'block', fontSize: '11px', color: labelClr, marginBottom: '6px' }}>
          {isTh ? 'เพศ' : '性別'}
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          {(['male', 'female'] as const).map(g => {
            const active = form.gender === g;
            const isMale = g === 'male';
            const accent = isMale ? '37,99,235' : '225,29,72';
            return (
              <motion.button
                key={g}
                type="button"
                onClick={() => setForm({ ...form, gender: g })}
                whileTap={{ scale: 0.97 }}
                style={{
                  padding: '10px',
                  borderRadius: '12px',
                  fontSize: '13px',
                  fontWeight: 500,
                  border: `1px solid ${active ? `rgba(${accent},0.6)` : inputBorder}`,
                  background: active ? `rgba(${accent},0.10)` : inputBg,
                  color: active
                    ? `rgba(${accent},0.95)`
                    : isDark
                      ? 'rgba(190,205,225,0.78)'
                      : 'rgba(100,80,40,0.65)',
                  transition: 'all 0.2s',
                  cursor: 'pointer',
                }}
              >
                {isMale ? (isTh ? '♂ ชาย' : '♂ 男') : isTh ? '♀ หญิง' : '♀ 女'}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Summary Chip */}
      <AnimatePresence>
        {showSummary && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0, marginBottom: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto', marginBottom: 12 }}
            exit={{ opacity: 0, y: -8, height: 0, marginBottom: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <div
              style={{
                background: summaryBg,
                border: `1px solid ${summaryBorder}`,
                borderRadius: '12px',
                padding: '9px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '12px', color: summaryClr, flexShrink: 0 }}>✓</span>
              <span style={{ fontSize: '11px', color: summaryClr, flex: 1, wordBreak: 'break-word' }}>
                {summaryText}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 提交按鈕 */}
      {!hideSubmit && (
        <motion.button
          type="submit"
          disabled={loading}
          whileHover={loading ? {} : { scale: 1.01 }}
          whileTap={loading ? {} : { scale: 0.98 }}
          style={{
            width: '100%',
            padding: '13px 16px',
            borderRadius: '14px',
            fontSize: '13px',
            fontWeight: 600,
            letterSpacing: isTh ? '0.04em' : '0.15em',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            background: loading
              ? isDark
                ? 'rgba(212,168,67,0.15)'
                : 'rgba(180,120,20,0.15)'
              : isDark
                ? 'linear-gradient(135deg, rgba(180,130,40,0.95), rgba(240,200,80,0.95))'
                : 'linear-gradient(135deg, #9a6210, #c88020)',
            color: loading ? (isDark ? 'rgba(212,168,67,0.4)' : 'rgba(120,80,10,0.4)') : isDark ? '#08080a' : '#fff8e8',
            boxShadow: loading ? 'none' : isDark ? '0 4px 20px rgba(212,168,67,0.2)' : '0 4px 16px rgba(140,100,20,0.25)',
            transition: 'all 0.2s',
          }}
        >
          {loading ? (
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                style={{
                  display: 'inline-block',
                  width: '12px',
                  height: '12px',
                  border: '2px solid currentColor',
                  borderTopColor: 'transparent',
                  borderRadius: '50%',
                }}
              />
              {isTh ? 'กำลังคำนวณผังดวง 8 โมดูล…' : '正在演算八大模組命盤…'}
            </span>
          ) : isTh ? (
            'ผูกดวงทันที · คำนวณเหตุและผล'
          ) : (
            '立即起盤 · 展開因果命盤'
          )}
        </motion.button>
      )}
    </motion.form>
  );
}
