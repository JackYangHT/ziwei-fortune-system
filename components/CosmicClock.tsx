'use client';

import { useEffect, useMemo, useState } from 'react';
import { Solar } from 'lunar-javascript';
import { useLanguage } from '@/components/LanguageProvider';
import { useTheme } from '@/components/ThemeProvider';

const JIEQI: readonly [string, number][] = [
  ['春分', 0], ['清明', 15], ['穀雨', 30], ['立夏', 45], ['小滿', 60], ['芒種', 75],
  ['夏至', 90], ['小暑', 105], ['大暑', 120], ['立秋', 135], ['處暑', 150], ['白露', 165],
  ['秋分', 180], ['寒露', 195], ['霜降', 210], ['立冬', 225], ['小雪', 240], ['大雪', 255],
  ['冬至', 270], ['小寒', 285], ['大寒', 300], ['立春', 315], ['雨水', 330], ['驚蟄', 345],
];

const BRANCH_CENTER: readonly [string, number][] = [
  ['卯', 0], ['辰', 30], ['巳', 60], ['午', 90], ['未', 120], ['申', 150],
  ['酉', 180], ['戌', 210], ['亥', 240], ['子', 270], ['丑', 300], ['寅', 330],
];

const BRANCH_COLOR: Record<string, string> = {
  寅: '#4fae7c', 卯: '#4fae7c',
  巳: '#e2594f', 午: '#e2594f',
  辰: '#c99a3b', 未: '#c99a3b', 戌: '#c99a3b', 丑: '#c99a3b',
  申: '#94a3b8', 酉: '#94a3b8',
  亥: '#4a86e0', 子: '#4a86e0',
};

const COMPASS: readonly [string, number][] = [
  ['南', 90], ['西', 180], ['北', 270], ['東', 0],
];

function computeSunLongitude(date: Date): number {
  const d = date.getTime() / 864e5 + 2440587.5 - 2451545.0;
  const g = ((357.529 + 0.98560028 * d) * Math.PI) / 180;
  const q = 280.459 + 0.98564736 * d;
  const L = q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g);
  return ((L % 360) + 360) % 360;
}

function polarPoint(lam: number, r: number): [number, number] {
  const th = ((180 - lam) * Math.PI) / 180;
  return [200 + r * Math.cos(th), 200 - r * Math.sin(th)];
}

function hourPoint(h: number, r: number): [number, number] {
  const th = ((90 + (12 - h) * 15) * Math.PI) / 180;
  return [200 + r * Math.cos(th), 200 - r * Math.sin(th)];
}

