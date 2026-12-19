'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion';
import StarField from '@/components/StarField';
import ApiKeyModal from '@/components/ApiKeyModal';
import ProfileLibraryDropdown from '@/components/ProfileLibraryDropdown';
import { setActiveProfileName } from '@/lib/profile-storage';
import { useTheme, type Theme } from '@/components/ThemeProvider';

// ─── 滾動入場 wrapper ────────────────────────────────────
function FadeIn({
  children,
  delay = 0,
  y = 28,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function WeakBoundary({ line }: { line: string }) {
  return (
    <div
      className="absolute top-0 left-0 right-0 h-16 pointer-events-none"
      style={{ background: `linear-gradient(to bottom, ${line}, transparent)`, opacity: 0.45 }}
    />
  );
}

// ─── 主題切換按鈕 ────────────────────────────────────────
function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';
  return (
    <motion.button
      onClick={toggle}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.93 }}
      aria-label={isDark ? '切換亮色主題' : '切換暗色主題'}
      className="flex items-center gap-2 px-3 py-1.5 rounded-full border cursor-pointer"
      style={{
        borderColor: isDark ? 'rgba(212,168,67,0.3)' : 'rgba(140,100,20,0.35)',
        background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,252,242,0.85)',
        transition: 'background 0.35s ease, border-color 0.35s ease',
      }}
    >
      <div
        className="relative w-10 h-5 rounded-full flex-shrink-0"
        style={{
          background: isDark ? 'rgba(12,24,64,0.95)' : 'rgba(230,195,80,0.55)',
          transition: 'background 0.35s ease',
        }}
      >
        <motion.div
          animate={{ x: isDark ? 2 : 22 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          className="absolute top-1 w-3.5 h-3.5 rounded-full"
          style={{
            background: isDark
              ? 'linear-gradient(135deg, #b8a050, #e8d090)'
              : 'linear-gradient(135deg, #e89010, #f8d050)',
          }}
        />
      </div>
      <span
        className="text-[11px] font-medium tracking-wide select-none"
        style={{
          color: isDark ? 'rgba(212,180,100,0.85)' : 'rgba(110,72,8,0.8)',
          transition: 'color 0.35s ease',
        }}
      >
        {isDark ? '暗色' : '亮色'}
      </span>
    </motion.button>
  );
}

// ─── 主題色彩 helper ─────────────────────────────────────
function useColors(theme: Theme) {
  const d = theme === 'dark';
  return {
    bgBase: d ? '#020810' : '#f5efe0',
    navBg: d ? '#020810' : '#f5efe0',
    navBorder: d ? 'rgba(255,255,255,0.08)' : 'rgba(160,120,30,0.18)',
    goldGrad: d
      ? 'linear-gradient(160deg,#c8993a 0%,#f0d070 40%,#c8993a 70%,#f0c755 100%)'
      : 'linear-gradient(160deg,#6a4206 0%,#9a6a10 40%,#6a4206 70%,#885010 100%)',
    goldSolid: d ? '#d4a843' : '#8b6410',
    goldLine: d ? 'rgba(212,168,67,0.4)' : 'rgba(140,100,20,0.4)',
    tagText: d ? 'rgba(212,168,67,0.72)' : 'rgba(120,80,10,0.75)',
    textPrimary: d ? '#e8eef6' : '#1a1d24',
    textSecond: d ? '#b8c6df' : '#3a3f4a',
    textMuted: d ? '#9db0d0' : '#5a6275',
    textFaint: d ? 'rgba(240,246,255,0.58)' : '#7f8799',
    accent: d ? '#3a78d4' : '#3a5a82',
    accentSoft: d ? 'rgba(58,120,212,0.18)' : 'rgba(58,90,130,0.10)',
    cardBg: d ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.88)',
    cardBorder: d ? 'rgba(255,255,255,0.10)' : 'rgba(200,160,60,0.25)',
    cardShadow: d ? '0 4px 32px rgba(0,0,0,0.5)' : '0 4px 24px rgba(140,100,20,0.12)',
    featureBg: d ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.78)',
    featureBord: d ? 'rgba(255,255,255,0.08)' : 'rgba(200,160,60,0.22)',
    glowTint: d ? 'rgba(212,168,67,0.07)' : 'rgba(180,140,40,0.06)',
    glowBlue: d ? 'rgba(40,80,160,0.12)' : 'rgba(58,90,130,0.06)',
    glowPurple: d ? 'rgba(120,50,180,0.08)' : 'rgba(96,80,140,0.04)',
    niBg: d ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.82)',
    niBorder: d ? 'rgba(212,168,67,0.24)' : 'rgba(180,130,40,0.28)',
    niDivider: d ? 'rgba(255,255,255,0.08)' : 'rgba(180,130,40,0.14)',
    niCardBg: d ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.9)',
    niCardBord: d ? 'rgba(255,255,255,0.09)' : 'rgba(200,160,60,0.22)',
    niCardShadow: d ? '0 2px 20px rgba(0,0,0,0.4)' : '0 2px 16px rgba(140,100,20,0.1)',
    starBg: d ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.75)',
    starBorder: d ? 'rgba(212,168,67,0.24)' : 'rgba(160,120,30,0.32)',
    starText: d ? 'rgba(232,204,132,0.88)' : 'rgba(116,76,12,0.88)',
    ctaBg: d
      ? 'linear-gradient(135deg,#b8892a,#f0d070,#b8892a)'
      : 'linear-gradient(135deg,#6a4206,#9a6810,#6a4206)',
    ctaText: d ? '#08080a' : '#f8f3e8',
    footerText: d ? 'rgba(226,232,240,0.52)' : '#6e5c35',
    scrollLine: d ? 'rgba(212,168,67,0.35)' : 'rgba(140,100,20,0.35)',
    scrollText: d ? 'rgba(226,232,240,0.45)' : '#8c7648',
    altSection: d ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.42)',
    quoteBg: d ? 'rgba(212,168,67,0.05)' : 'rgba(255,255,255,0.92)',
  };
}

type Colors = ReturnType<typeof useColors>;

// ─── 八大必備模組（每次預測缺一即不合格） ───────────────────
const MANDATORY_MODULES = [
  { name: '24 節氣', sub: '立春換年・季節旺衰' },
  { name: '農民曆', sub: '宜忌・沖煞・吉時擇日' },
  { name: '八字本命運限', sub: '藏干・十神・喜用神' },
  { name: '紫微三方四正', sub: '命遷財官・對宮必看' },
  { name: '三飛四化', sub: '祿隨忌走・宮干飛化' },
  { name: '五行納音', sub: '四柱・命宮局・運限氣象' },
  { name: '福星貴人生肖', sub: '食神・天乙・三合六合' },
  { name: '九宮飛星', sub: '年月日飛星入方位' },
];

