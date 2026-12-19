'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { ZiweiChart } from '@/lib/ziwei/types';
import { useLanguage } from '@/components/LanguageProvider';
import {
  DAY_MASTER_THAI,
  ELEMENT_THAI,
  PILLAR_THAI,
  PILLAR_ZH_TRAD,
  SHENSHA_THAI,
  SHENSHA_ZH_TRAD,
  SIHUA_THAI_META,
  TEN_GOD_THAI,
  toTraditionalGenderDir,
  toTraditionalTenGod,
} from '@/lib/i18n/bazi-thai';
import {
  formatVectorTrajectory,
  localizeFlyingRule,
  localizePalaceName,
} from '@/lib/i18n/rules-i18n';
import { computePersonalNayinPairing } from '@/lib/bazi/nayin-pairing';
import { computeTriLayerPillarComparison } from '@/lib/causal-prediction/v4-tables';
import CausalBedtimeTab from './CausalBedtimeTab';
import { computeBazi } from '@/lib/bazi/chart';
import type { FiveElement } from '@/lib/bazi/classical-tables';
import type {
  BaziChart,
  BaziPillar,
  PillarKey,
  ShenShaHitItem,
} from '@/lib/bazi/types';
import { computeMagneticField } from '@/lib/ziwei-flying/magnetic-field';
import { VECTOR_STRENGTH } from '@/lib/ziwei-flying/config';
import type {
  FlyingRuleHit,
  LuFollowsJiVector,
  MagneticField,
} from '@/lib/ziwei-flying/types';

export interface ChartSidePanelProps {
  chart: ZiweiChart;
  /** 可选外部受控或初始流年年份 */
  referenceYear?: number;
  /** 可选：从本地档案库加载的八字快照，免重复计算 */
  initialBazi?: BaziChart | null;
  /** 點擊「問 AI」或在面板下方直接輸入問題時的回調 */
  onAskAi?: (question: string) => void;
}

type SideTab = 'bazi' | 'magnetic' | 'rules' | 'causal';

const ELEMENT_COLORS: Record<
  FiveElement,
  { text: string; bg: string; border: string; bar: string }
> = {
  木: {
    text: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    bar: '#10b981',
  },
  火: {
    text: 'text-rose-400',
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/30',
    bar: '#f43f5e',
  },
  土: {
    text: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    bar: '#f59e0b',
  },
  金: {
    text: 'text-yellow-300',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/30',
    bar: '#eab308',
  },
  水: {
    text: 'text-sky-400',
    bg: 'bg-sky-500/10',
    border: 'border-sky-500/30',
    bar: '#38bdf8',
  },
};

const PILLAR_LABELS: Record<PillarKey, string> = {
  year: '年柱',
  month: '月柱',
  day: '日柱',
  hour: '时柱',
};

const RELATION_ORDER: Record<LuFollowsJiVector['relation'], number> = {
  'same-palace': 0,
  clamp: 1,
  'opposite-palace': 2,
  'sanhe-palace': 3,
  'other-palace': 4,
};

const RELATION_META: Record<
  LuFollowsJiVector['relation'],
  { label: string; labelTh: string; badgeClass: string }
> = {
  'same-palace': {
    label: '同宮共振',
    labelTh: 'ร่วมเรือนเดียวกัน (同宮)',
    badgeClass: 'text-amber-400 bg-amber-500/15 border-amber-500/35',
  },
  clamp: {
    label: '鄰宮夾制',
    labelTh: 'เรือนข้างเคียงหนีบ (夾制)',
    badgeClass: 'text-purple-400 bg-purple-500/15 border-purple-500/35',
  },
  'opposite-palace': {
    label: '對宮激盪',
    labelTh: 'เรือนตรงข้ามส่องถึง (對宮)',
    badgeClass: 'text-sky-400 bg-sky-500/15 border-sky-500/35',
  },
  'sanhe-palace': {
    label: '三合傳導',
    labelTh: 'ส่งพลังสามเหลี่ยม (三合)',
    badgeClass: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/35',
  },
  'other-palace': {
    label: '異宮流轉',
    labelTh: 'ส่งผ่านต่างเรือน (異宮)',
    badgeClass: 'text-slate-400 bg-slate-500/10 border-slate-500/25',
  },
};

const VECTOR_LEVEL_LABELS: Record<LuFollowsJiVector['level'], { zh: string; th: string }> = {
  natal: { zh: '生年', th: 'ปีเกิด (生年)' },
  laiYin: { zh: '來因', th: 'ต้นเหตุ (來因)' },
  mingGong: { zh: '命宮', th: 'เรือนหลัก (命宮)' },
  decadal: { zh: '大限', th: 'รอบ 10 ปี (大限)' },
  yearly: { zh: '流年', th: 'ปีจร (流年)' },
  palace: { zh: '宮干', th: 'เรือน (宮干)' },
};

const RULE_DOMAIN_GROUPS: {
  key: string;
  prefix: string;
  label: string;
  labelTh: string;
  icon: string;
}[] = [
  { key: 'career', prefix: 'career-', label: '事業與職涯', labelTh: 'การงานและอาชีพ (事業)', icon: '◈' },
  { key: 'wealth', prefix: 'wealth-', label: '財富與房產', labelTh: 'การเงินและทรัพย์สิน (財富)', icon: '◈' },
  { key: 'relationship', prefix: 'relationship-', label: '感情婚姻與桃花', labelTh: 'ความรักและคู่ครอง (感情)', icon: '◈' },
  { key: 'academic', prefix: 'academic-', label: '學業與考運', labelTh: 'การเรียนและการสอบ (學業)', icon: '◈' },
  { key: 'health', prefix: 'health-', label: '身體健康', labelTh: 'สุขภาพและพลังงาน (健康)', icon: '◈' },
  { key: 'family', prefix: 'family-', label: '六親與家族', labelTh: 'ครอบครัวและผู้ใหญ่ (六親)', icon: '◈' },
  { key: 'social', prefix: 'social-', label: '職場與人際', labelTh: 'สังคมและเพื่อนร่วมงาน (人際)', icon: '◈' },
  { key: 'timing', prefix: 'timing-', label: '時間應期與疊宮', labelTh: 'จังหวะเวลาและรอบจร (應期)', icon: '◈' },
];

const RULE_LEVEL_STYLE: Record<
  FlyingRuleHit['level'],
  { label: string; labelTh: string; badge: string; border: string }
> = {
  auspicious: {
    label: '吉象',
    labelTh: 'แรงหนุนดี',
    badge: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/35',
    border: 'rgba(16,185,129,0.22)',
  },
  inauspicious: {
    label: '警示',
    labelTh: 'ควรรอบคอบ',
    badge: 'text-rose-400 bg-rose-500/15 border-rose-500/35',
    border: 'rgba(244,63,94,0.22)',
  },
  neutral: {
    label: '中性',
    labelTh: 'ข้อสังเกต',
    badge: 'text-sky-400 bg-sky-500/15 border-sky-500/35',
    border: 'rgba(56,189,248,0.22)',
  },
};

