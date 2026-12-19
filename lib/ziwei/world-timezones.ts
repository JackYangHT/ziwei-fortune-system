export interface WorldTimezoneOption {
  id: string;
  /** 對應 UTC 偏移分鐘數（東正西負；中國/台灣 = 480，泰國 = 420） */
  utcOffsetMinutes: number;
  /** 中央經線（度） */
  longitude: number;
  /** 儲存於表單 province 欄位的精簡名稱（向後相容既有檔案與分享連結） */
  storageName: string;
  labelZh: string;
  labelTh: string;
  group: 'primary' | 'asia' | 'europe_africa' | 'americas';
}

export const WORLD_TIMEZONES: readonly WorldTimezoneOption[] = [
  // ── 常用國家（各僅需單一標準時間，不拆省市） ──
  {
    id: 'TH',
    utcOffsetMinutes: 420,
    longitude: 105,
    storageName: '泰國',
    labelZh: '🇹🇭 泰國（UTC+7）',
    labelTh: '🇹🇭 ประเทศไทย (UTC+7)',
    group: 'primary',
  },
  {
    id: 'TW',
    utcOffsetMinutes: 480,
    longitude: 120,
    storageName: '台灣',
    labelZh: '🇹🇼 台灣（UTC+8）',
    labelTh: '🇹🇼 ไต้หวัน (UTC+8)',
    group: 'primary',
  },
  {
    id: 'CN',
    utcOffsetMinutes: 480,
    longitude: 120,
    storageName: '中國',
    labelZh: '🇨🇳 中國（UTC+8 · 紫微／八字基準時區）',
    labelTh: '🇨🇳 จีน (UTC+8 · เวลามาตรฐานจื่อเวย/ปาจื้อ)',
    group: 'primary',
  },

  // ── 亞太地區（涵蓋全部亞太時區） ──
  {
    id: 'HK_SG_MY',
    utcOffsetMinutes: 480,
    longitude: 120,
    storageName: '港澳新馬',
    labelZh: '🇭🇰 香港／澳門／新加坡／馬來西亞／菲律賓（UTC+8）',
    labelTh: '🇸🇬 ฮ่องกง / มาเก๊า / สิงคโปร์ / มาเลเซีย / ฟิลิปปินส์ (UTC+8)',
    group: 'asia',
  },
  {
    id: 'VN_IDW',
    utcOffsetMinutes: 420,
    longitude: 105,
    storageName: '越南／印尼西部',
    labelZh: '🇻🇳 越南／柬埔寨／寮國／印尼西部（UTC+7）',
    labelTh: '🇻🇳 เวียดนาม / กัมพูชา / ลาว / อินโดนีเซียตะวันตก (UTC+7)',
    group: 'asia',
  },
  {
    id: 'JP_KR',
    utcOffsetMinutes: 540,
    longitude: 135,
    storageName: '日本／韓國',
    labelZh: '🇯🇵 日本／韓國（UTC+9）',
    labelTh: '🇯🇵 ญี่ปุ่น / เกาหลีใต้ (UTC+9)',
    group: 'asia',
  },
  {
    id: 'MM',
    utcOffsetMinutes: 390,
    longitude: 97.5,
    storageName: '緬甸',
    labelZh: '🇲🇲 緬甸（UTC+6:30）',
    labelTh: '🇲🇲 เมียนมา (UTC+6:30)',
    group: 'asia',
  },
  {
    id: 'BD',
    utcOffsetMinutes: 360,
    longitude: 90,
    storageName: '孟加拉',
    labelZh: '🇧🇩 孟加拉／哈薩克（UTC+6）',
    labelTh: '🇧🇩 บังกลาเทศ / คาซัคสถาน (UTC+6)',
    group: 'asia',
  },
  {
    id: 'NP',
    utcOffsetMinutes: 345,
    longitude: 86.25,
    storageName: '尼泊爾',
    labelZh: '🇳🇵 尼泊爾（UTC+5:45）',
    labelTh: '🇳🇵 เนปาล (UTC+5:45)',
    group: 'asia',
  },
  {
    id: 'IN',
    utcOffsetMinutes: 330,
    longitude: 82.5,
    storageName: '印度',
    labelZh: '🇮🇳 印度／斯里蘭卡（UTC+5:30）',
    labelTh: '🇮🇳 อินเดีย / ศรีลังกา (UTC+5:30)',
    group: 'asia',
  },
  {
    id: 'PK',
    utcOffsetMinutes: 300,
    longitude: 75,
    storageName: '巴基斯坦',
    labelZh: '🇵🇰 巴基斯坦／烏茲別克（UTC+5）',
    labelTh: '🇵🇰 ปากีสถาน / อุซเบกิสถาน (UTC+5)',
    group: 'asia',
  },
  {
    id: 'AE',
    utcOffsetMinutes: 240,
    longitude: 60,
    storageName: '阿聯酋／杜拜',
    labelZh: '🇦🇪 阿聯酋（杜拜）／阿曼（UTC+4）',
    labelTh: '🇦🇪 สหรัฐอาหรับเอมิเรตส์ (ดูไบ) (UTC+4)',
    group: 'asia',
  },
  {
    id: 'SA_RU',
    utcOffsetMinutes: 180,
    longitude: 45,
    storageName: '沙烏地／莫斯科',
    labelZh: '🇸🇦 沙烏地阿拉伯／土耳其／莫斯科（UTC+3）',
    labelTh: '🇸🇦 ซาอุดีอาระเบีย / ตุรกี / มอสโก (UTC+3)',
    group: 'asia',
  },
  {
    id: 'AU_ADL',
    utcOffsetMinutes: 570,
    longitude: 142.5,
    storageName: '澳洲中部',
    labelZh: '🇦🇺 澳洲中部（阿得雷德 UTC+9:30）',
    labelTh: '🇦🇺 ออสเตรเลียกลาง (แอดิเลด UTC+9:30)',
    group: 'asia',
  },
  {
    id: 'AU_SYD',
    utcOffsetMinutes: 600,
    longitude: 150,
    storageName: '澳洲東部',
    labelZh: '🇦🇺 澳洲東部（雪梨／墨爾本 UTC+10）',
    labelTh: '🇦🇺 ออสเตรเลียตะวันออก (ซิดนีย์ / เมลเบิร์น UTC+10)',
    group: 'asia',
  },
  {
    id: 'UTC_P11',
    utcOffsetMinutes: 660,
    longitude: 165,
    storageName: '太平洋 UTC+11',
    labelZh: '🇸🇧 索羅門群島／新喀里多尼亞（UTC+11）',
    labelTh: '🇸🇧 หมู่เกาะโซโลมอน / แปซิฟิก (UTC+11)',
    group: 'asia',
  },
  {
    id: 'NZ',
    utcOffsetMinutes: 720,
    longitude: 180,
    storageName: '紐西蘭',
    labelZh: '🇳🇿 紐西蘭／斐濟（UTC+12）',
    labelTh: '🇳🇿 นิวซีแลนด์ / ฟิจิ (UTC+12)',
    group: 'asia',
  },
  {
    id: 'UTC_P13',
    utcOffsetMinutes: 780,
    longitude: 180,
    storageName: '薩摩亞／東加',
    labelZh: '🇹🇴 薩摩亞／東加（UTC+13）',
    labelTh: '🇹🇴 ซามัว / ตองกา (UTC+13)',
    group: 'asia',
  },
  {
    id: 'UTC_P14',
    utcOffsetMinutes: 840,
    longitude: 180,
    storageName: '吉里巴斯',
    labelZh: '🇰🇮 吉里巴斯（UTC+14）',
    labelTh: '🇰🇮 คิริบาส (UTC+14)',
    group: 'asia',
  },

  // ── 歐洲與非洲 ──
  {
    id: 'UK',
    utcOffsetMinutes: 0,
    longitude: 0,
    storageName: '英國／倫敦',
    labelZh: '🇬🇧 英國／愛爾蘭／葡萄牙／冰島（UTC+0）',
    labelTh: '🇬🇧 สหราชอาณาจักร / โปรตุเกส / ไอซ์แลนด์ (UTC+0)',
    group: 'europe_africa',
  },
  {
    id: 'EU_CET',
    utcOffsetMinutes: 60,
    longitude: 15,
    storageName: '歐洲中部',
    labelZh: '🇪🇺 法國／德國／義大利／西班牙／荷蘭／瑞士（UTC+1）',
    labelTh: '🇪🇺 ฝรั่งเศส / เยอรมนี / อิตาลี / สเปน / เนเธอร์แลนด์ / สวิตเซอร์แลนด์ (UTC+1)',
    group: 'europe_africa',
  },
  {
    id: 'EU_EET',
    utcOffsetMinutes: 120,
    longitude: 30,
    storageName: '歐洲東部／南非',
    labelZh: '🇬🇷 希臘／芬蘭／以色列／埃及／南非（UTC+2）',
    labelTh: '🇬🇷 กรีซ / ฟินแลนด์ / อิสราเอล / อียิปต์ / แอฟริกาใต้ (UTC+2)',
    group: 'europe_africa',
  },

  // ── 美洲與太平洋西區 ──
  {
    id: 'UTC_M1',
    utcOffsetMinutes: -60,
    longitude: -15,
    storageName: '亞速群島',
    labelZh: '🇵🇹 亞速群島／維德角（UTC-1）',
    labelTh: '🇵🇹 หมู่เกาะอะซอเรส / เคปเวิร์ด (UTC-1)',
    group: 'americas',
  },
  {
    id: 'UTC_M2',
    utcOffsetMinutes: -120,
    longitude: -30,
    storageName: '大西洋中部',
    labelZh: '🌐 南喬治亞／大西洋中部（UTC-2）',
    labelTh: '🌐 แอตแลนติกกลาง (UTC-2)',
    group: 'americas',
  },
  {
    id: 'BR_AR',
    utcOffsetMinutes: -180,
    longitude: -45,
    storageName: '巴西／阿根廷',
    labelZh: '🇧🇷 巴西／阿根廷／烏拉圭（UTC-3）',
    labelTh: '🇧🇷 บราซิล / อาร์เจนตินา (UTC-3)',
    group: 'americas',
  },
  {
    id: 'CA_AST',
    utcOffsetMinutes: -240,
    longitude: -60,
    storageName: '加拿大大西洋／智利',
    labelZh: '🇨🇱 加拿大大西洋／智利／委內瑞拉（UTC-4）',
    labelTh: '🇨🇱 แคนาดาแอตแลนติก / ชิลี (UTC-4)',
    group: 'americas',
  },
  {
    id: 'US_EST',
    utcOffsetMinutes: -300,
    longitude: -75,
    storageName: '美國東部',
    labelZh: '🇺🇸 美國東部／加拿大東部（紐約／多倫多 UTC-5）',
    labelTh: '🇺🇸 สหรัฐอเมริกาตะวันออก / แคนาดาตะวันออก (นิวยอร์ก / โตรอนโต UTC-5)',
    group: 'americas',
  },
  {
    id: 'US_CST',
    utcOffsetMinutes: -360,
    longitude: -90,
    storageName: '美國中部',
    labelZh: '🇺🇸 美國中部／墨西哥城（芝加哥／達拉斯 UTC-6）',
    labelTh: '🇺🇸 สหรัฐอเมริกากลาง / เม็กซิโกซิตี (ชิคาโก UTC-6)',
    group: 'americas',
  },
  {
    id: 'US_MST',
    utcOffsetMinutes: -420,
    longitude: -105,
    storageName: '美國山區',
    labelZh: '🇺🇸 美國山區（丹佛／鳳凰城 UTC-7）',
    labelTh: '🇺🇸 สหรัฐอเมริกาเขตภูเขา (เดนเวอร์ UTC-7)',
    group: 'americas',
  },
  {
    id: 'US_PST',
    utcOffsetMinutes: -480,
    longitude: -120,
    storageName: '美國西部',
    labelZh: '🇺🇸 美國西部／加拿大西部（洛杉磯／舊金山／溫哥華 UTC-8）',
    labelTh: '🇺🇸 สหรัฐอเมริกาตะวันตก / แคนาดาตะวันตก (ลอสแอนเจลิส / แวนคูเวอร์ UTC-8)',
    group: 'americas',
  },
  {
    id: 'US_AK',
    utcOffsetMinutes: -540,
    longitude: -135,
    storageName: '阿拉斯加',
    labelZh: '🇺🇸 美國阿拉斯加（UTC-9）',
    labelTh: '🇺🇸 อะแลสกา สหรัฐอเมริกา (UTC-9)',
    group: 'americas',
  },
  {
    id: 'US_HI',
    utcOffsetMinutes: -600,
    longitude: -150,
    storageName: '夏威夷',
    labelZh: '🇺🇸 美國夏威夷（UTC-10）',
    labelTh: '🇺🇸 ฮาวาย สหรัฐอเมริกา (UTC-10)',
    group: 'americas',
  },
  {
    id: 'UTC_M11',
    utcOffsetMinutes: -660,
    longitude: -165,
    storageName: '美屬薩摩亞',
    labelZh: '🇦🇸 美屬薩摩亞／紐埃（UTC-11）',
    labelTh: '🇦🇸 อเมริกันซามัว (UTC-11)',
    group: 'americas',
  },
  {
    id: 'UTC_M12',
    utcOffsetMinutes: -720,
    longitude: -180,
    storageName: '國際換日線西',
    labelZh: '🌐 國際換日線西（UTC-12）',
    labelTh: '🌐 เขตเวลาตะวันตกสุด (UTC-12)',
    group: 'americas',
  },
];