// ─── 因果鏈七段全架構 ──────────────────────────────────────
const CAUSAL_CHAIN = [
  {
    step: '起點',
    stage: '輸入座標',
    accent: '#94a3b8',
    tagline: '當下時間 ＋ 居住／工作方位 ｜ 要問的事件領域',
    items: ['統一曆法口徑：立春換年、節氣換月、閏月月中分界', '先定問題領域與空間方位，再展開八大模組對位'],
  },
  {
    step: '01',
    stage: '【大環境層】先看天時，再看個人',
    accent: '#38bdf8',
    tagline: '大方向由大層級定，細節不推翻大環境',
    items: [
      '24 節氣（太陽曆）：立春換年、節氣換月、季節五行旺衰',
      '農民曆（太陰曆）：農曆月日、宜忌、沖煞、吉時、擇日',
      '干支曆：年、月、日、時四柱與運限干支的共同座標',
      '九宮飛星：年、月、日飛星入方位，放大或壓縮當下機會',
    ],
  },
  {
    step: '02',
    stage: '【因】先天傾向與人生主軸',
    accent: '#d4a843',
    tagline: '結構是傾向，不是宿命標籤',
    items: [
      '八字本命：日主、五行生剋、十神、格局、喜用神、地支藏干',
      '紫微本命：命宮、身宮、三方四正、生年四化、命宮納音定五行局',
      '五行納音：四柱納音、年命、命宮納音、運限納音',
      '福星與貴人：食神、福星貴人、天乙貴人、天魁天鉞、三合六合生肖',
    ],
  },
  {
    step: '03',
    stage: '【緣】時空條件何時啟動（系統在轉動）',
    accent: '#a78bfa',
    tagline: '不同人、不同時間，逐柱碰撞產生個人意義',
    items: [
      '八字：大運 → 流年 → 流月 → 流日 → 流時',
      '紫微：大限 → 小限 → 流年 → 流月 → 流日 → 流時',
      '每層皆三層同看：天干明象 ＋ 地支藏干裡象 ＋ 納音氣象',
      '運限補齊三合局或引動透干時，形成具體觸發時間窗',
    ],
  },
  {
    step: '04',
    stage: '【意識】覺察 → 選擇',
    accent: '#34d399',
    tagline: '因果鏈中唯一可改向的節點',
    items: [
      '命盤顯示傾向與時機，不顯示結局；指不出模組依據的話不說',
      '健康、財務、法律、合約與當下選擇，皆可優先修正結果',
    ],
  },
  {
    step: '05',
    stage: '【行】行為與因果流向（三飛四化）',
    accent: '#f59e0b',
    tagline: '化祿流入先承接，化忌落點先收斂',
    items: [
      '化祿＝資源流入 ｜ 化權＝推動掌控 ｜ 化科＝名聲貴人修復 ｜ 化忌＝壓力執著收斂',
      '命遷財官四宮合看、對宮必看、祿隨忌走、宮干飛化看誰影響誰',
    ],
  },
  {
    step: '06',
    stage: '【果 → 驗證閉環】成為下一階段的新因',
    accent: '#fb7185',
    tagline: '事前預測 → 時間窗 → 信心程度 → 事後對帳 → 調整權重',
    items: [
      '雙欄對帳：分開記錄「條件是否出現」與「當時是否覺察並行動」',
      '權重固定（25 / 25 / 20 / 15 / 8 / 7），僅依驗證對帳結果調整並記錄理由',
    ],
  },
];

// ─── 地支藏干互動資料（與規則表 100% 一致） ──────────────────
const BRANCH_HIDDEN_DATA = [
  { branch: '子', zodiac: '鼠', group: '四正', main: '水', hidden: '癸水', note: '純水，陰水之極，藏而不露' },
  { branch: '丑', zodiac: '牛', group: '四庫', main: '土', hidden: '己土、癸水、辛金', note: '金庫，濕土藏金水' },
  { branch: '寅', zodiac: '虎', group: '四長生', main: '木', hidden: '甲木、丙火、戊土', note: '木火土同宮，陽氣初生' },
  { branch: '卯', zodiac: '兔', group: '四正', main: '木', hidden: '乙木', note: '純木，陰木，木之旺地' },
  { branch: '辰', zodiac: '龍', group: '四庫', main: '土', hidden: '戊土、乙木、癸水', note: '水庫，濕土藏木水' },
  { branch: '巳', zodiac: '蛇', group: '四長生', main: '火', hidden: '丙火、戊土、庚金', note: '火土金同宮，金之長生' },
  { branch: '午', zodiac: '馬', group: '四正', main: '火', hidden: '丁火、己土', note: '陰火帶土，火之旺地' },
  { branch: '未', zodiac: '羊', group: '四庫', main: '土', hidden: '己土、丁火、乙木', note: '木庫，燥土藏火木，未不只是土' },
  { branch: '申', zodiac: '猴', group: '四長生', main: '金', hidden: '庚金、壬水、戊土', note: '金水土同宮，水之長生' },
  { branch: '酉', zodiac: '雞', group: '四正', main: '金', hidden: '辛金', note: '純金，陰金，金之旺地' },
  { branch: '戌', zodiac: '狗', group: '四庫', main: '土', hidden: '戊土、辛金、丁火', note: '火庫，燥土藏金火' },
  { branch: '亥', zodiac: '豬', group: '四長生', main: '水', hidden: '壬水、甲木', note: '亥不只是水，還藏甲木，木之長生' },
];

const SANHE_GROUPS = [
  { name: '申子辰', zodiacs: '猴・鼠・龍', center: '子', element: '水局' },
  { name: '亥卯未', zodiacs: '豬・兔・羊', center: '卯', element: '木局' },
  { name: '寅午戌', zodiacs: '虎・馬・狗', center: '午', element: '火局' },
  { name: '巳酉丑', zodiacs: '蛇・雞・牛', center: '酉', element: '金局' },
];

// ─── 四化互動資料（依因果流向語境，不談宿命恐嚇） ─────────────
const SIHUA_ITEMS = [
  {
    key: '化祿',
    role: '資源流入',
    color: '#10b981',
    bg: 'rgba(16,185,129,0.12)',
    border: 'rgba(16,185,129,0.35)',
    desc: '主緣起、機會與資源流入。落宮提示該領域容易有順水推舟的入口，宜在時機開啟時主動承接。',
  },
  {
    key: '化權',
    role: '推動掌控',
    color: '#3b82f6',
    bg: 'rgba(59,130,246,0.12)',
    border: 'rgba(59,130,246,0.35)',
    desc: '主主導力、責任與執行推動。落宮提示需要拿回主導權並建立邊界，但也要留意過度硬推造成摩擦。',
  },
  {
    key: '化科',
    role: '名聲貴人修復',
    color: '#a855f7',
    bg: 'rgba(168,85,247,0.12)',
    border: 'rgba(168,85,247,0.35)',
    desc: '主信譽、專業能見度、貴人協助與緩衝修復。遇波動時可用溝通、學習與制度化來穩住節奏。',
  },
  {
    key: '化忌',
    role: '壓力執著收斂',
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.12)',
    border: 'rgba(245,158,11,0.35)',
    desc: '主執著、虧欠感、壓力與收斂落點。祿隨忌走——化忌常是資源與功課的真正來源，提醒先收斂與核對。',
  },
];

// ─── 固定六層權重 ──────────────────────────────────────────
const WEIGHT_LAYERS = [
  { label: '本命格局（八字＋紫微＋納音＋福星貴人）', weight: 25, question: '先天傾向與人生主軸', color: '#d4a843' },
  { label: '大運／大限（10 年）', weight: 25, question: '十年主題與階段任務', color: '#38bdf8' },
  { label: '流年（含小限）', weight: 20, question: '當年引動哪個領域', color: '#a78bfa' },
  { label: '三飛四化因果鏈', weight: 15, question: '資源與壓力如何傳遞', color: '#f59e0b' },
  { label: '九宮環境', weight: 8, question: '空間方位如何放大或壓縮', color: '#34d399' },
  { label: '流月／流日／農民曆', weight: 7, question: '日常觸發與擇時', color: '#fb7185' },
];

