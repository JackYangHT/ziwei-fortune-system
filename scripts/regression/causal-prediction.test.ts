/**
 * 回歸測試：中華命理因果預測全鏈演算法引擎 + AI 療癒語氣保留驗證
 */
import assert from 'node:assert/strict';
import { generateChart } from '../../lib/ziwei/algorithm';
import {
  CAUSAL_BRANCH_HIDDEN_STEMS,
  DEFAULT_LAYER_WEIGHTS,
  analyzeGanZhiTriLayer,
  analyzeSanHeBureaus,
  calculateFuxingAndGuiren,
  calculateNinePalaceFlyingStars,
  generateNextDayBedtimeForecast,
  parseDirectionContext,
  reconcilePrediction,
  runCausalPredictionPipeline,
  validateEightMandatoryModules,
} from '../../lib/causal-prediction';
import {
  compareFiveElementTable42,
  computeEarthHumanRemedies,
  computeInterPillarNayinComparison,
  computeTriLayerPillarComparison,
  detectTreasuryClashes,
  V4_EARTH_REMEDY_TABLE,
  V4_HUMAN_REMEDY_TABLE,
} from '../../lib/causal-prediction/v4-tables';
import { buildInterpretChatMessages } from '../../lib/ai-client';
import { formToBirthInfo, formToTrueSolarTime } from '../../lib/ziwei/share';
import { BRANCH_HIDDEN_STEMS } from '../../lib/bazi/tables';
import { computeBazi } from '../../lib/bazi/chart';
import { computePersonalNayinPairing, computeHemingNayinPairing } from '../../lib/bazi/nayin-pairing';

const chart = generateChart({
  name: '小明',
  year: 1988,
  month: 5,
  day: 15,
  hour: 5,
  gender: 'male',
});

// 1. 第二節：地支藏干（巳=丙戊庚）、透干與納音分層
assert.deepEqual(
  CAUSAL_BRANCH_HIDDEN_STEMS['巳'].map(h => h.stem),
  ['丙', '戊', '庚'],
);
const tri = analyzeGanZhiTriLayer('丙午', '甲', '木', '流年', ['丁', '丙']);
assert.equal(tri.earthlyBranchLatent.hasTouGan, true);
assert.equal(tri.nayinClimate.name, '天河水');
assert.equal(tri.nayinClimate.differsFromMainElements, true);

// 2. 第四節：地支三合局（半三合 → 運限補齊成局觸發窗、拱局、喜忌裁決）
const sanHe = analyzeSanHeBureaus(['申', '子', '寅', '午'], ['辰'], '水、木', '火');
const water = sanHe.activeBureaus.find(b => b.bureauName === '申子辰水局');
assert.ok(water);
assert.equal(water.natalStatus, '半三合');
assert.equal(water.combinedStatus, '成局');
assert.equal(water.triggeredByTransit, true);

// 3. 第六節：福星與分層貴人生肖（食神透干/有根/被制、三合團隊 vs 六合一對一）
const gr = calculateFuxingAndGuiren(['丙寅', '壬辰', '甲寅', '丙寅'], chart, '丙午', '丁卯');
assert.equal(gr.shishen.isTouGan, true);
assert.equal(gr.shishen.hasRoot, true);
assert.equal(gr.shishen.isControlledByPianYin, true);
assert.equal(gr.zodiacAllies.sanHeTeam.zodiacs.length, 2);
assert.ok(gr.zodiacAllies.liuHePartner.zodiac.length > 0);
assert.ok(gr.tieredNobleZodiacs.natalPrimary.zodiacs.length <= 2);

// 4. 九宮飛星方位放大／壓縮
const dirCtx = parseDirectionContext('我住東南方，辦公室在西北方，問今年財運');
assert.equal(dirCtx.residenceDirection, '東南');
assert.equal(dirCtx.workDirection, '西北');
const ns = calculateNinePalaceFlyingStars(new Date('2026-06-15T10:30:00'), dirCtx, 'wealth');
assert.equal(ns.centerStars.annual.star, 1);

// 5. v4 權重（大環境為閘門不計分；本命30/大運30/流年25/九宮8/流月日7 = 1.00；四化分屬各層不單獨計分）
const sumW = Math.round(Object.values(DEFAULT_LAYER_WEIGHTS).reduce((a, b) => a + b, 0) * 1000) / 1000;
assert.equal(sumW, 1.0);
assert.equal(DEFAULT_LAYER_WEIGHTS.natalPattern, 0.30);
assert.equal(DEFAULT_LAYER_WEIGHTS.decadal, 0.30);
assert.equal(DEFAULT_LAYER_WEIGHTS.annual, 0.25);
assert.equal(DEFAULT_LAYER_WEIGHTS.sanFeiSiHua, 0);
assert.equal(DEFAULT_LAYER_WEIGHTS.ninePalaceEnv, 0.08);
assert.equal(DEFAULT_LAYER_WEIGHTS.dailyAlmanac, 0.07);

