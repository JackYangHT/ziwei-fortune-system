'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion';
import StarField from '@/components/StarField';
import ApiKeyModal from '@/components/ApiKeyModal';
import ProfileLibraryDropdown from '@/components/ProfileLibraryDropdown';
import LanguageToggle from '@/components/LanguageToggle';
import CosmicClock from '@/components/CosmicClock';
import { useLanguage, type AppLanguage } from '@/components/LanguageProvider';
import { setActiveProfileName } from '@/lib/profile-storage';
import { useTheme, type Theme } from '@/components/ThemeProvider';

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

function ThemeToggle({ lang }: { lang: AppLanguage }) {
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
        }}
      >
        {lang === 'th' ? (isDark ? 'มืด' : 'สว่าง') : isDark ? '暗色' : '亮色'}
      </span>
    </motion.button>
  );
}

function useColors(theme: Theme) {
  const d = theme === 'dark';
  return {
    bgBase: d ? '#020810' : '#f5efe0',
    navBg: d ? '#020810' : '#f5efe0',
    navBorder: d ? 'rgba(255,255,255,0.08)' : 'rgba(160,120,30,0.18)',
    goldSolid: d ? '#d4a843' : '#8b6410',
    goldLine: d ? 'rgba(212,168,67,0.4)' : 'rgba(140,100,20,0.4)',
    tagText: d ? 'rgba(212,168,67,0.72)' : 'rgba(120,80,10,0.75)',
    textPrimary: d ? '#e8eef6' : '#1a1d24',
    textSecond: d ? '#b8c6df' : '#3a3f4a',
    textMuted: d ? '#9db0d0' : '#5a6275',
    accentSoft: d ? 'rgba(58,120,212,0.18)' : 'rgba(58,90,130,0.10)',
    cardBg: d ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.88)',
    cardBorder: d ? 'rgba(255,255,255,0.10)' : 'rgba(200,160,60,0.25)',
    cardShadow: d ? '0 4px 32px rgba(0,0,0,0.5)' : '0 4px 24px rgba(140,100,20,0.12)',
    featureBg: d ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.78)',
    featureBord: d ? 'rgba(255,255,255,0.08)' : 'rgba(200,160,60,0.22)',
    glowTint: d ? 'rgba(212,168,67,0.07)' : 'rgba(180,140,40,0.06)',
    glowBlue: d ? 'rgba(40,80,160,0.12)' : 'rgba(58,90,130,0.06)',
    glowPurple: d ? 'rgba(120,50,180,0.08)' : 'rgba(96,80,140,0.04)',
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

// ─── 雙語靜態資料（泰文版保留中文原術語＋泰文拼音＋泰國文化轉譯） ───
const MANDATORY_MODULES = {
  'zh-TW': [
    { name: '24 節氣', sub: '立春換年・季節旺衰' },
    { name: '農民曆', sub: '宜忌・沖煞・吉時擇日' },
    { name: '八字本命運限', sub: '藏干・十神・喜用神' },
    { name: '紫微三方四正', sub: '命遷財官・對宮必看' },
    { name: '三飛四化', sub: '祿隨忌走・宮干飛化' },
    { name: '五行納音', sub: '四柱・命宮局・運限氣象' },
    { name: '福星貴人生肖', sub: '食神・天乙・三合六合' },
    { name: '九宮飛星', sub: '年月日飛星入方位' },
  ],
  th: [
    { name: '24 節氣 (24 เจี๋ยชี่)', sub: 'เปลี่ยนปีตามลี่ชุน・ความรุ่งเรืองตามฤดู' },
    { name: '農民曆 (ปฏิทินจีน)', sub: 'ฤกษ์มงคล・ปีชง・ยามดีประจำวัน' },
    { name: '八字 (โป๊ยหยี่/ปาจื้อ)', sub: '藏干 ธาตุแฝง・十神・ธาตุให้คุณ' },
    { name: '紫微三方四正 (จื่อเวย)', sub: '命遷財官 ผัง 4 เรือนสัมพันธ์และเรือนตรงข้าม' },
    { name: '三飛四化 (ซานเฟยซื่อฮว่า)', sub: 'กระแสสี่พลังแปรเปลี่ยน・祿隨忌走' },
    { name: '五行納音 (อู่สิงน่าอิน)', sub: 'บรรยากาศธาตุของเสาชะตาและรอบวัย' },
    { name: '福星與貴人 (ผู้ใหญ่อุปถัมภ์)', sub: '食神・天乙貴人・ปีสมพงษ์ 三合/六合' },
    { name: '九宮飛星 (ดาวบิน 9 ทิศ)', sub: 'พลังฮวงจุ้ยประจำปี/เดือน/วันในแต่ละทิศ' },
  ],
};

const CAUSAL_CHAIN = {
  'zh-TW': [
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
      stage: '【果 → 決策回溯】成為下一階段的新因',
      accent: '#fb7185',
      tagline: '天缺地補人修（表15＋表16）→ 決策回溯 7 步法（不做對錯評分）',
      items: [
        '不做對錯打分、絕不說「早知道就」：回溯當時的天・地・人，看見決定引動的新因與往後補法',
        'v4 權重：大環境閘門（順／逆／平，不計分）＋ 計分層 30 / 30 / 25 / 8 / 7（四化分屬各層）',
      ],
    },
  ],
  th: [
    {
      step: 'จุดตั้งต้น',
      stage: 'พิกัดเวลา・ทิศทาง・เรื่องที่ต้องการถาม',
      accent: '#94a3b8',
      tagline: 'เวลาปัจจุบัน ＋ ทิศที่พัก/ที่ทำงาน ｜ ประเด็นชีวิตที่โฟกัส',
      items: [
        'ใช้มาตรฐานปฏิทินเดียวกันทั้งระบบ: เปลี่ยนปีที่ ลี่ชุน (立春), เปลี่ยนเดือนตาม 24 節氣, เดือนอธิกมาสแบ่งกึ่งกลางเดือน',
        'กำหนดเรื่องที่ถามและทิศทางให้ชัดเจนก่อนเชื่อมโยงครบทั้ง 8 โมดูล',
      ],
    },
    {
      step: '01',
      stage: '【大環境層】ดูฟ้าดินและจังหวะใหญ่ก่อนดูส่วนตัว',
      accent: '#38bdf8',
      tagline: 'ภาพใหญ่กำหนดทิศทางหลัก รายละเอียดย่อยไม่หักล้างภาพใหญ่',
      items: [
        '24 節氣 (24 เจี๋ยชี่): ฤดูกาลสุริยคติและความแข็งแกร่งของธาตุในแต่ละช่วง',
        '農民曆 (ปฏิทินจันทรคติจีน): วันมงคล สิ่งควรทำ/ควรเลี่ยง ปีชง และยามมงคล',
        '干支曆 (ปฏิทินกานจือ): พิกัดร่วมของดวงปาจื้อและรอบจรทั้งหมด',
        '九宮飛星 (จิ่วกงเฟยซิง): ดาวบิน 9 ทิศที่ช่วยขยายโอกาสหรือชะลอจังหวะในพื้นที่จริง',
      ],
    },
    {
      step: '02',
      stage: '【因】ต้นทุนและแนวโน้มตั้งต้นในชาตินี้',
      accent: '#d4a843',
      tagline: 'โครงสร้างดวงบอก “แนวโน้ม” ไม่ใช่คำตัดสินตายตัว',
      items: [
        '八字 (ปาจื้อ): ดิถีหลัก ธาตุให้คุณ (喜用神) สิบเทพ (十神) และธาตุแฝงในนักษัตร (藏干)',
        '紫微本命 (ผังจื่อเวย): 命宮 (เรือนชะตาหลัก), 身宮, 三方四正 และธาตุประจำผังจาก 命宮納音',
        '五行納音 (อู่สิงน่าอิน): บรรยากาศธาตุของ 4 เสาหลักและรอบวัย',
        '福星與貴人 (ดาววาสนาและผู้ใหญ่): 食神, 天乙貴人, 天魁天鉞 และปีนักษัตรสมพงษ์ 三合/六合',
      ],
    },
    {
      step: '03',
      stage: '【緣】เงื่อนไขเวลาที่ทำให้เหตุการณ์เริ่มขยับ',
      accent: '#a78bfa',
      tagline: 'วันเดียวกันแต่ดวงต่างกัน ผลลัพธ์จึงแตกต่างกันในแต่ละคน',
      items: [
        '八字: รอบ 10 ปี (大運) → ปีจร (流年) → เดือนจร → วันจร → ยามจร',
        '紫微: รอบใหญ่ 10 ปี (大限) → 小限 → ปีจร → เดือนจร → วันจร → ยามจร',
        'ทุกชั้นอ่านแยก 3 มิติพร้อมกัน: ราศีบน (ภาพชัด) ＋ ธาตุแฝงล่าง (แรงขับภายใน) ＋ น่าอิน (บรรยากาศ)',
        'เมื่อรอบจรมาเติมกลุ่ม 三合局 ให้ครบ จะเกิด “หน้าต่างเวลา” ที่เรื่องราวถูกกระตุ้นชัดขึ้น',
      ],
    },
    {
      step: '04',
      stage: '【意識】สติและการเลือกตัดสินใจ',
      accent: '#34d399',
      tagline: 'จุดเดียวในสายโซ่เหตุและผลที่ “เปลี่ยนทิศทางได้จริง”',
      items: [
        'ดวงชะตาแสดงแค่แนวโน้มและจังหวะ ไม่ใช่ตอนจบ ทุกประโยคต้องมีโมดูลอ้างอิงชัดเจน',
        'เงื่อนไขชีวิตจริง (สุขภาพ การเงิน กฎหมาย สัญญา และการลงมือทำ) สำคัญกว่าคำทำนายเสมอ',
      ],
    },
    {
      step: '05',
      stage: '【行】การลงมือทำและกระแสพลัง (三飛四化)',
      accent: '#f59e0b',
      tagline: 'รู้จังหวะรับโอกาสจาก 化祿 และตั้งสติชะลอความเสี่ยงที่จุด 化忌',
      items: [
        '化祿 (ฮว่าลู่)＝โอกาสและทรัพยากรไหลเข้า ｜ 化權 (ฮว่าเฉวียน)＝การคุมทิศทาง ｜ 化科 (ฮว่าเคอ)＝ชื่อเสียงและผู้ใหญ่ช่วยซ่อมแซม ｜ 化忌 (ฮว่าจี้)＝แรงกดดันและบททดสอบที่ต้องรอบคอบ',
        'อ่าน 4 เรือนร่วมกัน (命遷財官) ดูเรือนตรงข้ามเสมอ และดูเส้นทาง 祿隨忌走 (โอกาสกับบททดสอบเป็นเหรียญสองด้าน)',
      ],
    },
    {
      step: '06',
      stage: '【果 → 決策回溯】ผลลัพธ์และการย้อนรอย 7 ขั้นเพื่อก้าวต่อไป',
      accent: '#fb7185',
      tagline: '天缺地補人修 (เสริมพื้นที่＋ฝึกสติ) → ย้อนรอยการตัดสินใจ 7 ขั้น (ไม่ให้คะแนนถูกผิด)',
      items: [
        'ไม่ตัดสินถูกผิดและไม่โทษตัวเองว่า "รู้งี้..." แต่เข้าใจ ฟ้า・ดิน・คน ในตอนนั้น แล้วต่อยอดเป็นเหตุใหม่และวิธีเสริมดวง',
        'น้ำหนัก v4: ประตูสภาพแวดล้อมใหญ่ (順/逆/平 ไม่นับคะแนน) ＋ น้ำหนัก 5 ชั้นรวม 100% (30/30/25/8/7 โดย 四化 แยกตามแต่ละชั้น)',
      ],
    },
  ],
};