const CONFLICT_RULES = [
  { id: '01', title: '曆法口徑先行', desc: '立春換年、節氣換月、閏月月中分界，全系統一致。' },
  { id: '02', title: '大環境壓細節', desc: '流日、農民曆宜忌不能推翻大運／大限與流年主題。' },
  { id: '03', title: '同源不重複計分', desc: '同一年干支衍生的流年、流年四化、太歲、九宮年飛星，只算一組證據。' },
  { id: '04', title: '三層分述', desc: '天干明象、藏干裡象、納音氣象方向不同時分層陳述，不硬合吉凶。' },
  { id: '05', title: '主題對齊才算共振', desc: '八字、紫微、九宮指向同一事件領域才加強信心。' },
  { id: '06', title: '納音神煞不單獨下結論', desc: '所有輔助意象必須回到正五行、格局與四化驗證。' },
  { id: '07', title: '現實條件優先修正', desc: '健康、財務、法律、合約與實際行動可以改變結果。' },
];

const DAILY_NINE_SECTIONS = [
  '1. 總判（主題＋信心程度）',
  '2. 大環境（節氣・流日三象・九宮方位）',
  '3. 工作事業（大運流年流日四化＋十神）',
  '4. 財務資源（財帛・化祿・財星納音）',
  '5. 人際關係（夫妻奴僕・化忌・分層貴人・補局）',
  '6. 健康精力（疾厄・五行偏旺偏弱・不作醫療診斷）',
  '7. 納音層（流年／流月／流日與本命納音生剋）',
  '8. 時段與方位（溝通核對時辰・宜靜宜動方位）',
  '9. 驗證欄位（預測事件・時間窗・雙欄對帳）',
];

// ─── 四大演算法模組說明 ───────────────────────────────────
const ALGORITHM_FEATURES = [
  {
    tag: '通則 01 · 三層同看',
    title: '地支藏干\n五行納音與三合局',
    subtitle: '地支不是單一五行；明象、裡象、氣象三層分述',
    points: [
      '四正（子午卯酉）力量集中、四庫（辰戌丑未）轉換收藏、四長生（寅申巳亥）生發交接；本氣定主題、中氣定過程、餘氣定伏筆',
      '六十甲子三十種納音必列四柱、年命與運限；紫微五行局嚴格依「命宮干支納音」決定，不取代正五行與喜用神',
      '四大地支三合局（申子辰水／亥卯未木／寅午戌火／巳酉丑金）分清成局、半三合、拱局與運限補局觸發窗，回到喜用神裁決',
      '明確區分三種概念：地支三合局（五行匯聚）、納音（干支氣象）、紫微三方四正（宮位組合），互不混淆',
    ],
  },
  {
    tag: '通則 02 · 實證流向',
    title: '三飛四化\n福星與分層貴人',
    subtitle: '四宮合看、對宮必看、祿隨忌走、宮干飛化看誰影響誰',
    points: [
      '命宮是「我」，三方四正（命、遷、財、官）是舞台；空宮借對宮，本質仍以本宮宮干飛化為準，星曜回到生活現象不神祕化',
      '四化分層連動：生年先天設定 → 大限十年主軸 → 流年當年引動 → 流月流日觸發；化祿與化忌一體兩面同看',
      '食神（福星）檢核透干、有根、被制；福星貴人採固定查法註明；天乙貴人以日干為主、年干為輔；紫微天魁天鉞看落宮領域',
      '生肖三合主團隊長期助力、六合主一對一合作；每日必列本命、流年、流日貴人生肖並分主次，不把所有生肖都說成貴人',
    ],
  },
  {
    tag: '通則 03 · 權重與裁決',
    title: '固定六層權重\n七條衝突裁決',
    subtitle: '大環境壓細節、同源不重複計分、現實條件優先修正',
    points: [
      '固定六層權重：本命格局 25%｜大運大限 25%｜流年含小限 20%｜三飛四化 15%｜九宮環境 8%｜流月流日農民曆 7%',
      '流年干支與每個人的四柱逐一發生生剋、合沖、刑害、透干與補局，同一天在不同命盤會導出不同重點',
      '固定判讀順序：大環境（節氣、氣象、九宮）→ 十年主軸 → 當年引動 → 月日觸發 → 時段選擇，細節與大方向衝突時降為雜訊',
      '八大模組缺一即不合格；多模組指向同一事件領域才提升信心程度，避免單點放大',
    ],
  },
  {
    tag: '通則 04 · 意識與驗證',
    title: '覺察改向\n驗證閉環與每日九段',
    subtitle: '以溫和清晰口吻轉譯結構，讓每次預測都能回頭對帳',
    points: [
      '規則先獨立寫清楚，判讀才有意識：每句解讀皆對齊依據模組與層級，並以溫和、務實、不恐嚇的導師口吻陪你落地調整',
      '內建「睡前對隔日」九段輸出框架：從總判、大環境、事業、財務、人際、健康作息、納音層、時段方位到驗證欄位一次完整呈現',
      '事後雙欄對帳：分開記錄「條件是否出現」與「當時是否覺察並行動」，檢驗是盤面判斷問題還是行動節點問題',
      '權重只依對帳累積結果調整並記錄理由，把傳統術數變成可追蹤、可迭代的個人決策輔助系統',
    ],
  },
];