const pipe = runCausalPredictionPipeline({
  chart,
  query: '我辦公室在西北方，今年事業財運如何？',
  targetDate: new Date('2026-06-15T10:30:00'),
  sessionId: 'test-session-1',
  register: true,
});
assert.equal(pipe.complianceCheck.valid, true);
assert.ok(['順', '逆', '平'].includes(pipe.macroEnvironment.macroGate), '大環境閘門必輸出 順/逆/平');
assert.ok(pipe.remedies.earth && pipe.remedies.human, '須計算 v4 地補(表15)與人補(表16)');
assert.ok(pipe.verificationLoop.predictionId);

const recon = reconcilePrediction('test-session-1', pipe.verificationLoop.predictionId!, {
  hitStatus: 'miss',
  conditionOccurred: true,
  consciousActionTaken: true,
  actualOutcome: '提前覺察並避開合約風險',
  actualDate: '2026-06-22',
});
assert.equal(recon.success, true);
if (recon.success) {
  assert.equal(recon.reconciliation.conditionOccurred, true);
  assert.equal(recon.reconciliation.consciousActionTaken, true);
  assert.ok(recon.adjustmentReason.includes('意識節點生效'));
  assert.ok(recon.weightLogs.length >= 1);
  assert.equal(recon.updatedWeights.sanFeiSiHua, 0, 'v4 四化分屬各層，維持 0 不獨立膨脹');
}

// 6. v4 每日十段解讀格式（含 9.地補人補、10.今日回溯）＋ 八大模組守門員
const bedtime = generateNextDayBedtimeForecast({
  chart,
  baseDate: new Date('2026-06-15T22:00:00'),
  residenceDirection: '東南',
  workDirection: '西北',
  sessionId: 'test-session-1',
});
assert.equal(bedtime.forecastDate, '2026-06-16');
assert.equal(Object.keys(bedtime.sections).length, 10, 'v4 每日解讀須為 10 段格式');
assert.ok(bedtime.sections[9].includes('地補與人補'), '第 9 段須為地補與人補');
assert.ok(bedtime.sections[10].includes('今日回溯'), '第 10 段須為今日回溯（決策回溯 7 步）');
assert.equal(bedtime.complianceCheck.valid, true);
assert.equal(validateEightMandatoryModules(pipe, '這是前世今生宿命註定').valid, false);

// 6.5 驗證 v4 表 7 四庫沖開庫 ＋ 表 15/16 天缺地補人修（喜用無根先補生我者、缺忌神明確不宜補）
const clashes = detectTreasuryClashes(['辰', '午', '丑', '寅'], [{ label: '流年', branch: '戌' }, { label: '流日', branch: '未' }]);
assert.equal(clashes.length, 2, '辰戌與丑未皆須偵測為四庫沖開庫');
assert.ok(clashes[0].noteZh.includes('沖開本命辰（水庫）'));
const remWeakWater = computeEarthHumanRemedies({
  usefulElement: '水',
  avoidElement: '火',
  elementCounts: { 木: 3, 火: 0, 土: 3, 金: 2, 水: 0 },
  hiddenElementCounts: { 木: 2, 火: 1, 土: 3, 金: 1, 水: 0 },
});
assert.equal(remWeakWater.weakNoRootUseMother, true, '水弱無根須觸發優先補生我者');
assert.equal(remWeakWater.motherElement, '金', '水弱無根須優先補金');
assert.ok(remWeakWater.missingAvoidWarningZh?.includes('不宜補火'), '缺五行但為忌神須明確寫不宜補');
assert.equal(V4_EARTH_REMEDY_TABLE['水'].toneZh, '羽');
assert.equal(V4_HUMAN_REMEDY_TABLE['金'].natureZh, '義、決斷');

// 6.6 驗證 表 4-2 五行關係名稱 ＋ 表 4-3 三層五行對照（甲子範例二之一）
assert.equal(compareFiveElementTable42('木', '水').name, '生入', '水生木 → 木對水為生入');
assert.equal(compareFiveElementTable42('金', '木').name, '剋出（耗）', '金剋木 → 金對木為剋出（耗）');
const jiaZi = computeTriLayerPillarComparison('甲子');
assert.ok(jiaZi);
assert.equal(jiaZi.ganToZhi.shortName, '生入', '甲木對子水為生入');
assert.equal(jiaZi.nayinToGan.shortName, '剋出', '海中金對甲木為剋出');
assert.equal(jiaZi.nayinToZhi.shortName, '生出', '海中金對子水為生出');
const interNy = computeInterPillarNayinComparison('流年納音', '丙午', '年命納音', '甲子');
assert.ok(interNy && interNy.relation.shortName === '生入', '天河水對海中金（金生水）為生入');

