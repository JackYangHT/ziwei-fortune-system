import { getNayin, type FiveElement, type NayinInfo } from './classical-tables';
import type { BaziChart } from './types';
import type { ZiweiChart } from '@/lib/ziwei/types';
import { STEMS, BRANCHES } from '@/lib/ziwei/constants';
import { Solar } from 'lunar-javascript';

export type NayinRelationType = 'same' | 'generates_me' | 'i_generate' | 'i_control' | 'controls_me';

export interface NayinRelationResult {
  type: NayinRelationType;
  labelZh: string;
  labelTh: string;
  detailZh: string;
  detailTh: string;
  badgeClass: string;
}

const GENERATES: Record<FiveElement, FiveElement> = {
  木: '火',
  火: '土',
  土: '金',
  金: '水',
  水: '木',
};

const CONTROLS: Record<FiveElement, FiveElement> = {
  木: '土',
  土: '水',
  水: '火',
  火: '金',
  金: '木',
};

const EL_TH: Record<FiveElement, string> = {
  木: 'ไม้ (木)',
  火: 'ไฟ (火)',
  土: 'ดิน (土)',
  金: 'ทอง (金)',
  水: 'น้ำ (水)',
};

const NAYIN_BUREAU_MAP: Record<FiveElement, { zh: string; th: string }> = {
  水: { zh: '水二局', th: '水二局 (ธาตุน้ำ 2)' },
  木: { zh: '木三局', th: '木三局 (ธาตุไม้ 3)' },
  金: { zh: '金四局', th: '金四局 (ธาตุทอง 4)' },
  土: { zh: '土五局', th: '土五局 (ธาตุดิน 5)' },
  火: { zh: '火六局', th: '火六局 (ธาตุไฟ 6)' },
};

/**
 * 比較 target 納音對 base（本命／甲方）納音的五行生剋配對關係
 */
export function compareNayinElements(
  base: NayinInfo,
  target: NayinInfo,
): NayinRelationResult {
  if (base.el === target.el) {
    return {
      type: 'same',
      labelZh: `${target.el}${base.el}比和`,
      labelTh: `比和 · ธาตุเดียวกัน (${EL_TH[base.el]})`,
      detailZh: '同氣共振、步調相近，氣質容易互懂，留意過旺時避免各自固執。',
      detailTh: 'พลังงานคล้ายกัน เข้าใจจังหวะกันได้ง่าย เพียงระวังอย่าดื้อหรือยึดความคิดพร้อมกันครับ',
      badgeClass: 'text-sky-400 bg-sky-500/15 border-sky-500/35',
    };
  }
  if (GENERATES[target.el] === base.el) {
    return {
      type: 'generates_me',
      labelZh: `${target.el}生${base.el}・相生滋養`,
      labelTh: `相生 · ${EL_TH[target.el]} หนุน ${EL_TH[base.el]}`,
      detailZh: '對方／該運限納音來生本命，氣象偏支持、滋養與順勢承接。',
      detailTh: 'พลังน่าอินส่งเสริมและเติมพลังให้พื้นดวงหลัก บรรยากาศเกื้อหนุนและเปิดทางได้ง่ายครับ',
      badgeClass: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/35',
    };
  }
  if (GENERATES[base.el] === target.el) {
    return {
      type: 'i_generate',
      labelZh: `${base.el}生${target.el}・順生付出`,
      labelTh: `順生 · ${EL_TH[base.el]} ส่งพลังให้ ${EL_TH[target.el]}`,
      detailZh: '本命納音去生對方／該運限，重主動投入、才華輸出與照顧付出，留意精力配速。',
      detailTh: 'พื้นดวงเป็นฝ่ายส่งพลังและทุ่มเทให้ มีโอกาสแสดงความสามารถ แต่ควรจัดสรรแรงไม่ให้เหนื่อยเกินไปครับ',
      badgeClass: 'text-teal-400 bg-teal-500/15 border-teal-500/35',
    };
  }
  if (CONTROLS[base.el] === target.el) {
    return {
      type: 'i_control',
      labelZh: `${base.el}剋${target.el}・掌控取財`,
      labelTh: `我剋 · ${EL_TH[base.el]} คุม ${EL_TH[target.el]}`,
      detailZh: '本命納音剋制對方／該運限，代表具備主導與變現機會（納音取財象），宜以理溝通勿強壓。',
      detailTh: 'พื้นดวงคุมทิศทางและมีโอกาสเปลี่ยนเป็นผลลัพธ์หรือรายได้ แนะนำให้ใช้เหตุผลและความนุ่มนวลร่วมด้วยครับ',
      badgeClass: 'text-amber-400 bg-amber-500/15 border-amber-500/35',
    };
  }
  return {
    type: 'controls_me',
    labelZh: `${target.el}剋${base.el}・壓力磨合`,
    labelTh: `相剋 · ${EL_TH[target.el]} กดดัน ${EL_TH[base.el]}`,
    detailZh: '對方／該運限納音來剋本命，代表外在節奏較緊或觀念磨合，先收斂節奏、回到正五行喜忌驗證。',
    detailTh: 'บรรยากาศมีแรงกดดันหรือจังหวะที่ต้องปรับตัวเข้าหากัน ควรชะลอ ตั้งสติ และยึดธาตุหลัก (喜用神) เป็นตัวตัดสินครับ',
    badgeClass: 'text-rose-400 bg-rose-500/15 border-rose-500/35',
  };
}