function ChartSidePanelInner({ chart, referenceYear, initialBazi, onAskAi }: ChartSidePanelProps) {
  const { lang } = useLanguage();
  const isTh = lang === 'th';
  const defaultYear = referenceYear ?? new Date().getFullYear();
  const [activeTab, setActiveTab] = useState<SideTab>('bazi');
  const [quickQuestion, setQuickQuestion] = useState('');
  const [daXianIndex, setDaXianIndex] = useState<number>(() =>
    chart.currentDaXianIndex >= 0 ? chart.currentDaXianIndex : 0,
  );
  const [activeYear, setActiveYear] = useState<number>(defaultYear);

  const [bazi, setBazi] = useState<BaziChart | null>(initialBazi ?? null);
  const [magneticField, setMagneticField] = useState<MagneticField | null>(null);

  // 当外部流年变化时同步
  useEffect(() => {
    if (typeof referenceYear === 'number') {
      setActiveYear(referenceYear);
    }
  }, [referenceYear]);

  // 当换盘时重置默认大限索引
  useEffect(() => {
    setDaXianIndex(chart.currentDaXianIndex >= 0 ? chart.currentDaXianIndex : 0);
  }, [chart]);

  // Tab 1 八字数据请求：只依赖 chart 与 activeYear，切换紫微大限 daXianIndex 时绝不重算八字
  useEffect(() => {
    let cancelled = false;
    fetch('/api/bazi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        birthInfo: chart.birthInfo,
        chart,
        referenceYear: activeYear,
      }),
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('bazi error'))))
      .then((data: BaziChart) => {
        if (!cancelled) setBazi(data);
      })
      .catch(() => {
        if (!cancelled) {
          setBazi(
            computeBazi({
              chart,
              gender: chart.birthInfo.gender === 'male' ? 'M' : 'F',
              referenceYear: activeYear,
            }),
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [chart, activeYear]);

  // Tab 2 & Tab 3 磁场化数据请求：依赖 chart、daXianIndex、activeYear
  useEffect(() => {
    let cancelled = false;
    fetch('/api/magnetic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        birthInfo: chart.birthInfo,
        chart,
        daXianIndex,
        referenceYear: activeYear,
      }),
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('magnetic error'))))
      .then((data: MagneticField) => {
        if (!cancelled) setMagneticField(data);
      })
      .catch(() => {
        if (!cancelled) {
          setMagneticField(
            computeMagneticField({
              chart,
              daXianIndex,
              referenceYear: activeYear,
            }),
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [chart, daXianIndex, activeYear]);

  // 统计八字五行分布（四柱天干4字 + 四柱地支本气4字 = 8字，以及含全量藏干权重）
  const fiveElementStats = useMemo(() => {
    const counts: Record<FiveElement, number> = {
      木: 0,
      火: 0,
      土: 0,
      金: 0,
      水: 0,
    };
    const hiddenCounts: Record<FiveElement, number> = {
      木: 0,
      火: 0,
      土: 0,
      金: 0,
      水: 0,
    };
    if (!bazi) return { counts, hiddenCounts };
    const pillarList: BaziPillar[] = [
      bazi.pillars.year,
      bazi.pillars.month,
      bazi.pillars.day,
      bazi.pillars.hour,
    ];
    for (const p of pillarList) {
      counts[p.stemElement] += 1;
      counts[p.branchElement] += 1;
      for (const hs of p.hiddenStems) {
        hiddenCounts[hs.element] += 1;
      }
    }
    return { counts, hiddenCounts };
  }, [bazi]);

  // 排序后的 vectors（按 relation 优先级：same-palace 最上）
  const sortedVectors = useMemo(() => {
    if (!magneticField) return [];
    return [...magneticField.vectors].sort((a, b) => {
      const orderDiff = RELATION_ORDER[a.relation] - RELATION_ORDER[b.relation];
      if (orderDiff !== 0) return orderDiff;
      return VECTOR_STRENGTH[b.relation] - VECTOR_STRENGTH[a.relation];
    });
  }, [magneticField]);

  // 12宫净权重最大值（用于归一化进度条宽度）
  const maxAbsNetWeight = useMemo(() => {
    if (!magneticField) return 1;
    return Math.max(
      ...magneticField.weightedField.map((w) => Math.abs(w.totalNetWeight)),
      1,
    );
  }, [magneticField]);

  // 规则按7大领域分组
  const groupedRules = useMemo(() => {
    const hits = magneticField?.dualTrack.flyingRuleHits ?? [];
    return RULE_DOMAIN_GROUPS.map((group) => ({
      ...group,
      hits: hits.filter((h) => h.id.startsWith(group.prefix)),
    }));
  }, [magneticField]);

  const pillarList: BaziPillar[] = bazi
    ? [
        bazi.pillars.year,
        bazi.pillars.month,
        bazi.pillars.day,
        bazi.pillars.hour,
      ]
    : [];

  const shenShaItems: ShenShaHitItem[] = bazi
    ? [
        bazi.shenSha.tianYiGuiRen,
        bazi.shenSha.wenChang,
        bazi.shenSha.yiMa,
        bazi.shenSha.taoHua,
        bazi.shenSha.yangRen,
      ]
    : [];

  const combinedIdx = magneticField?.dualTrack.combinedIndex ?? 0;
  const hitCount = magneticField?.dualTrack.flyingRuleHits.length ?? 0;

  const personalNayin = useMemo(
    () => (bazi ? computePersonalNayinPairing(bazi, chart) : null),
    [bazi, chart],
  );

  return (
    <div
      className="flex flex-col rounded-xl overflow-hidden"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--bdr-med)',
        boxShadow: 'var(--sh-sm)',
      }}
    >
      {/* 頂部四 Tab 導覽列 */}
      <div
        className="grid grid-cols-4 gap-1 p-1.5"
        style={{
          background: 'var(--bg-1)',
          borderBottom: '1px solid var(--bdr)',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('bazi')}
          className="py-2 px-1 rounded-lg text-[10.5px] font-medium transition-all cursor-pointer truncate"
          style={{
            background:
              activeTab === 'bazi' ? 'rgba(212,168,67,0.14)' : 'transparent',
            border:
              activeTab === 'bazi'
                ? '1px solid rgba(212,168,67,0.35)'
                : '1px solid transparent',
            color: activeTab === 'bazi' ? 'var(--ac)' : 'var(--tx-2)',
          }}
        >
          {isTh ? 'ปาจื้อ' : '四柱八字'}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('magnetic')}
          className="py-2 px-1 rounded-lg text-[10.5px] font-medium transition-all cursor-pointer truncate"
          style={{
            background:
              activeTab === 'magnetic' ? 'rgba(212,168,67,0.14)' : 'transparent',
            border:
              activeTab === 'magnetic'
                ? '1px solid rgba(212,168,67,0.35)'
                : '1px solid transparent',
            color: activeTab === 'magnetic' ? 'var(--ac)' : 'var(--tx-2)',
          }}
        >
          {isTh ? `พลัง(${combinedIdx >= 0 ? '+' : ''}${Math.round(combinedIdx)})` : `磁場(${combinedIdx >= 0 ? '+' : ''}${Math.round(combinedIdx)})`}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('rules')}
          className="py-2 px-1 rounded-lg text-[10.5px] font-medium transition-all cursor-pointer truncate"
          style={{
            background:
              activeTab === 'rules' ? 'rgba(212,168,67,0.14)' : 'transparent',
            border:
              activeTab === 'rules'
                ? '1px solid rgba(212,168,67,0.35)'
                : '1px solid transparent',
            color: activeTab === 'rules' ? 'var(--ac)' : 'var(--tx-2)',
          }}
        >
          {isTh ? `กติกา(${hitCount})` : `規則(${hitCount})`}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('causal')}
          className="py-2 px-1 rounded-lg text-[10.5px] font-medium transition-all cursor-pointer truncate"
          style={{
            background:
              activeTab === 'causal' ? 'rgba(212,168,67,0.14)' : 'transparent',
            border:
              activeTab === 'causal'
                ? '1px solid rgba(212,168,67,0.35)'
                : '1px solid transparent',
            color: activeTab === 'causal' ? 'var(--ac)' : 'var(--tx-2)',
          }}
        >
          {isTh ? '10 ขั้น/เสริมดวง' : '因果十段'}
        </button>
      </div>

      {/* 内容滚动区 */}
      <div className="p-3.5 space-y-4 max-h-[780px] overflow-y-auto">
        {/* ==================== TAB 1: 八字盤 ==================== */}
        {activeTab === 'bazi' && (
          !bazi ? (
            <div className="py-12 text-center text-xs" style={{ color: 'var(--tx-3)' }}>
              {isTh ? 'กำลังคำนวณผังปาจื้อ (八字)…' : '八字排盤計算中…'}
            </div>
          ) : (
            <div className="space-y-4">
              {/* 日主與起運概覽 */}
              <div
                className="rounded-lg p-3 flex items-center justify-between gap-2"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                }}
              >
                <div className="min-w-0">
                  <div className="text-[10px]" style={{ color: 'var(--tx-3)' }}>
                    {isTh ? 'ดิถีหลัก (日主) · ' : '日主元神 · '}
                    {toTraditionalGenderDir(bazi.daYun.yinYangGender, bazi.daYun.isForward, isTh)}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <span
                      className="text-base font-bold"
                      style={{ color: 'var(--ac)' }}
                    >
                      {bazi.dayMaster}
                      {bazi.dayMasterElement}命
                    </span>
                    {isTh && DAY_MASTER_THAI[bazi.dayMaster] && (
                      <span className="text-[11px] font-medium" style={{ color: 'var(--tx-1)' }}>
                        {DAY_MASTER_THAI[bazi.dayMaster].label}
                      </span>
                    )}
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded border"
                      style={{
                        borderColor: 'var(--bdr-med)',
                        color: 'var(--tx-2)',
                      }}
                    >
                      {isTh ? `納音: ${bazi.pillars.day.nayin?.name ?? ''}` : (bazi.pillars.day.nayin?.name ?? '')}
                    </span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-[10px]" style={{ color: 'var(--tx-3)' }}>
                    {isTh ? 'จุดเริ่มรอบ 10 ปี (起運)' : '起運資訊'}
                  </div>
                  <div
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--tx-1)' }}
                  >
                    {isTh
                      ? `อายุ ${bazi.daYun.startAge} ปี (${bazi.daYun.startYear} / พ.ศ.${bazi.daYun.startYear + 543})`
                      : `${bazi.daYun.startAge}虛歲 (${bazi.daYun.startYear}年)`}
                  </div>
                  <div className="text-[9px]" style={{ color: 'var(--tx-3)' }}>
                    {isTh
                      ? `หลังเกิด ${bazi.daYun.startDetail.years} ปี ${bazi.daYun.startDetail.months} เดือน ${bazi.daYun.startDetail.days} วัน`
                      : `出生後${bazi.daYun.startDetail.years}年${bazi.daYun.startDetail.months}月${bazi.daYun.startDetail.days}天交運`}
                  </div>
                </div>
              </div>

              {/* 泰語自動白話總結說明卡（解決「只有中文八字盤沒有泰文解釋」） */}
              {isTh && (() => {
                const dmInfo = DAY_MASTER_THAI[bazi.dayMaster];
                const els = (['木', '火', '土', '金', '水'] as FiveElement[]).map(el => ({
                  el,
                  count: fiveElementStats.counts[el],
                  hidden: fiveElementStats.hiddenCounts[el],
                }));
                const sortedDesc = [...els].sort((a, b) => (b.count * 2 + b.hidden) - (a.count * 2 + a.hidden));
                const strongest = sortedDesc[0];
                const weakest = [...els].sort((a, b) => (a.count * 2 + a.hidden) - (b.count * 2 + b.hidden))[0];
                const hitShenSha = shenShaItems.filter(s => s.hitPillars.length > 0);

                return (
                  <div
                    className="rounded-xl p-3.5 space-y-2 text-[11px] leading-relaxed"
                    style={{
                      background: 'rgba(212,168,67,0.08)',
                      border: '1px solid rgba(212,168,67,0.32)',
                      color: 'var(--tx-2)',
                    }}
                  >
                    <div className="text-xs font-bold" style={{ color: 'var(--ac)' }}>
                      🇹🇭 สรุปคำอ่านผังปาจื้อ (八字) ของคุณ
                    </div>
                    {dmInfo && (
                      <p>
                        <strong style={{ color: 'var(--tx-0)' }}>• ดิถีหลัก {bazi.dayMaster}{bazi.dayMasterElement} ({dmInfo.label}):</strong>{' '}
                        {dmInfo.desc}
                      </p>
                    )}
                    <p>
                      <strong style={{ color: 'var(--tx-0)' }}>• สมดุล 5 ธาตุ (五行):</strong>{' '}
                      ธาตุที่เด่นสุดคือ <strong>{strongest.el} (ธาตุ{ELEMENT_THAI[strongest.el].name})</strong> ({strongest.count} ตัวบนผัง, ธาตุแฝง {strongest.hidden}) — {ELEMENT_THAI[strongest.el].tip} ส่วนธาตุที่น้อยที่สุดคือ{' '}
                      <strong>{weakest.el} (ธาตุ{ELEMENT_THAI[weakest.el].name})</strong> ({weakest.count} ตัว, แฝง {weakest.hidden}) จึงควรเติมสมดุลด้าน{ELEMENT_THAI[weakest.el].tip}
                    </p>
                    {hitShenSha.length > 0 && (
                      <p>
                        <strong style={{ color: 'var(--tx-0)' }}>• ดาวเกื้อหนุนเด่นที่พบในผัง:</strong>{' '}
                        {hitShenSha
                          .map(s => {
                            const info = SHENSHA_THAI[s.name];
                            return info ? `${info.title} — ${info.desc}` : s.name;
                          })
                          .join(' ｜ ')}
                      </p>
                    )}
                    <div className="pt-1 flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[10px]" style={{ color: 'var(--tx-3)' }}>
                        💡 อยากให้ AI อธิบายเจาะลึกดวงปาจื้อนี้?
                      </span>
                      {onAskAi && (
                        <button
                          type="button"
                          onClick={() =>
                            onAskAi(
                              `กรุณาอธิบายผังปาจื้อ (八字) ของฉัน (${bazi.rawFourPillars.join(' ')}, ดิถีหลัก ${bazi.dayMaster}${bazi.dayMasterElement}) อย่างละเอียดเป็นภาษาไทย ทั้งจุดแข็ง สมดุล 5 ธาตุ ดาวเกื้อหนุน และแนวทางปรับใช้ในชีวิตจริงครับ`,
                            )
                          }
                          className="text-[10px] font-semibold px-2.5 py-1 rounded-full cursor-pointer transition-all"
                          style={{
                            background: 'rgba(212,168,67,0.18)',
                            border: '1px solid rgba(212,168,67,0.45)',
                            color: 'var(--ac)',
                          }}
                        >
                          💬 ถาม AI เจาะลึกปาจื้อนี้ →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {!isTh && onAskAi && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAi(
                        `請幫我深入解讀我的四柱八字（${bazi.rawFourPillars.join(' ')}，日主${bazi.dayMaster}${bazi.dayMasterElement}）的五行強弱、藏干十神、納音與目前大運流年重點。`,
                      )
                    }
                    className="text-[10.5px] font-semibold px-3 py-1 rounded-full cursor-pointer transition-all"
                    style={{
                      background: 'rgba(212,168,67,0.14)',
                      border: '1px solid rgba(212,168,67,0.4)',
                      color: 'var(--ac)',
                    }}
                  >
                    💬 問 AI 深入解讀這張八字盤 →
                  </button>
                </div>
              )}

              {/* 四柱八字核心盤 */}
              <div>
                <div
                  className="text-[10px] font-medium tracking-wider mb-2 flex items-center justify-between gap-2 flex-wrap"
                  style={{ color: 'var(--tx-3)' }}
                >
                  <span>
                    {isTh
                      ? '✦ เสาทั้ง 4 ของปาจื้อ (四柱八字 · รันอักษรจีนแท้พร้อมคำแปล)'
                      : '✦ 四柱八字（天干 / 地支 / 藏干 / 十神 / 十二長生）'}
                  </span>
                  <span className="font-mono">{bazi.rawFourPillars.join(' ')}</span>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {pillarList.map((p) => {
                    const stemStyle = ELEMENT_COLORS[p.stemElement];
                    const branchStyle = ELEMENT_COLORS[p.branchElement];
                    const tradTenGod = toTraditionalTenGod(p.stemTenGod);
                    const thTenGod = TEN_GOD_THAI[p.stemTenGod]?.short;
                    return (
                      <div
                        key={p.key}
                        className="rounded-lg p-1.5 sm:p-2 flex flex-col items-center text-center min-w-0"
                        style={{
                          background: 'var(--bg-1)',
                          border:
                            p.key === 'day'
                              ? '1px solid rgba(212,168,67,0.4)'
                              : '1px solid var(--bdr)',
                        }}
                      >
                        <div
                          className="text-[9px] mb-1 truncate max-w-full"
                          style={{ color: 'var(--tx-3)' }}
                        >
                          {isTh ? PILLAR_THAI[p.key].short : PILLAR_ZH_TRAD[p.key]}
                        </div>

                        <div
                          className="text-[9.5px] font-medium px-1.5 py-0.5 rounded mb-1.5 leading-tight"
                          style={{
                            background:
                              p.stemTenGod === '日主'
                                ? 'rgba(212,168,67,0.16)'
                                : 'rgba(255,255,255,0.04)',
                            color:
                              p.stemTenGod === '日主'
                                ? 'var(--ac)'
                                : 'var(--tx-2)',
                          }}
                        >
                          <div>{tradTenGod}</div>
                          {isTh && thTenGod && (
                            <div className="text-[8px] opacity-80">{thTenGod}</div>
                          )}
                        </div>

                        <div
                          className={`w-full py-1.5 rounded-t-md border-x border-t flex flex-col items-center ${stemStyle.bg} ${stemStyle.border}`}
                        >
                          <span className={`text-base font-bold leading-none ${stemStyle.text}`}>
                            {p.stem}
                          </span>
                          <span className="text-[8px] opacity-75 mt-0.5">
                            {isTh ? `${p.stemElement}·${ELEMENT_THAI[p.stemElement].name}` : p.stemElement}
                          </span>
                        </div>

                        <div
                          className={`w-full py-1.5 rounded-b-md border flex flex-col items-center mb-2 ${branchStyle.bg} ${branchStyle.border}`}
                        >
                          <span className={`text-base font-bold leading-none ${branchStyle.text}`}>
                            {p.branch}
                          </span>
                          <span className="text-[8px] opacity-75 mt-0.5">
                            {isTh ? `${p.branchElement}·${ELEMENT_THAI[p.branchElement].name}` : p.branchElement}
                          </span>
                        </div>

                        <div className="w-full space-y-1 pt-1 border-t border-white/5">
                          <div
                            className="text-[8px]"
                            style={{ color: 'var(--tx-3)' }}
                          >
                            {isTh ? '藏干 (ธาตุแฝง)' : '藏干·十神'}
                          </div>
                          {p.hiddenStems.map((hs) => (
                            <div
                              key={`${p.key}-${hs.stem}-${hs.role}`}
                              className="flex items-center justify-between text-[8.5px] px-1 rounded gap-0.5"
                              style={{ background: 'rgba(0,0,0,0.12)' }}
                            >
                              <span className={ELEMENT_COLORS[hs.element].text}>
                                {hs.stem}
                                <span className="opacity-60 text-[7.5px]">
                                  ({hs.roleLabel.slice(0, 1)})
                                </span>
                              </span>
                              <span className="truncate" style={{ color: 'var(--tx-2)' }}>
                                {toTraditionalTenGod(hs.tenGod)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="w-full mt-2 pt-1.5 border-t border-white/5 flex flex-col gap-0.5">
                          <div className="flex items-center justify-between text-[8.5px]">
                            <span style={{ color: 'var(--tx-3)' }}>{isTh ? 'พลัง' : '長生'}</span>
                            <span
                              className="font-medium"
                              style={{ color: 'var(--tx-1)' }}
                            >
                              {p.diShi}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[8.5px]">
                            <span style={{ color: 'var(--tx-3)' }}>{isTh ? '納音' : '納音'}</span>
                            <span
                              className="truncate max-w-[48px]"
                              style={{ color: 'var(--ac)' }}
                            >
                              {p.nayin?.name ?? '—'}
                            </span>
                          </div>
                          {(() => {
                            const tri = computeTriLayerPillarComparison(`${p.stem}${p.branch}`);
                            if (!tri) return null;
                            return (
                              <div
                                className="text-[7.5px] text-center pt-1 mt-0.5 border-t border-white/5 leading-tight"
                                style={{ color: 'var(--tx-3)' }}
                                title={tri.summaryZh}
                              >
                                {tri.compactTriple}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="text-[9px] mt-1.5" style={{ color: 'var(--tx-3)' }}>
                  {isTh
                    ? '✦ ตาราง 4-3 เทียบ 3 ชั้นในแต่ละเสาตามลำดับ: ราศีบนเทียบล่าง (干對支)・นาอินเทียบบน (納對干)・นาอินเทียบล่าง (納對支)'
                    : '✦ 表 4-3 柱內三層對照依序：天干對地支本氣・納音對天干・納音對地支本氣（比和／生入／生出／剋出／剋入）'}
                </div>
              </div>

              {/* 五行分布 */}
              <div
                className="rounded-lg p-3 space-y-2"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                }}
              >
                <div
                  className="text-[10px] font-medium tracking-wider flex items-center justify-between"
                  style={{ color: 'var(--tx-3)' }}
                >
                  <span>
                    {isTh ? '✦ สมดุล 5 ธาตุ (五行分布 · ผังหลัก / ธาตุแฝง)' : '✦ 五行分布（四柱八字 / 支藏干）'}
                  </span>
                  <span>{isTh ? 'รวม 8 ตัว' : '共 8 字'}</span>
                </div>
                <div className="space-y-1.5">
                  {(['木', '火', '土', '金', '水'] as FiveElement[]).map((el) => {
                    const count = fiveElementStats.counts[el];
                    const hiddenCount = fiveElementStats.hiddenCounts[el];
                    const pct = Math.round((count / 8) * 100);
                    const style = ELEMENT_COLORS[el];
                    return (
                      <div key={el} className="flex items-center gap-2 text-[10px]">
                        <span className={`w-12 font-bold ${style.text}`}>
                          {isTh ? `${el} ${ELEMENT_THAI[el].name}` : el}
                        </span>
                        <div
                          className="flex-1 h-2 rounded-full overflow-hidden"
                          style={{ background: 'rgba(128,128,128,0.15)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(pct, count > 0 ? 8 : 0)}%`,
                              background: style.bar,
                            }}
                          />
                        </div>
                        <span
                          className="w-28 text-right font-mono text-[9px]"
                          style={{ color: 'var(--tx-2)' }}
                        >
                          {isTh ? `${count} (แฝง ${hiddenCount})` : `${count}字 (藏干${hiddenCount})`}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="text-[9px] pt-1 leading-relaxed" style={{ color: 'var(--tx-3)' }}>
                  {isTh
                    ? '✦ หลัก 12 นักษัตร: 四正 (子午卯酉 รวมศูนย์) · 四庫 (辰戌丑未 คลังเปลี่ยนผ่าน) · 四長生 (寅申巳亥 จุดเริ่มต้น, 巳=丙火・戊土・庚金)'
                    : '✦ 地支藏干通則：四正（子午卯酉）力量集中｜四庫（辰戌丑未）轉換收藏｜四長生（寅申巳亥）生發交接（巳＝丙火、戊土、庚金）'}
                </div>
              </div>

              {/* 五行納音配對（四柱・命宮局・大運／大限／流年／流月／流日生剋配對） */}
              {personalNayin && (
                <div
                  className="rounded-lg p-3 space-y-2.5"
                  style={{
                    background: 'var(--bg-1)',
                    border: '1px solid var(--bdr)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-medium tracking-wider" style={{ color: 'var(--ac)' }}>
                      {isTh
                        ? '✦ คู่ธาตุน่าอินและพลังเกื้อหนุน-ข่มกัน (五行納音配對)'
                        : '✦ 五行納音配對（四柱・命宮局・運限生剋）'}
                    </span>
                    <span className="text-[9px]" style={{ color: 'var(--tx-3)' }}>
                      {isTh
                        ? `ปีเกิด (年命): ${personalNayin.yearPillar.ganZhi} ${personalNayin.yearPillar.nayin.name}`
                        : `年命基準：${personalNayin.yearPillar.ganZhi} ${personalNayin.yearPillar.nayin.name}（${personalNayin.yearPillar.nayin.el}）`}
                    </span>
                  </div>

                  {/* 紫微命宮納音 vs 年命納音 */}
                  <div
                    className="rounded-md p-2 text-[9.5px] flex items-center justify-between gap-2 flex-wrap"
                    style={{ background: 'rgba(212,168,67,0.08)', border: '1px solid rgba(212,168,67,0.25)' }}
                  >
                    <div>
                      <span style={{ color: 'var(--tx-3)' }}>
                        {isTh ? '命宮納音 (กำหนดธาตุจื่อเวย): ' : '紫微命宮納音（定五行局，非年命）：'}
                      </span>
                      <strong style={{ color: 'var(--ac)' }}>
                        {personalNayin.mingPalace.ganZhi} {personalNayin.mingPalace.nayin.name} →{' '}
                        {isTh ? personalNayin.mingPalace.bureauTh : personalNayin.mingPalace.bureauZh}
                      </strong>
                    </div>
                    <span
                      className={`text-[8.5px] px-1.5 py-0.5 rounded border font-medium ${personalNayin.mingPalace.relationToYear.badgeClass}`}
                    >
                      {isTh
                        ? personalNayin.mingPalace.relationToYear.labelTh
                        : personalNayin.mingPalace.relationToYear.labelZh}
                    </span>
                  </div>

                  {/* 四柱內部配對（月/日/時 vs 年命） */}
                  <div className="space-y-1">
                    <div className="text-[9px] font-medium" style={{ color: 'var(--tx-3)' }}>
                      {isTh ? 'เทียบ 4 เสาหลักกับ年命 (月/日/時 × 年命):' : '本命四柱納音配對（月／日／時 × 年命）：'}
                    </div>
                    <div className="grid grid-cols-1 gap-1">
                      {personalNayin.natalPillars.map((row) => (
                        <div
                          key={row.key}
                          className="flex items-center justify-between gap-1.5 px-2 py-1 rounded text-[9.5px]"
                          style={{ background: 'rgba(0,0,0,0.12)' }}
                        >
                          <div className="min-w-0 truncate">
                            <span style={{ color: 'var(--tx-3)' }}>{isTh ? row.labelTh : row.labelZh}：</span>
                            <span className="font-semibold" style={{ color: 'var(--tx-1)' }}>
                              {row.ganZhi} {row.nayin.name}
                            </span>
                          </div>
                          <span
                            className={`text-[8.5px] px-1.5 py-0.5 rounded border flex-shrink-0 ${row.relationToYear.badgeClass}`}
                          >
                            {isTh ? row.relationToYear.labelTh : row.relationToYear.labelZh}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 運限納音生剋配對（大運、大限宮、流年、流月、流日 × 年命） */}
                  <div className="space-y-1 pt-1" style={{ borderTop: '1px solid var(--bdr)' }}>
                    <div className="text-[9px] font-medium" style={{ color: 'var(--tx-3)' }}>
                      {isTh ? 'เทียบรอบจรกับ年命 (大運・大限・流年・流月・流日 × 年命):' : '運限納音 × 年命生剋配對（大運／大限／流年／流月／流日）：'}
                    </div>
                    <div className="grid grid-cols-1 gap-1">
                      {personalNayin.transitPairs.map((row) => (
                        <div
                          key={row.key}
                          className="flex items-center justify-between gap-1.5 px-2 py-1 rounded text-[9.5px]"
                          style={{ background: 'rgba(0,0,0,0.12)' }}
                        >
                          <div className="min-w-0 truncate">
                            <span style={{ color: 'var(--tx-3)' }}>{isTh ? row.labelTh : row.labelZh}：</span>
                            <span className="font-semibold" style={{ color: 'var(--tx-1)' }}>
                              {row.ganZhi} {row.nayin.name}
                            </span>
                          </div>
                          <span
                            className={`text-[8.5px] px-1.5 py-0.5 rounded border flex-shrink-0 ${row.relationToYear.badgeClass}`}
                          >
                            {isTh ? row.relationToYear.labelTh : row.relationToYear.labelZh}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                    <span className="text-[8.5px]" style={{ color: 'var(--tx-3)' }}>
                      {isTh
                        ? '※ 納音 ใช้เสริมบรรยากาศและจังหวะ ไม่ใช้ตัดสินเดี่ยวๆ ต้องดูคู่กับธาตุหลัก (喜用神)'
                        : '※ 納音為干支氣象與生剋輔助，不取代正五行旺衰與喜用神，不單獨下結論。'}
                    </span>
                    {onAskAi && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskAi(
                            isTh
                              ? `ช่วยอธิบายคู่ธาตุน่าอิน (五行納音配對) ของฉันเป็นภาษาไทยหน่อยครับ: 年命 ${personalNayin.yearPillar.ganZhi} ${personalNayin.yearPillar.nayin.name}, 命宮 ${personalNayin.mingPalace.ganZhi} ${personalNayin.mingPalace.nayin.name}, เทียบกับ大運・流年・流月・流日納音 มีความหมายและแนวทางปรับตัวอย่างไร?`
                              : `請幫我解說我的五行納音配對：年命【${personalNayin.yearPillar.ganZhi} ${personalNayin.yearPillar.nayin.name}】、命宮【${personalNayin.mingPalace.ganZhi} ${personalNayin.mingPalace.nayin.name}】與目前大運／大限／流年／流月／流日納音生剋，並回到正五行喜用神給我務實建議。`,
                          )
                        }
                        className="text-[9.5px] font-medium px-2.5 py-0.5 rounded-full cursor-pointer"
                        style={{
                          background: 'rgba(212,168,67,0.14)',
                          border: '1px solid rgba(212,168,67,0.38)',
                          color: 'var(--ac)',
                        }}
                      >
                        {isTh ? '💬 ถาม AI อธิบายคู่น่าอิน →' : '💬 問 AI 解說納音配對 →'}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 神煞彙總 */}
              <div
                className="rounded-lg p-3 space-y-2"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                }}
              >
                <div
                  className="text-[10px] font-medium tracking-wider"
                  style={{ color: 'var(--tx-3)' }}
                >
                  {isTh
                    ? '✦ ดาวเกื้อหนุนและดาวสำคัญ (核心神煞 · ผู้ใหญ่/ปัญญา/เดินทาง/เสน่ห์)'
                    : '✦ 核心神煞（天乙貴人 / 文昌 / 驛馬 / 桃花 / 羊刃）'}
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {shenShaItems.map((item) => {
                    const hasHit = item.hitPillars.length > 0;
                    const thInfo = SHENSHA_THAI[item.name];
                    const tradName = SHENSHA_ZH_TRAD[item.name] ?? item.name;
                    return (
                      <div
                        key={item.name}
                        className="flex flex-col gap-1 text-[10px] px-2.5 py-2 rounded"
                        style={{
                          background: hasHit
                            ? 'rgba(212,168,67,0.08)'
                            : 'rgba(128,128,128,0.05)',
                          border: hasHit
                            ? '1px solid rgba(212,168,67,0.25)'
                            : '1px solid var(--bdr)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className="font-semibold"
                              style={{
                                color: hasHit ? 'var(--ac)' : 'var(--tx-2)',
                              }}
                            >
                              {isTh && thInfo ? thInfo.title : tradName}
                            </span>
                            <span
                              className="text-[9px]"
                              style={{ color: 'var(--tx-3)' }}
                            >
                              {isTh
                                ? `ดูนักษัตร [${item.targetBranches.join('、')}]`
                                : `查見 [${item.targetBranches.join('、')}]`}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 flex-wrap">
                            {hasHit ? (
                              item.hitPillars.map((pk) => (
                                <span
                                  key={pk}
                                  className="text-[9px] px-1.5 py-0.5 rounded font-medium"
                                  style={{
                                    background: 'rgba(212,168,67,0.18)',
                                    color: 'var(--ac)',
                                  }}
                                >
                                  {isTh ? `พบที่${PILLAR_THAI[pk].short}` : `入${PILLAR_ZH_TRAD[pk]}`}
                                </span>
                              ))
                            ) : (
                              <span
                                className="text-[9px]"
                                style={{ color: 'var(--tx-3)' }}
                              >
                                {isTh ? 'ไม่พบในผังตั้งต้น' : '原局未見'}
                              </span>
                            )}
                          </div>
                        </div>
                        {isTh && thInfo && (
                          <div className="text-[9.5px] leading-snug" style={{ color: 'var(--tx-3)' }}>
                            {thInfo.desc}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 大運十步 */}
              <div
                className="rounded-lg p-3 space-y-2"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                }}
              >
                <div
                  className="text-[10px] font-medium tracking-wider flex items-center justify-between"
                  style={{ color: 'var(--tx-3)' }}
                >
                  <span>{isTh ? '✦ รอบใหญ่ 10 ปี (大運 · ขั้นละ 10 ปี)' : '✦ 大運十步（每步十年）'}</span>
                  <span>{isTh ? `ปีอ้างอิง: ${bazi.referenceYear}` : `基準年：${bazi.referenceYear}`}</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {bazi.daYun.steps.map((step) => {
                    const isCurrentStep =
                      bazi.referenceYear >= step.startYear &&
                      bazi.referenceYear <= step.endYear;
                    return (
                      <div
                        key={step.index}
                        className="rounded p-1.5 text-center transition-all"
                        style={{
                          background: isCurrentStep
                            ? 'rgba(212,168,67,0.14)'
                            : 'rgba(128,128,128,0.06)',
                          border: isCurrentStep
                            ? '1px solid rgba(212,168,67,0.45)'
                            : '1px solid var(--bdr)',
                        }}
                      >
                        <div
                          className="text-[8px] font-mono"
                          style={{ color: 'var(--tx-3)' }}
                        >
                          {step.startAge}–{step.endAge}{isTh ? ' ปี' : '歲'}
                        </div>
                        <div
                          className="text-xs font-bold my-0.5"
                          style={{
                            color: isCurrentStep ? 'var(--ac)' : 'var(--tx-1)',
                          }}
                        >
                          {step.ganZhi}
                        </div>
                        <div
                          className="text-[8px]"
                          style={{ color: 'var(--tx-2)' }}
                        >
                          {toTraditionalTenGod(step.stemTenGod)} · {step.diShi}
                        </div>
                        <div
                          className="text-[8px] font-mono opacity-70"
                          style={{ color: 'var(--tx-3)' }}
                        >
                          {step.startYear}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 流年前後 5 年（共 11 年） */}
              <div
                className="rounded-lg p-3 space-y-2"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                }}
              >
                <div
                  className="text-[10px] font-medium tracking-wider flex items-center justify-between gap-2"
                  style={{ color: 'var(--tx-3)' }}
                >
                  <span>{isTh ? '✦ ลำดับปีจร (流年 · ก่อน/หลัง 5 ปี)' : '✦ 流年序列（前後 5 年）'}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveYear((y) => y - 1)}
                      className="px-1.5 py-0.5 rounded text-[9px] border cursor-pointer"
                      style={{ borderColor: 'var(--bdr-med)', color: 'var(--tx-2)' }}
                    >
                      {isTh ? '‹ ปีก่อน' : '‹ 上一年'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveYear((y) => y + 1)}
                      className="px-1.5 py-0.5 rounded text-[9px] border cursor-pointer"
                      style={{ borderColor: 'var(--bdr-med)', color: 'var(--tx-2)' }}
                    >
                      {isTh ? 'ปีถัดไป ›' : '下一年 ›'}
                    </button>
                  </div>
                </div>
                <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
                  {bazi.liuNian.map((ln) => (
                    <div
                      key={ln.year}
                      onClick={() => setActiveYear(ln.year)}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded text-[10px] cursor-pointer transition-all"
                      style={{
                        background: ln.isReferenceYear
                          ? 'rgba(212,168,67,0.15)'
                          : 'rgba(128,128,128,0.04)',
                        border: ln.isReferenceYear
                          ? '1px solid rgba(212,168,67,0.4)'
                          : '1px solid transparent',
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono font-semibold"
                          style={{
                            color: ln.isReferenceYear ? 'var(--ac)' : 'var(--tx-1)',
                          }}
                        >
                          {isTh ? `${ln.year} (พ.ศ.${ln.year + 543})` : `${ln.year}年`}
                        </span>
                        <span
                          className="text-[9px] font-mono"
                          style={{ color: 'var(--tx-3)' }}
                        >
                          ({ln.age}{isTh ? ' ปี' : '歲'})
                        </span>
                        <span
                          className="font-bold"
                          style={{
                            color: ln.isReferenceYear ? 'var(--ac)' : 'var(--tx-1)',
                          }}
                        >
                          {ln.ganZhi}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[9px]">
                        <span style={{ color: 'var(--tx-2)' }}>{toTraditionalTenGod(ln.stemTenGod)}</span>
                        <span style={{ color: 'var(--tx-3)' }}>·</span>
                        <span style={{ color: 'var(--tx-2)' }}>{ln.diShi}</span>
                        {ln.nayin && (
                          <span
                            className="px-1 rounded"
                            style={{
                              background: 'rgba(212,168,67,0.08)',
                              color: 'var(--ac)',
                            }}
                          >
                            {ln.nayin.name}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        )}

        {/* ==================== TAB 2: 磁場化 ==================== */}
        {activeTab === 'magnetic' && (
          !magneticField ? (
            <div className="py-12 text-center text-xs" style={{ color: 'var(--tx-3)' }}>
              {isTh ? 'กำลังคำนวณสนามพลัง 三飛四化…' : '磁場化矩陣計算中…'}
            </div>
          ) : (
            <div className="space-y-4">
              {isTh && (
                <div
                  className="rounded-xl p-3 text-[11px] leading-relaxed"
                  style={{
                    background: 'rgba(212,168,67,0.08)',
                    border: '1px solid rgba(212,168,67,0.30)',
                    color: 'var(--tx-2)',
                  }}
                >
                  <strong style={{ color: 'var(--ac)' }}>🇹🇭 วิธีอ่านแท็บสนามพลัง (三飛四化):</strong>{' '}
                  แถบสีเขียว (+) คือเรือนที่มีแรงหนุนและโอกาส (化祿 ฮว่าลู่) แถบสีแดง (-) คือจุดทดสอบและแรงกดดันที่ต้องตั้งสติรอบคอบ (化忌 ฮว่าจี้) ชื่อเรือนและดาวคงอักษรจีนแท้ตามสูตรต้นฉบับครับ
                </div>
              )}

              {/* 大限與流年切換控制器 */}
              <div
                className="rounded-lg p-2.5 space-y-2"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                }}
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span style={{ color: 'var(--tx-3)' }}>
                    {isTh
                      ? '✦ เลือกรอบ 10 ปี (大限) และปีจรเพื่อดูพลังสุทธิ'
                      : '✦ 運限疊盤控制（切換大限即時更新淨權重與軌跡）'}
                  </span>
                  <div className="flex items-center gap-1 font-mono">
                    <button
                      type="button"
                      onClick={() => setActiveYear((y) => y - 1)}
                      className="px-1.5 py-0.5 rounded border text-[9px] cursor-pointer"
                      style={{ borderColor: 'var(--bdr-med)', color: 'var(--tx-2)' }}
                    >
                      ‹
                    </button>
                    <span style={{ color: 'var(--ac)' }}>{isTh ? activeYear : `${activeYear}年`}</span>
                    <button
                      type="button"
                      onClick={() => setActiveYear((y) => y + 1)}
                      className="px-1.5 py-0.5 rounded border text-[9px] cursor-pointer"
                      style={{ borderColor: 'var(--bdr-med)', color: 'var(--tx-2)' }}
                    >
                      ›
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {chart.daXians.slice(0, 8).map((dx, idx) => {
                    const isSelected = daXianIndex === idx;
                    return (
                      <button
                        key={`${dx.palaceBranch}-${dx.startAge}`}
                        type="button"
                        onClick={() => setDaXianIndex(idx)}
                        className="py-1 px-1.5 rounded text-[9px] transition-all text-center truncate cursor-pointer"
                        style={{
                          background: isSelected
                            ? 'rgba(147,51,234,0.18)'
                            : 'rgba(128,128,128,0.06)',
                          border: isSelected
                            ? '1px solid rgba(168,85,247,0.5)'
                            : '1px solid var(--bdr)',
                          color: isSelected ? '#c084fc' : 'var(--tx-2)',
                        }}
                      >
                        {dx.startAge}–{dx.endAge} {dx.palaceName.replace('宫', '')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1. 來因宮 + 使命群組 */}
              <div
                className="rounded-lg p-3 space-y-2"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                }}
              >
                <div
                  className="text-[10px] font-medium tracking-wider flex items-center justify-between gap-2 flex-wrap"
                  style={{ color: 'var(--tx-3)' }}
                >
                  <span>{isTh ? '✦ เรือนต้นเหตุของชีวิต (來因宮)' : '✦ 來因宮與使命群組（體）'}</span>
                  <span
                    className="px-2 py-0.5 rounded-full text-[9px] font-medium"
                    style={{
                      background:
                        magneticField.body.laiYin.domainType === 'inner'
                          ? 'rgba(16,185,129,0.14)'
                          : 'rgba(56,189,248,0.14)',
                      color:
                        magneticField.body.laiYin.domainType === 'inner'
                          ? '#34d399'
                          : '#38bdf8',
                    }}
                  >
                    {magneticField.body.laiYin.domainType === 'inner'
                      ? isTh
                        ? 'เรือนภายใน · พึ่งพาตนเอง (自立格)'
                        : '內六宮 · 自立格（體）'
                      : isTh
                        ? 'เรือนภายนอก · เชื่อมโยงผู้คน (他立格)'
                        : '外六宮 · 他立格（用）'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span
                      className="text-base font-bold"
                      style={{ color: 'var(--ac)' }}
                    >
                      {magneticField.body.laiYin.palaceName}
                    </span>
                    <span
                      className="ml-2 text-xs font-mono"
                      style={{ color: 'var(--tx-2)' }}
                    >
                      [{magneticField.body.laiYin.stemName}
                      {magneticField.body.laiYin.branchName}]
                    </span>
                  </div>
                  <div className="text-[10px]" style={{ color: 'var(--tx-2)' }}>
                    {isTh ? 'เรือนตรงข้าม: ' : '對宮投射：'}
                    <span className="font-medium" style={{ color: 'var(--tx-1)' }}>
                      {magneticField.body.laiYin.oppositePalace.palaceName}(
                      {magneticField.body.laiYin.oppositePalace.branchName})
                    </span>
                  </div>
                </div>

                <div
                  className="text-[10px] pt-1.5 border-t flex items-center justify-between gap-2 flex-wrap"
                  style={{ borderColor: 'var(--bdr)', color: 'var(--tx-2)' }}
                >
                  <span>{isTh ? 'กลุ่มเรือนสามเหลี่ยม (三合):' : '三合使命群組：'}</span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {magneticField.body.laiYin.sanHePalaces.map((p) => (
                      <span
                        key={p.branch}
                        className="px-1.5 py-0.5 rounded text-[9px]"
                        style={{
                          background: 'rgba(212,168,67,0.1)',
                          color: 'var(--ac)',
                        }}
                      >
                        {p.palaceName}({p.branchName})
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* 2. 生年四化四顆星落點 */}
              <div
                className="rounded-lg p-3 space-y-2"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                }}
              >
                <div
                  className="text-[10px] font-medium tracking-wider"
                  style={{ color: 'var(--tx-3)' }}
                >
                  {isTh
                    ? `✦ ตำแหน่ง 4 พลังปีเกิด (生年四化 · ${magneticField.body.birthYearStemName}干)`
                    : `✦ 生年四化落點（${magneticField.body.birthYearStemName}干四化）`}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['禄', '权', '科', '忌'] as const).map((sh) => {
                    const landing = magneticField.body.natalSihua[sh];
                    const meta = SIHUA_THAI_META[sh];
                    const badgeColors: Record<typeof sh, string> = {
                      禄: 'text-emerald-400 border-emerald-500/35 bg-emerald-500/10',
                      权: 'text-blue-400 border-blue-500/35 bg-blue-500/10',
                      科: 'text-yellow-400 border-yellow-500/35 bg-yellow-500/10',
                      忌: 'text-rose-400 border-rose-500/35 bg-rose-500/10',
                    };
                    return (
                      <div
                        key={sh}
                        className="rounded-lg p-2 border flex flex-col gap-1"
                        style={{
                          background: 'rgba(0,0,0,0.12)',
                          borderColor: 'var(--bdr)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${badgeColors[sh]}`}
                          >
                            {isTh ? `化${meta.trad} (${meta.phonetic})` : `生年化${meta.trad}`}
                          </span>
                          <span
                            className="text-[9px] px-1 rounded"
                            style={{
                              background:
                                landing.domainType === 'inner'
                                  ? 'rgba(16,185,129,0.12)'
                                  : 'rgba(148,163,184,0.12)',
                              color:
                                landing.domainType === 'inner'
                                  ? '#34d399'
                                  : 'var(--tx-3)',
                            }}
                          >
                            {landing.domainType === 'inner' ? (isTh ? 'ใน' : '內宮') : isTh ? 'นอก' : '外宮'}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between mt-0.5">
                          <span
                            className="text-xs font-bold"
                            style={{ color: 'var(--tx-1)' }}
                          >
                            {landing.starName}
                          </span>
                          <span
                            className="text-[11px] font-medium"
                            style={{ color: 'var(--ac)' }}
                          >
                            {landing.palaceName}({landing.branchName})
                          </span>
                        </div>
                        {isTh && (
                          <div className="text-[9px] leading-snug" style={{ color: 'var(--tx-3)' }}>
                            {meta.meaning}
                          </div>
                        )}
                        {landing.hasSelfSihua && (
                          <div className="text-[9px] text-rose-400 font-medium">
                            {isTh ? '⚠ พลังกระจายออกเอง (自化)' : '⚠ 同星離心自化（能量耗散）'}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. 12 宮淨權重熱力條 */}
              <div
                className="rounded-lg p-3 space-y-2.5"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                }}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className="text-[10px] font-medium tracking-wider"
                    style={{ color: 'var(--tx-3)' }}
                  >
                    {isTh ? '✦ น้ำหนักพลังสุทธิ 12 เรือน (เขียวดี / แดงระวัง)' : '✦ 12 宮淨權重熱力條（正綠 / 負紅）'}
                  </span>
                  <span
                    className="text-[9px] font-mono"
                    style={{ color: 'var(--ac)' }}
                  >
                    {isTh
                      ? `แกนหลัก:${magneticField.dualTrack.flyingMatrixScore} | ฐาน:${magneticField.dualTrack.sanheBackgroundScore}`
                      : `主軌:${magneticField.dualTrack.flyingMatrixScore} | 底盤:${magneticField.dualTrack.sanheBackgroundScore}`}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9px]" style={{ color: 'var(--tx-3)' }}>
                    {isTh ? '3 เรือนเด่นสุด:' : '焦點宮位 Top 3：'}
                  </span>
                  {magneticField.dualTrack.topResonancePalaces.map((tp, idx) => (
                    <span
                      key={tp.palaceName}
                      className="text-[9px] px-1.5 py-0.5 rounded font-medium border"
                      style={{
                        borderColor:
                          tp.totalNetWeight >= 0
                            ? 'rgba(16,185,129,0.35)'
                            : 'rgba(244,63,94,0.35)',
                        background:
                          tp.totalNetWeight >= 0
                            ? 'rgba(16,185,129,0.1)'
                            : 'rgba(244,63,94,0.1)',
                        color: tp.totalNetWeight >= 0 ? '#34d399' : '#fb7185',
                      }}
                    >
                      #{idx + 1} {tp.palaceName}{' '}
                      {tp.totalNetWeight >= 0 ? '+' : ''}
                      {tp.totalNetWeight}
                    </span>
                  ))}
                </div>

                <div className="space-y-1.5">
                  {magneticField.weightedField.map((wf) => {
                    const isPositive = wf.totalNetWeight >= 0;
                    const barWidthPct = Math.min(
                      100,
                      Math.round(
                        (Math.abs(wf.totalNetWeight) / maxAbsNetWeight) * 100,
                      ),
                    );
                    const isLaiYin =
                      wf.branch === magneticField.body.laiYin.branch;
                    const isCurrentDx =
                      magneticField.rawMatrix.activeDecadalPalace?.branch ===
                      wf.branch;

                    return (
                      <div
                        key={wf.branch}
                        className="px-2 py-1.5 rounded text-[10px]"
                        style={{
                          background: 'rgba(0,0,0,0.12)',
                          border: isCurrentDx
                            ? '1px solid rgba(168,85,247,0.4)'
                            : '1px solid transparent',
                        }}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="font-medium"
                              style={{ color: 'var(--tx-1)' }}
                            >
                              {wf.palaceName}
                            </span>
                            <span
                              className="text-[9px] font-mono"
                              style={{ color: 'var(--tx-3)' }}
                            >
                              ({wf.branchName})
                            </span>
                            <span
                              className="text-[8px] px-1 rounded"
                              style={{
                                background:
                                  wf.domainType === 'inner'
                                    ? 'rgba(16,185,129,0.1)'
                                    : 'rgba(148,163,184,0.1)',
                                color:
                                  wf.domainType === 'inner'
                                    ? '#34d399'
                                    : 'var(--tx-3)',
                              }}
                            >
                              {wf.domainType === 'inner' ? '内' : '外'}
                            </span>
                            {isLaiYin && (
                              <span
                                className="text-[8px] px-1 rounded"
                                style={{
                                  background: 'rgba(212,168,67,0.18)',
                                  color: 'var(--ac)',
                                }}
                              >
                                来因
                              </span>
                            )}
                            {isCurrentDx && (
                              <span className="text-[8px] px-1 rounded bg-purple-500/20 text-purple-300">
                                大限
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className="text-[8px] font-mono"
                              style={{ color: 'var(--tx-3)' }}
                            >
                              禄{wf.rawIncoming.lu} 权{wf.rawIncoming.quan} 科
                              {wf.rawIncoming.ke} 忌{wf.rawIncoming.ji}
                            </span>
                            <span
                              className={`font-mono font-bold min-w-[38px] text-right ${
                                wf.totalNetWeight > 0
                                  ? 'text-emerald-400'
                                  : wf.totalNetWeight < 0
                                    ? 'text-rose-400'
                                    : 'text-slate-400'
                              }`}
                            >
                              {wf.totalNetWeight > 0 ? '+' : ''}
                              {wf.totalNetWeight}
                            </span>
                          </div>
                        </div>

                        <div
                          className="w-full h-1.5 rounded-full overflow-hidden"
                          style={{ background: 'rgba(128,128,128,0.15)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(
                                barWidthPct,
                                wf.totalNetWeight !== 0 ? 6 : 0,
                              )}%`,
                              background:
                                wf.totalNetWeight === 0
                                  ? '#64748b'
                                  : isPositive
                                    ? '#10b981'
                                    : '#ef4444',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4. Vectors 禄随忌走列表（按 relation 排序，same-palace 最上） */}
              <div
                className="rounded-lg p-3 space-y-2"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-[10px] font-medium tracking-wider"
                    style={{ color: 'var(--tx-3)' }}
                  >
                    {isTh ? '✦ เส้นทาง 祿隨忌走 (โอกาสกับบททดสอบ)' : '✦ 祿隨忌走軌跡（按強度排序，同宮最上）'}
                  </span>
                  <span
                    className="text-[9px] font-mono"
                    style={{ color: 'var(--tx-3)' }}
                  >
                    {isTh ? `รวม ${sortedVectors.length} เส้น` : `共 ${sortedVectors.length} 條`}
                  </span>
                </div>

                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {sortedVectors.map((vec) => {
                    const relMeta = RELATION_META[vec.relation];
                    const strength = VECTOR_STRENGTH[vec.relation];
                    return (
                      <div
                        key={vec.id}
                        className="rounded-lg p-2 text-[10px] space-y-1"
                        style={{
                          background: 'rgba(0,0,0,0.14)',
                          border:
                            vec.relation === 'same-palace'
                              ? '1px solid rgba(245,158,11,0.35)'
                              : '1px solid var(--bdr)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="text-[9px] px-1.5 py-0.5 rounded font-medium"
                              style={{
                                background: 'rgba(212,168,67,0.14)',
                                color: 'var(--ac)',
                              }}
                            >
                              {isTh ? VECTOR_LEVEL_LABELS[vec.level].th : VECTOR_LEVEL_LABELS[vec.level].zh}
                            </span>
                            <span
                              className="font-semibold"
                              style={{ color: 'var(--tx-1)' }}
                            >
                              {vec.sourcePalace} ({vec.stemName}
                              {vec.sourceBranchName})
                            </span>
                          </div>
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded border font-medium ${relMeta.badgeClass}`}
                          >
                            {isTh ? relMeta.labelTh : relMeta.label} · {strength}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-[10px] pt-0.5 flex-wrap">
                          <span className="text-emerald-400 font-medium">
                            {vec.luStar}祿 → {vec.luTargetPalace}
                          </span>
                          <span style={{ color: 'var(--tx-3)' }}>➔</span>
                          <span className="text-rose-400 font-medium">
                            {vec.jiStar}忌 → {vec.jiTargetPalace}
                          </span>
                        </div>

                        <div
                          className="text-[9.5px] leading-relaxed"
                          style={{ color: 'var(--tx-2)' }}
                        >
                          {formatVectorTrajectory(vec, isTh)}
                        </div>

                        {onAskAi && (
                          <div className="pt-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                onAskAi(
                                  isTh
                                    ? `ช่วยอธิบายเส้นทางพลัง 祿隨忌走 นี้ให้เข้าใจง่ายเป็นภาษาไทยหน่อยครับ: จาก ${vec.sourcePalace} (${vec.stemName}${vec.sourceBranchName}) ดาว ${vec.luStar}化祿 เข้า ${vec.luTargetPalace} และ ${vec.jiStar}化忌 เข้า ${vec.jiTargetPalace} หมายถึงอะไรและควรรับมืออย่างไร?`
                                    : `請幫我詳細解釋這條祿隨忌走軌跡：由${vec.sourcePalace}（${vec.stemName}${vec.sourceBranchName}）飛出，${vec.luStar}化祿入${vec.luTargetPalace}、${vec.jiStar}化忌入${vec.jiTargetPalace}，在生活上該怎麼承接與收斂？`,
                                )
                              }
                              className="text-[9.5px] px-2 py-0.5 rounded-full cursor-pointer"
                              style={{
                                background: 'rgba(212,168,67,0.12)',
                                border: '1px solid rgba(212,168,67,0.35)',
                                color: 'var(--ac)',
                              }}
                            >
                              {isTh ? '💬 ถาม AI อธิบายเส้นทางนี้ →' : '💬 問 AI 解說此軌跡 →'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )
        )}

        {/* ==================== TAB 3: 命中規則 ==================== */}
        {activeTab === 'rules' && (
          !magneticField ? (
            <div className="py-12 text-center text-xs" style={{ color: 'var(--tx-3)' }}>
              {isTh ? 'กำลังตรวจสอบกติกาในผังดวง…' : '規則掃描計算中…'}
            </div>
          ) : (
            <div className="space-y-4">
              {isTh && (
                <div
                  className="rounded-xl p-3 text-[11px] leading-relaxed"
                  style={{
                    background: 'rgba(212,168,67,0.08)',
                    border: '1px solid rgba(212,168,67,0.30)',
                    color: 'var(--tx-2)',
                  }}
                >
                  <strong style={{ color: 'var(--ac)' }}>🇹🇭 กติกาที่ตรวจพบในผังดวงของคุณ:</strong>{' '}
                  แปลคำอธิบายครบทั้ง 44 กติกาเป็นภาษาไทยพร้อมอักษรจีนอ้างอิง คุณสามารถกดปุ่ม <strong>「💬 ถาม AI เจาะลึกข้อนี้」</strong> บนการ์ดใดก็ได้ หรือพิมพ์ถามในช่องด้านล่างทันทีครับ
                </div>
              )}

              {/* 命中統計總覽 */}
              <div
                className="rounded-lg p-3 flex items-center justify-between"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                }}
              >
                <div>
                  <div className="text-[10px]" style={{ color: 'var(--tx-3)' }}>
                    {isTh ? 'ระบบตรวจกติกา 8 ด้านชีวิต (43 กติกา)' : '飛星規則引擎（8 大人生領域 · 43 條規則庫）'}
                  </div>
                  <div className="text-xs font-bold mt-0.5" style={{ color: 'var(--ac)' }}>
                    {isTh
                      ? `ผังดวงนี้ตรงกติกาทั้งหมด ${magneticField.dualTrack.flyingRuleHits.length} ข้อ`
                      : `當前命盤命中 ${magneticField.dualTrack.flyingRuleHits.length} 條規則`}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px]" style={{ color: 'var(--tx-3)' }}>
                    {isTh ? 'คะแนนปรับรวม' : '規則修正總權重'}
                  </div>
                  {(() => {
                    const totalDelta =
                      Math.round(
                        magneticField.dualTrack.flyingRuleHits.reduce(
                          (s, h) => s + h.weightDelta,
                          0,
                        ) * 100,
                      ) / 100;
                    return (
                      <div
                        className={`text-sm font-mono font-bold ${
                          totalDelta > 0
                            ? 'text-emerald-400'
                            : totalDelta < 0
                              ? 'text-rose-400'
                              : 'text-slate-400'
                        }`}
                      >
                        {totalDelta > 0 ? '+' : ''}
                        {totalDelta}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* 按 8 大領域分組顯示 */}
              <div className="space-y-3">
                {groupedRules.map((group) => (
                  <div
                    key={group.key}
                    className="rounded-lg p-3 space-y-2"
                    style={{
                      background: 'var(--bg-1)',
                      border: '1px solid var(--bdr)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span style={{ color: 'var(--ac)' }}>{group.icon}</span>
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: 'var(--tx-1)' }}
                        >
                          {isTh ? group.labelTh : group.label}
                        </span>
                      </div>
                      <span
                        className="text-[9px] font-mono px-1.5 py-0.5 rounded"
                        style={{
                          background:
                            group.hits.length > 0
                              ? 'rgba(212,168,67,0.14)'
                              : 'rgba(128,128,128,0.08)',
                          color:
                            group.hits.length > 0 ? 'var(--ac)' : 'var(--tx-3)',
                        }}
                      >
                        {isTh ? `พบ ${group.hits.length} ข้อ` : `${group.hits.length} 條命中`}
                      </span>
                    </div>

                    {group.hits.length === 0 ? (
                      <div
                        className="text-[10px] py-1"
                        style={{ color: 'var(--tx-3)' }}
                      >
                        {isTh ? 'ด้านนี้ไม่มีจุดขัดแย้งรุนแรงหรือรูปแบบพิเศษ' : '此領域未觸發顯著衝突或特殊飛化圖案'}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {group.hits.map((hit) => {
                          const lvStyle = RULE_LEVEL_STYLE[hit.level];
                          const localized = localizeFlyingRule(hit, isTh);
                          return (
                            <div
                              key={hit.id}
                              className="rounded-lg p-2.5 space-y-1.5"
                              style={{
                                background: 'rgba(0,0,0,0.14)',
                                border: `1px solid ${lvStyle.border}`,
                              }}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-1.5 min-w-0 flex-wrap">
                                  <span
                                    className={`text-[9px] px-1.5 py-0.5 rounded border font-medium flex-shrink-0 ${lvStyle.badge}`}
                                  >
                                    {isTh ? lvStyle.labelTh : lvStyle.label}
                                  </span>
                                  <span
                                    className="text-[11px] font-semibold leading-snug break-words"
                                    style={{ color: 'var(--tx-1)' }}
                                  >
                                    {localized.name}
                                  </span>
                                </div>
                                <span
                                  className={`text-[10px] font-mono font-bold flex-shrink-0 ${
                                    hit.weightDelta > 0
                                      ? 'text-emerald-400'
                                      : hit.weightDelta < 0
                                        ? 'text-rose-400'
                                        : 'text-slate-400'
                                  }`}
                                >
                                  {hit.weightDelta > 0 ? '+' : ''}
                                  {hit.weightDelta}
                                </span>
                              </div>

                              {hit.palaces.length > 0 && (
                                <div className="flex items-center gap-1 flex-wrap">
                                  {hit.palaces.map((pName) => (
                                    <span
                                      key={`${hit.id}-${pName}`}
                                      className="text-[8.5px] px-1.5 py-0.5 rounded"
                                      style={{
                                        background: 'rgba(212,168,67,0.1)',
                                        color: 'var(--ac)',
                                      }}
                                    >
                                      {localizePalaceName(pName, isTh)}
                                    </span>
                                  ))}
                                </div>
                              )}

                              <p
                                className="text-[10.5px] leading-relaxed"
                                style={{ color: 'var(--tx-2)' }}
                              >
                                {localized.detail}
                              </p>

                              {onAskAi && (
                                <div className="pt-1 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onAskAi(
                                        isTh
                                          ? `ช่วยเจาะลึกกติกา「${localized.name}」ในดวงของฉันเป็นภาษาไทยหน่อยครับ ว่าในปี ${activeYear} นี้จะส่งผลในชีวิตจริงอย่างไร และฉันควรปรับตัวหรือวางแผนอย่างไรดี?`
                                          : `請幫我深入解析我命盤命中的「${localized.name}」，在 ${activeYear} 年會如何顯現在生活裡？我該怎麼調整與把握？`,
                                      )
                                    }
                                    className="text-[9.5px] font-medium px-2.5 py-1 rounded-full cursor-pointer transition-all"
                                    style={{
                                      background: 'rgba(212,168,67,0.14)',
                                      border: '1px solid rgba(212,168,67,0.38)',
                                      color: 'var(--ac)',
                                    }}
                                  >
                                    {isTh ? '💬 ถาม AI เจาะลึกข้อนี้ →' : '💬 問 AI 詳細解說 →'}
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        )}
        {/* ==================== TAB 4: 今生因果九段 & 雙欄對帳 ==================== */}
        {activeTab === 'causal' && (
          <CausalBedtimeTab chart={chart} onAskAi={onAskAi} />
        )}
      </div>

      {/* 底部常駐快捷提問列（無論停在哪個分頁，都能直接打字問 AI） */}
      {onAskAi && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!quickQuestion.trim()) return;
            onAskAi(quickQuestion.trim());
            setQuickQuestion('');
          }}
          className="p-2.5 flex items-center gap-2"
          style={{
            background: 'var(--bg-1)',
            borderTop: '1px solid var(--bdr)',
          }}
        >
          <input
            type="text"
            value={quickQuestion}
            onChange={(e) => setQuickQuestion(e.target.value)}
            placeholder={
              isTh
                ? 'พิมพ์คำถามที่อยากให้ AI อธิบายเพิ่มเกี่ยวกับดวงนี้ได้เลย…'
                : '對八字、磁場或命中規則有疑問？直接輸入問 AI…'
            }
            className="flex-1 min-w-0 rounded-lg px-2.5 py-1.5 text-[11px] focus:outline-none"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--bdr-med)',
              color: 'var(--tx-0)',
            }}
          />
          <button
            type="submit"
            disabled={!quickQuestion.trim()}
            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap"
            style={{
              background: 'rgba(212,168,67,0.18)',
              border: '1px solid rgba(212,168,67,0.42)',
              color: 'var(--ac)',
            }}
          >
            {isTh ? 'ถาม AI' : '問 AI'}
          </button>
        </form>
      )}
    </div>
  );
}

const ChartSidePanel = React.memo(
  ChartSidePanelInner,
  (prev, next) =>
    prev.chart === next.chart && prev.referenceYear === next.referenceYear,
);

export default ChartSidePanel;
