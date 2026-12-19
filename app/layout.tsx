import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { LanguageProvider } from '@/components/LanguageProvider';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { SITE_URL } from '@/lib/site';

export const viewport: Viewport = {
  themeColor: '#020810',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: '因果命理系統 · โหราศาสตร์แห่งเหตุและผล（繁體中文 / ภาษาไทย）',
  description:
    'Jack Yang 設計之 MIT 開源非商業因果命理系統。支援繁體中文與泰文，整合 24 節氣、農民曆、八字藏干、紫微三方四正、三飛四化、五行納音、福星貴人生肖與九宮飛星。',
  keywords:
    '因果命理, 紫微斗數, 八字, 地支藏干, 五行納音, 三飛四化, 九宮飛星, โหราศาสตร์จีน, จื่อเวยโต่วซู่, โป๊ยหยี่สี่เถียว, DeepInfra',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: '因果命理',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-192.png',
  },
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: '因果命理系統 · โหราศาสตร์แห่งเหตุและผล',
    description:
      '命盤顯示傾向與時機，不顯示結局；意識覺察是因果鏈唯一可改向的節點。MIT 開源雙語（繁體中文 / ภาษาไทย）系統。',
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
            __html: `(function(){try{var t=localStorage.getItem('ziwei-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);else document.documentElement.setAttribute('data-theme','dark');var l=localStorage.getItem('ziwei-lang');if(l==='th')document.documentElement.lang='th';}catch(e){}})();`,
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
        <ThemeProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