export interface PersonalNayinPairingItem {
  key: string;
  labelZh: string;
  labelTh: string;
  ganZhi: string;
  nayin: NayinInfo;
  relationToYear: NayinRelationResult;
}

export interface PersonalNayinSummary {
  yearPillar: { ganZhi: string; nayin: NayinInfo };
  mingPalace: { ganZhi: string; nayin: NayinInfo; bureauZh: string; bureauTh: string; relationToYear: NayinRelationResult };
  natalPillars: PersonalNayinPairingItem[];
  transitPairs: PersonalNayinPairingItem[];
}

export function computePersonalNayinPairing(
  bazi: BaziChart,
  chart: ZiweiChart,
  referenceDate = new Date(),
): PersonalNayinSummary {
  const yearGZ = bazi.pillars.year.ganZhi;
  const yearNayin = getNayin(yearGZ) ?? { name: '海中金', el: '金' };

  const mingPalaceObj = chart.palaces.find((p) => p.isMingGong) ?? chart.palaces[0];
  const mingGZ = `${STEMS[mingPalaceObj?.stem ?? 0] ?? '甲'}${BRANCHES[mingPalaceObj?.branch ?? 0] ?? '子'}`;
  const mingNayin = getNayin(mingGZ) ?? { name: '海中金', el: '金' };
  const bureauMeta = NAYIN_BUREAU_MAP[mingNayin.el];

  const natalDefs = [
    { key: 'month', labelZh: '月柱納音', labelTh: 'เสาเดือน (月柱)', ganZhi: bazi.pillars.month.ganZhi },
    { key: 'day', labelZh: '日柱納音', labelTh: 'เสาวัน (日柱)', ganZhi: bazi.pillars.day.ganZhi },
    { key: 'hour', labelZh: '時柱納音', labelTh: 'เสายาม (時柱)', ganZhi: bazi.pillars.hour.ganZhi },
  ];

  const natalPillars: PersonalNayinPairingItem[] = natalDefs.map((d) => {
    const ny = getNayin(d.ganZhi) ?? { name: '海中金', el: '金' };
    return {
      ...d,
      nayin: ny,
      relationToYear: compareNayinElements(yearNayin, ny),
    };
  });

  // 運限納音：大運、大限宮、流年、流月、流日
  const activeDaYunStep =
    bazi.daYun.steps.find((s) => bazi.referenceYear >= s.startYear && bazi.referenceYear <= s.endYear) ??
    bazi.daYun.steps[0];
  const daYunGZ = activeDaYunStep?.ganZhi ?? bazi.pillars.month.ganZhi;

  const currentDx = chart.daXians[chart.currentDaXianIndex] ?? chart.daXians[0];
  const dxPalace = currentDx
    ? chart.palaces.find((p) => p.branch === currentDx.palaceBranch)
    : mingPalaceObj;
  const daXianGZ = `${STEMS[dxPalace?.stem ?? 0] ?? '甲'}${BRANCHES[dxPalace?.branch ?? 0] ?? '子'}`;

  // 流年／流月／流日干支（嚴格依立春換年、節氣換月）
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const solarObj = (Solar as any).fromYmdHms(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + 1,
    referenceDate.getDate(),
    referenceDate.getHours(),
    referenceDate.getMinutes(),
    0,
  );
  const lunarObj = solarObj.getLunar();
  const liuNianGZ: string = lunarObj.getYearInGanZhiByLiChun();
  const liuYueGZ: string = lunarObj.getMonthInGanZhiExact();
  const liuRiGZ: string = lunarObj.getDayInGanZhiExact();

  const transitDefs = [
    { key: 'dayun', labelZh: '大運納音', labelTh: 'รอบใหญ่ปาจื้อ (大運)', ganZhi: daYunGZ },
    { key: 'daxian', labelZh: '大限宮納音', labelTh: 'รอบใหญ่จื่อเวย (大限宮)', ganZhi: daXianGZ },
    { key: 'year', labelZh: '流年納音', labelTh: 'ปีจร (流年)', ganZhi: liuNianGZ },
    { key: 'month', labelZh: '流月納音', labelTh: 'เดือนจร (流月)', ganZhi: liuYueGZ },
    { key: 'day', labelZh: '流日納音', labelTh: 'วันจร (流日)', ganZhi: liuRiGZ },
  ];

  const transitPairs: PersonalNayinPairingItem[] = transitDefs.map((d) => {
    const ny = getNayin(d.ganZhi) ?? { name: '海中金', el: '金' };
    return {
      ...d,
      nayin: ny,
      relationToYear: compareNayinElements(yearNayin, ny),
    };
  });

  return {
    yearPillar: { ganZhi: yearGZ, nayin: yearNayin },
    mingPalace: {
      ganZhi: mingGZ,
      nayin: mingNayin,
      bureauZh: bureauMeta.zh,
      bureauTh: bureauMeta.th,
      relationToYear: compareNayinElements(yearNayin, mingNayin),
    },
    natalPillars,
    transitPairs,
  };
}

