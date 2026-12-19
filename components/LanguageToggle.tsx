'use client';

import { motion } from 'framer-motion';
import { useLanguage } from './LanguageProvider';
import { useTheme } from './ThemeProvider';

export default function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { lang, toggleLang } = useLanguage();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const goldColor = isDark ? '#d4a843' : '#8b6410';
  const borderColor = isDark ? 'rgba(212,168,67,0.35)' : 'rgba(140,100,20,0.35)';
  const bg = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,252,242,0.85)';

  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      onClick={toggleLang}
      aria-label={lang === 'zh-TW' ? '切換至泰文 / Switch to Thai' : 'สลับเป็นภาษาจีนตัวเต็ม / 切換至繁體中文'}
      title={lang === 'zh-TW' ? '切換語言：繁體中文 / ภาษาไทย' : 'เปลี่ยนภาษา: ภาษาไทย / 繁體中文'}
      className="flex-shrink-0 whitespace-nowrap flex items-center gap-1.5 rounded-full cursor-pointer transition-all"
      style={{
        padding: compact ? '4px 10px' : '5px 12px',
        fontSize: compact ? '11px' : '12px',
        border: `1px solid ${borderColor}`,
        background: bg,
        color: goldColor,
        fontWeight: 500,
      }}
    >
      <span>{lang === 'zh-TW' ? '🇹🇼 繁中' : '🇹🇭 ไทย'}</span>
      <span style={{ opacity: 0.55, fontSize: '10px' }}>⇄</span>
      <span style={{ opacity: 0.72, fontSize: '10px' }}>{lang === 'zh-TW' ? 'ไทย' : '繁中'}</span>
    </motion.button>
  );
}
