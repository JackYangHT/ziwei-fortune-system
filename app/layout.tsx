import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: '因果命理 · 八大模組全鏈演算系統（紫微・八字・九宮飛星）',
  description:
    '先看天時，再看個人。整合 24 節氣、農民曆、八字藏干十神、紫微三方四正、三飛四化、五行納音、福星貴人生肖與九宮飛星，只講今生因果與意識覺察的驗證閉環命理系統。',
  keywords:
    '因果命理, 紫微斗數, 八字, 地支藏干, 五行納音, 三飛四化, 三合局, 九宮飛星, 24節氣, 農民曆, 貴人生肖, 驗證閉環',
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: '因果命理 · 八大模組全鏈演算系統',
    description:
      '命盤顯示傾向與時機，不顯示結局；意識覺察是因果鏈唯一可改向的節點。整合八大模組與固定權重衝突裁決。',
    url: SITE_URL,
    siteName: '因果命理系統',
    locale: 'zh_TW',
    type: 'website',
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION || undefined,
    other: {
      'msvalidate.01': process.env.NEXT_PUBLIC_BING_VERIFICATION || '808FFC6023A2C359B375DD860FEDA856',
      'baidu-site-verification': process.env.NEXT_PUBLIC_BAIDU_VERIFICATION || '',
      '360-site-verification': process.env.NEXT_PUBLIC_360_VERIFICATION || '',
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('ziwei-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);else document.documentElement.setAttribute('data-theme','dark');}catch(e){}})();`,
          }}
        />
        {process.env.NODE_ENV === 'development' && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){try{if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister();});});}if('caches' in window){caches.keys().then(function(ks){ks.forEach(function(k){caches.delete(k);});});}}catch(e){}})();`,
            }}
          />
        )}
      </head>
      <body className="min-h-screen">
        <ThemeProvider>{children}</ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
