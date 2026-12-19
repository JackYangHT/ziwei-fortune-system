'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ZiweiChart } from '@/lib/ziwei/types';
import { useLanguage } from '@/components/LanguageProvider';
import { generateNextDayBedtimeForecast } from '@/lib/causal-prediction';

const DIRECTIONS = [
  { id: '中宮', zh: '中宮（未指定）', th: 'จุดกลาง / ไม่ระบุทิศ (中宮)' },
  { id: '東', zh: '東（正東）', th: 'ทิศตะวันออก (東)' },
  { id: '南', zh: '南（正南）', th: 'ทิศใต้ (南)' },
  { id: '西', zh: '西（正西）', th: 'ทิศตะวันตก (西)' },
  { id: '北', zh: '北（正北）', th: 'ทิศเหนือ (北)' },
  { id: '東南', zh: '東南', th: 'ทิศตะวันออกเฉียงใต้ (東南)' },
  { id: '東北', zh: '東北', th: 'ทิศตะวันออกเฉียงเหนือ (東北)' },
  { id: '西南', zh: '西南', th: 'ทิศตะวันตกเฉียงใต้ (西南)' },
  { id: '西北', zh: '西北', th: 'ทิศตะวันตกเฉียงเหนือ (西北)' },
] as const;

const SECTION_TITLES_TH: Record<number, string> = {
  1: '1. สรุปภาพรวมพรุ่งนี้・ประตูสภาพแวดล้อมใหญ่ 順/逆/平 (總判)',
  2: '2. สภาพแวดล้อมใหญ่・24 節氣・流日 3 ชั้น・九宮 (大環境)',
  3: '3. การงานและหน้าที่・大運/流年/流日 (工作事業)',
  4: '4. การเงินและทรัพยากร・財帛・化祿 (財務資源)',
  5: '5. ความสัมพันธ์และผู้ใหญ่อุปถัมภ์ประจำวัน (人際與貴人)',
  6: '6. พลังงานและการพักผ่อน (健康精力・ไม่ใช่วินิจฉัยโรค)',
  7: '7. ชั้นบรรยากาศธาตุ 納音 (納音層)',
  8: '8. ช่วงเวลามงคลและทิศทาง (時段與方位)',
  9: '9. เสริมด้วยพื้นที่ (地補) และฝึกปฏิบัติด้วยตัวเอง (人補)',
  10: '10. ย้อนรอยการตัดสินใจวันนี้ 7 ขั้น (今日回溯・ไม่ให้คะแนนถูกผิด)',
};

const MACRO_GATE_META: Record<
  '順' | '逆' | '平',
  { zh: string; th: string; bg: string; color: string; border: string }
> = {
  順: {
    zh: '大環境閘門：順（順勢承接）',
    th: 'ประตูสภาพแวดล้อมใหญ่: 順 (ราบรื่น・เปิดรับจังหวะ)',
    bg: 'rgba(16,185,129,0.14)',
    color: '#10b981',
    border: 'rgba(16,185,129,0.38)',
  },
  逆: {
    zh: '大環境閘門：逆（收斂排雷）',
    th: 'ประตูสภาพแวดล้อมใหญ่: 逆 (ชะลอ・ลดความเสี่ยง)',
    bg: 'rgba(244,63,94,0.14)',
    color: '#f43f5e',
    border: 'rgba(244,63,94,0.38)',
  },
  平: {
    zh: '大環境閘門：平（穩中求進）',
    th: 'ประตูสภาพแวดล้อมใหญ่: 平 (ทรงตัว・เน้นสติและการลงมือทำ)',
    bg: 'rgba(245,158,11,0.14)',
    color: '#f59e0b',
    border: 'rgba(245,158,11,0.38)',
  },
};

const RETRO_STORAGE_KEY = 'ziwei_v4_retrospectives_v1';

interface StoredRetrospective {
  id: string;
  chartKey: string;
  createdAt: string;
  eventDecision: string;
  approxTime: string;
  contextNote: string;
}

function loadRetrospectives(chartKey: string): StoredRetrospective[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RETRO_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredRetrospective[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((r) => r.chartKey === chartKey);
  } catch {
    return [];
  }
}

