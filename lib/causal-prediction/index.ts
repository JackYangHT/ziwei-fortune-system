/**
 * ============================================================================
 * 中華命理因果預測全鏈演算法引擎 (Causal Astrology Prediction Engine)
 * ============================================================================
 * Copyright (c) 2026 Jack Yang
 * SPDX-License-Identifier: MIT
 * Licensed under the MIT License (see LICENSE in the project root).
 *
 * 設計原則：複用既有 lib/bazi、lib/ziwei、lib/ziwei-flying 排盤與四化核心，
 * 專注補齊以下架構與規則（不重複實作已存在之模組）：
 *   1. 輸入層：居住／工作方位解析＋事件領域
 *   2. 大環境層：季節五行旺相休囚死、農民曆黃道吉時／閏月月中分界／擇日、九宮飛星（年/月/日入方位放大或壓縮）
 *   3. 第二節通則：地支藏干（四正/四庫/四長生；巳=丙戊庚；本氣主題/中氣過程/餘氣伏筆；透干；三層分述）
 *   4. 第三節：命宮納音定紫微五行局與四柱／運限納音氣象輔助
 *   5. 第四節：地支三合局（成局／半三合／拱局＋喜用神裁決＋運限補局觸發窗＋三種三合區分）
 *   6. 第六節：食神（透干／有根／被制）、福星貴人（固定查法）、天乙貴人、天魁天鉞、三合團隊 vs 六合一對一、分主次貴人生肖
 *   7. 第七～九節：系統轉動逐柱合沖刑害透干、固定六層權重（25/25/20/15/8/7）與七條衝突裁決規則
 *   8. 第十～十一節：意識節點、雙欄驗證閉環（條件出現／覺察行動＋調權理由日誌）、睡前對隔日九段格式、八大模組守門員
 */

import { Solar } from 'lunar-javascript';
import { STEMS, BRANCHES } from '../ziwei/constants';
import type { ZiweiChart } from '../ziwei/types';
import { getNayin, type FiveElement } from '../bazi/classical-tables';
import { getTenGod } from '../bazi/tables';
import type { HeavenlyStem, TenGod } from '../bazi/types';
import { computeMagneticField } from '../ziwei-flying/magnetic-field';
import { computeYunxianSnapshot } from '../ziwei-flying/yunxian';
import { getSolarTermInfo } from '../ziwei-flying/solar-terms';
import {
  computeEarthHumanRemedies,
  computeInterPillarNayinComparison,
  computeTriLayerPillarComparison,
  detectTreasuryClashes,
  type ComputedRemedyAdvice,
} from './v4-tables';

export type MacroGateStatus = '順' | '逆' | '平';
export type { ComputedRemedyAdvice };

export type CompassDirection =
  | '正東' | '東南' | '正南' | '西南' | '正西' | '西北' | '正北' | '東北' | '中宮';

export type EventDomain = 'wealth' | 'career' | 'relationship' | 'health' | 'general';

export interface DirectionContext {
  residenceDirection: CompassDirection | null;
  workDirection: CompassDirection | null;
  activeDirection: CompassDirection;
  hasExplicitDirection: boolean;
  label: string;
}

export interface HiddenStemEntry {
  stem: HeavenlyStem;
  role: '本氣' | '中氣' | '餘氣';
  functionRole: '主題' | '過程' | '伏筆';
  weight: number;
  element: FiveElement;
  tenGod: TenGod;
  touGan: boolean;
  touGanStatus: string;
}

export interface GanZhiTriLayer {
  label: string;
  ganZhi: string;
  heavenlyStemManifest: {
    stem: string;
    element: FiveElement;
    tenGod: TenGod;
    image: string;
    summary: string;
  };
  earthlyBranchLatent: {
    branch: string;
    zodiac: string;
    branchElement: FiveElement;
    category: '四正' | '四庫' | '四長生';
    branchNote: string;
    hiddenStems: HiddenStemEntry[];
    theme: string;
    process: string;
    foreshadow: string;
    hasTouGan: boolean;
    summary: string;
  };
  nayinClimate: {
    name: string;
    element: FiveElement;
    differsFromMainElements: boolean;
    relationToNatal: string;
    scoreDelta: number;
    cautionNote: string;
    summary: string;
  };
  threeLayerDivergence: {
    hasDivergence: boolean;
    presentationRule: string;
  };
}

export interface LayerWeights {
  natalPattern: number;  // 30% 本命（八字＋紫微＋納音＋福星貴人；生年四化歸本命）
  decadal: number;       // 30% 大運／大限（10 年；大限四化歸本層）
  annual: number;        // 25% 流年（含小限；流年四化歸本層）
  sanFeiSiHua: number;   //  0% v4 起四化分屬各層，不單獨計分（保留欄位向後相容）
  ninePalaceEnv: number; //  8% 九宮個人方位
  dailyAlmanac: number;  //  7% 流月／流日／農民曆（流月流日四化歸本層）
}

export interface WeightAdjustmentLog {
  timestamp: string;
  predictionId: string | null;
  reason: string;
  before: LayerWeights;
  after: LayerWeights;
}

export interface PredictionRecord {
  predictionId: string;
  sessionId: string;
  createdAt: string;
  eventDomain: EventDomain;
  query: string;
  direction: CompassDirection;
  expectedTrend: string;
  compositeScore: number;
  timeWindow: {
    startDate: string;
    endDate: string;
    windowDays: number;
    peakDates: string[];
    label: string;
  };
  confidence: {
    score: number;
    level: '高' | '中' | '低';
    alignedSystems: number;
    historicalHitRate: number | null;
    invalidationConditions: string[];
  };
  layerSignals: Record<keyof LayerWeights, number>;
  reconciliation: {
    reconciledAt: string;
    hitStatus: 'hit' | 'partial' | 'miss';
    hitNumeric: number;
    conditionOccurred: boolean | 'partial';
    consciousActionTaken: boolean | 'partial' | null;
    actualOutcome: string;
    actualDate: string | null;
    withinTimeWindow: boolean | null;
    calibrationError: number;
    notes: string;
  } | null;
}

export interface RealityConstraints {
  legalRisk?: boolean;
  contractDefect?: boolean;
  healthEmergency?: boolean;
  cashflowCrunch?: boolean;
}

// ============================================================================
// 基礎常數表（嚴格對齊第二～十一節）
// ============================================================================
const ZODIACS = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬'] as const;

const STEM_META: Record<string, { element: FiveElement; image: string }> = {
  '甲': { element: '木', image: '參天大樹・開創破土・主導直進' },
  '乙': { element: '木', image: '柔蔓花草・靈活協商・迂迴滲透' },
  '丙': { element: '火', image: '烈日陽光・光明擴張・熱情顯揚' },
  '丁': { element: '火', image: '燈燭星火・專注洞察・細緻籌謀' },
  '戊': { element: '土', image: '高山城牆・穩重承載・信用厚實' },
  '己': { element: '土', image: '田園濕土・包容轉化・細膩經營' },
  '庚': { element: '金', image: '刀劍剛鐵・果斷改革・銳利執行' },
  '辛': { element: '金', image: '珠玉精金・精算品味・講究細節' },
  '壬': { element: '水', image: '江河大海・奔流跨界・格局流動' },
  '癸': { element: '水', image: '雨露清泉・潛移默化・直覺謀略' },
};

const GENERATES: Record<FiveElement, FiveElement> = {
  '木': '火', '火': '土', '土': '金', '金': '水', '水': '木',
};
const OVERCOMES: Record<FiveElement, FiveElement> = {
  '木': '土', '土': '水', '水': '火', '火': '金', '金': '木',
};

export const BRANCH_PROFILES: Record<string, { zodiac: string; mainElement: FiveElement; category: '四正' | '四庫' | '四長生'; note: string }> = {
  '子': { zodiac: '鼠', mainElement: '水', category: '四正', note: '純水，陰水之極，藏而不露' },
  '丑': { zodiac: '牛', mainElement: '土', category: '四庫', note: '金庫，濕土藏金水' },
  '寅': { zodiac: '虎', mainElement: '木', category: '四長生', note: '木火土同宮，陽氣初生' },
  '卯': { zodiac: '兔', mainElement: '木', category: '四正', note: '純木，陰木，木之旺地' },
  '辰': { zodiac: '龍', mainElement: '土', category: '四庫', note: '水庫，濕土藏木水' },
  '巳': { zodiac: '蛇', mainElement: '火', category: '四長生', note: '火土金同宮，金之長生' },
  '午': { zodiac: '馬', mainElement: '火', category: '四正', note: '陰火帶土，火之旺地' },
  '未': { zodiac: '羊', mainElement: '土', category: '四庫', note: '木庫，燥土藏火木，未不是只屬土' },
  '申': { zodiac: '猴', mainElement: '金', category: '四長生', note: '金水土同宮，水之長生' },
  '酉': { zodiac: '雞', mainElement: '金', category: '四正', note: '純金，陰金，金之旺地' },
  '戌': { zodiac: '狗', mainElement: '土', category: '四庫', note: '火庫，燥土藏金火' },
  '亥': { zodiac: '豬', mainElement: '水', category: '四長生', note: '亥不只是水，還藏甲木，木之長生' },
};

// 第二節嚴格對齊藏干（巳＝丙火、戊土、庚金；本氣主題、中氣過程、餘氣伏筆）
export const CAUSAL_BRANCH_HIDDEN_STEMS: Record<string, readonly { stem: HeavenlyStem; role: '本氣' | '中氣' | '餘氣'; functionRole: '主題' | '過程' | '伏筆'; weight: number }[]> = {
  '子': [{ stem: '癸', role: '本氣', functionRole: '主題', weight: 1.0 }],
  '丑': [{ stem: '己', role: '本氣', functionRole: '主題', weight: 0.6 }, { stem: '癸', role: '中氣', functionRole: '過程', weight: 0.3 }, { stem: '辛', role: '餘氣', functionRole: '伏筆', weight: 0.1 }],
  '寅': [{ stem: '甲', role: '本氣', functionRole: '主題', weight: 0.6 }, { stem: '丙', role: '中氣', functionRole: '過程', weight: 0.3 }, { stem: '戊', role: '餘氣', functionRole: '伏筆', weight: 0.1 }],
  '卯': [{ stem: '乙', role: '本氣', functionRole: '主題', weight: 1.0 }],
  '辰': [{ stem: '戊', role: '本氣', functionRole: '主題', weight: 0.6 }, { stem: '乙', role: '中氣', functionRole: '過程', weight: 0.3 }, { stem: '癸', role: '餘氣', functionRole: '伏筆', weight: 0.1 }],
  '巳': [{ stem: '丙', role: '本氣', functionRole: '主題', weight: 0.6 }, { stem: '戊', role: '中氣', functionRole: '過程', weight: 0.3 }, { stem: '庚', role: '餘氣', functionRole: '伏筆', weight: 0.1 }],
  '午': [{ stem: '丁', role: '本氣', functionRole: '主題', weight: 0.7 }, { stem: '己', role: '中氣', functionRole: '過程', weight: 0.3 }],
  '未': [{ stem: '己', role: '本氣', functionRole: '主題', weight: 0.6 }, { stem: '丁', role: '中氣', functionRole: '過程', weight: 0.3 }, { stem: '乙', role: '餘氣', functionRole: '伏筆', weight: 0.1 }],
  '申': [{ stem: '庚', role: '本氣', functionRole: '主題', weight: 0.6 }, { stem: '壬', role: '中氣', functionRole: '過程', weight: 0.3 }, { stem: '戊', role: '餘氣', functionRole: '伏筆', weight: 0.1 }],
  '酉': [{ stem: '辛', role: '本氣', functionRole: '主題', weight: 1.0 }],
  '戌': [{ stem: '戊', role: '本氣', functionRole: '主題', weight: 0.6 }, { stem: '辛', role: '中氣', functionRole: '過程', weight: 0.3 }, { stem: '丁', role: '餘氣', functionRole: '伏筆', weight: 0.1 }],
  '亥': [{ stem: '壬', role: '本氣', functionRole: '主題', weight: 0.7 }, { stem: '甲', role: '中氣', functionRole: '過程', weight: 0.3 }],
};