export default function CosmicClock({
  compact = false,
  birthLon,
}: {
  compact?: boolean;
  birthLon?: number | null;
}) {
  const { lang } = useLanguage();
  const { theme } = useTheme();
  const isTh = lang === 'th';
  const isDark = theme === 'dark';

  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const data = useMemo(() => {
    const dt = now ?? new Date(2026, 5, 15, 12, 0, 0);
    const lam = computeSunLongitude(dt);
    const localHr = dt.getHours() + dt.getMinutes() / 60;

    let currentTerm = JIEQI[0][0];
    let best = -1;
    for (const [name, l] of JIEQI) {
      const dl = (lam - l + 360) % 360;
      if (best < 0 || dl < best) {
        best = dl;
        currentTerm = name;
      }
    }

    let dayGz = '';
    try {
      const lunar = Solar.fromYmd(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()).getLunar();
      dayGz = lunar.getDayInGanZhi();
    } catch {
      dayGz = '';
    }

    const y0 = dt.getFullYear();
    const yy = dt.getMonth() < 2 && lam >= 270 && lam < 315 ? y0 - 1 : y0;
    let starNum = (11 - (yy % 9)) % 9;
    if (starNum === 0) starNum = 9;
    const yearStar = `${'一二三四五六七八九'[starNum - 1]}${'白黑碧綠黃白赤白紫'[starNum - 1]}`;

    return { lam, localHr, currentTerm, dayGz, yearStar };
  }, [now]);

  const gold = isDark ? '#d6ab4e' : '#9a6810';
  const goldBright = isDark ? '#f1d48a' : '#7a5008';
  const lineClr = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(140,100,20,0.22)';
  const muteClr = isDark ? '#9a9484' : '#7b7160';
  const inkClr = isDark ? '#ece6d6' : '#2a2418';
  const cardBg = isDark ? 'rgba(22,26,36,0.88)' : 'rgba(255,250,240,0.92)';

  const [sx, sy] = polarPoint(data.lam, 174);
  const [hx, hy] = hourPoint(data.localHr, 86);
  const birthPos = typeof birthLon === 'number' ? polarPoint(birthLon, 174) : null;

  return (
    <div className="flex flex-col items-center gap-3">
      <svg
        viewBox="0 0 400 400"
        role="img"
        aria-label={isTh ? 'นาฬิกาจักรวาล 24 เจี๋ยชี่และ 12 นักษัตร' : '宇宙時鐘：24 節氣與 12 地支即時天文盤'}
        className={compact ? 'w-56 h-56 sm:w-64 sm:h-64' : 'w-64 h-64 sm:w-80 sm:h-80'}
      >
        <defs>
          <radialGradient id="cosmicSunGlow">
            <stop offset="0" stopColor={goldBright} stopOpacity="0.9" />
            <stop offset="1" stopColor={gold} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="200" cy="200" r="196" fill="none" stroke={lineClr} />

        {/* 外圈星點 */}
        <g opacity="0.55">
          {Array.from({ length: 72 }, (_, i) => {
            const [x, y] = polarPoint(i * 5, 190);
            return (
              <circle
                key={i}
                cx={x.toFixed(1)}
                cy={y.toFixed(1)}
                r={i % 6 ? 0.8 : 1.6}
                fill={gold}
              />
            );
          })}
        </g>

        {/* 24 節氣刻度 */}
        {JIEQI.map(([name, l], i) => {
          const [x1, y1] = polarPoint(l, 174);
          const [x2, y2] = polarPoint(l, i % 2 ? 166 : 160);
          const [tx, ty] = polarPoint(l, 148);
          return (
            <g key={name}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={muteClr}
                strokeWidth={i % 2 ? 1 : 1.6}
              />
              <text
                x={tx}
                y={ty}
                fontSize={i % 2 ? 9 : 10}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={inkClr}
                opacity={i % 2 ? 0.62 : 0.95}
              >
                {name}
              </text>
            </g>
          );
        })}

        <circle cx="200" cy="200" r="132" fill="none" stroke={lineClr} />

        {/* 12 地支 */}
        {BRANCH_CENTER.map(([b, l]) => {
          const [x, y] = polarPoint(l, 112);
          const [a1, b1] = polarPoint(l + 15, 132);
          const [a2, b2] = polarPoint(l + 15, 94);
          return (
            <g key={b}>
              <text
                x={x}
                y={y}
                fontSize="19"
                fontWeight="700"
                textAnchor="middle"
                dominantBaseline="central"
                fill={BRANCH_COLOR[b] ?? gold}
              >
                {b}
              </text>
              <line x1={a1} y1={b1} x2={a2} y2={b2} stroke={lineClr} />
            </g>
          );
        })}

        <circle cx="200" cy="200" r="94" fill="none" stroke={lineClr} />

        {/* 固定方位：東木南火西金北水 */}
        {COMPASS.map(([n, l]) => {
          const [x, y] = polarPoint(l, 78);
          return (
            <text
              key={n}
              x={x}
              y={y}
              fontSize="11"
              textAnchor="middle"
              dominantBaseline="central"
              fill={inkClr}
              opacity="0.55"
            >
              {n}
            </text>
          );
        })}

        {/* 出生太陽位置（若有提供） */}
        {birthPos && (
          <g>
            <circle cx={birthPos[0]} cy={birthPos[1]} r="6" fill="none" stroke="#4a86e0" strokeWidth="2" />
            <text x={birthPos[0]} y={birthPos[1] - 12} fontSize="9" textAnchor="middle" fill="#4a86e0">
              {isTh ? 'เกิด' : '生'}
            </text>
          </g>
        )}

        {/* 時辰指針（地球自轉） */}
        <line
          x1="200"
          y1="200"
          x2={hx}
          y2={hy}
          stroke="#4a86e0"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.82"
        />

        {/* 太陽黃經（地球公轉） */}
        <line
          x1="200"
          y1="200"
          x2={sx}
          y2={sy}
          stroke={gold}
          strokeWidth="1.2"
          strokeDasharray="2 4"
          opacity="0.72"
        />
        <circle cx={sx} cy={sy} r="16" fill="url(#cosmicSunGlow)" />
        <circle cx={sx} cy={sy} r="6" fill={goldBright} />

        {/* 中央太陽黃經度數 */}
        <circle cx="200" cy="200" r="35" fill={cardBg} stroke={gold} strokeOpacity="0.55" />
        <text x="200" y="192" fontSize="10.5" textAnchor="middle" fill={inkClr} opacity="0.72">
          {isTh ? 'สุริยะ' : '太陽黃經'}
        </text>
        <text x="200" y="211" fontSize="16" fontWeight="700" textAnchor="middle" fill={gold}>
          {data.lam.toFixed(1)}°
        </text>
      </svg>

      {/* 即時天時晶片列 */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
        <span
          className="px-2.5 py-1 rounded-lg"
          style={{ background: cardBg, border: `1px solid ${lineClr}`, color: inkClr }}
        >
          {isTh ? '節氣 ' : '節氣 '}
          <strong style={{ color: gold }}>{data.currentTerm}</strong>
        </span>
        <span
          className="px-2.5 py-1 rounded-lg"
          style={{ background: cardBg, border: `1px solid ${lineClr}`, color: inkClr }}
        >
          {isTh ? 'สุริยะ ' : '黃經 '}
          <strong style={{ color: gold }}>{data.lam.toFixed(1)}°</strong>
        </span>
        {data.dayGz && (
          <span
            className="px-2.5 py-1 rounded-lg"
            style={{ background: cardBg, border: `1px solid ${lineClr}`, color: inkClr }}
          >
            {isTh ? 'วันนี้ ' : '今日 '}
            <strong style={{ color: gold }}>{data.dayGz}</strong>
          </span>
        )}
        <span
          className="px-2.5 py-1 rounded-lg"
          style={{ background: cardBg, border: `1px solid ${lineClr}`, color: inkClr }}
        >
          {isTh ? 'ดาวปี ' : '年飛星 '}
          <strong style={{ color: gold }}>{data.yearStar}</strong>
        </span>
      </div>
    </div>
  );
}