function saveRetrospective(entry: Omit<StoredRetrospective, 'id' | 'createdAt'>): StoredRetrospective[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RETRO_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as StoredRetrospective[]) : [];
    const next: StoredRetrospective = {
      ...entry,
      id: `retro_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    const merged = [next, ...(Array.isArray(all) ? all : [])].slice(0, 60);
    localStorage.setItem(RETRO_STORAGE_KEY, JSON.stringify(merged));
    return merged.filter((r) => r.chartKey === entry.chartKey);
  } catch {
    return [];
  }
}

export default function CausalBedtimeTab({
  chart,
  onAskAi,
}: {
  chart: ZiweiChart;
  onAskAi?: (question: string) => void;
}) {
  const { lang } = useLanguage();
  const isTh = lang === 'th';

  const [residenceDir, setResidenceDir] = useState<string>('東南');
  const [workDir, setWorkDir] = useState<string>('西北');
  const [retroEvent, setRetroEvent] = useState('');
  const [retroTime, setRetroTime] = useState('');
  const [retroContext, setRetroContext] = useState('');
  const [retros, setRetros] = useState<StoredRetrospective[]>([]);

  const chartKey = useMemo(() => {
    const b = chart.birthInfo;
    return `${b.year}-${b.month}-${b.day}-${b.hour}-${b.gender}-${b.name ?? ''}`;
  }, [chart.birthInfo]);

  useEffect(() => {
    setRetros(loadRetrospectives(chartKey));
  }, [chartKey]);

  const forecast = useMemo(
    () =>
      generateNextDayBedtimeForecast({
        chart,
        residenceDirection: residenceDir,
        workDirection: workDir,
        sessionId: chartKey,
      }),
    [chart, residenceDir, workDir, chartKey],
  );

  const p = forecast.pipeline;
  const ns = p.macroEnvironment.nineStars;
  const gr = p.yin.guiren.tieredNobleZodiacs;
  const rem = p.remedies;
  const gateMeta = MACRO_GATE_META[p.macroEnvironment.macroGate];

  const handleRunRetrospective = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = retroEvent.trim();
    if (!trimmed) return;
    const saved = saveRetrospective({
      chartKey,
      eventDecision: trimmed,
      approxTime: retroTime.trim() || (isTh ? 'วันนี้ / ช่วงนี้' : '今天／近期'),
      contextNote: retroContext.trim(),
    });
    setRetros(saved);

    if (onAskAi) {
      const timeLabel = retroTime.trim() || (isTh ? 'วันนี้ / ช่วงนี้' : '今天／近期');
      const ctxPart = retroContext.trim()
        ? isTh
          ? ` บริบทและสภาพแวดล้อมตอนนั้น: ${retroContext.trim()}`
          : `；當時環境與心境：${retroContext.trim()}`
        : '';
      const prompt = isTh
        ? `กรุณาช่วยทำ「การย้อนรอยการตัดสินใจ 7 ขั้น (決策回溯 7 步法)」แบบไม่ตัดสินถูกผิดและไม่พูดว่า "รู้งี้ทำแบบนั้นดีกว่า" สำหรับเหตุการณ์นี้ครับ — เหตุการณ์และการตัดสินใจ: 「${trimmed}」｜ช่วงเวลาโดยประมาณ: ${timeLabel}${ctxPart}｜ทิศที่พัก ${residenceDir}, ทิศที่ทำงาน ${workDir}। กรุณาแยกอธิบายครบ 7 ขั้น: ① เหตุการณ์และการตัดสินใจ ② ฟ้าตอนนั้น (大運/大限/流年流月/四化) ③ ดินตอนนั้น (สภาพแวดล้อมและคนรอบข้าง) ④ คนตอนนั้น (ธรรมชาติจาก 十神 และดาวหลัก) ⑤ ข้อสรุปที่เข้าใจตัวเองได้ ⑥ เหตุใหม่ที่จะเกิดขึ้นต่อจากนี้ ⑦ วิธีปรับพื้นที่ (地補) และวิธีลงมือทำต่อ (人補) ครับ`
        : `請依《今生因果命理架構 v4》第八節「決策回溯 7 步法」（不做對錯驗證與打分，絕不說「早知道就」），陪我溫柔回溯這件事——① 事件與決定：「${trimmed}」｜大約時間：${timeLabel}${ctxPart}｜居住方位【${residenceDir}】、工作方位【${workDir}】。請依序拆解：① 事件與決定 → ② 當時的天（大運／大限、流年流月、四化落點與被引動五行）→ ③ 當時的地（環境、方位、身邊的人）→ ④ 當時的人（本命十神、命宮主星自然反應）→ ⑤ 回溯結論（在那樣的天地人之下，為何做出此決定是可以理解的）→ ⑥ 新的因（這個決定接下來會引動什麼）→ ⑦ 往後的地補與人補（至少各一項＋明天可主動選擇的一件事）。`;
      onAskAi(prompt);
    }

    setRetroEvent('');
    setRetroTime('');
    setRetroContext('');
  };

  return (
    <div className="space-y-3.5">
      {/* 1. 大環境閘門（不計分）＋ 8/8 模組守門員 ＋ 方位輸入 */}
      <div
        className="rounded-lg p-3 space-y-2.5"
        style={{ background: 'var(--bg-1)', border: '1px solid var(--bdr)' }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[10.5px] font-semibold" style={{ color: 'var(--ac)' }}>
            {isTh
              ? '✦ ระบบเหตุและผล v4 · 30/30/25/8/7 (四化 แยกตามชั้น)'
              : '✦ 今生因果整合架構 v4 · 五層權重 30/30/25/8/7'}
          </span>
          <span
            className="text-[9.5px] px-2 py-0.5 rounded-full font-semibold"
            style={{
              background: forecast.complianceCheck.valid ? 'rgba(16,185,129,0.14)' : 'rgba(244,63,94,0.14)',
              color: forecast.complianceCheck.valid ? '#10b981' : '#f43f5e',
            }}
          >
            {forecast.complianceCheck.valid
              ? isTh
                ? '✓ ครบ 8/8 โมดูล'
                : '✓ 8/8 模組全合規'
              : `缺 ${forecast.complianceCheck.missingModules.join('、')}`}
          </span>
        </div>

        {/* 大環境閘門（不計分，定總判基調：順／逆／平） */}
        <div
          className="rounded-lg px-2.5 py-2 text-[10px] leading-relaxed"
          style={{ background: gateMeta.bg, border: `1px solid ${gateMeta.border}` }}
        >
          <div className="font-semibold" style={{ color: gateMeta.color }}>
            {isTh ? gateMeta.th : gateMeta.zh}
          </div>
          <div className="mt-0.5 text-[9.5px]" style={{ color: 'var(--tx-2)' }}>
            {p.macroEnvironment.macroGateReason}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[9.5px] mb-1" style={{ color: 'var(--tx-3)' }}>
              {isTh ? 'ทิศที่พักอาศัย (居住方位)' : '居住方位（九宮飛星）'}
            </label>
            <select
              value={residenceDir}
              onChange={(e) => setResidenceDir(e.target.value)}
              className="w-full rounded-lg px-2 py-1.5 text-[10.5px]"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--bdr-med)',
                color: 'var(--tx-0)',
              }}
            >
              {DIRECTIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {isTh ? d.th : d.zh}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[9.5px] mb-1" style={{ color: 'var(--tx-3)' }}>
              {isTh ? 'ทิศที่ทำงาน (工作方位)' : '工作方位（九宮飛星）'}
            </label>
            <select
              value={workDir}
              onChange={(e) => setWorkDir(e.target.value)}
              className="w-full rounded-lg px-2 py-1.5 text-[10.5px]"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--bdr-med)',
                color: 'var(--tx-0)',
              }}
            >
              {DIRECTIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {isTh ? d.th : d.zh}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 關鍵八大模組快覽 */}
        <div className="grid grid-cols-2 gap-1.5 text-[9.5px]">
          <div className="rounded p-2" style={{ background: 'rgba(0,0,0,0.12)' }}>
            <div style={{ color: 'var(--tx-3)' }}>{isTh ? '24 節氣 & 農民曆' : '24 節氣・農民曆'}</div>
            <div className="font-semibold mt-0.5" style={{ color: 'var(--tx-1)' }}>
              {p.macroEnvironment.solarTerm.currentTerm} · {p.macroEnvironment.almanac.lunarDate}
            </div>
          </div>
          <div className="rounded p-2" style={{ background: 'rgba(0,0,0,0.12)' }}>
            <div style={{ color: 'var(--tx-3)' }}>{isTh ? 'ดาวบิน 9 ทิศ (九宮)' : '九宮個人方位'}</div>
            <div className="font-semibold mt-0.5 truncate" style={{ color: 'var(--ac)' }}>
              {ns.activeSector.direction} · {ns.activeSector.annualStar.name}
            </div>
          </div>
          <div className="rounded p-2" style={{ background: 'rgba(0,0,0,0.12)' }}>
            <div style={{ color: 'var(--tx-3)' }}>{isTh ? 'ธาตุผังจื่อเวย (命宮納音)' : '命宮納音定五行局'}</div>
            <div className="font-semibold mt-0.5" style={{ color: 'var(--tx-1)' }}>
              {p.yin.mingPalaceNayin.ganZhi} {p.yin.mingPalaceNayin.name} → {p.yin.mingPalaceNayin.ziweiBureau}
            </div>
          </div>
          <div className="rounded p-2" style={{ background: 'rgba(0,0,0,0.12)' }}>
            <div style={{ color: 'var(--tx-3)' }}>{isTh ? 'ผู้ใหญ่หลัก/วันพรุ่งนี้' : '分主次貴人生肖'}</div>
            <div className="font-semibold mt-0.5 truncate" style={{ color: 'var(--ac)' }}>
              主:{gr.natalPrimary.zodiacs.join('、')} / 日:{gr.dailyTransit.zodiacs.join('、')}
            </div>
          </div>
        </div>

        {/* 四庫沖開庫提醒（表 7） */}
        {p.yuan.treasuryClashes.length > 0 && (
          <div
            className="rounded-md px-2.5 py-1.5 text-[9.5px] leading-relaxed"
            style={{
              background: 'rgba(168,85,247,0.10)',
              border: '1px solid rgba(168,85,247,0.32)',
              color: 'var(--tx-1)',
            }}
          >
            <strong style={{ color: '#c084fc' }}>
              {isTh ? '✦ ตาราง 7 เปิดคลังธาตุ (沖開庫)：' : '✦ 表 7 四庫沖開庫：'}
            </strong>
            {p.yuan.treasuryClashes.map((c) => (isTh ? c.noteTh : c.noteZh)).join('；')}
          </div>
        )}
      </div>

      {/* 2. 天缺地補人修卡片（表 15 地補 ＋ 表 16 人補） */}
      <div
        className="rounded-lg p-3 space-y-2"
        style={{
          background: 'rgba(16,185,129,0.06)',
          border: '1px solid rgba(16,185,129,0.28)',
        }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[10.5px] font-semibold" style={{ color: '#10b981' }}>
            {isTh
              ? '🌱 ฟ้าขาด・ดินเติม・คนฝึก (天缺地補人修 · ตาราง 15 & 16)'
              : '🌱 天缺・地補・人修（表 15 地補 ＋ 表 16 人補）'}
          </span>
          {rem.usefulElement && (
            <span
              className="text-[9.5px] px-2 py-0.5 rounded-full font-semibold"
              style={{ background: 'rgba(16,185,129,0.14)', color: '#10b981' }}
            >
              {isTh
                ? `ธาตุให้คุณ: ${rem.usefulElement}${rem.avoidElement ? ` · เลี่ยง: ${rem.avoidElement}` : ''}`
                : `喜用【${rem.usefulElement}】${rem.avoidElement ? `・忌【${rem.avoidElement}】` : ''}`}
            </span>
          )}
        </div>

        {rem.weakNoRootUseMother && rem.motherEarth && (
          <div
            className="rounded-md px-2.5 py-1.5 text-[9.5px] leading-relaxed"
            style={{
              background: 'rgba(56,189,248,0.12)',
              border: '1px solid rgba(56,189,248,0.34)',
              color: 'var(--tx-1)',
            }}
          >
            {isTh
              ? `ⓘ ธาตุให้คุณ「${rem.usefulElement}」อ่อนมากไม่มีราก → ให้เสริมธาตุแม่「${rem.motherElement}」ก่อน (สี: ${rem.motherEarth.colorsTh} · ทิศ: ${rem.motherEarth.directionTh})`
              : `ⓘ 喜用【${rem.usefulElement}】在原局極弱無根 → 依 v4 規則優先補生我者【${rem.motherElement}】（顏色：${rem.motherEarth.colorsZh}｜方位：${rem.motherEarth.directionZh}｜時辰：${rem.motherEarth.hoursZh}）`}
          </div>
        )}

        {rem.missingAvoidWarningZh && (
          <div
            className="rounded-md px-2.5 py-1.5 text-[9.5px] leading-relaxed"
            style={{
              background: 'rgba(244,63,94,0.10)',
              border: '1px solid rgba(244,63,94,0.32)',
              color: '#fb7185',
            }}
          >
            ⚠️ {isTh ? rem.missingAvoidWarningTh : rem.missingAvoidWarningZh}
          </div>
        )}

        {rem.earth && rem.human && (
          <div className="grid grid-cols-1 gap-1.5 text-[10px]">
            <div className="rounded-md p-2 space-y-0.5" style={{ background: 'rgba(0,0,0,0.14)' }}>
              <div className="font-semibold text-[9.5px]" style={{ color: 'var(--ac)' }}>
                {isTh
                  ? `🌍 地補 (เสริมด้วยสภาพแวดล้อม · ตาราง 15 ธาตุ ${rem.usefulElement})`
                  : `🌍 地補（表 15 · 喜用【${rem.usefulElement}】環境土壤調整）`}
              </div>
              <div style={{ color: 'var(--tx-2)' }}>
                {isTh
                  ? `สี: ${rem.earth.colorsTh} ｜ เสียง: ${rem.earth.toneTh} ｜ ทิศ: ${rem.earth.directionTh} ｜ ยาม: ${rem.earth.hoursTh}`
                  : `顏色：${rem.earth.colorsZh} ｜ 五音：${rem.earth.toneZh} ｜ 方位：${rem.earth.directionZh} ｜ 時辰：${rem.earth.hoursZh}`}
              </div>
            </div>

            <div className="rounded-md p-2 space-y-0.5" style={{ background: 'rgba(0,0,0,0.14)' }}>
              <div className="font-semibold text-[9.5px]" style={{ color: '#34d399' }}>
                {isTh
                  ? `🧘 人補 (ฝึกด้วยสติและการกระทำ · ตาราง 16 ${rem.human.natureTh})`
                  : `🧘 人補（表 16 · ${rem.human.natureZh}）`}
              </div>
              <div style={{ color: 'var(--tx-2)' }}>
                {isTh ? rem.human.actionsTh : rem.human.actionsZh}
              </div>
              <div className="pt-0.5 font-medium" style={{ color: 'var(--tx-1)' }}>
                {isTh
                  ? `✦ 1 สิ่งที่เลือกทำได้พรุ่งนี้: ${rem.human.tomorrowChoiceTh}`
                  : `✦ 明天可以主動選擇的一件事：${rem.human.tomorrowChoiceZh}`}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. 每日十段解讀（睡前看隔日 · v4 完整十段） */}
      <div
        className="rounded-lg p-3 space-y-2.5"
        style={{ background: 'var(--bg-1)', border: '1px solid var(--bdr)' }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[10.5px] font-semibold" style={{ color: 'var(--ac)' }}>
            {isTh
              ? `🌙 สรุปก่อนนอน 10 หัวข้อสำหรับพรุ่งนี้ (${forecast.forecastDate})`
              : `🌙 睡前對隔日十段解讀（${forecast.forecastDate}）`}
          </span>
          <span className="text-[9.5px] font-mono" style={{ color: 'var(--tx-2)' }}>
            {isTh ? `ประตูใหญ่: ${p.macroEnvironment.macroGate}` : `大環境：${p.macroEnvironment.macroGate}`}
          </span>
        </div>

        <div className="space-y-1.5">
          {([1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const).map((idx) => (
            <div
              key={idx}
              className="rounded-md px-2.5 py-2 text-[10px] leading-relaxed"
              style={{ background: 'rgba(0,0,0,0.12)', color: 'var(--tx-2)' }}
            >
              {isTh && (
                <div className="text-[9.5px] font-semibold mb-0.5" style={{ color: 'var(--ac)' }}>
                  {SECTION_TITLES_TH[idx]}
                </div>
              )}
              <div>{forecast.sections[idx].replace(/\*\*/g, '')}</div>
            </div>
          ))}
        </div>

        {onAskAi && (
          <button
            type="button"
            onClick={() =>
              onAskAi(
                isTh
                  ? `กรุณาช่วยแปลและสรุป「พยากรณ์ก่อนนอน 10 หัวข้อสำหรับพรุ่งนี้ (${forecast.forecastDate})」ตามระบบ v4 เป็นภาษาไทยที่อบอุ่นเข้าใจง่าย โดยอิงจากประตูสภาพแวดล้อมใหญ่ (${p.macroEnvironment.macroGate}) และ 8 โมดูลเต็ม (ทิศที่พัก ${residenceDir}, ทิศที่ทำงาน ${workDir}) พร้อมบอก「地補 (ตาราง 15) + 人補 (ตาราง 16) + 1 สิ่งที่เลือกทำได้พรุ่งนี้」ครับ`
                  : `請依《今生因果命理架構 v4》的「每日十段解讀格式」，結合大環境閘門【${p.macroEnvironment.macroGate}】、居住方位【${residenceDir}】、工作方位【${workDir}】與八大模組實算，為我溫和清晰地整理明天（${forecast.forecastDate}）的完整十段內容（含至少 1 項地補、1 項人補、1 件明天可主動選擇的事，以及今日回溯溫柔引導）。`,
              )
            }
            className="w-full py-2 px-3 rounded-lg text-[10.5px] font-semibold cursor-pointer transition-all"
            style={{
              background: 'linear-gradient(135deg, rgba(154,98,16,0.9), rgba(200,128,32,0.9))',
              color: '#fff8e8',
            }}
          >
            {isTh ? '💬 ให้ AI สรุป 10 หัวข้อ＋วิธีเสริมดวงเป็นภาษาไทย →' : '💬 問 AI 溫和整理明日十段與地補人修 →'}
          </button>
        )}
      </div>

      {/* 4. 決策回溯工作坊（v4 第八節 7 步法 · 不做對錯驗證或打分） */}
      <div
        className="rounded-lg p-3 space-y-2.5"
        style={{ background: 'var(--bg-1)', border: '1px solid var(--bdr)' }}
      >
        <div>
          <div className="text-[10.5px] font-semibold" style={{ color: 'var(--tx-1)' }}>
            {isTh
              ? '🧭 ย้อนรอยการตัดสินใจ 7 ขั้น (決策回溯 · ไม่ให้คะแนนถูกผิด)'
              : '🧭 決策回溯工作坊（v4 七步法・不做對錯驗證與打分）'}
          </div>
          <p className="text-[9.5px] mt-0.5 leading-relaxed" style={{ color: 'var(--tx-3)' }}>
            {isTh
              ? 'ไม่ใช่การโทษตัวเองว่า "รู้งี้..." แต่ช่วยมองเห็นฟ้า (จังหวะดวง)・ดิน (สภาพแวดล้อม)・คน (ธรรมชาติของเรา) ในตอนนั้น แล้วต่อยอดเป็นก้าวใหม่ที่ชัดขึ้นครับ'
              : '不說「早知道就」，也不做對錯打分；還原當時的天・地・人，看見這個決定引動的「新的因」與往後的地補人修。'}
          </p>
        </div>

        <form onSubmit={handleRunRetrospective} className="space-y-2">
          <textarea
            rows={2}
            value={retroEvent}
            onChange={(e) => setRetroEvent(e.target.value)}
            placeholder={
              isTh
                ? '① เหตุการณ์หรือการตัดสินใจที่อยากย้อนดู (เช่น ตกลงย้ายงาน / ปฏิเสธข้อเสนอ / ทะเลาะกับคู่)…'
                : '① 今天或過去想回溯的一個決定（例：決定換工作／簽了某份合約／和伴侶攤牌）…'
            }
            className="w-full rounded-lg px-2.5 py-2 text-[10.5px] resize-none outline-none"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--bdr-med)',
              color: 'var(--tx-0)',
            }}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={retroTime}
              onChange={(e) => setRetroTime(e.target.value)}
              placeholder={isTh ? '② ช่วงเวลา (เช่น วันนี้ / มิ.ย. 2024)' : '② 大約時間（如：今天／2024年6月）'}
              className="rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--bdr-med)',
                color: 'var(--tx-0)',
              }}
            />
            <input
              type="text"
              value={retroContext}
              onChange={(e) => setRetroContext(e.target.value)}
              placeholder={isTh ? '③ บริบทตอนนั้น (ไม่บังคับ)' : '③ 當時環境與想法（選填）'}
              className="rounded-lg px-2.5 py-1.5 text-[10px] outline-none"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--bdr-med)',
                color: 'var(--tx-0)',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={!retroEvent.trim()}
            className="w-full py-2 px-3 rounded-lg text-[10.5px] font-semibold cursor-pointer disabled:opacity-45 transition-all"
            style={{
              background: 'rgba(212,168,67,0.16)',
              border: '1px solid rgba(212,168,67,0.42)',
              color: 'var(--ac)',
            }}
          >
            {isTh ? '💬 เริ่มวิเคราะห์ย้อนรอยการตัดสินใจ 7 ขั้นกับ AI →' : '💬 啟動七步決策回溯（問 AI 並記錄本機）→'}
          </button>
        </form>

        {retros.length > 0 && (
          <div className="space-y-1.5 pt-1 max-h-40 overflow-y-auto pr-1">
            <div className="text-[9.5px] font-medium" style={{ color: 'var(--tx-3)' }}>
              {isTh
                ? `บันทึกการย้อนรอยล่าสุด (${retros.length} รายการ · เก็บเฉพาะในเครื่อง)`
                : `本機回溯紀錄（共 ${retros.length} 筆 · 另檔保管不混入規則）`}
            </div>
            {retros.map((item) => (
              <div
                key={item.id}
                className="rounded-md px-2.5 py-1.5 text-[9.5px] flex items-center justify-between gap-2"
                style={{ background: 'rgba(0,0,0,0.14)', border: '1px solid var(--bdr)' }}
              >
                <div className="min-w-0">
                  <div className="font-medium truncate" style={{ color: 'var(--tx-1)' }}>
                    {item.eventDecision}
                  </div>
                  <div className="text-[9px]" style={{ color: 'var(--tx-3)' }}>
                    {item.approxTime} · {item.createdAt.slice(0, 10)}
                  </div>
                </div>
                {onAskAi && (
                  <button
                    type="button"
                    onClick={() =>
                      onAskAi(
                        isTh
                          ? `กรุณาช่วยย้อนรอยการตัดสินใจ 7 ขั้นอีกครั้งสำหรับ: 「${item.eventDecision}」 (ช่วงเวลา: ${item.approxTime})`
                          : `請依決策回溯 7 步法再次幫我回溯：「${item.eventDecision}」（時間：${item.approxTime}）`,
                      )
                    }
                    className="flex-shrink-0 text-[9px] px-2 py-0.5 rounded cursor-pointer"
                    style={{
                      background: 'rgba(212,168,67,0.14)',
                      color: 'var(--ac)',
                    }}
                  >
                    {isTh ? 'ถามซ้ำ' : '再問'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