export const SANHE_BUREAUS = [
  { name: '申子辰水局', branches: ['申', '子', '辰'] as const, zodiacs: ['猴', '鼠', '龍'] as const, center: '子', tomb: '辰', element: '水' as FiveElement },
  { name: '亥卯未木局', branches: ['亥', '卯', '未'] as const, zodiacs: ['豬', '兔', '羊'] as const, center: '卯', tomb: '未', element: '木' as FiveElement },
  { name: '寅午戌火局', branches: ['寅', '午', '戌'] as const, zodiacs: ['虎', '馬', '狗'] as const, center: '午', tomb: '戌', element: '火' as FiveElement },
  { name: '巳酉丑金局', branches: ['巳', '酉', '丑'] as const, zodiacs: ['蛇', '雞', '牛'] as const, center: '酉', tomb: '丑', element: '金' as FiveElement },
] as const;

const LIUHE_MAP: Record<string, string> = {
  '子': '丑', '丑': '子', '寅': '亥', '亥': '寅', '卯': '戌', '戌': '卯',
  '辰': '酉', '酉': '辰', '巳': '申', '申': '巳', '午': '未', '未': '午',
};
const LIUCHONG_MAP: Record<string, string> = {
  '子': '午', '午': '子', '丑': '未', '未': '丑', '寅': '申', '申': '寅',
  '卯': '酉', '酉': '卯', '辰': '戌', '戌': '辰', '巳': '亥', '亥': '巳',
};
const LIUHAI_MAP: Record<string, string> = {
  '子': '未', '未': '子', '丑': '午', '午': '丑', '寅': '巳', '巳': '寅',
  '卯': '辰', '辰': '卯', '申': '亥', '亥': '申', '酉': '戌', '戌': '酉',
};
const XING_PAIRS: readonly [string, string][] = [
  ['子', '卯'], ['寅', '巳'], ['巳', '申'], ['寅', '申'],
  ['丑', '戌'], ['戌', '未'], ['丑', '未'],
  ['辰', '辰'], ['午', '午'], ['酉', '酉'], ['亥', '亥'],
];

export const NAYIN_ELEMENT_TO_ZIWEI_BUREAU: Record<FiveElement, string> = {
  '水': '水二局', '木': '木三局', '金': '金四局', '土': '土五局', '火': '火六局',
};

const TIANYI_MAP: Record<string, string[]> = {
  '甲': ['丑', '未'], '戊': ['丑', '未'], '庚': ['丑', '未'],
  '乙': ['子', '申'], '己': ['子', '申'],
  '丙': ['亥', '酉'], '丁': ['亥', '酉'],
  '壬': ['卯', '巳'], '癸': ['卯', '巳'],
  '辛': ['寅', '午'],
};

export const FUXING_GUIREN_STANDARD_NOTE =
  '固定採用《三命通會》查法：甲丙見寅子、乙癸見卯丑、戊見申、己見未、丁見亥、庚見午、辛見巳、壬見辰（日干為主、年干為輔）';

const FUXING_MAP: Record<string, string[]> = {
  '甲': ['寅', '子'], '丙': ['寅', '子'],
  '乙': ['卯', '丑'], '癸': ['卯', '丑'],
  '戊': ['申'], '己': ['未'], '丁': ['亥'],
  '庚': ['午'], '辛': ['巳'], '壬': ['辰'],
};

const TIANKUI_TIANYUE_MAP: Record<string, { kui: string; yue: string }> = {
  '甲': { kui: '丑', yue: '未' }, '戊': { kui: '丑', yue: '未' }, '庚': { kui: '丑', yue: '未' },
  '乙': { kui: '子', yue: '申' }, '己': { kui: '子', yue: '申' },
  '丙': { kui: '亥', yue: '酉' }, '丁': { kui: '亥', yue: '酉' },
  '辛': { kui: '午', yue: '寅' },
  '壬': { kui: '卯', yue: '巳' }, '癸': { kui: '卯', yue: '巳' },
};

const NINE_STARS_INFO: Record<number, { name: string; element: FiveElement; nature: string; role: string; domains: Record<EventDomain, number> }> = {
  1: { name: '一白貪狼星', element: '水', nature: '吉', role: '桃花・人緣・貴人・官祿流動', domains: { relationship: 0.14, career: 0.10, wealth: 0.08, health: 0.04, general: 0.10 } },
  2: { name: '二黑巨門星', element: '土', nature: '凶', role: '病符・消耗・阻滯・慢性壓力', domains: { relationship: -0.06, career: -0.08, wealth: -0.08, health: -0.18, general: -0.10 } },
  3: { name: '三碧祿存星', element: '木', nature: '凶', role: '是非・口舌・爭執・衝動官非', domains: { relationship: -0.14, career: -0.10, wealth: -0.08, health: -0.05, general: -0.10 } },
  4: { name: '四綠文曲星', element: '木', nature: '吉', role: '文昌・學業・名聲・正緣溝通', domains: { relationship: 0.12, career: 0.12, wealth: 0.06, health: 0.05, general: 0.10 } },
  5: { name: '五黃廉貞星', element: '土', nature: '大凶', role: '廉貞災煞・突發阻礙・宜靜忌動', domains: { relationship: -0.12, career: -0.15, wealth: -0.16, health: -0.20, general: -0.16 } },
  6: { name: '六白武曲星', element: '金', nature: '吉', role: '偏財・權威・升遷・實質執行', domains: { relationship: 0.04, career: 0.15, wealth: 0.14, health: 0.04, general: 0.11 } },
  7: { name: '七赤破軍星', element: '金', nature: '凶', role: '破財・口舌・損耗・防小人合約', domains: { relationship: -0.08, career: -0.08, wealth: -0.14, health: -0.06, general: -0.10 } },
  8: { name: '八白左輔星', element: '土', nature: '大吉', role: '正財・置產・穩健進帳・蓄積財庫', domains: { relationship: 0.08, career: 0.12, wealth: 0.18, health: 0.08, general: 0.14 } },
  9: { name: '九紫右弼星', element: '火', nature: '大吉', role: '九運當旺・喜慶・貴人・爆發機會', domains: { relationship: 0.18, career: 0.16, wealth: 0.18, health: 0.06, general: 0.16 } },
};

const LOSHU_PALACES: readonly { gua: string; dir: CompassDirection }[] = [
  { gua: '中宮', dir: '中宮' },
  { gua: '乾宮', dir: '西北' },
  { gua: '兌宮', dir: '正西' },
  { gua: '艮宮', dir: '東北' },
  { gua: '離宮', dir: '正南' },
  { gua: '坎宮', dir: '正北' },
  { gua: '坤宮', dir: '西南' },
  { gua: '震宮', dir: '正東' },
  { gua: '巽宮', dir: '東南' },
];

const SHICHEN_LABELS = [
  '子時(23-01)', '丑時(01-03)', '寅時(03-05)', '卯時(05-07)',
  '辰時(07-09)', '巳時(09-11)', '午時(11-13)', '未時(13-15)',
  '申時(15-17)', '酉時(17-19)', '戌時(19-21)', '亥時(21-23)',
] as const;

export const DEFAULT_LAYER_WEIGHTS: Readonly<LayerWeights> = {
  natalPattern: 0.30,
  decadal: 0.30,
  annual: 0.25,
  sanFeiSiHua: 0,
  ninePalaceEnv: 0.08,
  dailyAlmanac: 0.07,
};

const memoryPredictions: Record<string, PredictionRecord[]> = {};
const memoryWeights: Record<string, LayerWeights> = {};
const memoryLogs: Record<string, WeightAdjustmentLog[]> = {};

function formatYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function branchToZodiac(branch: string): string {
  const idx = BRANCHES.indexOf(branch as (typeof BRANCHES)[number]);
  return idx >= 0 ? ZODIACS[idx] : '';
}

function compareElements(src: FiveElement, target: FiveElement): { relation: string; scoreDelta: number } {
  if (src === target) return { relation: '比和', scoreDelta: 0.05 };
  if (GENERATES[src] === target) return { relation: '相生（生扶我）', scoreDelta: 0.10 };
  if (GENERATES[target] === src) return { relation: '洩秀（我生外）', scoreDelta: 0.02 };
  if (OVERCOMES[target] === src) return { relation: '我剋（財氣）', scoreDelta: 0.08 };
  return { relation: '剋制（官殺壓）', scoreDelta: -0.09 };
}

function isXingPair(b1: string, b2: string): boolean {
  return XING_PAIRS.some(([a, b]) => (a === b1 && b === b2) || (a === b2 && b === b1));
}

// ============================================================================
// 0. 輸入層：居住／工作方位 ＋ 事件領域
// ============================================================================
function normalizeDirection(raw?: string | null): CompassDirection | null {
  if (!raw) return null;
  const s = raw.trim();
  if (/東南|东南|southeast|\bSE\b/i.test(s)) return '東南';
  if (/東北|东北|northeast|\bNE\b/i.test(s)) return '東北';
  if (/西南|southwest|\bSW\b/i.test(s)) return '西南';
  if (/西北|northwest|\bNW\b/i.test(s)) return '西北';
  if (/正東|東方|东|east|\bE\b/i.test(s)) return '正東';
  if (/正南|南方|南|south|\bS\b/i.test(s)) return '正南';
  if (/正西|西方|西|west|\bW\b/i.test(s)) return '正西';
  if (/正北|北方|北|north|\bN\b/i.test(s)) return '正北';
  if (/中宮|中央|中心|center/i.test(s)) return '中宮';
  return null;
}

