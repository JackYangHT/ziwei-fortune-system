'use client';

import Link from 'next/link';
import LanguageToggle from './LanguageToggle';
import { useLanguage } from './LanguageProvider';

export default function BilingualPageBar({
  titleZh,
  titleTh,
  rightHref,
  rightLabelZh,
  rightLabelTh,
}: {
  titleZh: string;
  titleTh: string;
  rightHref?: string;
  rightLabelZh?: string;
  rightLabelTh?: string;
}) {
  const { lang } = useLanguage();
  const isTh = lang === 'th';

  return (
    <header
      className="sticky top-0 z-40 px-4 sm:px-6 py-3 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar"
      style={{
        background: 'var(--bg-0, var(--bg-page))',
        borderBottom: '1px solid rgba(184,146,42,0.18)',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-x pan-y',
      }}
    >
      <Link
        href="/home"
        className="flex-shrink-0 whitespace-nowrap text-xs no-underline"
        style={{ color: 'var(--ac)', letterSpacing: isTh ? '0.04em' : '0.2em' }}
      >
        {isTh ? '‹ หน้าแรก' : '‹ 返回首頁'}
      </Link>
      <div
        className="text-xs font-medium truncate"
        style={{ color: 'var(--tx-2)', letterSpacing: isTh ? '0.04em' : '0.16em' }}
      >
        {isTh ? titleTh : titleZh}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <LanguageToggle compact />
        {rightHref && (
          <Link
            href={rightHref}
            className="flex-shrink-0 whitespace-nowrap text-xs no-underline"
            style={{ color: 'var(--ac)', letterSpacing: isTh ? '0.04em' : '0.15em' }}
          >
            {isTh ? rightLabelTh : rightLabelZh}
          </Link>
        )}
      </div>
    </header>
  );
}