const BRANCH_HIDDEN_DATA = [
  { branch: '子', zodiac: '鼠 / ชวด', group: '四正', main: '水', hidden: '癸水', noteZh: '純水，陰水之極，藏而不露', noteTh: 'น้ำบริสุทธิ์ พลังรวมศูนย์ ลึกและนิ่ง' },
  { branch: '丑', zodiac: '牛 / ฉลู', group: '四庫', main: '土', hidden: '己土、癸水、辛金', noteZh: '金庫，濕土藏金水', noteTh: 'คลังทอง ดินชื้นซ่อนทองและน้ำ' },
  { branch: '寅', zodiac: '虎 / ขาล', group: '四長生', main: '木', hidden: '甲木、丙火、戊土', noteZh: '木火土同宮，陽氣初生', noteTh: 'ไม้-ไฟ-ดินรวมเรือน จุดเริ่มต้นพลังหยาง' },
  { branch: '卯', zodiac: '兔 / เถาะ', group: '四正', main: '木', hidden: '乙木', noteZh: '純木，陰木，木之旺地', noteTh: 'ไม้บริสุทธิ์ อ่อนโยนแต่มั่นคง' },
  { branch: '辰', zodiac: '龍 / มะโรง', group: '四庫', main: '土', hidden: '戊土、乙木、癸水', noteZh: '水庫，濕土藏木水', noteTh: 'คลังน้ำ ดินชื้นแฝงไม้และน้ำ' },
  { branch: '巳', zodiac: '蛇 / มะเส็ง', group: '四長生', main: '火', hidden: '丙火、戊土、庚金', noteZh: '火土金同宮，金之長生', noteTh: 'ไฟ-ดิน-ทองรวมเรือน จุดกำเนิดธาตุทอง' },
  { branch: '午', zodiac: '馬 / มะเมีย', group: '四正', main: '火', hidden: '丁火、己土', noteZh: '陰火帶土，火之旺地', noteTh: 'ไฟเข้มข้นแฝงดิน พลังไฟรุ่งเรือง' },
  { branch: '未', zodiac: '羊 / มะแม', group: '四庫', main: '土', hidden: '己土、丁火、乙木', noteZh: '木庫，燥土藏火木，未不只是土', noteTh: 'คลังไม้ ดินอุ่นแฝงไฟและไม้ (ไม่ได้มีแค่ธาตุดิน)' },
  { branch: '申', zodiac: '猴 / วอก', group: '四長生', main: '金', hidden: '庚金、壬水、戊土', noteZh: '金水土同宮，水之長生', noteTh: 'ทอง-น้ำ-ดินรวมเรือน จุดกำเนิดธาตุน้ำ' },
  { branch: '酉', zodiac: '雞 / ระกา', group: '四正', main: '金', hidden: '辛金', noteZh: '純金，陰金，金之旺地', noteTh: 'ทองบริสุทธิ์ เฉียบคมและชัดเจน' },
  { branch: '戌', zodiac: '狗 / จอ', group: '四庫', main: '土', hidden: '戊土、辛金、丁火', noteZh: '火庫，燥土藏金火', noteTh: 'คลังไฟ ดินแห้งแฝงทองและไฟ' },
  { branch: '亥', zodiac: '豬 / กุน', group: '四長生', main: '水', hidden: '壬水、甲木', noteZh: '亥不只是水，還藏甲木，木之長生', noteTh: 'ไม่ได้มีแค่น้ำ แต่ซ่อนไม้ใหญ่ 甲木 อยู่ภายใน' },
];

const SANHE_GROUPS = [
  { name: '申子辰', zodiacsZh: '猴・鼠・龍', zodiacsTh: 'วอก・ชวด・มะโรง', center: '子', elementZh: '水局', elementTh: 'ธาตุน้ำ' },
  { name: '亥卯未', zodiacsZh: '豬・兔・羊', zodiacsTh: 'กุน・เถาะ・มะแม', center: '卯', elementZh: '木局', elementTh: 'ธาตุไม้' },
  { name: '寅午戌', zodiacsZh: '虎・馬・狗', zodiacsTh: 'ขาล・มะเมีย・จอ', center: '午', elementZh: '火局', elementTh: 'ธาตุไฟ' },
  { name: '巳酉丑', zodiacsZh: '蛇・雞・牛', zodiacsTh: 'มะเส็ง・ระกา・ฉลู', center: '酉', elementZh: '金局', elementTh: 'ธาตุทอง' },
];

const SIHUA_ITEMS = [
  {
    key: '化祿',
    phonetic: 'ฮว่าลู่',
    roleZh: '資源流入',
    roleTh: 'โอกาส・ทรัพยากร',
    color: '#10b981',
    bg: 'rgba(16,185,129,0.12)',
    border: 'rgba(16,185,129,0.35)',
    descZh: '主緣起、機會與資源流入。落宮提示該領域容易有順水推舟的入口，宜在時機開啟時主動承接。',
    descTh: 'สื่อถึงจุดเริ่มต้นดีๆ โอกาส และทรัพยากรที่ไหลเข้ามา ชี้ให้เห็นว่าเรื่องในเรือนนี้มีแรงหนุน ควรเปิดใจรับจังหวะอย่างมีสติ',
  },
  {
    key: '化權',
    phonetic: 'ฮว่าเฉวียน',
    roleZh: '推動掌控',
    roleTh: 'คุมทิศทาง・ลงมือทำ',
    color: '#3b82f6',
    bg: 'rgba(59,130,246,0.12)',
    border: 'rgba(59,130,246,0.35)',
    descZh: '主主導力、責任與執行推動。落宮提示需要拿回主導權並建立邊界，但也要留意過度硬推造成摩擦。',
    descTh: 'สื่อถึงอำนาจการตัดสินใจ ความรับผิดชอบ และการขับเคลื่อน เตือนให้วางขอบเขตให้ชัดเจนโดยไม่ฝืนจนเกิดแรงเสียดทาน',
  },
  {
    key: '化科',
    phonetic: 'ฮว่าเคอ',
    roleZh: '名聲貴人修復',
    roleTh: 'ผู้ใหญ่เมตตา・เยียวยา',
    color: '#a855f7',
    bg: 'rgba(168,85,247,0.12)',
    border: 'rgba(168,85,247,0.35)',
    descZh: '主信譽、專業能見度、貴人協助與緩衝修復。遇波動時可用溝通、學習與制度化來穩住節奏。',
    descTh: 'สื่อถึงความน่าเชื่อถือ ชื่อเสียง ความช่วยเหลือจากผู้ใหญ่ และการคลี่คลายปัญหาด้วยสติและการสื่อสารที่นุ่มนวล',
  },
  {
    key: '化忌',
    phonetic: 'ฮว่าจี้',
    roleZh: '壓力執著收斂',
    roleTh: 'บททดสอบ・ตั้งสติรอบคอบ',
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.12)',
    border: 'rgba(245,158,11,0.35)',
    descZh: '主執著、虧欠感、壓力與收斂落點。祿隨忌走——化忌常是資源與功課的真正來源，提醒先收斂與核對。',
    descTh: 'ไม่ใช่คำสาปร้าย แต่คือจุดยึดติด แรงกดดัน และโจทย์สำคัญที่เตือนให้เราชะลอ ตรวจสอบให้รอบคอบ เพราะโอกาส (化祿) มักซ่อนอยู่ข้างบททดสอบนี้เสมอ',
  },
];