export function parseDirectionContext(
  query = '',
  explicit?: { residenceDirection?: string; workDirection?: string; direction?: string },
): DirectionContext {
  let residenceDirection = normalizeDirection(explicit?.residenceDirection);
  let workDirection = normalizeDirection(explicit?.workDirection);

  const resMatch = query.match(/(?:住|家|居住|臥室|房子|宅|朝向)[^，。；,\s]{0,6}?(東南|東北|西南|西北|正東|正南|正西|正北|東|南|西|北|中宮)/);
  if (!residenceDirection && resMatch) residenceDirection = normalizeDirection(resMatch[1]);

  const workMatch = query.match(/(?:工作|公司|辦公|辦公室|書桌|店面|座位)[^，。；,\s]{0,6}?(東南|東北|西南|西北|正東|正南|正西|正北|東|南|西|北|中宮)/);
  if (!workDirection && workMatch) workDirection = normalizeDirection(workMatch[1]);

  const sitFace = query.match(/坐(東南|東北|西南|西北|東|南|西|北)朝(東南|東北|西南|西北|東|南|西|北)/);
  if (sitFace) {
    if (!residenceDirection) residenceDirection = normalizeDirection(sitFace[2]);
    if (!workDirection) workDirection = normalizeDirection(sitFace[1]);
  }

  const gen = normalizeDirection(explicit?.direction);
  const activeDirection: CompassDirection = workDirection || residenceDirection || gen || '中宮';

  return {
    residenceDirection,
    workDirection,
    activeDirection,
    hasExplicitDirection: Boolean(residenceDirection || workDirection || gen),
    label:
      [
        residenceDirection ? `居住方位：${residenceDirection}` : null,
        workDirection ? `工作方位：${workDirection}` : null,
      ]
        .filter(Boolean)
        .join('｜') || `預設基準方位：${activeDirection}`,
  };
}

export function detectEventDomain(query = '', explicit?: EventDomain): EventDomain {
  if (explicit) return explicit;
  const q = query.toLowerCase();
  if (/財|錢|賺|投資|股|彩券|樂透|偏財|正財|收入|買房|資產|理財|財務|wealth|money/.test(q)) return 'wealth';
  if (/事業|工作|職場|升遷|轉職|跳槽|創業|合夥|簽約|專案|談判|老闆|客戶|案子|career|job/.test(q)) return 'career';
  if (/感情|婚姻|戀愛|桃花|對象|正緣|夫妻|老公|老婆|伴侶|分手|復合|脫單|人際|love|marriage/.test(q)) return 'relationship';
  if (/健康|身體|病|睡眠|開刀|醫療|養生|壓力|情緒|精力|health|body/.test(q)) return 'health';
  return 'general';
}

// ============================================================================
// 1. 大環境層：季節五行旺相休囚死 ＋ 農民曆黃道吉時擇日 ＋ 九宮飛星
// ============================================================================
export function getSeasonalFiveElementStrength(monthBranch: string) {
  const MAP: Record<string, { season: string; 旺: FiveElement; 相: FiveElement; 休: FiveElement; 囚: FiveElement; 死: FiveElement }> = {
    '寅': { season: '孟春（木令）', 旺: '木', 相: '火', 休: '水', 囚: '金', 死: '土' },
    '卯': { season: '仲春（木令）', 旺: '木', 相: '火', 休: '水', 囚: '金', 死: '土' },
    '辰': { season: '季春（土令・濕土）', 旺: '土', 相: '金', 休: '火', 囚: '木', 死: '水' },
    '巳': { season: '孟夏（火令）', 旺: '火', 相: '土', 休: '木', 囚: '水', 死: '金' },
    '午': { season: '仲夏（火令）', 旺: '火', 相: '土', 休: '木', 囚: '水', 死: '金' },
    '未': { season: '季夏（土令・燥土）', 旺: '土', 相: '金', 休: '火', 囚: '木', 死: '水' },
    '申': { season: '孟秋（金令）', 旺: '金', 相: '水', 休: '土', 囚: '火', 死: '木' },
    '酉': { season: '仲秋（金令）', 旺: '金', 相: '水', 休: '土', 囚: '火', 死: '木' },
    '戌': { season: '季秋（土令・燥土）', 旺: '土', 相: '金', 休: '火', 囚: '木', 死: '水' },
    '亥': { season: '孟冬（水令）', 旺: '水', 相: '木', 休: '金', 囚: '土', 死: '火' },
    '子': { season: '仲冬（水令）', 旺: '水', 相: '木', 休: '金', 囚: '土', 死: '火' },
    '丑': { season: '季冬（土令・寒土）', 旺: '土', 相: '金', 休: '火', 囚: '木', 死: '水' },
  };
  const row = MAP[monthBranch] ?? MAP['子'];
  return {
    monthBranch,
    season: row.season,
    states: { 旺: row.旺, 相: row.相, 休: row.休, 囚: row.囚, 死: row.死 },
    summary: `${row.season}：${row.旺}旺、${row.相}相、${row.休}休、${row.囚}囚、${row.死}死`,
  };
}

function flyStarsFromCenter(centerStar: number) {
  const grid = {} as Record<CompassDirection, { palace: string; dir: CompassDirection; star: number; name: string; element: FiveElement; nature: string; role: string; domains: Record<EventDomain, number> }>;
  LOSHU_PALACES.forEach((p, step) => {
    const star = ((centerStar + step - 1) % 9) + 1;
    grid[p.dir] = { palace: p.gua, dir: p.dir, star, ...NINE_STARS_INFO[star] };
  });
  return grid;
}

export function calculateNinePalaceFlyingStars(
  targetDate: Date,
  directionContext: DirectionContext,
  eventDomain: EventDomain = 'general',
) {
  const solar = Solar.fromYmdHms(
    targetDate.getFullYear(),
    targetDate.getMonth() + 1,
    targetDate.getDate(),
    targetDate.getHours(),
    targetDate.getMinutes(),
    0,
  );
  const lunar = solar.getLunar();

  const yearCenter = (lunar.getYearNineStar?.()?.getIndex?.() ?? ((((2027 - targetDate.getFullYear()) % 9) + 9) % 9 || 9) - 1) + 1;
  const monthCenter = (lunar.getMonthNineStar?.()?.getIndex?.() ?? 0) + 1;
  const dayCenter = (lunar.getDayNineStar?.()?.getIndex?.() ?? 0) + 1;

  const annualGrid = flyStarsFromCenter(yearCenter);
  const monthlyGrid = flyStarsFromCenter(monthCenter);
  const dailyGrid = flyStarsFromCenter(dayCenter);

  const evalDir = (dir: CompassDirection) => {
    const a = annualGrid[dir];
    const m = monthlyGrid[dir];
    const d = dailyGrid[dir];
    const delta = a.domains[eventDomain] * 0.50 + m.domains[eventDomain] * 0.35 + d.domains[eventDomain] * 0.15;
    const amplificationFactor = Math.round((1 + delta * 1.8) * 100) / 100;
    const effect = amplificationFactor >= 1.10 ? '環境放大機會' : amplificationFactor <= 0.90 ? '環境壓縮阻滯' : '中性平穩';
    const motionAdvice =
      [2, 5].includes(a.star) || [2, 5].includes(m.star)
        ? '宜靜（避開動土與正面爭執）'
        : [1, 4, 6, 8, 9].includes(a.star)
          ? '宜動（適合佈局、洽談與推進）'
          : '宜穩（先核對條件再行動）';
    return {
      direction: dir,
      annualStar: { star: a.star, name: a.name, element: a.element, nature: a.nature },
      monthlyStar: { star: m.star, name: m.name, element: m.element, nature: m.nature },
      dailyStar: { star: d.star, name: d.name, element: d.element, nature: d.nature },
      amplificationFactor,
      effect,
      motionAdvice,
      summary: `${dir}方：年星【${a.name}】＋月星【${m.name}】＋日星【${d.name}】→ ${effect}（${amplificationFactor}x・${motionAdvice}）`,
    };
  };

  const ranked = LOSHU_PALACES.map(p => evalDir(p.dir)).sort((x, y) => y.amplificationFactor - x.amplificationFactor);

  return {
    centerStars: {
      annual: { star: yearCenter, name: NINE_STARS_INFO[yearCenter].name },
      monthly: { star: monthCenter, name: NINE_STARS_INFO[monthCenter].name },
      daily: { star: dayCenter, name: NINE_STARS_INFO[dayCenter].name },
    },
    grids: { annual: annualGrid, monthly: monthlyGrid, daily: dailyGrid },
    activeSector: evalDir(directionContext.activeDirection),
    residenceSector: directionContext.residenceDirection ? evalDir(directionContext.residenceDirection) : null,
    workSector: directionContext.workDirection ? evalDir(directionContext.workDirection) : null,
    bestDirectionForDomain: ranked[0],
    cautionDirectionForDomain: ranked[ranked.length - 1],
    activeDirectionAdvice: `宜動方位：${ranked[0].direction}（${ranked[0].annualStar.name}/${ranked[0].monthlyStar.name}）｜宜靜避煞方位：${ranked[ranked.length - 1].direction}（${ranked[ranked.length - 1].annualStar.name}/${ranked[ranked.length - 1].monthlyStar.name}）`,
  };
}