export function formatUtcOffset(minutes: number): string {
  const sign = minutes >= 0 ? '+' : '-';
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return m === 0 ? `UTC${sign}${h}` : `UTC${sign}${h}:${String(m).padStart(2, '0')}`;
}

export function findWorldTimezoneById(id?: string): WorldTimezoneOption | undefined {
  if (!id) return undefined;
  return WORLD_TIMEZONES.find(tz => tz.id === id);
}

export function findWorldTimezoneByStorageOrOffset(
  storageName?: string,
  utcOffsetMinutes?: number,
): WorldTimezoneOption | undefined {
  if (storageName) {
    const exact = WORLD_TIMEZONES.find(tz => tz.storageName === storageName || tz.id === storageName);
    if (exact) return exact;
    if (storageName.includes('泰') || storageName.toLowerCase().includes('thai')) {
      return WORLD_TIMEZONES.find(tz => tz.id === 'TH');
    }
    if (storageName.includes('台') || storageName.includes('臺') || storageName.toLowerCase().includes('taiwan')) {
      return WORLD_TIMEZONES.find(tz => tz.id === 'TW');
    }
    if (storageName.includes('中') || storageName.includes('北京') || storageName.includes('上海')) {
      return WORLD_TIMEZONES.find(tz => tz.id === 'CN');
    }
  }
  if (typeof utcOffsetMinutes === 'number' && Number.isFinite(utcOffsetMinutes)) {
    return WORLD_TIMEZONES.find(tz => tz.utcOffsetMinutes === utcOffsetMinutes);
  }
  return undefined;
}
