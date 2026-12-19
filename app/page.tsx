'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import StarField from '@/components/StarField';
import ApiKeyModal from '@/components/ApiKeyModal';
import { useTheme } from '@/components/ThemeProvider';
import { useLanguage, type AppLanguage } from '@/components/LanguageProvider';
import { loadClientAiSettings } from '@/lib/ai-client';

function ThemeSwitchPill() {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={toggle}
      className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs cursor-pointer transition-all"
      style={{
        border: `1px solid ${isDark ? 'rgba(212,168,67,0.35)' : 'rgba(140,100,20,0.35)'}`,
        background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,252,242,0.9)',
        color: isDark ? '#e8cc84' : '#7b520d',
      }}
    >
      <span>{isDark ? '🌙 暗色 / โหมดมืด' : '☀️ 亮色 / โหมดสว่าง'}</span>
    </button>
  );
}

const GUIDE_CONTENT = {
  'zh-TW': {
    badge: 'Jack Yang 設計 · MIT 開源非商業系統 · 雙語入口',
    title: '選擇你的語言與地區',
    subtitle: '繁體中文（台灣 / 華語） · ภาษาไทย（ประเทศไทย）',
    openSourceTitle: '開源非商業說明（為什麼需要自備 API Token？）',
    openSourceBody:
      '本因果命理系統由 Jack Yang 設計並以 MIT 開源授權釋出，純屬非商業研究與個人自我覺察使用，因此系統本身沒有附加付費 AI 算力。排盤本身完全免費；若要啟用「AI 深度解盤、合盤辨證與每日九段預測」，只需自行準備算力 Token。',
    tokenTitle: '如何購買與設定 DeepInfra 算力（只需 $5 USD）',
    tokenSteps: [
      '前往 DeepInfra 官方網站（deepinfra.com）註冊帳號，並儲值 $5 USD 購買算力額度（DeepSeek 模型極省，個人日常使用可用很久）。',
      '在 DeepInfra 後台建立一組新的 API Token（金鑰）。',
      '回到本頁或首頁右上角，點開「🔑 API 設定」貼上剛剛複製的 Token 並按下保存——只要輸入這一次，之後你的手機或電腦瀏覽器會自動記住！',
    ],
    tokenWarningTitle: '⚠️ 非常重要：建立 Token 時務必當場複製並記錄！',
    tokenWarningBody:
      '在 DeepInfra 按下建立 Token 後，畫面上只會顯示這一次完整金鑰。請務必立刻複製並記錄到記事本或直接貼入下方的「API 設定」；一旦關閉或離開該頁面，將無法再看見原本的 Token。',
    tokenCtaLabel: '步驟完成後，直接在此貼上並記住 Token：',
    tokenReadyText: '✓ 偵測到你的裝置已記住 API Token，直接選擇語言進入即可！',
    installTitle: '把本系統加到手機主畫面（像 App 一樣點開即用）',
    androidTitle: 'Android 手機（Chrome 瀏覽器）',
    androidSteps: [
      '用 Chrome 瀏覽器開啟本網站。',
      '點擊畫面右上角的「三個點（⋮）」選單圖示。',
      '選擇「下載／安裝應用程式」或「加到主畫面」，就會在手機桌面建立捷徑圖示。',
    ],
    iosTitle: 'iPhone（請務必使用 Safari 瀏覽器）',
    iosSteps: [
      '請使用 iPhone 內建的 Safari 瀏覽器開啟本網站。',
      '點擊螢幕最下方的「分享鍵（方框加向上箭頭 □↑）」。',
      '往下滑動選單，點擊「加入主畫面」並按「新增」，就會像一般 App 一樣留在你的手機螢幕上！',
    ],
    thaiNoteTitle: '關於泰語版本（ภาษาไทย）設計原則',
    thaiNoteBody:
      '泰語版完整沿用原始中文八大模組因果演算法（24 節氣、農民曆、八字藏干、紫微三方四正、三飛四化、五行納音、福星貴人生肖、九宮飛星），盤面保留正統中文核心運算，AI 則以融入泰國文化且親切易懂的泰語解說；遇到泰語沒有對應的專有名詞時，保留中文並附上泰文拼音（คำทับศัพท์）。',
    enterZh: '進入繁體中文首頁 →',
    enterTh: 'เข้าสู่หน้าแรกภาษาไทย →',
    directChart: '或直接前往排盤頁',
  },
  th: {
    badge: 'ออกแบบโดย Jack Yang · โอเพนซอร์ส MIT ไม่แสวงหาผลกำไร · เลือกภาษา',
    title: 'เลือกประเทศและภาษาที่ต้องการใช้งาน',
    subtitle: 'ภาษาไทย（ประเทศไทย） · 繁體中文（台灣 / 華語）',
    openSourceTitle: 'โครงการโอเพนซอร์สเพื่อการศึกษา (ไม่แสวงหาผลกำไร)',
    openSourceBody:
      'ระบบโหราศาสตร์แห่งเหตุและผลนี้ออกแบบโดย Jack Yang และเผยแพร่แบบ MIT Open Source ไม่ใช้เพื่อการพาณิชย์ จึงไม่ได้ผูกโควต้าพลังประมวลผล AI (Token) ไว้ในตัวระบบ คุณสามารถผูกดวงได้ฟรีตลอดชีพ และหากต้องการใช้ AI ช่วยวิเคราะห์เจาะลึก เพียงเติมเครดิต Token ของคุณเอง',
    tokenTitle: 'วิธีเติมพลังประมวลผล AI ผ่าน DeepInfra (เริ่มต้นเพียง $5 USD)',
    tokenSteps: [
      'สมัครบัญชีที่เว็บไซต์ DeepInfra (deepinfra.com) และเติมเครดิต $5 USD เพื่อซื้อ Token (โมเดล DeepSeek ประหยัดมาก ใช้ส่วนตัวได้นานมากครับ)',
      'เข้าไปสร้าง API Token ใหม่ในหน้า Dashboard ของ DeepInfra',
      'นำ Token ที่คัดลอกไว้มาวางในปุ่ม「🔑 ตั้งค่า API」ด้านล่างหรือมุมขวาบนของหน้าแรกแล้วกดบันทึก — ใส่เพียงครั้งเดียว มือถือของคุณจะจดจำไว้ให้โดยอัตโนมัติ!',
    ],
    tokenWarningTitle: '⚠️ สำคัญมาก: ตอนสร้าง Token ต้องคัดลอกและจดบันทึกไว้ทันที!',
    tokenWarningBody:
      'เมื่อกดสร้าง Token ใน DeepInfra ระบบจะแสดงรหัสเต็มให้เห็นเพียงครั้งเดียวเท่านั้น กรุณาคัดลอกและจดเก็บไว้ทันที (หรือนำมาวางในปุ่มตั้งค่า API ด้านล่างเลย) เพราะหากปิดหน้าต่างไปแล้วจะไม่สามารถกลับมาดูรหัสเดิมได้อีก',
    tokenCtaLabel: 'วางและบันทึก DeepInfra Token ครั้งเดียวตรงนี้ได้เลย:',
    tokenReadyText: '✓ เครื่องนี้บันทึก API Token เรียบร้อยแล้ว เลือกภาษาแล้วเข้าใช้งานได้เลยครับ!',
    installTitle: 'วิธีเพิ่มลงหน้าจอมือถือ (ใช้งานสะดวกเหมือนแอปพลิเคชัน)',
    androidTitle: 'มือถือ Android (เบราว์เซอร์ Chrome)',
    androidSteps: [
      'เปิดเว็บไซต์นี้ด้วยเบราว์เซอร์ Chrome',
      'กดปุ่ม「จุดสามจุด (⋮)」ที่มุมขวาบนของหน้าจอ',
      'เลือก「ติดตั้งแอป / ดาวน์โหลด」หรือ「เพิ่มลงในหน้าจอหลัก (Add to Home screen)」เพื่อสร้างทางลัดไว้บนหน้าจอ',
    ],
    iosTitle: 'มือถือ iPhone (ต้องเปิดด้วย Safari)',
    iosSteps: [
      'เปิดเว็บไซต์นี้ผ่านแอป Safari บน iPhone ของคุณ',
      'กดปุ่ม「แชร์ (Share □↑)」ที่แถบด้านล่างของหน้าจอ',
      'เลื่อนลงมาด้านล่างแล้วเลือก「เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)」แอปจะไปอยู่บนหน้าจอมือถือของคุณทันที!',
    ],
    thaiNoteTitle: 'หลักการทำงานของเวอร์ชันภาษาไทย (คงสูตรคำนวณจีนต้นฉบับ)',
    thaiNoteBody:
      'เวอร์ชันภาษาไทยยังคงใช้หลักคำนวณโหราศาสตร์จีนต้นฉบับครบทั้ง 8 โมดูล (24 節氣, 農民曆, 八字藏干, 紫微三方四正, 三飛四化, 五行納音, 福星貴人生肖, 九宮飛星) โดยรันผังดวงภาษาจีนแท้เพื่อความแม่นยำ แล้วให้ AI อธิบายเป็นภาษาไทยที่กลมกลืนกับวัฒนธรรมไทย หากคำศัพท์เฉพาะใดไม่มีในภาษาไทย จะคงอักษรจีนพร้อมคำอ่านทับศัพท์ภาษาไทยและคำอธิบายที่เข้าใจง่าย',
    enterZh: '進入繁體中文首頁 →',
    enterTh: 'เข้าสู่หน้าแรกภาษาไทย →',
    directChart: 'หรือไปหน้าผูกดวงทันที',
  },
} as const;