export function computeAlmanacJiShiAndZeRi(targetDate: Date, eventDomain: EventDomain, userZodiac = '') {
  const solar = Solar.fromYmdHms(
    targetDate.getFullYear(),
    targetDate.getMonth() + 1,
    targetDate.getDate(),
    targetDate.getHours(),
    targetDate.getMinutes(),
    0,
  );
  const lunar = solar.getLunar();
  const rawMonth = lunar.getMonth();
  const lunarDay = lunar.getDay();
  const isLeapMonth = rawMonth < 0;
  const absMonth = Math.abs(rawMonth);
  const effectiveMonth = isLeapMonth ? (lunarDay <= 15 ? absMonth : (absMonth % 12) + 1) : absMonth;

  const yi = lunar.getDayYi() ?? [];
  const ji = lunar.getDayJi() ?? [];
  const chong = `沖${lunar.getDayChongDesc()}`;
  const sha = `煞${lunar.getDaySha()}`;

  const jiShi: { branch: string; label: string; shen: string }[] = [];
  const avoidDebateHours: string[] = [];
  const seen = new Set<string>();
  for (const t of lunar.getTimes()) {
    const zhi = t.getZhi();
    if (!zhi || seen.has(zhi)) continue;
    seen.add(zhi);
    const idx = BRANCHES.indexOf(zhi as (typeof BRANCHES)[number]);
    const label = SHICHEN_LABELS[idx] ?? `${zhi}時`;
    const shen = t.getTianShen();
    if (t.getTianShenLuck() === '吉') {
      jiShi.push({ branch: zhi, label, shen });
    } else if (['白虎', '朱雀', '天刑'].includes(shen)) {
      avoidDebateHours.push(`${label}[${shen}]`);
    }
  }

  const rxMap: Record<EventDomain, RegExp> = {
    wealth: /納財|開市|交易|立券|求財|開業|出貨財/,
    career: /開市|赴任|立券|交易|簽約|會親友|出行|上任/,
    relationship: /嫁娶|納采|訂盟|會親友|祈福|相親|求嗣/,
    health: /求醫|治病|祈福|沐浴|解除|療病|休養/,
    general: /祈福|開市|交易|出行|會親友|納財|立券/,
  };
  const rx = rxMap[eventDomain];
  const zeriCandidates: { date: string; lunarDate: string; ganZhi: string; matchedYi: string[]; chong: string; sha: string }[] = [];
  for (let offset = 0; offset <= 14 && zeriCandidates.length < 3; offset++) {
    const dt = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate() + offset, 12, 0, 0);
    const l = Solar.fromYmd(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()).getLunar();
    const dChong = l.getDayChongDesc();
    const dJi = l.getDayJi() ?? [];
    const matchedYi = (l.getDayYi() ?? []).filter(x => rx.test(x));
    if (!(userZodiac && dChong.includes(userZodiac)) && !dJi.some(x => /諸事不宜|破日|大耗/.test(x)) && matchedYi.length > 0) {
      zeriCandidates.push({
        date: formatYmd(dt),
        lunarDate: `農曆${l.getMonthInChinese()}月${l.getDayInChinese()}`,
        ganZhi: `${l.getDayInGanZhi()}日`,
        matchedYi: matchedYi.slice(0, 3),
        chong: `沖${dChong}`,
        sha: `煞${l.getDaySha()}`,
      });
    }
  }

  return {
    lunarDate: `農曆${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    leapMonthNote: isLeapMonth
      ? `閏${absMonth}月${lunarDay}日，依月中分界歸屬${effectiveMonth}月`
      : `平月農曆${absMonth}月（立春換年・節氣換月・閏月月中分界）`,
    yi: yi.slice(0, 6),
    ji: ji.slice(0, 4),
    chong,
    sha,
    jiShi,
    jiShiSummary: jiShi.map(x => `${x.label}[${x.shen}]`).join('、'),
    avoidDebateHours,
    zeriCandidates,
    clashesUserZodiac: Boolean(userZodiac && chong.includes(userZodiac)),
    ganZhiCoordinate: {
      year: lunar.getYearInGanZhiByLiChun(),
      month: lunar.getMonthInGanZhiExact(),
      day: lunar.getDayInGanZhi(),
      hour: lunar.getTimeInGanZhi(),
      formatted: `${lunar.getYearInGanZhiByLiChun()}年 ${lunar.getMonthInGanZhiExact()}月 ${lunar.getDayInGanZhi()}日 ${lunar.getTimeInGanZhi()}時`,
    },
  };
}

// ============================================================================
// 2. 第二節核心：干支三象分述（天干明象＋地支藏干裡象＋納音氣象＋透干）
// ============================================================================
export function analyzeGanZhiTriLayer(
  ganZhi: string,
  dayMasterStem: HeavenlyStem,
  natalYearNayinElem: FiveElement,
  label = '',
  visibleStemsContext: string[] = [],
): GanZhiTriLayer {
  const gz = ganZhi.trim();
  const stem = (gz[0] || '甲') as HeavenlyStem;
  const branch = gz[1] || '子';
  const sInfo = STEM_META[stem] ?? STEM_META['甲'];
  const bProf = BRANCH_PROFILES[branch] ?? BRANCH_PROFILES['子'];
  const hiddenRaw = CAUSAL_BRANCH_HIDDEN_STEMS[branch] ?? CAUSAL_BRANCH_HIDDEN_STEMS['子'];
  const stemTenGod = getTenGod(dayMasterStem, stem);

  const visibleSet = new Set([stem, ...visibleStemsContext].filter(Boolean));
  const visibleElemSet = new Set(Array.from(visibleSet).map(st => STEM_META[st]?.element).filter(Boolean));

  const hiddenStems: HiddenStemEntry[] = hiddenRaw.map(h => {
    const hElem = STEM_META[h.stem]?.element ?? '土';
    const touGan = visibleSet.has(h.stem) || visibleElemSet.has(hElem);
    return {
      stem: h.stem,
      role: h.role,
      functionRole: h.functionRole,
      weight: h.weight,
      element: hElem,
      tenGod: getTenGod(dayMasterStem, h.stem),
      touGan,
      touGanStatus: touGan ? '透干（裡象變明象，力量加倍）' : '藏而不透（潛在條件，待運限引動）',
    };
  });

  const ny = getNayin(gz) ?? { name: '平穩納音', el: '土' as FiveElement };
  const nyRel = compareElements(ny.el, natalYearNayinElem);
  const differsFromMainElements = sInfo.element !== ny.el || bProf.mainElement !== ny.el;

  const posTG = new Set(['正财', '偏财', '食神', '正印', '正官']);
  const negTG = new Set(['七杀', '伤官', '劫财']);
  const stemSign = posTG.has(stemTenGod) ? 1 : negTG.has(stemTenGod) ? -1 : 0;
  const hiddenSign = posTG.has(hiddenStems[0].tenGod) ? 1 : negTG.has(hiddenStems[0].tenGod) ? -1 : 0;
  const nayinSign = nyRel.scoreDelta > 0.03 ? 1 : nyRel.scoreDelta < 0 ? -1 : 0;
  const hasDivergence = (stemSign !== 0 && hiddenSign !== 0 && stemSign !== hiddenSign) || (stemSign !== 0 && nayinSign !== 0 && stemSign !== nayinSign);

  const themeH = hiddenStems[0];
  const procH = hiddenStems[1] ?? null;
  const foreH = hiddenStems[2] ?? null;

  return {
    label,
    ganZhi: gz,
    heavenlyStemManifest: {
      stem,
      element: sInfo.element,
      tenGod: stemTenGod,
      image: sInfo.image,
      summary: `${stem}${sInfo.element}（${stemTenGod}）：${sInfo.image}`,
    },
    earthlyBranchLatent: {
      branch,
      zodiac: bProf.zodiac,
      branchElement: bProf.mainElement,
      category: bProf.category,
      branchNote: bProf.note,
      hiddenStems,
      theme: `本氣定主題：${themeH.stem}${themeH.element}（${themeH.tenGod}・${themeH.touGanStatus}）`,
      process: procH ? `中氣定過程：${procH.stem}${procH.element}（${procH.tenGod}・${procH.touGanStatus}）` : '四正專氣，主題集中無中氣分流',
      foreshadow: foreH ? `餘氣定伏筆：${foreH.stem}${foreH.element}（${foreH.tenGod}・${foreH.touGanStatus}）` : '無餘氣伏筆',
      hasTouGan: hiddenStems.some(h => h.touGan),
      summary: `${branch}(${bProf.category}・${bProf.zodiac})藏[${hiddenStems.map(h => `${h.stem}${h.element}/${h.tenGod}${h.touGan ? '★透' : ''}`).join('、')}]`,
    },
    nayinClimate: {
      name: ny.name,
      element: ny.el,
      differsFromMainElements,
      relationToNatal: nyRel.relation,
      scoreDelta: nyRel.scoreDelta,
      cautionNote: '納音主氣象與氣質輔助，不取代正五行旺衰與喜用神，不單獨下結論',
      summary: `${ny.name}（${ny.el}・${nyRel.relation}）`,
    },
    threeLayerDivergence: {
      hasDivergence,
      presentationRule: hasDivergence
        ? '天干明象、藏干裡象、納音氣象方向不同，採三層分述、不硬合成單一吉凶'
        : '三層氣象方向大體一致',
    },
  };
}

// ============================================================================
// 3. 第四節：地支三合局
// ============================================================================
export function analyzeSanHeBureaus(
  natalBranches: string[],
  transitBranches: string[],
  favElementsStr = '',
  unfavElementsStr = '',
) {
  const natalSet = new Set(natalBranches.filter(Boolean));
  const combinedSet = new Set([...natalBranches, ...transitBranches].filter(Boolean));

  const activeBureaus = SANHE_BUREAUS.flatMap(b => {
    const natalPresent = b.branches.filter(br => natalSet.has(br));
    const transitAdded = b.branches.filter(br => !natalSet.has(br) && transitBranches.includes(br));
    const allPresent = b.branches.filter(br => combinedSet.has(br));
    if (allPresent.length < 2) return [];

    const natalStatus =
      natalPresent.length === 3 ? '成局' : natalPresent.length === 2 ? (natalPresent.includes(b.center) ? '半三合' : '拱局（氣勢成形未引動）') : '未成形';
    const combinedStatus =
      allPresent.length === 3 ? '成局' : allPresent.includes(b.center) ? '半三合' : '拱局（氣勢成形未引動）';

    const triggeredByTransit = natalPresent.length === 2 && allPresent.length === 3 && transitAdded.length > 0;
    const isFavorable = favElementsStr.includes(b.element);
    const isUnfavorable = unfavElementsStr.includes(b.element);
    const favorableVerdict = isFavorable
      ? `合化${b.element}為喜用神 → 助力放大`
      : isUnfavorable
        ? `合化${b.element}為忌神 → 成局反助忌，須收斂防失衡`
        : `合化${b.element}屬中性 → 回歸四化與事件脈絡裁決`;

    return [{
      typeTag: '地支三合局（五行匯聚）' as const,
      bureauName: b.name,
      element: b.element,
      natalPresent,
      transitAdded,
      natalStatus,
      combinedStatus,
      triggeredByTransit,
      triggerWindowNote: triggeredByTransit
        ? `本命原有【${natalPresent.join('、')}】缺【${transitAdded.join('、')}】，運限補齊成【${b.name}】觸發窗！`
        : null,
      favorableVerdict,
      isFavorable,
    }];
  });

  return {
    threeTypesClarification: {
      earthlyBranchSanHe: '地支三合局（申子辰水、亥卯未木、寅午戌火、巳酉丑金：五行匯聚，四庫作墓庫）',
      nayin: '五行納音（六十甲子干支氣象，與正五行不同層）',
      ziweiSanFangSiZheng: '紫微三方四正（命遷財官四宮位星曜結構組合）',
    },
    activeBureaus,
    triggeredWindows: activeBureaus.filter(b => b.triggeredByTransit),
    dedupNote: '生肖三合貴人由此導出，與貴人模組合併判讀，不重複計分',
  };
}

// ============================================================================
// 4. 第六節：福星與貴人生肖（食神透干/有根/被制、福星貴人固定查法、三合 vs 六合、分主次）
// ============================================================================
export function calculateFuxingAndGuiren(
  fourPillars: [string, string, string, string],
  chart: ZiweiChart,
  transitYearGZ?: string,
  transitDayGZ?: string,
) {
  const [yearGZ, monthGZ, dayGZ, hourGZ] = fourPillars;
  const yearStem = (yearGZ[0] || '甲') as HeavenlyStem;
  const yearBranch = yearGZ[1] || '子';
  const dayStem = (dayGZ[0] || '甲') as HeavenlyStem;
  const allBranches = [yearGZ[1], monthGZ[1], dayGZ[1], hourGZ[1]];

  const shishenStems: string[] = [];
  const shishenRoots: string[] = [];
  const pianYinPresent: string[] = [];
  const labels = ['年柱', '月柱', '日柱', '時柱'];

  fourPillars.forEach((gz, idx) => {
    const st = (gz[0] || '甲') as HeavenlyStem;
    const br = gz[1] || '子';
    if (idx !== 2) {
      const tg = getTenGod(dayStem, st);
      if (tg === '食神') shishenStems.push(`${labels[idx]}天干(${st})`);
      if (tg === '偏印') pianYinPresent.push(`${labels[idx]}天干(${st})`);
    }
    for (const h of CAUSAL_BRANCH_HIDDEN_STEMS[br] ?? []) {
      const htg = getTenGod(dayStem, h.stem);
      if (htg === '食神') shishenRoots.push(`${labels[idx]}藏干(${h.stem}/${h.role})`);
      if (htg === '偏印' && h.role === '本氣') pianYinPresent.push(`${labels[idx]}本氣(${h.stem})`);
    }
  });

  const isTouGan = shishenStems.length > 0;
  const hasRoot = shishenRoots.length > 0;
  const isControlledByPianYin = (isTouGan || hasRoot) && pianYinPresent.length > 0;

  const fuxingTargets = Array.from(new Set([...(FUXING_MAP[dayStem] ?? []), ...(FUXING_MAP[yearStem] ?? [])]));
  const fuxingHits = allBranches.filter(b => fuxingTargets.includes(b));

  const tianyiPrimary = TIANYI_MAP[dayStem] ?? [];
  const tianyiSecondary = (TIANYI_MAP[yearStem] ?? []).filter(b => !tianyiPrimary.includes(b));

  const kuiYue = TIANKUI_TIANYUE_MAP[yearStem] ?? { kui: '丑', yue: '未' };
  const findBranchPalace = (br: string) => {
    const idx = BRANCHES.indexOf(br as (typeof BRANCHES)[number]);
    const p = chart.palaces.find(x => x.branch === idx);
    return p ? `${p.name}(${br}宮)` : `${br}宮`;
  };

  const userSanHe = SANHE_BUREAUS.find(b => (b.branches as readonly string[]).includes(yearBranch)) ?? SANHE_BUREAUS[0];
  const sanHeTeamZodiacs = userSanHe.branches.filter(b => b !== yearBranch).map(branchToZodiac);
  const liuHePartnerZodiac = branchToZodiac(LIUHE_MAP[yearBranch] ?? '丑');

  const natalPrimaryZodiacs = tianyiPrimary.map(branchToZodiac);
  const natalSecondaryZodiacs = tianyiSecondary.map(branchToZodiac);
  const annualNobleZodiacs = transitYearGZ ? (TIANYI_MAP[transitYearGZ[0]] ?? []).map(branchToZodiac) : [];
  const dailyNobleZodiacs = transitDayGZ ? (TIANYI_MAP[transitDayGZ[0]] ?? []).map(branchToZodiac) : [];

  return {
    shishen: {
      present: isTouGan || hasRoot,
      isTouGan,
      hasRoot,
      isControlledByPianYin,
      note:
        isTouGan || hasRoot
          ? `食神（福星）：${isTouGan ? '透干顯象' : '藏支未透'}・${hasRoot ? '地支有根' : '虛浮無根'}・${isControlledByPianYin ? `見偏印(${pianYinPresent.join('、')})牽制` : '無偏印制剋，食神生財順暢'}`
          : '原局未見食神，待運限食傷引動',
    },
    fuxingGuiren: {
      standardRule: FUXING_GUIREN_STANDARD_NOTE,
      targetBranches: fuxingTargets,
      natalHits: fuxingHits,
    },
    tianKuiTianYue: {
      tianKui: findBranchPalace(kuiYue.kui),
      tianYue: findBranchPalace(kuiYue.yue),
    },
    zodiacAllies: {
      sanHeTeam: { bureau: userSanHe.name, zodiacs: sanHeTeamZodiacs, role: '團隊與長期助力（與三合局合併不重複計分）' },
      liuHePartner: { zodiac: liuHePartnerZodiac, role: '一對一合作對象' },
    },
    tieredNobleZodiacs: {
      natalPrimary: { tier: '主貴人（本命日干天乙）', zodiacs: natalPrimaryZodiacs },
      natalSecondary: { tier: '輔貴人（本命年干天乙）', zodiacs: natalSecondaryZodiacs },
      liuHeOneOnOne: { tier: '一對一合作（六合）', zodiacs: [liuHePartnerZodiac] },
      sanHeTeam: { tier: '團隊長期（三合）', zodiacs: sanHeTeamZodiacs },
      annualTransit: { tier: '流年貴人（當年天乙）', zodiacs: annualNobleZodiacs },
      dailyTransit: { tier: '流日貴人（當日天乙）', zodiacs: dailyNobleZodiacs },
    },
    summary: `主貴人(本命日干天乙)：${natalPrimaryZodiacs.join('、')}｜六合一對一：${liuHePartnerZodiac}｜三合團隊：${sanHeTeamZodiacs.join('、')}` +
      (annualNobleZodiacs.length ? `｜流年貴人：${annualNobleZodiacs.join('、')}` : '') +
      (dailyNobleZodiacs.length ? `｜流日貴人：${dailyNobleZodiacs.join('、')}` : ''),
  };
}

// ============================================================================
// 5. 第八～十節：權重正規化、雙欄驗證閉環與衝突裁決
// ============================================================================
export function normalizeLayerWeights(weights: Partial<LayerWeights>): LayerWeights {
  const keys = Object.keys(DEFAULT_LAYER_WEIGHTS) as (keyof LayerWeights)[];
  const raw = {} as LayerWeights;
  let sum = 0;
  for (const k of keys) {
    const provided = weights[k];
    if (DEFAULT_LAYER_WEIGHTS[k] === 0 && (provided === undefined || provided === 0)) {
      raw[k] = 0;
      continue;
    }
    const v = typeof provided === 'number' && !Number.isNaN(provided)
      ? Math.max(k === 'sanFeiSiHua' ? 0 : 0.02, provided)
      : DEFAULT_LAYER_WEIGHTS[k];
    raw[k] = v;
    sum += v;
  }
  const out = {} as LayerWeights;
  const activeKeys = keys.filter(k => raw[k] > 0);
  const lastActive = activeKeys[activeKeys.length - 1] ?? 'dailyAlmanac';
  let running = 0;
  keys.forEach((k) => {
    if (raw[k] === 0 || sum === 0) {
      out[k] = 0;
    } else if (k === lastActive) {
      out[k] = Math.round((1 - running) * 1000) / 1000;
    } else {
      out[k] = Math.round((raw[k] / sum) * 1000) / 1000;
      running += out[k];
    }
  });
  return out;
}

export function getLayerWeights(sessionId = 'default'): LayerWeights {
  return memoryWeights[sessionId] ? normalizeLayerWeights(memoryWeights[sessionId]) : { ...DEFAULT_LAYER_WEIGHTS };
}

export function getWeightAdjustmentLogs(sessionId = 'default'): WeightAdjustmentLog[] {
  return [...(memoryLogs[sessionId] ?? [])];
}

export function registerPrediction(
  sessionId: string,
  payload: Omit<PredictionRecord, 'predictionId' | 'sessionId' | 'createdAt' | 'reconciliation'>,
): PredictionRecord {
  const record: PredictionRecord = {
    ...payload,
    predictionId: `pred_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sessionId,
    createdAt: new Date().toISOString(),
    reconciliation: null,
  };
  const list = memoryPredictions[sessionId] ?? [];
  list.push(record);
  memoryPredictions[sessionId] = list.slice(-100);
  return record;
}