const WEIGHT_LAYERS = [
  { labelZh: '本命（八字＋紫微＋納音＋福星貴人・含生年四化）', labelTh: 'พื้นดวงตั้งต้น (八字＋紫微＋納音＋貴人・รวม 生年四化)', weight: 30, qZh: '先天傾向與人生主軸', qTh: 'แนวโน้มหลักและจุดแข็งในชาตินี้', color: '#d4a843' },
  { labelZh: '大運／大限（10 年・含大限四化）', labelTh: 'รอบใหญ่ 10 ปี (大運 / 大限・รวม 大限四化)', weight: 30, qZh: '十年主題與階段任務', qTh: 'โจทย์หลักและจังหวะชีวิตในทศวรรษนี้', color: '#38bdf8' },
  { labelZh: '流年（含小限與流年四化）', labelTh: 'ปีจรประจำปี (流年 / 小限・รวม 流年四化)', weight: 25, qZh: '當年引動哪個領域', qTh: 'ปีนี้เรื่องใดถูกกระตุ้นเด่นที่สุด', color: '#a78bfa' },
  { labelZh: '九宮個人方位（居住／工作方位）', labelTh: 'ทิศทางพื้นที่ส่วนตัว (九宮飛星)', weight: 8, qZh: '空間方位如何放大或壓縮', qTh: 'ทิศที่พักและที่ทำงานช่วยเสริมหรือชะลออย่างไร', color: '#34d399' },
  { labelZh: '流月／流日／農民曆（含流月流日四化）', labelTh: 'เดือนจร・วันจร・ปฏิทินฤกษ์ (流月/流日)', weight: 7, qZh: '日常觸發與擇時', qTh: 'จังหวะกระตุ้นรายวันและการเลือกเวลาลงมือทำ', color: '#fb7185' },
];

const CONFLICT_RULES = [
  { id: '01', tZh: '曆法口徑先行', dZh: '立春換年、節氣換月、閏月月中分界，全系統一致。', tTh: 'มาตรฐานปฏิทินเดียวกัน', dTh: 'เปลี่ยนปีที่ ลี่ชุน (立春) เปลี่ยนเดือนตาม 24 節氣 ตรงกันทั้งระบบ' },
  { id: '02', tZh: '大環境壓細節', dZh: '流日、農民曆宜忌不能推翻大運／大限與流年主題。', tTh: 'ภาพใหญ่คุมภาพย่อย', dTh: 'ดวงรายวันหรือฤกษ์ย่อยไม่สามารถหักล้างทิศทางรอบ 10 ปีและปีจรได้' },
  { id: '03', tZh: '同源不重複計分', dZh: '同一年干支衍生的流年、流年四化、太歲、九宮年飛星，只算一組證據。', tTh: 'แหล่งเดียวกันไม่นับคะแนนซ้ำ', dTh: 'สัญญาณที่แตกมาจากคู่ปี 干支 เดียวกันให้นับเป็นหลักฐานชุดเดียว' },
  { id: '04', tZh: '三層分述', dZh: '天干明象、藏干裡象、納音氣象方向不同時分層陳述，不硬合吉凶。', tTh: 'แยกอธิบาย 3 ชั้น', dTh: 'แยกเล่าภาพชัด (天干), แรงภายใน (藏干) และบรรยากาศ (納音) ไม่ยัดเยียดดี-ร้ายรวมกัน' },
  { id: '05', tZh: '主題對齊才算共振', dZh: '八字、紫微、九宮指向同一事件領域才加強信心。', tTh: 'ตรงประเด็นเดียวกันจึงเพิ่มความมั่นใจ', dTh: 'เมื่อทั้ง 八字, 紫微 และ 九宮 ชี้เรื่องเดียวกันจึงเพิ่มระดับความมั่นใจ' },
  { id: '06', tZh: '納音神煞不單獨下結論', dZh: '所有輔助意象必須回到正五行、格局與四化驗證。', tTh: 'ไม่ฟันธงจากดาวเสริมเพียงจุดเดียว', dTh: '納音 และดาวมงคล/อัปมงคลต้องย้อนกลับมาตรวจสอบกับธาตุหลักและ 四化 เสมอ' },
  { id: '07', tZh: '現實條件優先修正', dZh: '健康、財務、法律、合約與實際行動可以改變結果。', tTh: 'ความจริงในชีวิตมาก่อนเสมอ', dTh: 'สุขภาพ การเงิน กฎหมาย สัญญา และการเลือกอย่างมีสติเปลี่ยนผลลัพธ์ได้จริง' },
];

const DAILY_TEN_SECTIONS = {
  'zh-TW': [
    '1. 總判（大環境 順／逆／平 ＋ 一句話主題）',
    '2. 大環境（節氣・流日三象・九宮日飛星）',
    '3. 工作事業（大運流年流日四化＋十神）',
    '4. 財務資源（財帛・化祿・財星納音）',
    '5. 人際關係（夫妻交友・化忌・分層貴人・補局）',
    '6. 健康精力（疾厄・五行偏旺偏弱・不作醫療診斷）',
    '7. 納音層（流年／流月／流日與本命納音生剋）',
    '8. 時段與方位（溝通核對時辰・宜靜宜動方位）',
    '9. 地補與人補（顏色五音方位・明天主動選擇一件事）',
    '10. 今日回溯（決策回溯 7 步法・不做對錯評分）',
  ],
  th: [
    '1. สรุปภาพรวมพรุ่งนี้ (ประตูใหญ่ 順/逆/平 ＋ ธีมหลัก)',
    '2. สภาพแวดล้อมใหญ่ (節氣・วันจร 3 ชั้น・ทิศ 九宮)',
    '3. การงานและหน้าที่ (大運/流年/流日 四化＋十神)',
    '4. การเงินและทรัพยากร (財帛宮・จุด 化祿・納音)',
    '5. ความสัมพันธ์และผู้ใหญ่ (จุด 化忌・ปีนักษัตรผู้ใหญ่ประจำวัน)',
    '6. พลังงานและการพักผ่อน (疾厄宮・สมดุลธาตุ ไม่ใช่วินิจฉัยโรค)',
    '7. ชั้นบรรยากาศธาตุ 納音 (เทียบปีจร/เดือนจร/วันจรกับพื้นดวง)',
    '8. ช่วงเวลามงคลและทิศทาง (เวลาคุยงาน・เวลาเลี่ยงขัดแย้ง・ทิศนิ่ง/เคลื่อนไหว)',
    '9. 地補 & 人補 (สี・เสียง・ทิศ・1 สิ่งที่เลือกทำได้พรุ่งนี้)',
    '10. ย้อนรอยการตัดสินใจวันนี้ 7 ขั้น (ไม่ให้คะแนนถูกผิด)',
  ],
};