export default function LanguageLandingPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { lang, setLang } = useLanguage();
  const isDark = theme === 'dark';

  const [previewLang, setPreviewLang] = useState<AppLanguage>('zh-TW');
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    setPreviewLang(lang);
  }, [lang]);

  useEffect(() => {
    const syncKey = () => {
      const cfg = loadClientAiSettings();
      setHasApiKey(Boolean(cfg?.apiKey));
    };
    syncKey();
    window.addEventListener('ziwei-ai-config-changed', syncKey);
    return () => window.removeEventListener('ziwei-ai-config-changed', syncKey);
  }, []);

  const bgBase = isDark ? '#020810' : '#f5efe0';
  const gold = isDark ? '#d4a843' : '#8b6410';
  const goldLine = isDark ? 'rgba(212,168,67,0.4)' : 'rgba(140,100,20,0.4)';
  const cardBg = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.9)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(200,160,60,0.28)';
  const textPrimary = isDark ? '#eef3fa' : '#1a1d24';
  const textSecond = isDark ? '#c0cee6' : '#3a3f4a';
  const textMuted = isDark ? '#9db0d0' : '#5a6275';

  useLayoutEffect(() => {
    document.documentElement.style.background = bgBase;
    document.body.style.background = bgBase;
    return () => {
      document.documentElement.style.background = '';
      document.body.style.background = '';
    };
  }, [bgBase]);

  const handleChooseLanguage = (chosen: AppLanguage, targetPath = '/home') => {
    setLang(chosen);
    router.push(targetPath);
  };

  const t = GUIDE_CONTENT[previewLang];

  return (
    <div style={{ background: bgBase, minHeight: '100dvh', transition: 'background 0.35s ease' }} className="relative overflow-x-hidden">
      <StarField />

      {/* 背景柔和光暈 */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[480px] rounded-full"
          style={{
            background: `radial-gradient(ellipse, ${isDark ? 'rgba(212,168,67,0.08)' : 'rgba(180,140,40,0.08)'} 0%, transparent 70%)`,
          }}
        />
        <div
          className="absolute bottom-0 right-1/4 w-[520px] h-[360px] rounded-full"
          style={{
            background: `radial-gradient(ellipse, ${isDark ? 'rgba(56,189,248,0.08)' : 'rgba(58,90,130,0.06)'} 0%, transparent 70%)`,
          }}
        />
      </div>

      {/* 頂部精簡列 */}
      <header className="relative z-20 max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex items-center justify-between gap-2 flex-wrap">
        <div className="text-xs font-semibold tracking-[0.22em]" style={{ color: gold }}>
          因果命理系統 · โหราศาสตร์แห่งเหตุและผล
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div
            className="flex items-center rounded-full p-0.5 text-xs"
            style={{
              background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.85)',
              border: `1px solid ${goldLine}`,
            }}
          >
            <button
              type="button"
              onClick={() => {
                setPreviewLang('zh-TW');
                setLang('zh-TW');
              }}
              className="px-3 py-1 rounded-full cursor-pointer transition-all"
              style={{
                background: previewLang === 'zh-TW' ? 'rgba(212,168,67,0.22)' : 'transparent',
                color: previewLang === 'zh-TW' ? gold : textMuted,
                fontWeight: previewLang === 'zh-TW' ? 600 : 400,
              }}
            >
              🇹🇼 繁體中文
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewLang('th');
                setLang('th');
              }}
              className="px-3 py-1 rounded-full cursor-pointer transition-all"
              style={{
                background: previewLang === 'th' ? 'rgba(212,168,67,0.22)' : 'transparent',
                color: previewLang === 'th' ? gold : textMuted,
                fontWeight: previewLang === 'th' ? 600 : 400,
              }}
            >
              🇹🇭 ภาษาไทย
            </button>
          </div>
          <ThemeSwitchPill />
        </div>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-20">
        {/* ══ 1. 國家／語言選擇入口 ═══════════════════════════ */}
        <section className="text-center mb-10">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-block text-[11px] tracking-[0.22em] px-4 py-1.5 rounded-full mb-5"
            style={{
              background: isDark ? 'rgba(212,168,67,0.10)' : 'rgba(255,252,242,0.9)',
              border: `1px solid ${goldLine}`,
              color: gold,
            }}
          >
            {t.badge}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08 }}
            className={`grad-text ${isDark ? 'grad-text-dark' : 'grad-text-light'} font-bold leading-tight mb-3`}
            style={{ fontSize: 'clamp(30px, 5.8vw, 58px)' }}
          >
            {t.title}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.16 }}
            className="text-sm sm:text-base mb-8"
            style={{ color: textMuted }}
          >
            {t.subtitle}
          </motion.p>

          {/* 兩國語言選擇大卡片 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 max-w-4xl mx-auto text-left">
            {/* 繁體中文卡片 */}
            <motion.div
              whileHover={{ y: -3 }}
              className="rounded-2xl p-6 flex flex-col justify-between gap-4 transition-all"
              style={{
                background: cardBg,
                border: `1.5px solid ${previewLang === 'zh-TW' ? gold : cardBorder}`,
                boxShadow: isDark ? '0 8px 32px rgba(0,0,0,0.45)' : '0 8px 24px rgba(140,100,20,0.12)',
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xl" aria-hidden="true">🇹🇼</span>
                  <span
                    className="text-[10px] px-2.5 py-0.5 rounded-full font-medium"
                    style={{ background: 'rgba(212,168,67,0.14)', color: gold }}
                  >
                    Traditional Chinese
                  </span>
                </div>
                <h2 className="text-xl font-bold mb-1.5" style={{ color: textPrimary }}>
                  繁體中文（台灣 / 華語）
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: textSecond }}>
                  完整八大模組因果推演（24 節氣、農民曆、八字藏干十神、紫微三方四正、三飛四化、五行納音、福星貴人生肖、九宮飛星），只講今生因果與意識覺察。
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleChooseLanguage('zh-TW', '/home')}
                  className="flex-1 py-3 px-5 rounded-full text-sm font-semibold tracking-wider cursor-pointer transition-all"
                  style={{
                    background: isDark
                      ? 'linear-gradient(135deg,#b8892a,#f0d070,#b8892a)'
                      : 'linear-gradient(135deg,#6a4206,#9a6810,#6a4206)',
                    color: isDark ? '#08080a' : '#f8f3e8',
                  }}
                >
                  進入繁體中文首頁 →
                </button>
                <button
                  type="button"
                  onClick={() => handleChooseLanguage('zh-TW', '/chart')}
                  className="py-3 px-4 rounded-full text-xs font-medium cursor-pointer whitespace-nowrap"
                  style={{ border: `1px solid ${goldLine}`, color: gold }}
                >
                  直接起盤
                </button>
              </div>
            </motion.div>

            {/* 泰文卡片 */}
            <motion.div
              whileHover={{ y: -3 }}
              className="rounded-2xl p-6 flex flex-col justify-between gap-4 transition-all"
              style={{
                background: cardBg,
                border: `1.5px solid ${previewLang === 'th' ? gold : cardBorder}`,
                boxShadow: isDark ? '0 8px 32px rgba(0,0,0,0.45)' : '0 8px 24px rgba(140,100,20,0.12)',
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xl" aria-hidden="true">🇹🇭</span>
                  <span
                    className="text-[10px] px-2.5 py-0.5 rounded-full font-medium"
                    style={{ background: 'rgba(56,189,248,0.14)', color: isDark ? '#38bdf8' : '#0369a1' }}
                  >
                    Thai Edition · ภาษาไทย
                  </span>
                </div>
                <h2 className="text-xl font-bold mb-1.5" style={{ color: textPrimary }}>
                  ภาษาไทย（ประเทศไทย）
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: textSecond }}>
                  ใช้สูตรคำนวณโหราศาสตร์จีนต้นฉบับครบ 8 โมดูล (รันผังดวงภาษาจีนแท้เพื่อความแม่นยำ) พร้อมคำอธิบายภาษาไทยที่กลมกลืนกับวัฒนธรรมไทย และใส่คำอ่านทับศัพท์ภาษาไทยสำหรับศัพท์จีนเฉพาะทาง
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleChooseLanguage('th', '/home')}
                  className="flex-1 py-3 px-5 rounded-full text-sm font-semibold tracking-wide cursor-pointer transition-all"
                  style={{
                    background: isDark
                      ? 'linear-gradient(135deg,#0ea5e9,#38bdf8,#0284c7)'
                      : 'linear-gradient(135deg,#0369a1,#0284c7,#0369a1)',
                    color: '#ffffff',
                  }}
                >
                  เข้าสู่หน้าแรกภาษาไทย →
                </button>
                <button
                  type="button"
                  onClick={() => handleChooseLanguage('th', '/chart')}
                  className="py-3 px-4 rounded-full text-xs font-medium cursor-pointer whitespace-nowrap"
                  style={{ border: `1px solid ${goldLine}`, color: gold }}
                >
                  ผูกดวงเลย
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ══ 2. 開源非商業 & DeepInfra $5 USD Token 指南 ══════ */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-8">
          <div
            className="lg:col-span-7 rounded-2xl p-6 flex flex-col gap-4"
            style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
          >
            <div>
              <div className="text-[11px] font-semibold tracking-widest uppercase mb-1.5" style={{ color: gold }}>
                CC BY-NC-SA 4.0 · Open Source · Non-Commercial
              </div>
              <h3 className="text-base sm:text-lg font-bold mb-2" style={{ color: textPrimary }}>
                {t.openSourceTitle}
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: textSecond }}>
                {t.openSourceBody}
              </p>
            </div>

            <div className="pt-3" style={{ borderTop: `1px solid ${cardBorder}` }}>
              <h4 className="text-sm sm:text-base font-bold mb-3" style={{ color: gold }}>
                🔑 {t.tokenTitle}
              </h4>
              <ol className="space-y-2.5 text-xs sm:text-sm leading-relaxed" style={{ color: textSecond }}>
                {t.tokenSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5"
                      style={{ background: 'rgba(212,168,67,0.18)', color: gold }}
                    >
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              {/* ⚠️ 建立 Token 必須當場記錄的醒目警告 */}
              <div
                className="mt-4 rounded-xl p-4"
                style={{
                  background: isDark ? 'rgba(245,158,11,0.12)' : 'rgba(245,158,11,0.10)',
                  border: '1px solid rgba(245,158,11,0.45)',
                }}
              >
                <div className="text-xs sm:text-sm font-bold mb-1" style={{ color: isDark ? '#fbbf24' : '#b45309' }}>
                  {t.tokenWarningTitle}
                </div>
                <p className="text-xs leading-relaxed" style={{ color: textSecond }}>
                  {t.tokenWarningBody}
                </p>
              </div>

              {/* 快捷按鈕：前往 DeepInfra + 立即貼上並儲存 Token */}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <a
                  href="https://deepinfra.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold px-4 py-2 rounded-full transition-all"
                  style={{
                    border: `1px solid ${goldLine}`,
                    color: gold,
                    textDecoration: 'none',
                  }}
                >
                  ↗ DeepInfra ($5 USD)
                </a>
                <ApiKeyModal />
              </div>

              <p className="text-[11px] mt-2.5" style={{ color: hasApiKey ? '#10b981' : textMuted }}>
                {hasApiKey ? t.tokenReadyText : t.tokenCtaLabel}
              </p>
            </div>
          </div>

          {/* ══ 3. 手機安裝到主畫面指南（Android & iPhone Safari） ══ */}
          <div
            className="lg:col-span-5 rounded-2xl p-6 flex flex-col justify-between gap-4"
            style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
          >
            <div>
              <div className="text-[11px] font-semibold tracking-widest uppercase mb-1.5" style={{ color: '#38bdf8' }}>
                Mobile Shortcut · PWA
              </div>
              <h3 className="text-base sm:text-lg font-bold mb-4" style={{ color: textPrimary }}>
                📱 {t.installTitle}
              </h3>

              {/* Android */}
              <div
                className="rounded-xl p-4 mb-3.5"
                style={{
                  background: isDark ? 'rgba(16,185,129,0.07)' : 'rgba(16,185,129,0.06)',
                  border: '1px solid rgba(16,185,129,0.28)',
                }}
              >
                <div className="text-xs sm:text-sm font-bold mb-2" style={{ color: isDark ? '#34d399' : '#047857' }}>
                  🤖 {t.androidTitle}
                </div>
                <ol className="space-y-1.5 text-xs leading-relaxed" style={{ color: textSecond }}>
                  {t.androidSteps.map((s, i) => (
                    <li key={i}>
                      {i + 1}. {s}
                    </li>
                  ))}
                </ol>
              </div>

              {/* iPhone Safari */}
              <div
                className="rounded-xl p-4"
                style={{
                  background: isDark ? 'rgba(56,189,248,0.08)' : 'rgba(56,189,248,0.07)',
                  border: '1px solid rgba(56,189,248,0.30)',
                }}
              >
                <div className="text-xs sm:text-sm font-bold mb-2" style={{ color: isDark ? '#38bdf8' : '#0369a1' }}>
                  🍎 {t.iosTitle}
                </div>
                <ol className="space-y-1.5 text-xs leading-relaxed" style={{ color: textSecond }}>
                  {t.iosSteps.map((s, i) => (
                    <li key={i}>
                      {i + 1}. {s}
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* 泰語版本原則卡片 */}
            <div
              className="rounded-xl p-3.5"
              style={{
                background: isDark ? 'rgba(212,168,67,0.07)' : 'rgba(255,252,242,0.9)',
                border: `1px solid ${goldLine}`,
              }}
            >
              <div className="text-xs font-bold mb-1" style={{ color: gold }}>
                🌏 {t.thaiNoteTitle}
              </div>
              <p className="text-[11.5px] leading-relaxed" style={{ color: textSecond }}>
                {t.thaiNoteBody}
              </p>
            </div>
          </div>
        </section>

        {/* 安全防詐與情緒危機提醒 */}
        <section
          className="rounded-2xl p-4 sm:p-5 mb-6 text-xs leading-relaxed space-y-1.5"
          style={{
            background: isDark ? 'rgba(244,63,94,0.06)' : 'rgba(244,63,94,0.05)',
            border: '1px solid rgba(244,63,94,0.28)',
            color: textSecond,
          }}
        >
          <div className="font-bold" style={{ color: isDark ? '#fda4af' : '#be123c' }}>
            {previewLang === 'th'
              ? '🛡️ คำเตือนความปลอดภัยและป้องกันมิจฉาชีพ (ฟรีตลอดไป・ห้ามใช้เชิงพาณิชย์)'
              : '🛡️ 安全提醒與防詐騙聲明（本系統永久免費・嚴禁商業收費）'}
          </div>
          <p>
            {previewLang === 'th'
              ? 'ระบบนี้ฟรีตลอดไป ไม่ขายเครื่องรางหรือบริการแก้ดวง ใครเรียกเก็บเงิน โอนเงิน หรือนัดพบเพื่อแก้ดวงในนามระบบนี้คือมิจฉาชีพ · หากกำลังเศร้ามากหรือมีความคิดทำร้ายตัวเอง โปรดวางดวงไว้ก่อนและโทรสายด่วนสุขภาพจิต 1323 หรือฉุกเฉิน 1669 / 191'
              : '本系統永久免費且不推薦任何開運商品或付費服務；任何人以本系統名義收費、要求匯款或見面改運皆屬詐騙，請撥 165 反詐騙專線。若你正處於情緒低潮或有輕生念頭，請先放下命盤：安心專線 1925、生命線 1995、張老師 1980；緊急請撥 119 或 110。'}
          </p>
        </section>

        {/* Footer */}
        <footer className="text-center pt-4 space-y-2" style={{ borderTop: `1px solid ${cardBorder}` }}>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
            <a
              href="/yinguo-mingli.html"
              style={{ color: gold, textDecoration: 'underline' }}
            >
              {previewLang === 'th'
                ? '⚡ เปิดเวอร์ชันไฟล์เดียวออฟไลน์ (單檔 HTML App)'
                : '⚡ 開啟單檔離線精簡版（因果命理系統 HTML）'}
            </a>
            <span style={{ color: textMuted }}>·</span>
            <a
              href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hant"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: gold, textDecoration: 'underline' }}
            >
              CC BY-NC-SA 4.0（禁止商業使用）
            </a>
          </div>
          <p className="text-[11px] tracking-wider" style={{ color: textMuted }}>
            因果命理系統 · โหราศาสตร์แห่งเหตุและผล · Copyright © 2026 Jack Yang
          </p>
        </footer>
      </main>
    </div>
  );
}