export function reconcilePrediction(
  sessionId: string,
  predictionId: string,
  actual: {
    hitStatus: 'hit' | 'partial' | 'miss';
    conditionOccurred?: boolean | 'partial';
    consciousActionTaken?: boolean | 'partial' | null;
    actualOutcome?: string;
    actualDate?: string | null;
    reason?: string;
    notes?: string;
  },
) {
  const list = memoryPredictions[sessionId] ?? [];
  const idx = list.findIndex(p => p.predictionId === predictionId);
  if (idx === -1) return { success: false as const, error: `找不到預測紀錄 ${predictionId}` };

  const pred = list[idx];
  const hitNumeric = actual.hitStatus === 'hit' ? 1 : actual.hitStatus === 'partial' ? 0.5 : 0;
  const prob = pred.confidence.score / 100;
  const calibrationError = Math.round(Math.pow(prob - hitNumeric, 2) * 1000) / 1000;
  const conditionOccurred = actual.conditionOccurred ?? (actual.hitStatus === 'hit' ? true : actual.hitStatus === 'partial' ? 'partial' : false);
  const consciousActionTaken = actual.consciousActionTaken ?? null;
  const withinTimeWindow = actual.actualDate
    ? actual.actualDate >= pred.timeWindow.startDate && actual.actualDate <= pred.timeWindow.endDate
    : null;

  pred.reconciliation = {
    reconciledAt: new Date().toISOString(),
    hitStatus: actual.hitStatus,
    hitNumeric,
    conditionOccurred,
    consciousActionTaken,
    actualOutcome: actual.actualOutcome ?? '',
    actualDate: actual.actualDate ?? null,
    withinTimeWindow,
    calibrationError,
    notes: actual.notes ?? '',
  };

  const previousWeights = getLayerWeights(sessionId);
  const candidate = { ...previousWeights };
  const redirectedByConsciousness = conditionOccurred === true && consciousActionTaken === true && actual.hitStatus === 'miss';
  let adjustmentReason = '';

  if (redirectedByConsciousness) {
    adjustmentReason = '對帳確認條件已出現且當事人主動覺察改向（意識節點生效），維持既有權重不誤懲罰模型';
  } else {
    const keys = Object.keys(DEFAULT_LAYER_WEIGHTS) as (keyof LayerWeights)[];
    for (const k of keys) {
      if (previousWeights[k] === 0) continue;
      const sig = pred.layerSignals[k] ?? 0;
      const delta =
        actual.hitStatus === 'hit'
          ? sig >= 0 ? 0.015 : -0.008
          : actual.hitStatus === 'miss'
            ? sig >= 0 ? -0.02 : 0.01
            : 0.004;
      candidate[k] = Math.max(0.03, candidate[k] + delta);
    }
    adjustmentReason = actual.reason || `依雙欄對帳(${actual.hitStatus}，條件出現=${conditionOccurred}，覺察行動=${consciousActionTaken}，Brier=${calibrationError})調整權重並正規化至 100%`;
  }

  const updatedWeights = normalizeLayerWeights(candidate);
  memoryWeights[sessionId] = updatedWeights;
  const logs = memoryLogs[sessionId] ?? [];
  logs.push({
    timestamp: new Date().toISOString(),
    predictionId,
    reason: adjustmentReason,
    before: previousWeights,
    after: updatedWeights,
  });
  memoryLogs[sessionId] = logs.slice(-50);

  return {
    success: true as const,
    reconciliation: pred.reconciliation,
    previousWeights,
    updatedWeights,
    adjustmentReason,
    weightLogs: getWeightAdjustmentLogs(sessionId),
  };
}