const ALGORITHM_FEATURES = {
  'zh-TW': [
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
      title: '大環境閘門不計分\n五層權重與防幻覺',
      subtitle: '本命30／大運30／流年25／九宮8／流月日7，四化分屬各層',
      points: [
        '大環境（節氣・流年氣象・九宮年飛星）作為閘門不計分，輸出「順／逆／平」定總判基調；計分層合計 100%（30 / 30 / 25 / 8 / 7）',
        '四化不單獨計分：生年四化歸本命、大限四化歸大運大限、流年四化歸流年、流月流日四化歸流月流日',
        '防幻覺鐵律：AI 不自行排盤推算干支節氣，只解讀系統精算與《查表資料》，每句判斷皆附模組層級依據',
        '八大模組缺一即不合格；大環境壓細節、同源不重複計分、四庫（辰戌丑未）遇沖必點出沖開庫與藏干',
      ],
    },
    {
      tag: '通則 04 · 天缺地補人修與決策回溯',
      title: '地補人修・古今轉譯\n每日十段與七步回溯',
      subtitle: '不做對錯打分，用溫和清晰的語言把命盤變成可落地的選擇',
      points: [
        '天缺地補人修：地補依表 15（顏色、五音、方位、時辰、貴人生肖），人補依表 16（性情練習）；喜用無根先補生我者，缺忌神明確「不宜補」',
        '古今轉譯三步驟（找能量本質 → 找現代出口 → 依現實判斷資源或阻礙），不把凶硬說成吉，未收錄項目明確標示「轉譯推論」',
        '內建「睡前對隔日」十段標準格式：涵蓋總判、大環境、事業、財務、人際、健康作息、納音、時段方位、地補人補與今日回溯',
        '不做對錯驗證與打分：遇重要決定啟動「決策回溯 7 步法」，絕不說「早知道就」，還原當時的天・地・人並指向新的因與往後補法',
      ],
    },
  ],
  th: [
    {
      tag: 'หลักการ 01 · อ่านแยก 3 ชั้นพร้อมกัน',
      title: '地支藏干 (ธาตุแฝง)\n五行納音 และ 三合局',
      subtitle: 'นักษัตรไม่ได้มีแค่ธาตุเดียว แยกภาพชัด (明象)・แรงภายใน (裡象)・บรรยากาศ (氣象)',
      points: [
        'แบ่ง 12 นักษัตรเป็น 四正 (พลังรวมศูนย์), 四庫 (คลังสะสมและเปลี่ยนผ่าน), 四長生 (จุดเริ่มต้น); ธาตุหลักกำหนดหัวข้อ ธาตุรองบอกกระบวนการ ธาตุปลายบอกนัยยะซ่อนอยู่',
        '五行納音 (อู่สิงน่าอิน 30 บรรยากาศ) แสดงครบทุกเสาและรอบจร โดยธาตุประจำผังจื่อเวยคำนวณจาก 命宮干支納音 อย่างถูกต้อง',
        'กลุ่มนักษัตรสมพงษ์ทั้ง 4 กลุ่ม (申子辰 น้ำ / 亥卯未 ไม้ / 寅午戌 ไฟ / 巳酉丑 ทอง) แยกชัดระหว่างครบกลุ่ม・ครึ่งกลุ่ม・รอการเติมเต็ม และตัดสินดี-ร้ายจาก 喜用神',
        'แยก 3 แนวคิดชัดเจนไม่สับสน: 地支三合局 (พลังธาตุรวมตัว), 納音 (บรรยากาศ) และ 紫微三方四正 (โครงสร้างเรือนชะตา)',
      ],
    },
    {
      tag: 'หลักการ 02 · กระแสเหตุและผลเชิงประจักษ์',
      title: '三飛四化 (สี่พลังโคจร)\nดาววาสนาและผู้ใหญ่อุปถัมภ์',
      subtitle: 'ดู 4 เรือนร่วมกัน・ดูเรือนตรงข้าม・祿隨忌走・รู้ว่าใครส่งผลต่อใคร',
      points: [
        '命宮 คือตัวเรา ส่วน 三方四正 (命・遷・財・官) คือเวทีชีวิต; เรือนว่างยืมดาวเรือนตรงข้ามแต่ยังคงยึดการโคจรจากราศีประจำเรือนเดิม',
        '四化 เชื่อมโยงตามชั้นเวลา: พื้นดวง (生年) → รอบ 10 ปี (大限) → ปีจร (流年) → เดือน/วันจร โดยอ่าน 化祿 และ 化忌 คู่กันเสมอ',
        'ตรวจสอบ 食神 (ดาววาสนา), 福星貴人, 天乙貴人 (ยึดดิถีวันเป็นหลัก ปีเป็นรอง) และ 天魁天鉞 ว่าผู้ใหญ่คอยเกื้อหนุนในด้านใด',
        'แยกปีสมพงษ์ชัดเจน: 三合 หนุนงานทีมและระยะยาว ส่วน 六合 หนุนการร่วมมือแบบหนึ่งต่อหนึ่ง ระบุผู้ใหญ่หลัก/รองประจำวันโดยไม่เหมาทุกปีนักษัตร',
      ],
    },
    {
      tag: 'หลักการ 03 · น้ำหนัก v4 และกฎกันข้อมูลมั่ว',
      title: 'ประตูสภาพแวดล้อมใหญ่\nน้ำหนัก 5 ชั้นและกฎมีที่มา',
      subtitle: 'พื้นดวง 30 / รอบ 10 ปี 30 / ปีจร 25 / 九宮 8 / เดือน-วันจร 7 (四化 แยกตามชั้น)',
      points: [
        'สภาพแวดล้อมใหญ่ (節氣・流年氣象・九宮年飛星) เป็นประตูกำหนดโทน 順/逆/平 โดยไม่นับคะแนน ส่วนชั้นคำนวณ 5 ชั้นรวม 100% (30/30/25/8/7)',
        'ไม่แยก 四化 ออกมานับซ้ำ: 生年四化 อยู่ในพื้นดวง, 大限四化 อยู่ในรอบ 10 ปี, 流年四化 อยู่ในปีจร และ 流月流日四化 อยู่ในชั้นรายเดือน/วัน',
        'กฎป้องกันการคาดเดาเอง: AI ไม่คำนวณผังดวงเอง แต่ตีความจากข้อมูลและตารางที่ระบบคำนวณแม่นยำแล้ว พร้อมอ้างอิงแหล่งที่มาชัดเจน',
        'ต้องครบทั้ง 8 โมดูล ภาพใหญ่คุมภาพย่อย ไม่นับคะแนนซ้ำ และหาก 4 คลัง (辰戌丑未) ถูกชงต้องระบุ "เปิดคลัง" พร้อมธาตุแฝงภายใน',
      ],
    },
    {
      tag: 'หลักการ 04 · ฟ้าขาด ดินเติม คนฝึก และย้อนรอย 7 ขั้น',
      title: '地補・人補・แปลสู่ยุคใหม่\n10 หัวข้อและย้อนรอย 7 ขั้น',
      subtitle: 'ไม่ให้คะแนนถูกผิด แต่แปลผังดวงเป็นก้าวที่ลงมือทำได้จริงด้วยความเข้าใจ',
      points: [
        '天缺地補人修: เสริมพื้นที่ตามตาราง 15 (สี・เสียง・ทิศ・ยาม・ผู้ใหญ่) และฝึกนิสัยตามตาราง 16; หากธาตุให้คุณอ่อนไร้รากให้เสริมธาตุแม่ก่อน และไม่เสริมธาตุให้โทษ',
        'แปลคำโบราณสู่ชีวิตยุคใหม่ 3 ขั้น (แก่นพลัง → ช่องทางยุคใหม่ → ประเมินในชีวิตจริง) ไม่หลอกว่าเรื่องร้ายเป็นดีทั้งหมด',
        'รองรับรูปแบบ “สรุปก่อนนอน 10 หัวข้อสำหรับพรุ่งนี้” ครบตั้งแต่ประตูใหญ่ การงาน การเงิน ความสัมพันธ์ ทิศ-เวลา ไปจนถึง 地補人補 และทบทวนวันนี้',
        'ไม่ตัดสินถูกผิดและไม่พูดว่า "รู้งี้..." ใช้「การย้อนรอยการตัดสินใจ 7 ขั้น」มองเห็น ฟ้า・ดิน・คน ในตอนนั้น แล้วต่อยอดเป็นเหตุใหม่และวิธีปรับตัว',
      ],
    },
  ],
};