// 7. 驗證 lib/ai-client.ts 同時注入 Section 一之二保護使用者規則、表 4-3 三層對照、古今轉譯三步驟、防幻覺與決策回溯，且 100% 保留原本溫柔療癒導師語氣
const msgs = buildInterpretChatMessages(chart, [{ role: 'user', content: '我辦公室在西北方，今年工作怎麼走？' }]);
const sys = msgs[0].content;
assert.ok(sys.includes('不看死盤，只解活人'), '須保留既有高維療癒導師語氣');
assert.ok(sys.includes('嚴禁使用「親愛的」'), '須保留既有望診稱呼規範');
assert.ok(sys.includes('安心專線') && sys.includes('1925') && sys.includes('165') && sys.includes('1323'), '須注入 Section 一之二保護使用者與防詐／危機求助規則');
assert.ok(sys.includes('表 4-3 三層五行柱內對照'), '須注入表 4-3 柱內三層五行對照');
assert.ok(sys.includes('因果預測補強實算 v4'), '須注入 v4 因果預測補強數據');
assert.ok(sys.includes('古今轉譯三步驟'), '須注入 03_轉譯範例庫 古今轉譯三步驟');
assert.ok(sys.includes('決策回溯 7 步法'), '須注入 v4 決策回溯 7 步法且不做對錯打分');
assert.ok(sys.includes('天缺地補人修'), '須注入天缺地補人修規則');
assert.ok(sys.includes('九宮飛星'), '須包含九宮飛星實算');
assert.ok(sys.includes('地支三合局'), '須包含地支三合局實算');

// 8. 驗證泰語模式保留原始中文因果實算資料並注入泰文拼音＋泰國文化轉譯規則
const thMsgs = buildInterpretChatMessages(
  chart,
  [{ role: 'user', content: 'ปีนี้การงานและการเงินเป็นอย่างไรบ้าง?' }],
  { language: 'th' },
);
const thSys = thMsgs[0].content;
assert.ok(thSys.includes('因果預測補強實算'), '泰語版底層須保留原始中文因果演算數據');
assert.ok(thSys.includes('九宮飛星'), '泰語版底層須保留九宮飛星中文實算');
assert.ok(thSys.includes('ภาษาไทยและบริบทวัฒนธรรมไทย'), '泰語版須注入泰國文化語境規則');
assert.ok(thSys.includes('ฮว่าลู่') && thSys.includes('ฮว่าจี้'), '泰語版須包含中文專有名詞泰文拼音規範');

// 9. 驗證全球各國直接依出生地「當地真太陽時」計算（不轉換為中國/台灣 UTC+8 時間）
const thDay = formToBirthInfo({
  name: 'TH',
  year: '1990',
  month: '5',
  day: '10',
  clockHour: '14',
  clockMinute: '30',
  unknownTime: false,
  province: '泰國',
  city: '',
  longitude: 100.5,
  gender: 'male',
  timezoneId: 'TH',
  utcOffsetMinutes: 420,
});
assert.equal(thDay.year, 1990);
assert.equal(thDay.month, 5);
assert.equal(thDay.day, 10);
assert.equal(thDay.hour, 7, '泰國 14:30 (UTC+7, 100.5°E) 當地真太陽時約 14:16，應維持未時(7)，不偏移至中國時間');

const nyTime = formToTrueSolarTime({
  year: '1990',
  month: '5',
  day: '10',
  clockHour: '20',
  clockMinute: '0',
  province: '美國東部',
  longitude: -74.0,
  timezoneId: 'US_EST',
  utcOffsetMinutes: -300,
});
assert.equal(nyTime.dayOffset, 0, '紐約 20:00 (UTC-5, -74.0°W) 當地真太陽時約 20:08，維持當日不跨日');
assert.equal(nyTime.hour, 20);
assert.equal(nyTime.branch, 10, '紐約 20:08 當地真太陽時應為戌時(10)');

// 10. 驗證 lib/bazi/tables.ts 藏干與檔案一致（巳=丙戊庚），以及個人與合盤納音配對完整輸出
assert.deepEqual([...BRANCH_HIDDEN_STEMS['巳']], ['丙', '戊', '庚'], '八字表巳藏干須為丙戊庚（對齊整合架構第二節）');
const baziObj = computeBazi({ chart, gender: 'M', referenceYear: 2026 });
const personalNy = computePersonalNayinPairing(baziObj, chart, new Date('2026-06-15T12:00:00'));
assert.equal(personalNy.natalPillars.length, 3, '月/日/時三柱須與年命納音配對');
assert.equal(personalNy.transitPairs.length, 5, '大運/大限宮/流年/流月/流日五層須與年命納音配對');
const chart2 = generateChart({ year: 1992, month: 8, day: 20, hour: 4, gender: 'female', name: '乙方' });
const hemingNy = computeHemingNayinPairing(chart, chart2);
assert.equal(hemingNy.length, 3, '合盤須含年命、日柱、命宮三組納音配對');

console.log('✅ causal-prediction.test.ts 全部驗證通過！');