// ============================================================================
// 6. 統一全鏈運算 ＋ 八大模組守門員 ＋ 睡前對隔日九段預測 ＋ Prompt 序列化
// ============================================================================
export function runCausalPredictionPipeline(options: {
  chart: ZiweiChart;
  query?: string;
  targetDate?: Date;
  residenceDirection?: string;
  workDirection?: string;
  direction?: string;
  eventDomain?: EventDomain;
  sessionId?: string;
  realityConstraints?: RealityConstraints;
  register?: boolean;
}) {
  const { chart } = options;
  const query = options.query ?? '';
  const targetDate = options.targetDate ?? new Date();
  const sessionId = options.sessionId ?? (chart.birthInfo.name || 'default');
  const directionContext = parseDirectionContext(query, options);
  const eventDomain = detectEventDomain(query, options.eventDomain);

  // 取得四柱
  const rawFP = chart.lunarInfo.fourPillars;
  const fourPillars: [string, string, string, string] = [
    rawFP?.[0] || `${STEMS[chart.lunarInfo.yearStem] ?? '甲'}${BRANCHES[chart.lunarInfo.yearBranch] ?? '子'}`,
    rawFP?.[1] || '丙寅',
    rawFP?.[2] || '戊辰',
    rawFP?.[3] || '庚申',
  ];
  const dayMaster = (fourPillars[2][0] || '甲') as HeavenlyStem;
  const yearNayin = getNayin(fourPillars[0]) ?? { name: '海中金', el: '金' as FiveElement };
  const userZodiac = branchToZodiac(fourPillars[0][1] || '子');

  // 1. 大環境層
  const solarTerm = getSolarTermInfo(targetDate);
  const almanac = computeAlmanacJiShiAndZeRi(targetDate, eventDomain, userZodiac);
  const seasonalStrength = getSeasonalFiveElementStrength(almanac.ganZhiCoordinate.month[1] || '子');
  const nineStars = calculateNinePalaceFlyingStars(targetDate, directionContext, eventDomain);

  // 2. 因：命宮納音定五行局、四柱藏干、三合局、福星貴人
  const mingPalace = chart.palaces.find(p => p.isMingGong) ?? chart.palaces[0];
  const mingGZ = `${STEMS[mingPalace.stem] ?? '甲'}${BRANCHES[mingPalace.branch] ?? '寅'}`;
  const mingNayin = getNayin(mingGZ) ?? { name: '爐中火', el: '火' as FiveElement };
  const bureauByMingNayin = NAYIN_ELEMENT_TO_ZIWEI_BUREAU[mingNayin.el];

  const dmElem = STEM_META[dayMaster]?.element ?? '木';
  const motherElem = (Object.keys(GENERATES) as FiveElement[]).find(k => GENERATES[k] === dmElem) ?? '水';
  const childElem = GENERATES[dmElem];
  const wealthElem = OVERCOMES[dmElem];
  const officerElem = (Object.keys(OVERCOMES) as FiveElement[]).find(k => OVERCOMES[k] === dmElem) ?? '金';

  // 統計四柱顯性五行與地支藏干五行，計算身強／身弱以確定喜用神與忌神（供 v4 天缺地補人修查表用）
  const elementCounts: Record<FiveElement, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  const hiddenElementCounts: Record<FiveElement, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const pillar of fourPillars) {
    const sEl = STEM_META[pillar[0]]?.element;
    const bEl = BRANCH_PROFILES[pillar[1]]?.mainElement;
    if (sEl) elementCounts[sEl] += 1;
    if (bEl) elementCounts[bEl] += 1;
    for (const h of CAUSAL_BRANCH_HIDDEN_STEMS[pillar[1]] ?? []) {
      const hEl = STEM_META[h.stem]?.element;
      if (hEl) hiddenElementCounts[hEl] += 1;
    }
  }
  const supportWeight =
    elementCounts[dmElem] + elementCounts[motherElem] +
    (hiddenElementCounts[dmElem] + hiddenElementCounts[motherElem]) * 0.4;
  const totalWeight =
    Object.values(elementCounts).reduce((a, b) => a + b, 0) +
    Object.values(hiddenElementCounts).reduce((a, b) => a + b, 0) * 0.4;
  const isStrongDayMaster = totalWeight > 0 && supportWeight / totalWeight >= 0.5;
  const usefulElem: FiveElement = isStrongDayMaster ? wealthElem : motherElem;
  const avoidElem: FiveElement = isStrongDayMaster ? motherElem : officerElem;

  const favStr = isStrongDayMaster ? `${wealthElem}、${childElem}` : `${motherElem}、${dmElem}`;
  const unfavStr = isStrongDayMaster ? `${motherElem}、${dmElem}` : `${officerElem}、${wealthElem}`;

  const remedies = computeEarthHumanRemedies({
    usefulElement: usefulElem,
    avoidElement: avoidElem,
    elementCounts,
    hiddenElementCounts,
  });

  const sanHe = analyzeSanHeBureaus(
    fourPillars.map(p => p[1]),
    [almanac.ganZhiCoordinate.year[1], almanac.ganZhiCoordinate.month[1], almanac.ganZhiCoordinate.day[1]],
    favStr,
    unfavStr,
  );
  const guiren = calculateFuxingAndGuiren(fourPillars, chart, almanac.ganZhiCoordinate.year, almanac.ganZhiCoordinate.day);
  const treasuryClashes = detectTreasuryClashes(
    fourPillars.map(p => p[1]),
    [
      { label: '流年', branch: almanac.ganZhiCoordinate.year[1] },
      { label: '流月', branch: almanac.ganZhiCoordinate.month[1] },
      { label: '流日', branch: almanac.ganZhiCoordinate.day[1] },
    ],
  );

  // 3. 緣：複用現有五層運限＋三飛四化，補上每層三象分述與逐柱合沖刑害透干
  const yunxian = computeYunxianSnapshot(chart, targetDate);
  const mf = computeMagneticField({ chart, referenceYear: targetDate.getFullYear() });
  const visibleStems = [
    ...fourPillars.map(p => p[0]),
    almanac.ganZhiCoordinate.year[0],
    almanac.ganZhiCoordinate.month[0],
    almanac.ganZhiCoordinate.day[0],
  ];

  const triYear = analyzeGanZhiTriLayer(almanac.ganZhiCoordinate.year, dayMaster, yearNayin.el, '流年', visibleStems);
  const triMonth = analyzeGanZhiTriLayer(almanac.ganZhiCoordinate.month, dayMaster, yearNayin.el, '流月', visibleStems);
  const triDay = analyzeGanZhiTriLayer(almanac.ganZhiCoordinate.day, dayMaster, yearNayin.el, '流日', visibleStems);
  const triHour = analyzeGanZhiTriLayer(almanac.ganZhiCoordinate.hour, dayMaster, yearNayin.el, '流時', visibleStems);
  const triDaXian = yunxian.daXian
    ? analyzeGanZhiTriLayer(`${yunxian.daXian.stemName}${yunxian.daXian.branchName}`, dayMaster, yearNayin.el, '大限', visibleStems)
    : null;
  const triXiaoXian = analyzeGanZhiTriLayer(`${yunxian.xiaoXian.stemName}${yunxian.xiaoXian.branchName}`, dayMaster, yearNayin.el, '小限', visibleStems);

  // 逐柱互動（流年／流日 × 本命四柱）
  const pillarNames = ['年柱', '月柱', '日柱', '時柱'];
  const natalInteractions: string[] = [];
  for (const [layerLabel, gz] of [['流年', almanac.ganZhiCoordinate.year], ['流日', almanac.ganZhiCoordinate.day]] as const) {
    fourPillars.forEach((nGZ, i) => {
      const rels: string[] = [];
      if (LIUHE_MAP[gz[1]] === nGZ[1]) rels.push(`六合(${gz[1]}${nGZ[1]})`);
      if (LIUCHONG_MAP[gz[1]] === nGZ[1]) rels.push(`六沖(${gz[1]}${nGZ[1]})`);
      if (isXingPair(gz[1], nGZ[1])) rels.push(`相刑(${gz[1]}${nGZ[1]})`);
      if (LIUHAI_MAP[gz[1]] === nGZ[1]) rels.push(`相害(${gz[1]}${nGZ[1]})`);
      if ((CAUSAL_BRANCH_HIDDEN_STEMS[nGZ[1]] ?? []).some(h => h.stem === gz[0])) rels.push(`藏干透干(${gz[0]})`);
      if (rels.length > 0) natalInteractions.push(`${layerLabel}[${gz}]×本命${pillarNames[i]}[${nGZ}]：${rels.join('、')}`);
    });
  }

  // 4. v4 權重（大環境為閘門不計分；本命30% / 大運大限30% / 流年含小限25% / 九宮方位8% / 流月流日農民曆7%；四化分屬各層）＋ 衝突裁決
  const w = getLayerWeights(sessionId);
  const sihuaSig = Math.max(-1, Math.min(1, mf.dualTrack.flyingMatrixScore / 20));
  // 生年四化歸本命層，不再獨立拆 15%
  const natalSig = Math.max(-1, Math.min(1, (mf.dualTrack.sanheBackgroundScore / 15) * 0.6 + sihuaSig * 0.4));
  const decadalSig = triDaXian ? Math.max(-1, Math.min(1, triDaXian.nayinClimate.scoreDelta * 4 + 0.15)) : 0.1;
  // 同源不重複計分：流年干支與九宮年飛星合併為單一年證據
  const annualSig = Math.max(-1, Math.min(1, (triYear.nayinClimate.scoreDelta * 3 + (nineStars.activeSector.annualStar.nature.includes('吉') ? 0.25 : -0.20)) / 2));
  const nineEnvSig = Math.max(-1, Math.min(1, (nineStars.activeSector.amplificationFactor - 1) * 2.5));
  let dailySig = Math.max(-1, Math.min(1, (almanac.clashesUserZodiac ? -0.45 : 0.20) + triDay.nayinClimate.scoreDelta * 2));

  // 大環境閘門（節氣・流年氣象・九宮年飛星，不計分，只輸出「順／逆／平」定總判基調）
  const annualCenterNature = NINE_STARS_INFO[nineStars.centerStars.annual.star]?.nature ?? '平';
  const seasonalUseful =
    seasonalStrength.states.旺 === usefulElem || seasonalStrength.states.相 === usefulElem
      ? 1
      : seasonalStrength.states.死 === usefulElem || seasonalStrength.states.囚 === usefulElem
        ? -1
        : 0;
  const macroGateScore =
    (annualCenterNature.includes('吉') ? 1 : annualCenterNature.includes('凶') ? -1 : 0) +
    (triYear.nayinClimate.scoreDelta > 0.03 ? 1 : triYear.nayinClimate.scoreDelta < -0.03 ? -1 : 0) +
    seasonalUseful;
  const macroGate: MacroGateStatus = macroGateScore >= 1 ? '順' : macroGateScore <= -1 ? '逆' : '平';
  const macroGateReason = `節氣【${solarTerm.currentTerm}】(${seasonalStrength.states.旺}旺${seasonalStrength.states.相}相) × 流年氣象【${triYear.nayinClimate.name}】× 年中宮【${nineStars.centerStars.annual.name}】→ 大環境定調【${macroGate}】（閘門不計分）`;

  const macroDir = decadalSig * w.decadal + annualSig * w.annual;
  let detailDemotedToNoise = false;
  if ((macroDir > 0.05 && dailySig < -0.1) || (macroDir < -0.05 && dailySig > 0.1)) {
    dailySig *= 0.35;
    detailDemotedToNoise = true;
  }

  let weighted =
    natalSig * w.natalPattern +
    decadalSig * w.decadal +
    annualSig * w.annual +
    sihuaSig * w.sanFeiSiHua +
    nineEnvSig * w.ninePalaceEnv +
    dailySig * w.dailyAlmanac;

  let realityOverrideApplied = false;
  if (options.realityConstraints && Object.values(options.realityConstraints).some(Boolean)) {
    weighted = Math.min(weighted, -0.25);
    realityOverrideApplied = true;
  }

  const compositeScore = Math.max(20, Math.min(95, Math.round(62 + weighted * 45)));
  const trend =
    macroGate === '順' && compositeScore >= 65
      ? '【順】順勢承接（大環境與運限共振，務實行動可見實質累積）'
      : macroGate === '逆' || compositeScore <= 48
        ? '【逆】收斂排雷（外在壓力或化忌收斂較顯，守成減法即最佳策略）'
        : '【平】穩中求進（條件中性，關鍵在意識覺察與日常地補人修）';

  const startStr = formatYmd(targetDate);
  const windowDays = eventDomain === 'health' ? 14 : eventDomain === 'relationship' ? 30 : 21;
  const endDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate() + windowDays);
  const timeWindow = {
    startDate: startStr,
    endDate: formatYmd(endDate),
    windowDays,
    peakDates: almanac.zeriCandidates.map(z => z.date),
    label: `${startStr} ～ ${formatYmd(endDate)}（${windowDays} 天觀察窗）`,
  };

  const alignedSystems =
    (Math.abs(nineStars.activeSector.amplificationFactor - 1) >= 0.08 ? 1 : 0) +
    (mf.dualTrack.flyingRuleHits.length > 0 ? 1 : 0) +
    1;
  const confScore = Math.max(40, Math.min(90, (alignedSystems >= 3 ? 78 : 66) + (directionContext.hasExplicitDirection ? 5 : 0) - (detailDemotedToNoise ? 4 : 0)));
  const confidence = {
    score: confScore,
    level: (confScore >= 75 ? '高' : confScore >= 58 ? '中' : '低') as '高' | '中' | '低',
    alignedSystems,
    historicalHitRate: null as number | null,
    invalidationConditions: [
      '若出生時辰誤差超過 15 分鐘導致換宮須重新起盤',
      '若當事人在【意識】節點主動改向，或現實健康／財務／法律合約條件突變，結果將優先修正',
    ],
  };

  const layerSignals: Record<keyof LayerWeights, number> = {
    natalPattern: Math.round(natalSig * 100) / 100,
    decadal: Math.round(decadalSig * 100) / 100,
    annual: Math.round(annualSig * 100) / 100,
    sanFeiSiHua: Math.round(sihuaSig * 100) / 100,
    ninePalaceEnv: Math.round(nineEnvSig * 100) / 100,
    dailyAlmanac: Math.round(dailySig * 100) / 100,
  };

  const record = options.register
    ? registerPrediction(sessionId, {
        eventDomain,
        query,
        direction: directionContext.activeDirection,
        expectedTrend: trend,
        compositeScore,
        timeWindow,
        confidence,
        layerSignals,
      })
    : null;

  const result = {
    input: { date: startStr, directionContext, eventDomain },
    macroEnvironment: {
      calendarStandard: '全系統立春換年；八字與九宮節氣換月；紫微依農曆月日安星，閏月以月中分界；時辰用當地真太陽時，分早晚子（v4 鎖定口徑）',
      macroGate,
      macroGateReason,
      solarTerm,
      seasonalStrength,
      almanac,
      nineStars,
    },
    yin: {
      fourPillars,
      dayMaster,
      yearNayin,
      mingPalaceNayin: { ganZhi: mingGZ, ...mingNayin, ziweiBureau: bureauByMingNayin },
      sanHe,
      guiren,
      remedies,
      natalTriLayerComparisons: fourPillars.map((gz, idx) => ({
        label: ['年柱', '月柱', '日柱', '時柱'][idx],
        comp: computeTriLayerPillarComparison(gz),
      })),
      yearVsDayNayin: computeInterPillarNayinComparison('年柱納音', fourPillars[0], '日柱納音', fourPillars[2]),
    },
    yuan: {
      triDaXian,
      triXiaoXian,
      triYear,
      triMonth,
      triDay,
      triHour,
      natalInteractions,
      treasuryClashes,
      transitTriLayerComparisons: [
        { label: '流年', comp: computeTriLayerPillarComparison(almanac.ganZhiCoordinate.year) },
        { label: '流月', comp: computeTriLayerPillarComparison(almanac.ganZhiCoordinate.month) },
        { label: '流日', comp: computeTriLayerPillarComparison(almanac.ganZhiCoordinate.day) },
      ],
      transitInterNayin: [
        computeInterPillarNayinComparison('流年納音', almanac.ganZhiCoordinate.year, '本命年柱納音', fourPillars[0]),
        computeInterPillarNayinComparison('流年納音', almanac.ganZhiCoordinate.year, '本命日柱納音', fourPillars[2]),
        computeInterPillarNayinComparison('流月納音', almanac.ganZhiCoordinate.month, '本命日柱納音', fourPillars[2]),
        computeInterPillarNayinComparison('流日納音', almanac.ganZhiCoordinate.day, '本命日柱納音', fourPillars[2]),
      ].filter((x): x is NonNullable<typeof x> => Boolean(x)),
    },
    remedies,
    conflictResolution: {
      macroGate,
      weights: w,
      layerSignals,
      compositeScore,
      trend,
      detailDemotedToNoise,
      realityOverrideApplied,
    },
    verificationLoop: {
      predictionId: record?.predictionId ?? null,
      timeWindow,
      confidence,
      dualReconcileFields: ['當時的天（運限四化）', '當時的地（環境方位）', '當時的人（本命性情反應）'],
    },
  };

  return {
    ...result,
    complianceCheck: validateEightMandatoryModules(result),
  };
}