// ─── 視覺面板 1：地支藏干 + 三層對照 + 三合局 ─────────────────
function HiddenStemsNaYinVisual({ c }: { c: Colors }) {
  const [selectedBranch, setSelectedBranch] = useState('未');
  const active = BRANCH_HIDDEN_DATA.find(b => b.branch === selectedBranch) ?? BRANCH_HIDDEN_DATA[0];

  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-3.5"
      style={{ background: c.cardBg, border: `1px solid ${c.cardBorder}`, boxShadow: c.cardShadow }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium tracking-widest" style={{ color: c.goldSolid }}>
          十二地支藏干速查（點擊切換）
        </span>
        <span
          className="text-[10px] px-2 py-0.5 rounded-full"
          style={{ background: c.accentSoft, color: c.goldSolid, border: `1px solid ${c.goldLine}` }}
        >
          {active.group}
        </span>
      </div>

      {/* 12 地支點選格 */}
      <div className="grid grid-cols-6 gap-1.5">
        {BRANCH_HIDDEN_DATA.map(item => {
          const isSelected = item.branch === selectedBranch;
          return (
            <button
              key={item.branch}
              type="button"
              onClick={() => setSelectedBranch(item.branch)}
              className="rounded-lg py-1.5 text-center transition-all cursor-pointer"
              style={{
                background: isSelected ? 'rgba(212,168,67,0.18)' : c.starBg,
                border: `1px solid ${isSelected ? c.goldSolid : c.featureBord}`,
              }}
            >
              <div className="text-xs font-semibold" style={{ color: isSelected ? c.goldSolid : c.textPrimary }}>
                {item.branch}
              </div>
              <div className="text-[9px]" style={{ color: c.textMuted }}>
                {item.zodiac}・{item.main}
              </div>
            </button>
          );
        })}
      </div>

      {/* 選中地支詳情 */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active.branch}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
          className="rounded-xl p-3"
          style={{ background: c.quoteBg, border: `1px solid ${c.niBorder}` }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold" style={{ color: c.goldSolid }}>
              {active.branch}（{active.zodiac}）· 本氣屬{active.main}
            </span>
            <span className="text-[10px]" style={{ color: c.textMuted }}>
              藏干：{active.hidden}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed" style={{ color: c.textSecond }}>
            {active.note}。流年／流日進來時，本氣定主題、中氣定過程、餘氣定伏筆；透干則裡象變明象。
          </p>
        </motion.div>
      </AnimatePresence>

      {/* 三層分述示例：丙午 */}
      <div className="rounded-xl p-3" style={{ background: c.featureBg, border: `1px solid ${c.featureBord}` }}>
        <div className="text-[10px] tracking-widest mb-2" style={{ color: c.tagText }}>
          三層分述範例｜干支「丙午」
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-lg p-2" style={{ background: c.starBg, border: `1px solid ${c.featureBord}` }}>
            <div className="text-[9px]" style={{ color: c.textMuted }}>天干明象</div>
            <div className="text-xs font-semibold mt-0.5" style={{ color: '#f59e0b' }}>丙火</div>
          </div>
          <div className="rounded-lg p-2" style={{ background: c.starBg, border: `1px solid ${c.featureBord}` }}>
            <div className="text-[9px]" style={{ color: c.textMuted }}>地支藏干裡象</div>
            <div className="text-xs font-semibold mt-0.5" style={{ color: '#fb7185' }}>丁火・己土</div>
          </div>
          <div className="rounded-lg p-2" style={{ background: c.starBg, border: `1px solid ${c.featureBord}` }}>
            <div className="text-[9px]" style={{ color: c.textMuted }}>五行納音氣象</div>
            <div className="text-xs font-semibold mt-0.5" style={{ color: '#38bdf8' }}>天河水</div>
          </div>
        </div>
      </div>

      {/* 四大地支三合局 */}
      <div className="grid grid-cols-2 gap-1.5">
        {SANHE_GROUPS.map(g => (
          <div
            key={g.name}
            className="rounded-lg px-2.5 py-1.5 flex items-center justify-between"
            style={{ background: c.starBg, border: `1px solid ${c.featureBord}` }}
          >
            <div>
              <span className="text-[11px] font-semibold" style={{ color: c.textPrimary }}>{g.name}</span>
              <span className="text-[10px] ml-1.5" style={{ color: c.textMuted }}>{g.zodiacs}</span>
            </div>
            <span className="text-[10px] font-medium" style={{ color: c.goldSolid }}>
              中神{g.center}・{g.element}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 視覺面板 2：三飛四化 + 祿隨忌走 + 分層貴人生肖 ──────────
function SiHuaNobleVisual({ c }: { c: Colors }) {
  const [selectedSiHua, setSelectedSiHua] = useState('化祿');
  const active = SIHUA_ITEMS.find(s => s.key === selectedSiHua) ?? SIHUA_ITEMS[0];

  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-3.5"
      style={{ background: c.cardBg, border: `1px solid ${c.cardBorder}`, boxShadow: c.cardShadow }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-widest" style={{ color: c.goldSolid }}>
          三飛四化因果流向（點擊檢視）
        </span>
        <span className="text-[10px]" style={{ color: c.textMuted }}>
          命遷財官・四宮合看
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {SIHUA_ITEMS.map(item => {
          const isSelected = item.key === selectedSiHua;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSelectedSiHua(item.key)}
              className="rounded-xl p-2.5 text-center transition-all cursor-pointer"
              style={{
                background: isSelected ? item.bg : c.starBg,
                border: `1px solid ${isSelected ? item.border : c.featureBord}`,
              }}
            >
              <div className="text-xs font-bold" style={{ color: item.color }}>{item.key}</div>
              <div className="text-[9px] mt-0.5 leading-tight" style={{ color: c.textMuted }}>
                {item.role}
              </div>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={active.key}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
          className="rounded-xl p-3"
          style={{ background: active.bg, border: `1px solid ${active.border}` }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold" style={{ color: active.color }}>
              {active.key} ＝ {active.role}
            </span>
            <span className="text-[10px]" style={{ color: c.textMuted }}>祿隨忌走・宮干飛化</span>
          </div>
          <p className="text-[11px] leading-relaxed" style={{ color: c.textSecond }}>
            {active.desc}
          </p>
        </motion.div>
      </AnimatePresence>

      {/* 四宮合看圖示 */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { palace: '命宮（本質）', rel: '對宮必看：遷移宮照回外在際遇' },
          { palace: '財帛（資源進出）', rel: '官祿（事業位置）三方連動' },
        ].map(p => (
          <div
            key={p.palace}
            className="rounded-lg p-2.5"
            style={{ background: c.featureBg, border: `1px solid ${c.featureBord}` }}
          >
            <div className="text-[11px] font-semibold" style={{ color: c.textPrimary }}>{p.palace}</div>
            <div className="text-[10px] mt-0.5 leading-snug" style={{ color: c.textMuted }}>{p.rel}</div>
          </div>
        ))}
      </div>

      {/* 福星與分層貴人生肖 */}
      <div className="rounded-xl p-3" style={{ background: c.quoteBg, border: `1px solid ${c.niBorder}` }}>
        <div className="text-[10px] tracking-widest mb-2" style={{ color: c.tagText }}>
          福星與貴人生肖分層（主次分明，不泛稱皆為貴人）
        </div>
        <div className="grid grid-cols-2 gap-2 text-[10px]">
          <div style={{ color: c.textSecond }}>
            <span className="font-semibold" style={{ color: c.goldSolid }}>天乙貴人：</span>日干為主、年干為輔
          </div>
          <div style={{ color: c.textSecond }}>
            <span className="font-semibold" style={{ color: c.goldSolid }}>食神福星：</span>看透干、有根、被制
          </div>
          <div style={{ color: c.textSecond }}>
            <span className="font-semibold" style={{ color: '#38bdf8' }}>生肖三合：</span>團隊與長期助力
          </div>
          <div style={{ color: c.textSecond }}>
            <span className="font-semibold" style={{ color: '#34d399' }}>生肖六合：</span>一對一合作對象
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── 視覺面板 3：固定六層權重 + 七條衝突裁決 ─────────────────
function WeightsAndRulesVisual({ c }: { c: Colors }) {
  const [selectedRule, setSelectedRule] = useState(CONFLICT_RULES[0].id);
  const activeRule = CONFLICT_RULES.find(r => r.id === selectedRule) ?? CONFLICT_RULES[0];

  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-4"
      style={{ background: c.cardBg, border: `1px solid ${c.cardBorder}`, boxShadow: c.cardShadow }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-widest" style={{ color: c.goldSolid }}>
          固定時間層級權重（總計 100%）
        </span>
        <span className="text-[10px]" style={{ color: c.textMuted }}>
          僅依對帳結果調整
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        {WEIGHT_LAYERS.map((layer, idx) => (
          <div key={layer.label}>
            <div className="flex items-center justify-between text-[11px] mb-1 gap-2">
              <span className="truncate font-medium" style={{ color: c.textPrimary }}>
                {layer.label}
              </span>
              <span className="font-bold flex-shrink-0" style={{ color: layer.color }}>
                {layer.weight}%
              </span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: c.niDivider }}>
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${layer.weight * 3.4}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.65, delay: idx * 0.06 }}
                className="h-full rounded-full"
                style={{ background: layer.color, maxWidth: '100%' }}
              />
            </div>
            <div className="text-[9.5px] mt-0.5" style={{ color: c.textMuted }}>
              回答：{layer.question}
            </div>
          </div>
        ))}
      </div>

      {/* 七條衝突裁決互動選擇 */}
      <div className="pt-2" style={{ borderTop: `1px solid ${c.niDivider}` }}>
        <div className="text-[10px] tracking-widest mb-2" style={{ color: c.tagText }}>
          七條衝突裁決規則（點擊切換）
        </div>
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          {CONFLICT_RULES.map(rule => {
            const active = rule.id === selectedRule;
            return (
              <button
                key={rule.id}
                type="button"
                onClick={() => setSelectedRule(rule.id)}
                className="text-[10px] px-2.5 py-1 rounded-full transition-all cursor-pointer"
                style={{
                  background: active ? 'rgba(212,168,67,0.18)' : c.starBg,
                  border: `1px solid ${active ? c.goldSolid : c.featureBord}`,
                  color: active ? c.goldSolid : c.textMuted,
                }}
              >
                {rule.id}. {rule.title}
              </button>
            );
          })}
        </div>
        <div
          className="rounded-lg px-3 py-2 text-[11px] leading-relaxed"
          style={{ background: c.quoteBg, border: `1px solid ${c.niBorder}`, color: c.textSecond }}
        >
          <span className="font-semibold mr-1.5" style={{ color: c.goldSolid }}>
            規則 {activeRule.id}｜{activeRule.title}：
          </span>
          {activeRule.desc}
        </div>
      </div>
    </div>
  );
}

// ─── 視覺面板 4：溫和覺察解讀 + 驗證閉環 + 睡前九段 ──────────
function AwarenessLoopVisual({ c }: { c: Colors }) {
  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-3.5"
      style={{ background: c.cardBg, border: `1px solid ${c.cardBorder}`, boxShadow: c.cardShadow }}
    >
      {/* 溫和療癒解讀預覽 */}
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-widest" style={{ color: c.goldSolid }}>
          意識覺察解讀與驗證閉環
        </span>
        <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
          八大模組已校驗
        </span>
      </div>

      <div className="rounded-xl p-3.5" style={{ background: c.quoteBg, border: `1px solid ${c.niBorder}` }}>
        <div className="text-[10px] mb-1.5 font-medium" style={{ color: c.goldSolid }}>
          ✦ AI 結構轉譯（溫和務實口吻・條條有據）
        </div>
        <p className="text-[11px] leading-relaxed" style={{ color: c.textSecond }}>
          明天大環境屬節氣交接期，流日天干明象偏推動、地支藏干帶出合作微調，納音氣象偏收斂；流日化忌落在溝通宮位，但對宮與財帛同時有化祿照入。
          這不是阻礙，而是提醒你先把關鍵數字與交付邊界確認好——先收斂誤會，資源自然接得住。
        </p>
      </div>

      {/* 雙欄對帳卡 */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl p-2.5" style={{ background: c.featureBg, border: `1px solid ${c.featureBord}` }}>
          <div className="text-[10px] font-semibold mb-1" style={{ color: '#38bdf8' }}>
            對帳欄 ①｜條件是否出現
          </div>
          <div className="text-[10px] leading-snug" style={{ color: c.textMuted }}>
            記錄預測事件、時間窗與信心程度是否如期浮現
          </div>
        </div>
        <div className="rounded-xl p-2.5" style={{ background: c.featureBg, border: `1px solid ${c.featureBord}` }}>
          <div className="text-[10px] font-semibold mb-1" style={{ color: '#34d399' }}>
            對帳欄 ②｜是否覺察並行動
          </div>
          <div className="text-[10px] leading-snug" style={{ color: c.textMuted }}>
            記錄當下有沒有在意識節點調整選擇，作為下輪調權依據
          </div>
        </div>
      </div>

      {/* 睡前九段輸出清單 */}
      <div className="rounded-xl p-3" style={{ background: c.featureBg, border: `1px solid ${c.featureBord}` }}>
        <div className="text-[10px] tracking-widest mb-2" style={{ color: c.tagText }}>
          睡前對隔日・九段標準輸出
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1">
          {DAILY_NINE_SECTIONS.map(item => (
            <div key={item} className="text-[10px] truncate" style={{ color: c.textSecond }}>
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FeatureVisual({ index, c }: { index: number; c: Colors }) {
  if (index === 0) return <HiddenStemsNaYinVisual c={c} />;
  if (index === 1) return <SiHuaNobleVisual c={c} />;
  if (index === 2) return <WeightsAndRulesVisual c={c} />;
  if (index === 3) return <AwarenessLoopVisual c={c} />;
  return null;
}

// ─── 主頁 ─────────────────────────────────────────────────
export default function HomePage() {
  const router = useRouter();
  const { theme } = useTheme();
  const c = useColors(theme);

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroY = useTransform(scrollYProgress, [0, 1], ['0%', '24%']);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0]);

  useLayoutEffect(() => {
    document.documentElement.style.background = c.bgBase;
    document.body.style.background = c.bgBase;
    return () => {
      document.documentElement.style.background = '';
      document.body.style.background = '';
    };
  }, [c.bgBase]);

  return (
    <div style={{ background: c.bgBase, transition: 'background 0.35s ease' }} className="overflow-x-hidden">
      <StarField />

      {/* 全局光暈 */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full"
          style={{ background: `radial-gradient(ellipse, ${c.glowTint} 0%, transparent 70%)` }}
        />
        <div
          className="absolute top-1/3 left-1/4 w-96 h-96 rounded-full"
          style={{ background: `radial-gradient(ellipse, ${c.glowBlue} 0%, transparent 70%)` }}
        />
        <div
          className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full"
          style={{ background: `radial-gradient(ellipse, ${c.glowPurple} 0%, transparent 70%)` }}
        />
      </div>

      {/* ── 頂部導覽列（手機版右側按鈕列支援流暢左右滑動） ── */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-3 sm:px-8 py-3 sm:py-4 gap-2"
        style={{ background: c.navBg }}
      >
        <div
          className="text-[11px] sm:text-xs tracking-[0.22em] sm:tracking-[0.35em] font-medium transition-colors duration-300 flex-shrink-0 whitespace-nowrap"
          style={{ color: c.goldSolid }}
        >
          因果命理系統
        </div>
        <div
          className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 justify-start sm:justify-end overflow-x-auto no-scrollbar py-0.5"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}
        >
          <div className="flex-shrink-0">
            <ThemeToggle />
          </div>
          <ProfileLibraryDropdown
            compact
            onSelectProfile={profile => {
              setActiveProfileName(profile.name);
              router.push(`/chart?profile=${encodeURIComponent(profile.name)}`);
            }}
          />
          <div className="flex-shrink-0">
            <ApiKeyModal />
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push('/heming')}
            className="flex-shrink-0 whitespace-nowrap text-[11px] sm:text-xs px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full transition-all duration-300 cursor-pointer"
            style={{ border: `1px solid ${c.navBorder}`, color: c.textMuted }}
          >
            合盤
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push('/chart')}
            className="flex-shrink-0 whitespace-nowrap text-[11px] sm:text-xs px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full transition-all duration-300 cursor-pointer"
            style={{ border: `1px solid ${c.goldLine}`, color: c.goldSolid }}
          >
            立即起盤
          </motion.button>
        </div>
      </nav>

      {/* ══ HERO ══════════════════════════════════════════ */}
      <section
        ref={heroRef}
        className="relative min-h-[86svh] lg:min-h-[94dvh] flex flex-col items-center justify-center px-6 z-10 pb-24 pt-16"
      >
        <motion.div
          style={{ y: heroY, opacity: heroOpacity, maxWidth: '980px' }}
          className="text-center w-full mx-auto mt-8"
        >
          {/* 標籤行 */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="flex items-center justify-center gap-3 mb-7"
          >
            <div className="h-px w-10 sm:w-12" style={{ background: `linear-gradient(to right, transparent, ${c.goldLine})` }} />
            <span className="text-[11px] tracking-[0.35em] transition-colors duration-300" style={{ color: c.tagText }}>
              先看天時，再看個人 · 八大模組全鏈演算
            </span>
            <div className="h-px w-10 sm:w-12" style={{ background: `linear-gradient(to left, transparent, ${c.goldLine})` }} />
          </motion.div>

          {/* 主標題 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
            style={{ position: 'relative', display: 'inline-block' }}
          >
            <h1
              className={`grad-text ${theme === 'dark' ? 'grad-text-dark' : 'grad-text-light'} font-bold leading-none mb-5`}
              style={{
                fontSize: 'clamp(48px, 9.2vw, 114px)',
                letterSpacing: '0.07em',
              }}
            >
              因果命理
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="text-base md:text-lg tracking-[0.14em] mb-3"
            style={{ color: c.textSecond, fontWeight: 500 }}
          >
            大環境層 → 因 → 緣 → 意識 → 行 → 果 → 驗證閉環
          </motion.p>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.55 }}
            className="text-xs md:text-sm tracking-[0.16em] mb-5"
            style={{ color: c.goldSolid }}
          >
            只講今生因果，不講前世宿命或註定
          </motion.p>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.65 }}
            className="text-sm max-w-2xl mx-auto leading-relaxed mb-9"
            style={{ color: c.textMuted }}
          >
            統一立春換年、節氣換月、閏月月中分界，將 24 節氣、農民曆、八字藏干十神、紫微三方四正、三飛四化、五行納音、福星貴人生肖與九宮飛星整合在同一套可對帳的演算框架裡。命盤顯示傾向與時機，
            <strong style={{ color: c.textPrimary, fontWeight: 600 }}>【意識】覺察與選擇是唯一可改向的節點</strong>。
          </motion.p>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="flex flex-col items-center gap-3"
          >
            <div className="flex flex-wrap items-center justify-center gap-3">
              <motion.button
                whileHover={{ y: -2, filter: 'brightness(1.06)' }}
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push('/chart')}
                className="px-10 py-3.5 font-semibold text-sm sm:text-base tracking-widest rounded-full cursor-pointer"
                style={{ background: c.ctaBg, color: c.ctaText }}
              >
                立即起盤演算
              </motion.button>
              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push('/heming')}
                className="px-7 py-3.5 font-medium text-sm sm:text-base tracking-widest rounded-full cursor-pointer"
                style={{
                  border: `1px solid ${c.goldLine}`,
                  color: c.goldSolid,
                  background: c.starBg,
                }}
              >
                雙人／多維合盤
              </motion.button>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs" style={{ color: c.textMuted }}>
                啟用 AI 溫和解讀與每日九段預測：
              </span>
              <ApiKeyModal />
            </div>
          </motion.div>

          {/* 八大必備模組（每次演算缺一即不合格） */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0, duration: 0.8 }}
            className="mt-11 max-w-3xl mx-auto"
          >
            <div className="text-[10px] tracking-[0.35em] uppercase mb-3" style={{ color: c.tagText }}>
              每次預測必含八大模組 · 缺一即補齊重發
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {MANDATORY_MODULES.map((m, i) => (
                <motion.div
                  key={m.name}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1.0 + i * 0.04, duration: 0.35 }}
                  className="px-3 py-2 rounded-xl text-left"
                  style={{ background: c.starBg, border: `1px solid ${c.starBorder}` }}
                >
                  <div className="text-xs font-semibold tracking-wide" style={{ color: c.starText }}>
                    {m.name}
                  </div>
                  <div className="text-[10px] mt-0.5 leading-snug" style={{ color: c.textMuted }}>
                    {m.sub}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </motion.div>

        {/* 滾動提示 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.8, duration: 1 }}
          className="absolute bottom-6 left-0 right-0 flex flex-col items-center gap-2 pointer-events-none"
        >
          <span className="text-[9px] tracking-[0.4em] uppercase" style={{ color: c.scrollText }}>
            往下看因果架構
          </span>
          <motion.div
            animate={{ y: [0, 6, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
            className="w-px h-8"
            style={{ background: `linear-gradient(to bottom, ${c.scrollLine}, transparent)` }}
          />
        </motion.div>
      </section>

      {/* ══ 哲學核心：意識層與今生因果 ═════════════════════ */}
      <section className="relative z-10 overflow-hidden min-h-[76svh] flex items-center" style={{ padding: '80px 24px' }}>
        <WeakBoundary line={c.navBorder} />
        <div
          className="absolute inset-0"
          style={{
            background:
              theme === 'dark'
                ? 'linear-gradient(to bottom, #020810 0%, #020810 6%, #030a18 22%, #0d0820 42%, #0a0618 68%, #030a18 86%, #020810 100%)'
                : 'linear-gradient(to bottom, #f5efe0 0%, #f5efe0 6%, #c08055 18%, #6a2810 34%, #1e0a02 52%, #1e0a02 70%, #6a2810 85%, #f5efe0 100%)',
          }}
        />
        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <FadeIn>
            <p className="text-[11px] tracking-[0.55em] uppercase mb-7" style={{ color: 'rgba(232,196,112,0.8)' }}>
              意識層 · 核心思維
            </p>
            <blockquote
              className="font-bold leading-[1.35] mb-6"
              style={{
                fontSize: 'clamp(28px, 4.8vw, 54px)',
                color: '#f8f3e8',
                textShadow: '0 6px 32px rgba(0,0,0,0.45)',
              }}
            >
              命盤顯示傾向與時機
              <br />
              不顯示結局
            </blockquote>
            <p
              className="text-sm sm:text-base max-w-2xl mx-auto leading-relaxed mb-10"
              style={{ color: 'rgba(241,234,220,0.82)' }}
            >
              架構是規則，命盤是個案。規則先獨立寫清楚，判讀才有意識——知道每句話的依據模組與時間層級，指不出依據的話不說。
              預測的真正用途是提高覺察：化忌落點先收斂，化祿流入先承接。
            </p>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
            {[
              {
                label: '天時優先',
                title: '大環境壓細節',
                desc: '先看節氣、流年氣象與九宮方位，再進十年大運大限與流年流月；細節只定何時何地何種形式，不推翻大方向。',
              },
              {
                label: '意識改向',
                title: '只講今生因果',
                desc: '不談前世今生、宿命或註定。健康、財務、法律、合約與當下的實際選擇，永遠可以優先修正走向。',
              },
              {
                label: '實證校準',
                title: '事前預測・事後對帳',
                desc: '每次預測標明時間窗與信心程度，事後分開對帳「條件是否出現」與「當時是否覺察並行動」。',
              },
            ].map((item, i) => (
              <FadeIn key={item.title} delay={i * 0.1}>
                <div
                  className="rounded-2xl p-5 h-full"
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(232,196,112,0.25)',
                    backdropFilter: 'blur(6px)',
                  }}
                >
                  <div className="text-[10px] tracking-[0.3em] uppercase mb-1.5" style={{ color: '#f0d070' }}>
                    {item.label}
                  </div>
                  <div className="text-base font-semibold mb-2" style={{ color: '#fffaf0' }}>
                    {item.title}
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'rgba(241,234,220,0.78)' }}>
                    {item.desc}
                  </p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ══ 因果演算全鏈路（取代舊版 5月/6月/7月路線圖） ══════ */}
      <section className="relative z-10 py-24 px-6">
        <WeakBoundary line={c.navBorder} />
        <div className="max-w-5xl mx-auto">
          <FadeIn className="text-center mb-14">
            <p className="text-[11px] tracking-[0.45em] uppercase mb-3" style={{ color: c.tagText }}>
              系統總架構 · 整個系統在轉動
            </p>
            <h2
              className={`grad-text ${theme === 'dark' ? 'grad-text-dark' : 'grad-text-light'} font-bold leading-tight mb-4`}
              style={{ fontSize: 'clamp(28px, 4.5vw, 48px)' }}
            >
              從天時到驗證閉環的完整因果鏈
            </h2>
            <p className="text-sm max-w-2xl mx-auto leading-relaxed" style={{ color: c.textMuted }}>
              同一套干支座標，對不同命盤、不同年／月／日／時皆層層疊加轉動；判讀順序固定，不跳層、不重複計分。
            </p>
          </FadeIn>

          <div className="relative flex flex-col gap-4">
            {CAUSAL_CHAIN.map((node, i) => (
              <FadeIn key={node.step} delay={i * 0.05}>
                <div
                  className="rounded-2xl p-5 sm:p-6 transition-all"
                  style={{
                    background: c.cardBg,
                    border: `1px solid ${c.cardBorder}`,
                    boxShadow: c.cardShadow,
                  }}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="flex items-center gap-3 sm:w-64 flex-shrink-0">
                      <span
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0"
                        style={{
                          background: `${node.accent}1f`,
                          border: `1px solid ${node.accent}66`,
                          color: node.accent,
                        }}
                      >
                        {node.step}
                      </span>
                      <div>
                        <h3 className="text-sm sm:text-base font-bold leading-snug" style={{ color: c.textPrimary }}>
                          {node.stage}
                        </h3>
                        <p className="text-[11px] mt-0.5" style={{ color: node.accent }}>
                          {node.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {node.items.map(item => (
                        <div
                          key={item}
                          className="rounded-xl px-3.5 py-2.5 text-xs leading-relaxed flex items-start gap-2"
                          style={{ background: c.featureBg, border: `1px solid ${c.featureBord}`, color: c.textSecond }}
                        >
                          <span className="mt-1 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: node.accent }} />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ══ 四大演算法核心深解 ═══════════════════════════════ */}
      <section className="relative z-10 py-16 px-6" style={{ background: c.altSection }}>
        <WeakBoundary line={c.navBorder} />
        <div className="max-w-6xl mx-auto flex flex-col gap-24">
          {ALGORITHM_FEATURES.map((feat, idx) => {
            const reversed = idx % 2 === 1;
            return (
              <div
                key={feat.tag}
                className={`grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center`}
              >
                <FadeIn className={`lg:col-span-6 ${reversed ? 'lg:order-2' : 'lg:order-1'}`}>
                  <div className="text-[11px] tracking-[0.35em] uppercase mb-3" style={{ color: c.tagText }}>
                    {feat.tag}
                  </div>
                  <h2
                    className={`grad-text ${theme === 'dark' ? 'grad-text-dark' : 'grad-text-light'} font-bold leading-tight whitespace-pre-line mb-3`}
                    style={{ fontSize: 'clamp(28px, 3.6vw, 42px)' }}
                  >
                    {feat.title}
                  </h2>
                  <p className="text-sm font-medium mb-5" style={{ color: c.goldSolid }}>
                    {feat.subtitle}
                  </p>
                  <ul className="space-y-3">
                    {feat.points.map(pt => (
                      <li key={pt} className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed" style={{ color: c.textSecond }}>
                        <span
                          className="mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0"
                          style={{ background: c.goldSolid }}
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </FadeIn>

                <FadeIn delay={0.1} className={`lg:col-span-6 ${reversed ? 'lg:order-1' : 'lg:order-2'}`}>
                  <FeatureVisual index={idx} c={c} />
                </FadeIn>
              </div>
            );
          })}
        </div>
      </section>

      {/* ══ 系統工程紀律（三大硬規則） ═══════════════════════ */}
      <section className="relative z-10 py-24 px-6">
        <WeakBoundary line={c.navBorder} />
        <div className="max-w-5xl mx-auto">
          <FadeIn className="text-center mb-12">
            <p className="text-[11px] tracking-[0.45em] uppercase mb-3" style={{ color: c.tagText }}>
              系統硬規則 · 可驗證不神祕化
            </p>
            <h2
              className={`grad-text ${theme === 'dark' ? 'grad-text-dark' : 'grad-text-light'} font-bold leading-tight`}
              style={{ fontSize: 'clamp(26px, 4vw, 44px)' }}
            >
              先定規則，再看個案
            </h2>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                num: '01',
                title: '統一曆法座標',
                body: '八字、紫微、農民曆與九宮飛星全面統一「立春換年、節氣換月、閏月月中分界」，不讓不同工具的跨年跨月誤差污染結論。',
              },
              {
                num: '02',
                title: '八大模組守門員',
                body: '24 節氣、農民曆、八字、紫微三方四正、飛星四化、五行納音、福星與貴人生肖、九宮飛星——缺一即不合格，強制補齊。',
              },
              {
                num: '03',
                title: 'MIT 開源與對帳進化',
                body: '權重與裁決規則完全透明，不販賣焦慮或宿命；以雙欄對帳長期校準，把每一次事件結果轉化為下一階段的新因與學習。',
              },
            ].map((card, i) => (
              <FadeIn key={card.num} delay={i * 0.08}>
                <div
                  className="rounded-2xl p-6 h-full"
                  style={{
                    background: c.niCardBg,
                    border: `1px solid ${c.niCardBord}`,
                    boxShadow: c.niCardShadow,
                  }}
                >
                  <div className="text-xs font-mono tracking-widest mb-3" style={{ color: c.goldSolid }}>
                    RULE {card.num}
                  </div>
                  <h3 className="text-lg font-bold mb-2.5" style={{ color: c.textPrimary }}>
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed" style={{ color: c.textSecond }}>
                    {card.body}
                  </p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ══ 多維人盤合盤入口 ═════════════════════════════════ */}
      <section className="relative z-10 py-24 px-6" style={{ background: c.altSection }}>
        <WeakBoundary line={c.navBorder} />
        <div className="max-w-5xl mx-auto">
          <FadeIn>
            <div
              className="rounded-3xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              style={{
                background: c.cardBg,
                border: `1px solid ${c.niBorder}`,
                boxShadow: c.cardShadow,
              }}
            >
              <div className="lg:col-span-7">
                <div className="text-[11px] tracking-[0.4em] uppercase mb-3" style={{ color: c.tagText }}>
                  關係因果 · 雙人／多維合盤
                </div>
                <h2
                  className={`grad-text ${theme === 'dark' ? 'grad-text-dark' : 'grad-text-light'} font-bold leading-tight mb-4`}
                  style={{ fontSize: 'clamp(26px, 3.6vw, 40px)' }}
                >
                  人盤太歲入卦 × 雙向三飛四化
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed mb-5" style={{ color: c.textSecond }}>
                  不只看感情，而是依真實關係立太極轉宮：檢視雙方宮干互飛四化（誰把資源送給誰、誰的壓力落在誰身上）、生肖三合團隊助力與六合一對一契合度，找到具體可行的相處與合作調整點。
                </p>
                <div className="flex flex-wrap gap-2 mb-6">
                  {['夫妻／伴侶', '父母／長輩', '兄弟姊妹', '合夥人／同事', '朋友'].map(rel => (
                    <span
                      key={rel}
                      className="text-[11px] px-3 py-1 rounded-full"
                      style={{ background: c.starBg, border: `1px solid ${c.starBorder}`, color: c.starText }}
                    >
                      {rel}
                    </span>
                  ))}
                </div>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => router.push('/heming')}
                  className="px-8 py-3 font-semibold text-sm tracking-widest rounded-full cursor-pointer"
                  style={{ background: c.ctaBg, color: c.ctaText }}
                >
                  進入多維合盤 →
                </motion.button>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-2.5">
                {[
                  { title: '關係立太極轉宮', desc: '依關係角色定位對應宮位，不套用千篇一律模板' },
                  { title: '雙向宮干飛化', desc: '拆解資源（化祿）、主導（化權）、修復（化科）、磨合（化忌）的雙向流向' },
                  { title: '合盤貴人與補局', desc: '核對雙方地支是否互補三合局或六合，區分長期團隊與一對一合作' },
                ].map(item => (
                  <div
                    key={item.title}
                    className="rounded-xl p-3.5"
                    style={{ background: c.featureBg, border: `1px solid ${c.featureBord}` }}
                  >
                    <div className="text-xs font-semibold mb-1" style={{ color: c.goldSolid }}>
                      ✦ {item.title}
                    </div>
                    <div className="text-[11px] leading-relaxed" style={{ color: c.textMuted }}>
                      {item.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ══ 最終 CTA ═════════════════════════════════════════ */}
      <section className="relative z-10 py-32 px-6 text-center">
        <WeakBoundary line={c.navBorder} />
        <FadeIn>
          <p className="text-[10px] tracking-[0.55em] uppercase mb-5" style={{ color: c.tagText }}>
            先覺察，再選擇
          </p>
          <h2
            className={`grad-text ${theme === 'dark' ? 'grad-text-dark' : 'grad-text-light'} font-bold mb-6 tracking-tight leading-tight`}
            style={{ fontSize: 'clamp(30px, 5vw, 56px)' }}
          >
            展開你的八大模組因果命盤
          </h2>
          <p className="text-sm mb-9 max-w-lg mx-auto leading-relaxed" style={{ color: c.textSecond }}>
            輸入出生時間與所在方位，即刻生成完整八字藏干、紫微三方四正、三飛四化、五行納音、分層貴人生肖與九宮飛星分析。
          </p>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push('/chart')}
            className="px-14 py-4 font-semibold text-base tracking-widest rounded-full cursor-pointer"
            style={{ background: c.ctaBg, color: c.ctaText }}
          >
            立即免費起盤
          </motion.button>
          <div className="mt-5 flex flex-wrap gap-3 justify-center">
            <motion.a
              href="/knowledge"
              whileHover={{ scale: 1.02 }}
              className="text-xs tracking-[0.2em] inline-flex items-center gap-2 px-4 py-2 rounded-full"
              style={{
                color: c.goldSolid,
                border: `1px solid ${c.goldLine}`,
                background: 'transparent',
                textDecoration: 'none',
              }}
            >
              ✦ 命理知識庫 →
            </motion.a>
            <motion.a
              href="/library"
              whileHover={{ scale: 1.02 }}
              className="text-xs tracking-[0.2em] inline-flex items-center gap-2 px-4 py-2 rounded-full"
              style={{
                color: c.goldSolid,
                border: `1px solid ${c.goldLine}`,
                background: 'transparent',
                textDecoration: 'none',
              }}
            >
              古籍原典庫 →
            </motion.a>
          </div>
        </FadeIn>
      </section>

      {/* ══ Footer ═══════════════════════════════════════════ */}
      <footer className="relative z-10 py-10 px-6" style={{ borderTop: `1px solid ${c.niCardBord}` }}>
        <div className="max-w-4xl mx-auto mb-8">
          <div
            className="text-[10px] tracking-[0.3em] text-center mb-4 uppercase"
            style={{ color: c.textMuted }}
          >
            系統功能入口
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {[
              { name: '因果排盤', desc: '八大模組全鏈推演', href: '/chart' },
              { name: '多維合盤', desc: '五類關係雙向飛化', href: '/heming' },
              { name: '命理知識庫', desc: '星曜格局與規則參考', href: '/knowledge' },
              { name: '古籍原典庫', desc: '傳統文獻對照檢索', href: '/library' },
            ].map(item => (
              <a
                key={item.name}
                href={item.href}
                className="rounded-xl px-3 py-3 text-center transition-all"
                style={{
                  background: c.starBg,
                  border: `1px solid ${c.goldLine}`,
                  textDecoration: 'none',
                }}
              >
                <div className="text-sm font-semibold mb-0.5 tracking-[0.1em]" style={{ color: c.goldSolid }}>
                  {item.name}
                </div>
                <div className="text-[10px] tracking-wider" style={{ color: c.textMuted }}>
                  {item.desc}
                </div>
              </a>
            ))}
          </div>
        </div>

        <div className="text-center">
          <p className="text-[11px] tracking-wider mb-2" style={{ color: c.footerText }}>
            因果命理系統 · Copyright © 2026 Jack Yang · MIT License
          </p>
          <p
            className="text-[10px] tracking-wider mb-3 max-w-2xl mx-auto leading-relaxed"
            style={{ color: c.footerText }}
          >
            本系統只講今生因果，不講前世宿命或註定；僅作自我覺察、規劃與傳統文化研究參考，不構成任何醫療、投資、法律或重大決策診斷。
          </p>
          <p className="text-[10px] tracking-wider" style={{ color: c.footerText }}>
            <a href="/terms" style={{ color: c.footerText, textDecoration: 'underline' }}>
              服務條款
            </a>
            {' · '}
            <a href="/privacy" style={{ color: c.footerText, textDecoration: 'underline' }}>
              隱私政策
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