function HiddenStemsNaYinVisual({ c, lang }: { c: Colors; lang: AppLanguage }) {
  const [selectedBranch, setSelectedBranch] = useState('未');
  const active = BRANCH_HIDDEN_DATA.find(b => b.branch === selectedBranch) ?? BRANCH_HIDDEN_DATA[0];

  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-3.5"
      style={{ background: c.cardBg, border: `1px solid ${c.cardBorder}`, boxShadow: c.cardShadow }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium tracking-wider" style={{ color: c.goldSolid }}>
          {lang === 'th' ? 'ตารางธาตุแฝง 12 นักษัตร 地支藏干 (คลิกเลือกดู)' : '十二地支藏干速查（點擊切換）'}
        </span>
        <span
          className="text-[10px] px-2 py-0.5 rounded-full"
          style={{ background: c.accentSoft, color: c.goldSolid, border: `1px solid ${c.goldLine}` }}
        >
          {active.group}
        </span>
      </div>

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
                {item.main}
              </div>
            </button>
          );
        })}
      </div>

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
          <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
            <span className="text-xs font-semibold" style={{ color: c.goldSolid }}>
              {active.branch}（{active.zodiac}）· {lang === 'th' ? `ธาตุหลัก ${active.main}` : `本氣屬${active.main}`}
            </span>
            <span className="text-[10px]" style={{ color: c.textMuted }}>
              {lang === 'th' ? `藏干 (ธาตุแฝง): ${active.hidden}` : `藏干：${active.hidden}`}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed" style={{ color: c.textSecond }}>
            {lang === 'th' ? active.noteTh : `${active.noteZh}。流年／流日進來時，本氣定主題、中氣定過程、餘氣定伏筆；透干則裡象變明象。`}
          </p>
        </motion.div>
      </AnimatePresence>

      <div className="rounded-xl p-3" style={{ background: c.featureBg, border: `1px solid ${c.featureBord}` }}>
        <div className="text-[10px] tracking-wider mb-2" style={{ color: c.tagText }}>
          {lang === 'th' ? 'ตัวอย่างแยกอ่าน 3 ชั้น ｜ คู่ 干支「丙午 (ปิ่งอู่)」' : '三層分述範例｜干支「丙午」'}
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-lg p-2" style={{ background: c.starBg, border: `1px solid ${c.featureBord}` }}>
            <div className="text-[9px]" style={{ color: c.textMuted }}>{lang === 'th' ? '天干 ภาพชัด' : '天干明象'}</div>
            <div className="text-xs font-semibold mt-0.5" style={{ color: '#f59e0b' }}>丙火</div>
          </div>
          <div className="rounded-lg p-2" style={{ background: c.starBg, border: `1px solid ${c.featureBord}` }}>
            <div className="text-[9px]" style={{ color: c.textMuted }}>{lang === 'th' ? '藏干 ภายใน' : '地支藏干裡象'}</div>
            <div className="text-xs font-semibold mt-0.5" style={{ color: '#fb7185' }}>丁火・己土</div>
          </div>
          <div className="rounded-lg p-2" style={{ background: c.starBg, border: `1px solid ${c.featureBord}` }}>
            <div className="text-[9px]" style={{ color: c.textMuted }}>{lang === 'th' ? '納音 บรรยากาศ' : '五行納音氣象'}</div>
            <div className="text-xs font-semibold mt-0.5" style={{ color: '#38bdf8' }}>天河水</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {SANHE_GROUPS.map(g => (
          <div
            key={g.name}
            className="rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-1"
            style={{ background: c.starBg, border: `1px solid ${c.featureBord}` }}
          >
            <div className="truncate">
              <span className="text-[11px] font-semibold" style={{ color: c.textPrimary }}>{g.name}</span>
              <span className="text-[9.5px] ml-1" style={{ color: c.textMuted }}>
                {lang === 'th' ? g.zodiacsTh : g.zodiacsZh}
              </span>
            </div>
            <span className="text-[10px] font-medium flex-shrink-0" style={{ color: c.goldSolid }}>
              {lang === 'th' ? g.elementTh : `中神${g.center}・${g.elementZh}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SiHuaNobleVisual({ c, lang }: { c: Colors; lang: AppLanguage }) {
  const [selectedSiHua, setSelectedSiHua] = useState('化祿');
  const active = SIHUA_ITEMS.find(s => s.key === selectedSiHua) ?? SIHUA_ITEMS[0];

  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-3.5"
      style={{ background: c.cardBg, border: `1px solid ${c.cardBorder}`, boxShadow: c.cardShadow }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wider" style={{ color: c.goldSolid }}>
          {lang === 'th' ? 'กระแสสี่พลัง 三飛四化 (คลิกดูความหมาย)' : '三飛四化因果流向（點擊檢視）'}
        </span>
        <span className="text-[10px]" style={{ color: c.textMuted }}>
          {lang === 'th' ? '命遷財官 4 เรือนร่วมกัน' : '命遷財官・四宮合看'}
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
                {lang === 'th' ? item.phonetic : item.roleZh}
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
              {lang === 'th' ? `${active.key} (${active.phonetic}) ＝ ${active.roleTh}` : `${active.key} ＝ ${active.roleZh}`}
            </span>
            <span className="text-[10px]" style={{ color: c.textMuted }}>祿隨忌走</span>
          </div>
          <p className="text-[11px] leading-relaxed" style={{ color: c.textSecond }}>
            {lang === 'th' ? active.descTh : active.descZh}
          </p>
        </motion.div>
      </AnimatePresence>

      <div className="rounded-xl p-3" style={{ background: c.quoteBg, border: `1px solid ${c.niBorder}` }}>
        <div className="text-[10px] tracking-wider mb-2" style={{ color: c.tagText }}>
          {lang === 'th' ? 'ระบบผู้ใหญ่อุปถัมภ์และปีสมพงษ์ (แยกหลัก/รองชัดเจน)' : '福星與貴人生肖分層（主次分明，不泛稱皆為貴人）'}
        </div>
        <div className="grid grid-cols-2 gap-2 text-[10px]">
          <div style={{ color: c.textSecond }}>
            <span className="font-semibold" style={{ color: c.goldSolid }}>天乙貴人：</span>
            {lang === 'th' ? 'ดิถีวันเป็นหลัก ปีเป็นรอง' : '日干為主、年干為輔'}
          </div>
          <div style={{ color: c.textSecond }}>
            <span className="font-semibold" style={{ color: c.goldSolid }}>食神福星：</span>
            {lang === 'th' ? 'ดูความเด่น รากฐาน และแรงกด' : '看透干、有根、被制'}
          </div>
          <div style={{ color: c.textSecond }}>
            <span className="font-semibold" style={{ color: '#38bdf8' }}>生肖三合：</span>
            {lang === 'th' ? 'พลังทีมและระยะยาว' : '團隊與長期助力'}
          </div>
          <div style={{ color: c.textSecond }}>
            <span className="font-semibold" style={{ color: '#34d399' }}>生肖六合：</span>
            {lang === 'th' ? 'คู่ร่วมงานแบบ 1 ต่อ 1' : '一對一合作對象'}
          </div>
        </div>
      </div>
    </div>
  );
}

function WeightsAndRulesVisual({ c, lang }: { c: Colors; lang: AppLanguage }) {
  const [selectedRule, setSelectedRule] = useState(CONFLICT_RULES[0].id);
  const activeRule = CONFLICT_RULES.find(r => r.id === selectedRule) ?? CONFLICT_RULES[0];

  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-4"
      style={{ background: c.cardBg, border: `1px solid ${c.cardBorder}`, boxShadow: c.cardShadow }}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-medium tracking-wider" style={{ color: c.goldSolid }}>
          {lang === 'th' ? 'น้ำหนักมาตรฐาน v4 (รวม 100%)' : 'v4 時間層級權重（計分層合計 100%）'}
        </span>
        <span className="text-[10px]" style={{ color: c.textMuted }}>
          {lang === 'th' ? '四化 แยกอยู่ตามแต่ละชั้น' : '四化分屬各層・不單獨計分'}
        </span>
      </div>

      <div
        className="rounded-xl px-3 py-2 text-[10.5px] leading-relaxed"
        style={{ background: c.quoteBg, border: `1px solid ${c.niBorder}`, color: c.textSecond }}
      >
        <span className="font-semibold" style={{ color: c.goldSolid }}>
          {lang === 'th' ? '✦ ประตูสภาพแวดล้อมใหญ่ (ไม่นับคะแนน): ' : '✦ 大環境閘門（不計分）：'}
        </span>
        {lang === 'th'
          ? '24 節氣・流年氣象・九宮年飛星 ใช้กำหนดโทนภาพรวม「順 / 逆 / 平」ก่อนเข้าสู่ชั้นน้ำหนักด้านล่าง'
          : '節氣・流年氣象・九宮年飛星只輸出「順／逆／平」定總判基調，不混入下方 100% 權重。'}
      </div>

      <div className="flex flex-col gap-2.5">
        {WEIGHT_LAYERS.map((layer, idx) => (
          <div key={layer.labelZh}>
            <div className="flex items-center justify-between text-[11px] mb-1 gap-2">
              <span className="truncate font-medium" style={{ color: c.textPrimary }}>
                {lang === 'th' ? layer.labelTh : layer.labelZh}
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
              {lang === 'th' ? `ตอบคำถาม: ${layer.qTh}` : `回答：${layer.qZh}`}
            </div>
          </div>
        ))}
      </div>

      <div className="pt-2" style={{ borderTop: `1px solid ${c.niDivider}` }}>
        <div className="text-[10px] tracking-wider mb-2" style={{ color: c.tagText }}>
          {lang === 'th' ? 'กติกาตัดสินความขัดแย้ง 7 ข้อ (คลิกเลือก)' : '七條衝突裁決規則（點擊切換）'}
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
                {rule.id}. {lang === 'th' ? rule.tTh : rule.tZh}
              </button>
            );
          })}
        </div>
        <div
          className="rounded-lg px-3 py-2 text-[11px] leading-relaxed"
          style={{ background: c.quoteBg, border: `1px solid ${c.niBorder}`, color: c.textSecond }}
        >
          <span className="font-semibold mr-1.5" style={{ color: c.goldSolid }}>
            {lang === 'th' ? `ข้อ ${activeRule.id}｜${activeRule.tTh}:` : `規則 ${activeRule.id}｜${activeRule.tZh}：`}
          </span>
          {lang === 'th' ? activeRule.dTh : activeRule.dZh}
        </div>
      </div>
    </div>
  );
}

function AwarenessLoopVisual({ c, lang }: { c: Colors; lang: AppLanguage }) {
  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-3.5"
      style={{ background: c.cardBg, border: `1px solid ${c.cardBorder}`, boxShadow: c.cardShadow }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wider" style={{ color: c.goldSolid }}>
          {lang === 'th' ? 'ฟ้าขาด ดินเติม คนฝึก และย้อนรอย 7 ขั้น (v4)' : '天缺地補人修與決策回溯（v4）'}
        </span>
        <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
          {lang === 'th' ? 'ครบ 8 โมดูล' : '八大模組已校驗'}
        </span>
      </div>

      <div className="rounded-xl p-3.5" style={{ background: c.quoteBg, border: `1px solid ${c.niBorder}` }}>
        <div className="text-[10px] mb-1.5 font-medium" style={{ color: c.goldSolid }}>
          {lang === 'th'
            ? '✦ AI แปลรหัสจีนเป็นภาษาไทยที่อบอุ่นและมีที่มาชัดเจน'
            : '✦ AI 結構轉譯（溫和務實口吻・條條有據・零幻覺）'}
        </div>
        <p className="text-[11px] leading-relaxed" style={{ color: c.textSecond }}>
          {lang === 'th'
            ? 'พรุ่งนี้ประตูสภาพแวดล้อมใหญ่เป็นโทน「平 (ทรงตัว)」โดย 化忌 (ฮว่าจี้) จรลงด้านการสื่อสาร แต่มี 化祿 (ฮว่าลู่) ส่องเสริมจากเรือนการเงิน 財帛宮 แปลว่าไม่ใช่เรื่องติดขัดครับ แค่เตือนให้ตรวจเช็กตัวเลขและขอบเขตงานให้ชัดก่อนตกลง พร้อมใช้「地補」และเลือกทำ 1 สิ่งอย่างมีสติในวันพรุ่งนี้ครับ'
            : '明天大環境閘門為【平】，流日化忌落在溝通宮位，但對宮與財帛同時有化祿照入。這不是阻礙，而是提醒你先把關鍵數字與交付邊界確認好——搭配表 15 地補與表 16 人補，先收斂誤會，資源自然接得住。'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl p-2.5" style={{ background: c.featureBg, border: `1px solid ${c.featureBord}` }}>
          <div className="text-[10px] font-semibold mb-1" style={{ color: '#38bdf8' }}>
            {lang === 'th' ? '🌍 地補 & 人補 (ตาราง 15 & 16)' : '🌍 地補與人補（表 15 ＋ 表 16）'}
          </div>
          <div className="text-[10px] leading-snug" style={{ color: c.textMuted }}>
            {lang === 'th' ? 'เสริมสี เสียง ทิศ ยาม และนิสัยที่ทำได้จริง พร้อม 1 สิ่งที่เลือกทำได้พรุ่งนี้' : '顏色五音方位時辰＋五行性情練習，喜用無根先補生我者，忌神明確不宜補'}
          </div>
        </div>
        <div className="rounded-xl p-2.5" style={{ background: c.featureBg, border: `1px solid ${c.featureBord}` }}>
          <div className="text-[10px] font-semibold mb-1" style={{ color: '#34d399' }}>
            {lang === 'th' ? '🧭 ย้อนรอยการตัดสินใจ 7 ขั้น' : '🧭 決策回溯 7 步法（不做打分）'}
          </div>
          <div className="text-[10px] leading-snug" style={{ color: c.textMuted }}>
            {lang === 'th' ? 'ไม่พูดว่า "รู้งี้..." แต่มองเห็น ฟ้า・ดิน・คน ตอนนั้น และวางก้าวใหม่' : '絕不說「早知道就」，還原當時的天・地・人，看見新的因與往後補法'}
          </div>
        </div>
      </div>

      <div className="rounded-xl p-3" style={{ background: c.featureBg, border: `1px solid ${c.featureBord}` }}>
        <div className="text-[10px] tracking-wider mb-2" style={{ color: c.tagText }}>
          {lang === 'th' ? 'โครงสร้างพยากรณ์ก่อนนอน 10 หัวข้อ (สำหรับวันพรุ่งนี้)' : '睡前對隔日・十段標準輸出（v4）'}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1">
          {DAILY_TEN_SECTIONS[lang].map(item => (
            <div key={item} className="text-[10px] truncate" style={{ color: c.textSecond }}>
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FeatureVisual({ index, c, lang }: { index: number; c: Colors; lang: AppLanguage }) {
  if (index === 0) return <HiddenStemsNaYinVisual c={c} lang={lang} />;
  if (index === 1) return <SiHuaNobleVisual c={c} lang={lang} />;
  if (index === 2) return <WeightsAndRulesVisual c={c} lang={lang} />;
  if (index === 3) return <AwarenessLoopVisual c={c} lang={lang} />;
  return null;
}

export default function CausalHomePage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { lang } = useLanguage();
  const c = useColors(theme);
  const isTh = lang === 'th';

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
        <button
          type="button"
          onClick={() => router.push('/')}
          className="text-[11px] sm:text-xs tracking-[0.18em] sm:tracking-[0.3em] font-medium transition-colors duration-300 flex-shrink-0 whitespace-nowrap bg-transparent border-0 cursor-pointer"
          style={{ color: c.goldSolid }}
          title={isTh ? 'กลับหน้าเลือกภาษาและคู่มือติดตั้ง' : '返回語言選擇與安裝／Token 說明頁'}
        >
          {isTh ? '‹ โหราศาสตร์เหตุและผล' : '‹ 因果命理系統'}
        </button>
        <div
          className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 justify-start sm:justify-end overflow-x-auto no-scrollbar py-0.5"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}
        >
          <LanguageToggle compact />
          <div className="flex-shrink-0">
            <ThemeToggle lang={lang} />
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
            {isTh ? 'ผูกดวงคู่' : '合盤'}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push('/chart')}
            className="flex-shrink-0 whitespace-nowrap text-[11px] sm:text-xs px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full transition-all duration-300 cursor-pointer"
            style={{ border: `1px solid ${c.goldLine}`, color: c.goldSolid }}
          >
            {isTh ? 'ผูกดวงทันที' : '立即起盤'}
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
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="flex items-center justify-center gap-3 mb-7"
          >
            <div className="h-px w-10 sm:w-12" style={{ background: `linear-gradient(to right, transparent, ${c.goldLine})` }} />
            <span className="text-[11px] tracking-[0.28em]" style={{ color: c.tagText }}>
              {isTh ? 'ดูฟ้าดินก่อนดูส่วนตัว · คำนวณครบ 8 โมดูล' : '先看天時，再看個人 · 八大模組全鏈演算'}
            </span>
            <div className="h-px w-10 sm:w-12" style={{ background: `linear-gradient(to left, transparent, ${c.goldLine})` }} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
            style={{ position: 'relative', display: 'inline-block' }}
          >
            <h1
              className={`grad-text ${theme === 'dark' ? 'grad-text-dark' : 'grad-text-light'} font-bold leading-none mb-5`}
              style={{
                fontSize: isTh ? 'clamp(34px, 6.5vw, 76px)' : 'clamp(48px, 9.2vw, 114px)',
                letterSpacing: isTh ? '0.02em' : '0.07em',
              }}
            >
              {isTh ? 'โหราศาสตร์แห่งเหตุและผล' : '因果命理'}
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="text-sm md:text-lg tracking-[0.08em] mb-3"
            style={{ color: c.textSecond, fontWeight: 500 }}
          >
            {isTh
              ? 'ฟ้ากำหนด (天定) · ดินเลือกได้ (地可選) · คนสร้างได้ (人可為)'
              : '天定 · 地可選 · 人可為｜大環境閘門 → 因 → 緣 → 意識 → 行 → 果 → 決策回溯'}
          </motion.p>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.55 }}
            className="text-xs md:text-sm tracking-[0.12em] mb-5"
            style={{ color: c.goldSolid }}
          >
            {isTh
              ? 'พูดเฉพาะเหตุและผลในชาตินี้ ไม่พูดเรื่องชาติก่อนหรือดวงตายตัว'
              : '只講今生因果，不講前世宿命或註定'}
          </motion.p>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.65 }}
            className="text-sm max-w-2xl mx-auto leading-relaxed mb-9"
            style={{ color: c.textMuted }}
          >
            {isTh ? (
              <>
                คำนวณด้วยสูตรโหราศาสตร์จีนต้นฉบับ (รันผังดวงภาษาจีนแท้ครบทั้ง 8 โมดูล) พร้อมคำอธิบายภาษาไทยที่เข้าใจง่ายและกลมกลืนกับวัฒนธรรมไทย ดวงชะตาแสดงเพียงแนวโน้มและจังหวะ{' '}
                <strong style={{ color: c.textPrimary, fontWeight: 600 }}>
                  【意識】สติและการเลือกตัดสินใจ คือจุดเดียวที่เปลี่ยนทิศทางได้จริง
                </strong>
              </>
            ) : (
              <>
                統一立春換年、節氣換月、閏月月中分界，將 24 節氣、農民曆、八字藏干十神、紫微三方四正、三飛四化、五行納音、福星貴人生肖與九宮飛星整合在同一套可對帳的演算框架裡。命盤顯示傾向與時機，
                <strong style={{ color: c.textPrimary, fontWeight: 600 }}>【意識】覺察與選擇是唯一可改向的節點</strong>。
              </>
            )}
          </motion.p>

          {/* 即時宇宙時鐘（太陽黃經・24 節氣・12 地支・時辰與年飛星） */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.7 }}
            className="my-6 flex justify-center"
          >
            <CosmicClock compact />
          </motion.div>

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
                {isTh ? 'ผูกดวงคำนวณทันที' : '立即起盤演算'}
              </motion.button>
              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push('/heming')}
                className="px-7 py-3.5 font-medium text-sm sm:text-base tracking-widest rounded-full cursor-pointer"
                style={{ border: `1px solid ${c.goldLine}`, color: c.goldSolid, background: c.starBg }}
              >
                {isTh ? 'ผูกดวงคู่・ความสัมพันธ์' : '雙人／多維合盤'}
              </motion.button>
            </div>
            <div className="flex items-center gap-2 mt-1 flex-wrap justify-center">
              <span className="text-xs" style={{ color: c.textMuted }}>
                {isTh ? 'ใส่ DeepInfra Token ครั้งเดียวเพื่อเปิดใช้ AI:' : '放入 DeepInfra Token 一次即可啟用 AI 解讀：'}
              </span>
              <ApiKeyModal />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0, duration: 0.8 }}
            className="mt-11 max-w-3xl mx-auto"
          >
            <div className="text-[10px] tracking-[0.28em] uppercase mb-3" style={{ color: c.tagText }}>
              {isTh ? 'ครบ 8 โมดูลหลักทุกครั้งที่คำนวณ · ขาดไม่ได้แม้แต่ข้อเดียว' : '每次預測必含八大模組 · 缺一即補齊重發'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {MANDATORY_MODULES[lang].map((m, i) => (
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

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.8, duration: 1 }}
          className="absolute bottom-6 left-0 right-0 flex flex-col items-center gap-2 pointer-events-none"
        >
          <span className="text-[9px] tracking-[0.35em] uppercase" style={{ color: c.scrollText }}>
            {isTh ? 'เลื่อนลงดูโครงสร้าง' : '往下看因果架構'}
          </span>
          <motion.div
            animate={{ y: [0, 6, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
            className="w-px h-8"
            style={{ background: `linear-gradient(to bottom, ${c.scrollLine}, transparent)` }}
          />
        </motion.div>
      </section>

      {/* ══ 哲學核心 ═════════════════════════════════════════ */}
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
            <p className="text-[11px] tracking-[0.45em] uppercase mb-7" style={{ color: 'rgba(232,196,112,0.8)' }}>
              {isTh ? 'ชั้นแห่งสติ · ปรัชญาหลัก' : '意識層 · 核心思維'}
            </p>
            <blockquote
              className="font-bold leading-[1.35] mb-6"
              style={{
                fontSize: 'clamp(26px, 4.5vw, 52px)',
                color: '#f8f3e8',
                textShadow: '0 6px 32px rgba(0,0,0,0.45)',
              }}
            >
              {isTh ? (
                <>
                  ดวงชะตาแสดงเพียงแนวโน้มและจังหวะ
                  <br />
                  ไม่ได้กำหนดตอนจบของชีวิต
                </>
              ) : (
                <>
                  命盤顯示傾向與時機
                  <br />
                  不顯示結局
                </>
              )}
            </blockquote>
            <p
              className="text-sm sm:text-base max-w-2xl mx-auto leading-relaxed mb-10"
              style={{ color: 'rgba(241,234,220,0.84)' }}
            >
              {isTh
                ? 'โครงสร้างคือหลักกติกา ส่วนดวงชะตาคือกรณีเฉพาะบุคคล เมื่อเขียนกติกาชัดเจนก่อนอ่านดวง ทุกประโยคจึงมีเหตุผลรองรับ เป้าหมายของการพยากรณ์คือฝึกสติ—ชะลอและรอบคอบในจุด 化忌 (ฮว่าจี้) และเปิดรับโอกาสในจุด 化祿 (ฮว่าลู่)'
                : '架構是規則，命盤是個案。規則先獨立寫清楚，判讀才有意識——知道每句話的依據模組與時間層級，指不出依據的話不說。預測的真正用途是提高覺察：化忌落點先收斂，化祿流入先承接。'}
            </p>
          </FadeIn>
        </div>
      </section>

      {/* ══ 因果演算全鏈路 ═══════════════════════════════════ */}
      <section className="relative z-10 py-24 px-6">
        <WeakBoundary line={c.navBorder} />
        <div className="max-w-5xl mx-auto">
          <FadeIn className="text-center mb-14">
            <p className="text-[11px] tracking-[0.35em] uppercase mb-3" style={{ color: c.tagText }}>
              {isTh ? 'โครงสร้างการคำนวณทั้งระบบ' : '系統總架構 · 整個系統在轉動'}
            </p>
            <h2
              className={`grad-text ${theme === 'dark' ? 'grad-text-dark' : 'grad-text-light'} font-bold leading-tight mb-4`}
              style={{ fontSize: 'clamp(26px, 4.2vw, 46px)' }}
            >
              {isTh ? 'สายโซ่เหตุและผลจากฟ้าดินสู่การย้อนรอย 7 ขั้น' : '從天時到天缺地補人修與決策回溯'}
            </h2>
          </FadeIn>

          <div className="relative flex flex-col gap-4">
            {CAUSAL_CHAIN[lang].map((node, i) => (
              <FadeIn key={node.step} delay={i * 0.05}>
                <div
                  className="rounded-2xl p-5 sm:p-6 transition-all"
                  style={{ background: c.cardBg, border: `1px solid ${c.cardBorder}`, boxShadow: c.cardShadow }}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="flex items-center gap-3 sm:w-64 flex-shrink-0">
                      <span
                        className="px-2.5 h-10 min-w-[40px] rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0"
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

      {/* ══ 四大演算法深解 ═══════════════════════════════════ */}
      <section className="relative z-10 py-16 px-6" style={{ background: c.altSection }}>
        <WeakBoundary line={c.navBorder} />
        <div className="max-w-6xl mx-auto flex flex-col gap-24">
          {ALGORITHM_FEATURES[lang].map((feat, idx) => {
            const reversed = idx % 2 === 1;
            return (
              <div key={feat.tag} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <FadeIn className={`lg:col-span-6 ${reversed ? 'lg:order-2' : 'lg:order-1'}`}>
                  <div className="text-[11px] tracking-[0.28em] uppercase mb-3" style={{ color: c.tagText }}>
                    {feat.tag}
                  </div>
                  <h2
                    className={`grad-text ${theme === 'dark' ? 'grad-text-dark' : 'grad-text-light'} font-bold leading-tight whitespace-pre-line mb-3`}
                    style={{ fontSize: 'clamp(26px, 3.4vw, 40px)' }}
                  >
                    {feat.title}
                  </h2>
                  <p className="text-sm font-medium mb-5" style={{ color: c.goldSolid }}>
                    {feat.subtitle}
                  </p>
                  <ul className="space-y-3">
                    {feat.points.map(pt => (
                      <li key={pt} className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed" style={{ color: c.textSecond }}>
                        <span className="mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: c.goldSolid }} />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </FadeIn>

                <FadeIn delay={0.1} className={`lg:col-span-6 ${reversed ? 'lg:order-1' : 'lg:order-2'}`}>
                  <FeatureVisual index={idx} c={c} lang={lang} />
                </FadeIn>
              </div>
            );
          })}
        </div>
      </section>

      {/* ══ 多維合盤入口 ═════════════════════════════════════ */}
      <section className="relative z-10 py-24 px-6">
        <WeakBoundary line={c.navBorder} />
        <div className="max-w-5xl mx-auto">
          <FadeIn>
            <div
              className="rounded-3xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              style={{ background: c.cardBg, border: `1px solid ${c.niBorder}`, boxShadow: c.cardShadow }}
            >
              <div className="lg:col-span-7">
                <div className="text-[11px] tracking-[0.35em] uppercase mb-3" style={{ color: c.tagText }}>
                  {isTh ? 'ผูกดวงความสัมพันธ์หลายมิติ' : '關係因果 · 雙人／多維合盤'}
                </div>
                <h2
                  className={`grad-text ${theme === 'dark' ? 'grad-text-dark' : 'grad-text-light'} font-bold leading-tight mb-4`}
                  style={{ fontSize: 'clamp(24px, 3.5vw, 38px)' }}
                >
                  {isTh ? '人盤太歲入卦 × การโคจรพลังสองทาง' : '人盤太歲入卦 × 雙向三飛四化'}
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed mb-5" style={{ color: c.textSecond }}>
                  {isTh
                    ? 'ไม่ได้ดูแค่เรื่องคู่รัก แต่ตั้งจุดศูนย์กลางตามความสัมพันธ์จริง เพื่อดูว่าใครส่งโอกาส (化祿) และใครสร้างบททดสอบ (化忌) ให้กัน พร้อมตรวจปีสมพงษ์ 三合/六合 เพื่อวางขอบเขตการอยู่ร่วมกันอย่างเข้าใจ'
                    : '不只看感情，而是依真實關係立太極轉宮：檢視雙方宮干互飛四化（誰把資源送給誰、誰的壓力落在誰身上）、生肖三合團隊助力與六合一對一契合度，找到具體可行的相處與合作調整點。'}
                </p>
                <div className="flex flex-wrap gap-2 mb-6">
                  {(isTh
                    ? ['คู่ครอง/คนรัก', 'พ่อแม่/ผู้ใหญ่', 'พี่น้อง', 'หุ้นส่วน/เพื่อนร่วมงาน', 'เพื่อนสนิท']
                    : ['夫妻／伴侶', '父母／長輩', '兄弟姊妹', '合夥人／同事', '朋友']
                  ).map(rel => (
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
                  {isTh ? 'ไปหน้าผูกดวงคู่ →' : '進入多維合盤 →'}
                </motion.button>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-2.5">
                {[
                  {
                    tZh: '關係立太極轉宮',
                    dZh: '依關係角色定位對應宮位，不套用千篇一律模板',
                    tTh: 'ตั้งเรือนตามความสัมพันธ์จริง',
                    dTh: 'ปรับตำแหน่งเรือนตามบทบาทจริง ไม่ใช้คำทำนายสำเร็จรูป',
                  },
                  {
                    tZh: '雙向宮干飛化',
                    dZh: '拆解資源（化祿）、主導（化權）、修復（化科）、磨合（化忌）的雙向流向',
                    tTh: 'อ่านกระแสสี่พลังสองทาง',
                    dTh: 'ดูทั้งจุดที่เกื้อหนุนกันและจุดที่ต้องสื่อสารด้วยความอ่อนโยน',
                  },
                  {
                    tZh: '合盤貴人與補局',
                    dZh: '核對雙方地支是否互補三合局或六合，區分長期團隊與一對一合作',
                    tTh: 'ตรวจปีสมพงษ์ 三合 / 六合',
                    dTh: 'เช็กการเสริมพลังทีมระยะยาวและความลงตัวแบบหนึ่งต่อหนึ่ง',
                  },
                ].map(item => (
                  <div
                    key={item.tZh}
                    className="rounded-xl p-3.5"
                    style={{ background: c.featureBg, border: `1px solid ${c.featureBord}` }}
                  >
                    <div className="text-xs font-semibold mb-1" style={{ color: c.goldSolid }}>
                      ✦ {isTh ? item.tTh : item.tZh}
                    </div>
                    <div className="text-[11px] leading-relaxed" style={{ color: c.textMuted }}>
                      {isTh ? item.dTh : item.dZh}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ══ 最終 CTA ═════════════════════════════════════════ */}
      <section className="relative z-10 py-28 px-6 text-center" style={{ background: c.altSection }}>
        <WeakBoundary line={c.navBorder} />
        <FadeIn>
          <p className="text-[10px] tracking-[0.45em] uppercase mb-5" style={{ color: c.tagText }}>
            {isTh ? 'รู้เท่าทันด้วยสติ แล้วจึงเลือก' : '先覺察，再選擇'}
          </p>
          <h2
            className={`grad-text ${theme === 'dark' ? 'grad-text-dark' : 'grad-text-light'} font-bold mb-6 tracking-tight leading-tight`}
            style={{ fontSize: 'clamp(28px, 4.8vw, 52px)' }}
          >
            {isTh ? 'เริ่มต้นผูกดวง 8 โมดูลของคุณ' : '展開你的八大模組因果命盤'}
          </h2>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push('/chart')}
            className="px-14 py-4 font-semibold text-base tracking-widest rounded-full cursor-pointer"
            style={{ background: c.ctaBg, color: c.ctaText }}
          >
            {isTh ? 'ผูกดวงฟรีทันที' : '立即免費起盤'}
          </motion.button>
          <div className="mt-5 flex flex-wrap gap-3 justify-center">
            <motion.a
              href="/"
              whileHover={{ scale: 1.02 }}
              className="text-xs tracking-[0.15em] inline-flex items-center gap-2 px-4 py-2 rounded-full"
              style={{ color: c.goldSolid, border: `1px solid ${c.goldLine}`, textDecoration: 'none' }}
            >
              {isTh ? '🌐 หน้าเลือกภาษา & คู่มือ DeepInfra / ติดตั้งมือถือ' : '🌐 返回語言頁與 DeepInfra / 手機安裝教學'}
            </motion.a>
            <motion.a
              href="/knowledge"
              whileHover={{ scale: 1.02 }}
              className="text-xs tracking-[0.15em] inline-flex items-center gap-2 px-4 py-2 rounded-full"
              style={{ color: c.goldSolid, border: `1px solid ${c.goldLine}`, textDecoration: 'none' }}
            >
              {isTh ? '✦ คลังความรู้โหราศาสตร์ →' : '✦ 命理知識庫 →'}
            </motion.a>
            <motion.a
              href="/yinguo-mingli.html"
              whileHover={{ scale: 1.02 }}
              className="text-xs tracking-[0.15em] inline-flex items-center gap-2 px-4 py-2 rounded-full"
              style={{ color: c.goldSolid, border: `1px solid ${c.goldLine}`, textDecoration: 'none' }}
            >
              {isTh ? '⚡ เวอร์ชันไฟล์เดียวออฟไลน์ (單檔離線版 HTML) →' : '⚡ 單檔離線精簡版（因果命理系統 HTML）→'}
            </motion.a>
          </div>
        </FadeIn>
      </section>

      {/* ══ Footer（CC BY-NC-SA 4.0 ＋ 安全防詐與危機求助資源） ═══ */}
      <footer className="relative z-10 py-10 px-6" style={{ borderTop: `1px solid ${c.niCardBord}` }}>
        <div className="text-center max-w-3xl mx-auto space-y-2">
          <p className="text-[11px] tracking-wider" style={{ color: c.footerText }}>
            因果命理系統 · โหราศาสตร์แห่งเหตุและผล · Copyright © 2026 Jack Yang ·{' '}
            <a
              href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hant"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: c.goldSolid, textDecoration: 'underline' }}
            >
              CC BY-NC-SA 4.0（禁止商業使用）
            </a>
          </p>
          <p className="text-[10.5px] leading-relaxed" style={{ color: c.footerText }}>
            {isTh
              ? 'ระบบนี้ฟรีตลอดไป ไม่ขายเครื่องรางหรือบริการแก้ดวง ใครเรียกเก็บเงินหรือนัดพบในนามระบบนี้คือมิจฉาชีพ · หากกำลังเศร้ามากหรือคิดทำร้ายตัวเอง โปรดวางดวงไว้ก่อนและโทรสายด่วนสุขภาพจิต 1323 หรือฉุกเฉิน 1669 / 191'
              : '本系統永久免費，不推薦也不販售任何開運商品或付費改運，遇詐騙請撥 165 反詐騙專線。若你正處於嚴重情緒低潮或有輕生念頭，請先放下命盤：安心專線 1925、生命線 1995、張老師 1980；緊急危險請撥 119 或 110。'}
          </p>
          <p className="text-[10px] tracking-wider" style={{ color: c.footerText }}>
            <a href="/terms" style={{ color: c.footerText, textDecoration: 'underline' }}>
              {isTh ? 'ข้อกำหนดการใช้งาน' : '服務條款'}
            </a>
            {' · '}
            <a href="/privacy" style={{ color: c.footerText, textDecoration: 'underline' }}>
              {isTh ? 'นโยบายความเป็นส่วนตัว' : '隱私政策'}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