export interface ComplianceCheckResult {
  valid: boolean;
  checkedModules: Record<string, boolean>;
  missingModules: string[];
  forbiddenTermsFound: string[];
}

export function validateEightMandatoryModules(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pipeline: any,
  renderedText = '',
): ComplianceCheckResult {
  const p = pipeline;
  const checks: Record<string, boolean> = {
    '24節氣': Boolean(p?.macroEnvironment?.solarTerm?.currentTerm && p?.macroEnvironment?.seasonalStrength),
    '農民曆': Boolean(p?.macroEnvironment?.almanac?.lunarDate && p?.macroEnvironment?.almanac?.jiShi?.length > 0),
    '八字': Boolean(p?.yin?.fourPillars?.length === 4 && p?.yuan?.triDay?.earthlyBranchLatent?.hiddenStems?.length > 0),
    '紫微三方四正': Boolean(p?.yin?.mingPalaceNayin?.ziweiBureau),
    '飛星四化': Boolean(p?.conflictResolution?.layerSignals),
    '五行納音': Boolean(p?.yin?.yearNayin?.name && p?.yin?.mingPalaceNayin?.name && p?.yuan?.triDay?.nayinClimate?.name),
    '福星與貴人生肖': Boolean(p?.yin?.guiren?.tieredNobleZodiacs?.natalPrimary?.zodiacs?.length > 0),
    '九宮飛星': Boolean(p?.macroEnvironment?.nineStars?.activeSector),
  };
  const missingModules = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k);
  const forbiddenTermsFound = renderedText ? (renderedText.match(/前世今生|前世業力|前世|輪迴轉世|宿命註定|命中註定|絕對註定/g) ?? []) : [];

  return {
    valid: missingModules.length === 0 && forbiddenTermsFound.length === 0,
    checkedModules: checks,
    missingModules,
    forbiddenTermsFound,
  };
}