export interface HemingNayinPairRow {
  key: 'year' | 'day' | 'ming';
  labelZh: string;
  labelTh: string;
  gzA: string;
  nayinA: NayinInfo;
  gzB: string;
  nayinB: NayinInfo;
  relation: NayinRelationResult;
}

export function computeHemingNayinPairing(
  chartA: ZiweiChart,
  chartB: ZiweiChart,
): HemingNayinPairRow[] {
  const fpA = chartA.lunarInfo.fourPillars ?? [
    `${STEMS[chartA.lunarInfo.yearStem] ?? '甲'}${BRANCHES[chartA.lunarInfo.yearBranch] ?? '子'}`,
    '甲子',
    '甲子',
    '甲子',
  ];
  const fpB = chartB.lunarInfo.fourPillars ?? [
    `${STEMS[chartB.lunarInfo.yearStem] ?? '甲'}${BRANCHES[chartB.lunarInfo.yearBranch] ?? '子'}`,
    '甲子',
    '甲子',
    '甲子',
  ];
  const mingAObj = chartA.palaces.find((p) => p.isMingGong) ?? chartA.palaces[0];
  const mingBObj = chartB.palaces.find((p) => p.isMingGong) ?? chartB.palaces[0];
  const mingA = `${STEMS[mingAObj?.stem ?? 0] ?? '甲'}${BRANCHES[mingAObj?.branch ?? 0] ?? '子'}`;
  const mingB = `${STEMS[mingBObj?.stem ?? 0] ?? '甲'}${BRANCHES[mingBObj?.branch ?? 0] ?? '子'}`;

  const rows: Array<{
    key: 'year' | 'day' | 'ming';
    labelZh: string;
    labelTh: string;
    gzA: string;
    gzB: string;
  }> = [
    { key: 'year', labelZh: '年命納音配對（先天大氣質）', labelTh: 'คู่น่าอินปีเกิด (年命納音)', gzA: fpA[0], gzB: fpB[0] },
    { key: 'day', labelZh: '日柱納音配對（日常相處頻率）', labelTh: 'คู่น่าอินวันเกิด (日柱納音)', gzA: fpA[2], gzB: fpB[2] },
    { key: 'ming', labelZh: '命宮納音配對（紫微五行局）', labelTh: 'คู่น่าอินเรือนหลัก (命宮納音)', gzA: mingA, gzB: mingB },
  ];

  return rows.map((r) => {
    const nayinA = getNayin(r.gzA) ?? { name: '海中金', el: '金' };
    const nayinB = getNayin(r.gzB) ?? { name: '海中金', el: '金' };
    return {
      ...r,
      nayinA,
      nayinB,
      relation: compareNayinElements(nayinA, nayinB),
    };
  });
}