export function generateNextDayBedtimeForecast(options: {
  chart: ZiweiChart;
  baseDate?: Date;
  residenceDirection?: string;
  workDirection?: string;
  sessionId?: string;
}) {
  const base = options.baseDate ?? new Date();
  const nextDay = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1, 9, 0, 0);
  const p = runCausalPredictionPipeline({
    chart: options.chart,
    targetDate: nextDay,
    residenceDirection: options.residenceDirection,
    workDirection: options.workDirection,
    sessionId: options.sessionId,
    query: '明日睡前綜合預測',
    register: true,
  });

  const lr = p.yuan.triDay;
  const ln = p.yuan.triYear;
  const ly = p.yuan.triMonth;
  const ns = p.macroEnvironment.nineStars;
  const gr = p.yin.guiren.tieredNobleZodiacs;
  const rem = p.remedies;

  const earthText = rem.earth
    ? `${rem.weakNoRootUseMother && rem.motherEarth ? `【${rem.usefulElement}弱無根・優先補生我者「${rem.motherElement}」】顏色：${rem.motherEarth.colorsZh}｜五音：${rem.motherEarth.toneZh}｜方位：${rem.motherEarth.directionZh}｜時辰：${rem.motherEarth.hoursZh}；` : ''}喜用【${rem.usefulElement}】地補（表15）— 顏色：${rem.earth.colorsZh}｜五音：${rem.earth.toneZh}｜方位：${rem.earth.directionZh}｜時辰：${rem.earth.hoursZh}｜可多親近貴人生肖【${gr.natalPrimary.zodiacs.join('、')}】`
    : '喜用神尚未確認，暫不指定五行，先以規律作息與整潔環境為主';
  const humanText = rem.human
    ? `人補（表16・${rem.human.natureZh}）：${rem.human.actionsZh}｜明天可以主動選擇的一件事：${rem.human.tomorrowChoiceZh}`
    : '明天主動留 15 分鐘靜心覺察，再做關鍵決定';
  const avoidWarn = rem.missingAvoidWarningZh ? `｜⚠️ ${rem.missingAvoidWarningZh}` : '';
  const treasuryNote = p.yuan.treasuryClashes.length > 0
    ? `｜四庫沖開庫：${p.yuan.treasuryClashes.map(c => c.noteZh).join('；')}`
    : '';

  const sections = {
    1: `**1. 總判**：【${formatYmd(nextDay)}】大環境閘門【${p.macroEnvironment.macroGate}】｜${p.conflictResolution.trend}〔依據：大環境閘門＋五層權重30/30/25/8/7〕`,
    2: `**2. 大環境**：節氣【${p.macroEnvironment.solarTerm.currentTerm}】（${p.macroEnvironment.seasonalStrength.summary}）｜流日【${lr.ganZhi}】明象[${lr.heavenlyStemManifest.tenGod}]／藏干裡象[${lr.earthlyBranchLatent.summary}]／納音[${lr.nayinClimate.summary}]｜九宮日飛星方位：${ns.activeSector.summary}`,
    3: `**3. 工作事業**：十年大限（30%）與流年【${ln.ganZhi}】（25%）定主軸，流日【${lr.ganZhi}・${lr.heavenlyStemManifest.tenGod}】為日常觸發（大環境壓細節，四化分屬各層）${treasuryNote}`,
    4: `**4. 財務資源**：回歸財帛宮與化祿落點，祿隨忌走、先核對風險再承接資源；流日納音【${lr.nayinClimate.name}】對年命【${p.yin.yearNayin.name}】呈${lr.nayinClimate.relationToNatal}`,
    5: `**5. 人際關係**：分主次貴人生肖——主貴人【${gr.natalPrimary.zodiacs.join('、')}】、六合一對一【${gr.liuHeOneOnOne.zodiacs.join('、')}】、三合團隊【${gr.sanHeTeam.zodiacs.join('、')}】、流年【${gr.annualTransit.zodiacs.join('、')}】、流日【${gr.dailyTransit.zodiacs.join('、')}】；三合補局：${p.yin.sanHe.triggeredWindows.map(t => t.triggerWindowNote).join('；') || '無新補局'}`,
    6: `**6. 健康精力**：配合節氣【${p.macroEnvironment.solarTerm.currentTerm}】作息調養（${p.macroEnvironment.solarTerm.tiaoHouAdvice ?? '規律作息、避免過勞'}；僅作精力節律參考，不作醫療診斷）`,
    7: `**7. 納音層**：本命年命【${p.yin.fourPillars[0]}・${p.yin.yearNayin.name}】／命宮【${p.yin.mingPalaceNayin.ganZhi}・${p.yin.mingPalaceNayin.name}（定${p.yin.mingPalaceNayin.ziweiBureau}）】；流年【${ln.nayinClimate.name}】、流月【${ly.nayinClimate.name}】、流日【${lr.nayinClimate.name}】`,
    8: `**8. 時段與方位**：重要溝通／核對吉時【${p.macroEnvironment.almanac.jiShi.slice(0, 3).map(x => `${x.label}[${x.shen}]`).join('、')}】｜避免爭辯【${p.macroEnvironment.almanac.avoidDebateHours.slice(0, 2).join('、') || '日沖時段'}】｜${ns.activeDirectionAdvice}`,
    9: `**9. 地補與人補**：${earthText}｜${humanText}${avoidWarn} ${rem.basisTag}`,
    10: `**10. 今日回溯（決策回溯 7 步，不做對錯評分）**：回顧今天最重要的一個決定，從「① 事件與決定 → ② 當時的天（運限四化）→ ③ 當時的地（環境方位）→ ④ 當時的人（本命性情反應）→ ⑤ 理解原因（不說早知道就）→ ⑥ 這個決定引動的新因 → ⑦ 往後的地補與人補」溫柔整理，把每一次選擇化為下次更清醒的起點。`,
  };

  const markdown = Object.values(sections).join('\n');
  return {
    forecastDate: formatYmd(nextDay),
    predictionId: p.verificationLoop.predictionId,
    sections,
    markdown,
    complianceCheck: validateEightMandatoryModules(p, markdown),
    pipeline: p,
  };
}

/**
 * 序列化為後台精算補充區塊（供 lib/ai-client.ts 注入，完整保留原本療癒導師說話語氣）
 */
export function serializeCausalSupplementForPrompt(
  chart: ZiweiChart,
  targetDate: Date,
  question = '',
): string {
  const p = runCausalPredictionPipeline({
    chart,
    query: question,
    targetDate,
    register: false,
  });
  const m = p.macroEnvironment;
  const lr = p.yuan.triDay;
  const ln = p.yuan.triYear;
  const ly = p.yuan.triMonth;
  const gr = p.yin.guiren;
  const rem = p.remedies;

  const remedyLine = rem.earth && rem.human
    ? `- 天缺地補人修（表15＋表16）：${rem.basisTag}｜地補（顏色:${rem.earth.colorsZh}／五音:${rem.earth.toneZh}／方位:${rem.earth.directionZh}／時辰:${rem.earth.hoursZh}` +
      `${rem.weakNoRootUseMother && rem.motherEarth ? `；⚠️ ${rem.usefulElement}弱無根優先補生我者${rem.motherElement}[顏色:${rem.motherEarth.colorsZh}／方位:${rem.motherEarth.directionZh}]` : ''}）｜人補（${rem.human.natureZh}）：${rem.human.actionsZh}｜明天可主動選擇：${rem.human.tomorrowChoiceZh}` +
      `${rem.missingAvoidWarningZh ? `｜⚠️ ${rem.missingAvoidWarningZh}` : ''}`
    : `- 天缺地補人修：喜用神尚未確認，先不指定五行，建議規律作息與覺察練習`;

  return [
    `### 因果預測補強實算 v4（大環境閘門不計分／本命30-大運30-流年25-九宮8-流月日7／四化分屬各層／天缺地補人修）`,
    `- 曆法與座標：${m.calendarStandard}｜干支座標：${m.almanac.ganZhiCoordinate.formatted}｜${p.input.directionContext.label}`,
    `- 大環境閘門（不計分，定總判基調）：【${m.macroGate}】｜${m.macroGateReason}`,
    `- 季節旺衰與農民曆：${m.seasonalStrength.summary}｜${m.almanac.lunarDate}（${m.almanac.leapMonthNote}）｜${m.almanac.chong} ${m.almanac.sha}｜黃道吉時：${m.almanac.jiShi.slice(0, 4).map(x => `${x.label}[${x.shen}]`).join('、')}`,
    `- 九宮飛星（年${m.nineStars.centerStars.annual.name}・月${m.nineStars.centerStars.monthly.name}・日${m.nineStars.centerStars.daily.name}入中）：${m.nineStars.activeSector.summary}｜${m.nineStars.activeDirectionAdvice}`,
    `- 五行納音：年命【${p.yin.fourPillars[0]}・${p.yin.yearNayin.name}】｜命宮納音【${p.yin.mingPalaceNayin.ganZhi}・${p.yin.mingPalaceNayin.name}→定${p.yin.mingPalaceNayin.ziweiBureau}】｜流年${ln.nayinClimate.name}・流月${ly.nayinClimate.name}・流日${lr.nayinClimate.name}（僅作氣象輔助，不單獨下結論）`,
    `- 表 4-3 三層五行柱內對照（本命四柱）：${p.yin.natalTriLayerComparisons.map(x => `${x.label}${x.comp?.summaryZh ?? ''}`).join('；')}${p.yin.yearVsDayNayin ? `｜柱間：${p.yin.yearVsDayNayin.summaryZh}` : ''}`,
    `- 表 4-3 運限三層五行對照（流年／流月／流日）：${p.yuan.transitTriLayerComparisons.map(x => `${x.label}${x.comp?.summaryZh ?? ''}`).join('；')}${p.yuan.transitInterNayin.length ? `｜柱間納音：${p.yuan.transitInterNayin.map(x => x.summaryZh).join('；')}` : ''}`,
    `- 地支藏干三層分述（流日${lr.ganZhi}）：明象[${lr.heavenlyStemManifest.tenGod}]／裡象[${lr.earthlyBranchLatent.summary}；${lr.earthlyBranchLatent.theme}]／納音[${lr.nayinClimate.summary}]（${lr.threeLayerDivergence.presentationRule}）`,
    `- 地支三合局（五行匯聚，與納音／紫微三方四正分列）：${p.yin.sanHe.activeBureaus.map(b => `${b.bureauName}[${b.combinedStatus}・${b.favorableVerdict}]`).join('；') || '無成局或半三合'}${p.yin.sanHe.triggeredWindows.length ? `｜補局觸發：${p.yin.sanHe.triggeredWindows.map(t => t.triggerWindowNote).join('；')}` : ''}`,
    ...(p.yuan.treasuryClashes.length > 0 ? [`- 四庫沖開庫（表7）：${p.yuan.treasuryClashes.map(c => c.noteZh).join('；')}`] : []),
    `- 福星與貴人生肖（分主次）：${gr.summary}｜${gr.shishen.note}｜天魁${gr.tianKuiTianYue.tianKui}・天鉞${gr.tianKuiTianYue.tianYue}`,
    ...(p.yuan.natalInteractions.length > 0 ? [`- 運限×本命四柱逐柱互動：${p.yuan.natalInteractions.slice(0, 4).join('；')}`] : []),
    remedyLine,
    `- v4 權重裁決與決策回溯原則：大環境為閘門不計分（${m.macroGate}），計分層合計100%（本命30%／大運大限30%／流年含小限25%／九宮個人方位8%／流月流日農民曆7%，四化分屬各層不單獨計分），同源不重複計分、大環境壓細節；不做對錯驗證或打分，有事件或決定時採七步決策回溯還原當時的天・地・人。`,
  ].join('\n');
}
