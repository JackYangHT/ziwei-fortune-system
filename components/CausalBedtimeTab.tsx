'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ZiweiChart } from '@/lib/ziwei/types';
import { useLanguage } from '@/components/LanguageProvider';
import { generateNextDayBedtimeForecast } from '@/lib/causal-prediction';
import {
  loadBedtimeLedger,
  lockPreEventPrediction,
  reconcileBedtimeRecord,
  type StoredBedtimePrediction,
} from '@/lib/causal-prediction/ledger-storage';

const DIRECTIONS = [
  { id: '中宮', zh: '中宮（未指定）', th: 'จุดกลาง / ไม่ระบุทิศ (中宮)' },
  { id: '東', zh: '東（正東）', th: 'ทิศตะวันออก (東)' },
  { id: '南', zh: '南（正南）', th: 'ทิศใต้ (南)' },
  { id: '西', zh: '西（正西）', th: 'ทิศตะวันตก (西)' },
  { id: '北', zh: '北（正北）', th: 'ทิศเหนือ (北)' },
  { id: '東南', zh: '東南', th: 'ทิศตะวันออกเฉียงใต้ (東南)' },
  { id: '東北', zh: '東北', th: 'ทิศตะวันออกเฉียงเหนือ (東北)' },
  { id: '西南', zh: '西南', th: 'ทิศตะวันตกเฉียงใต้ (西南)' },
  { id: '西北', zh: '西北', th: 'ทิศตะวันตกเฉียงเหนือ (西北)' },
] as const;

const SECTION_TITLES_TH: Record<number, string> = {
  1: '1. สรุปภาพรวมพรุ่งนี้ (總判)',
  2: '2. สภาพแวดล้อมใหญ่・節氣・九宮 (大環境)',
  3: '3. การงานและหน้าที่ (工作事業)',
  4: '4. การเงินและทรัพยากร (財務資源)',
  5: '5. ความสัมพันธ์และผู้ใหญ่ประจำวัน (人際與貴人)',
  6: '6. พลังงานและการพักผ่อน (健康精力・ไม่ใช่วินิจฉัยโรค)',
  7: '7. ชั้นบรรยากาศธาตุ 納音 (納音層)',
  8: '8. ช่วงเวลามงคลและทิศทาง (時段與方位)',
  9: '9. ช่องบันทึกเช็กผลย้อนหลัง (驗證欄位)',
};

export default function CausalBedtimeTab({
  chart,
  onAskAi,
}: {
  chart: ZiweiChart;
  onAskAi?: (question: string) => void;
}) {
  const { lang } = useLanguage();
  const isTh = lang === 'th';

  const [residenceDir, setResidenceDir] = useState<string>('東南');
  const [workDir, setWorkDir] = useState<string>('西北');
  const [ledger, setLedger] = useState<StoredBedtimePrediction[]>([]);
  const [lockMessage, setLockMessage] = useState<string>('');
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);
  const [condChoice, setCondChoice] = useState<'yes' | 'partial' | 'no'>('yes');
  const [actChoice, setActChoice] = useState<'yes' | 'partial' | 'no'>('yes');
  const [recNote, setRecNote] = useState('');

  const chartKey = useMemo(() => {
    const b = chart.birthInfo;
    return `${b.year}-${b.month}-${b.day}-${b.hour}-${b.gender}-${b.name ?? ''}`;
  }, [chart.birthInfo]);

  useEffect(() => {
    setLedger(loadBedtimeLedger(chartKey));
  }, [chartKey]);

  const forecast = useMemo(
    () =>
      generateNextDayBedtimeForecast({
        chart,
        residenceDirection: residenceDir,
        workDirection: workDir,
        sessionId: chartKey,
      }),
    [chart, residenceDir, workDir, chartKey],
  );

  const pendingReconciliations = useMemo(
    () => ledger.filter((r) => !r.reconciliation && r.forecastDate < forecast.forecastDate),
    [ledger, forecast.forecastDate],
  );

  const alreadyLockedTomorrow = useMemo(
    () => ledger.some((r) => r.forecastDate === forecast.forecastDate),
    [ledger, forecast.forecastDate],
  );

  const handleLockPreEvent = () => {
    const { alreadyLocked } = lockPreEventPrediction({
      chartKey,
      forecastDate: forecast.forecastDate,
      residenceDirection: residenceDir,
      workDirection: workDir,
      summaryHeadline: forecast.pipeline.conflictResolution.trend,
      confidenceScore: forecast.pipeline.verificationLoop.confidence.score,
      confidenceLevel: forecast.pipeline.verificationLoop.confidence.level,
      sections: forecast.sections,
    });
    setLedger(loadBedtimeLedger(chartKey));
    setLockMessage(
      alreadyLocked
        ? isTh
          ? `วันที่ ${forecast.forecastDate} ถูกล็อกบันทึกไว้แล้ว (ไม่แก้ไขย้อนหลังตามกติกาข้อ 9)`
          : `${forecast.forecastDate} 已鎖定寫入過，依第十二節第 9 條「事後不改口」保留原紀錄。`
        : isTh
          ? `✓ ล็อกบันทึกพยากรณ์ล่วงหน้าวันที่ ${forecast.forecastDate} เรียบร้อยแล้ว`
          : `✓ 已事前鎖定寫入 ${forecast.forecastDate} 預測紀錄（事後不改口、錯誤保留）`,
    );
  };

  const handleSaveReconcile = (id: string) => {
    reconcileBedtimeRecord(id, {
      conditionOccurred: condChoice,
      consciousActionTaken: actChoice,
      note: recNote,
    });
    setLedger(loadBedtimeLedger(chartKey));
    setReconcilingId(null);
    setRecNote('');
  };

  const p = forecast.pipeline;
  const ns = p.macroEnvironment.nineStars;
  const gr = p.yin.guiren.tieredNobleZodiacs;

  return (
    <div className="space-y-3.5">
      {/* 1. 八大模組守門員 + 方位輸入 */}
      <div
        className="rounded-lg p-3 space-y-2.5"
        style={{ background: 'var(--bg-1)', border: '1px solid var(--bdr)' }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[10.5px] font-semibold" style={{ color: 'var(--ac)' }}>
            {isTh
              ? '✦ ระบบเหตุและผล v2 · ครบ 8 โมดูล (25/25/20/15/8/7)'
              : '✦ 今生因果整合架構 v2 · 八大模組全鏈實算'}
          </span>
          <span
            className="text-[9.5px] px-2 py-0.5 rounded-full font-semibold"
            style={{
              background: forecast.complianceCheck.valid ? 'rgba(16,185,129,0.14)' : 'rgba(244,63,94,0.14)',
              color: forecast.complianceCheck.valid ? '#10b981' : '#f43f5e',
            }}
          >
            {forecast.complianceCheck.valid
              ? isTh
                ? '✓ ครบ 8/8 โมดูล'
                : '✓ 8/8 模組全合規'
              : `缺 ${forecast.complianceCheck.missingModules.join('、')}`}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[9.5px] mb-1" style={{ color: 'var(--tx-3)' }}>
              {isTh ? 'ทิศที่พักอาศัย (居住方位)' : '居住方位（九宮飛星）'}
            </label>
            <select
              value={residenceDir}
              onChange={(e) => setResidenceDir(e.target.value)}
              className="w-full rounded-lg px-2 py-1.5 text-[10.5px]"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--bdr-med)',
                color: 'var(--tx-0)',
              }}
            >
              {DIRECTIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {isTh ? d.th : d.zh}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[9.5px] mb-1" style={{ color: 'var(--tx-3)' }}>
              {isTh ? 'ทิศที่ทำงาน (工作方位)' : '工作方位（九宮飛星）'}
            </label>
            <select
              value={workDir}
              onChange={(e) => setWorkDir(e.target.value)}
              className="w-full rounded-lg px-2 py-1.5 text-[10.5px]"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--bdr-med)',
                color: 'var(--tx-0)',
              }}
            >
              {DIRECTIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {isTh ? d.th : d.zh}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 關鍵八大模組快覽 */}
        <div className="grid grid-cols-2 gap-1.5 text-[9.5px]">
          <div className="rounded p-2" style={{ background: 'rgba(0,0,0,0.12)' }}>
            <div style={{ color: 'var(--tx-3)' }}>{isTh ? '24 節氣 & 農民曆' : '24 節氣・農民曆'}</div>
            <div className="font-semibold mt-0.5" style={{ color: 'var(--tx-1)' }}>
              {p.macroEnvironment.solarTerm.currentTerm} · {p.macroEnvironment.almanac.lunarDate}
            </div>
          </div>
          <div className="rounded p-2" style={{ background: 'rgba(0,0,0,0.12)' }}>
            <div style={{ color: 'var(--tx-3)' }}>{isTh ? 'ดาวบิน 9 ทิศ (九宮)' : '九宮方位狀態'}</div>
            <div className="font-semibold mt-0.5 truncate" style={{ color: 'var(--ac)' }}>
              {ns.activeSector.direction} · {ns.activeSector.annualStar.name}
            </div>
          </div>
          <div className="rounded p-2" style={{ background: 'rgba(0,0,0,0.12)' }}>
            <div style={{ color: 'var(--tx-3)' }}>{isTh ? 'ธาตุผังจื่อเวย (命宮納音)' : '命宮納音定五行局'}</div>
            <div className="font-semibold mt-0.5" style={{ color: 'var(--tx-1)' }}>
              {p.yin.mingPalaceNayin.ganZhi} {p.yin.mingPalaceNayin.name} → {p.yin.mingPalaceNayin.ziweiBureau}
            </div>
          </div>
          <div className="rounded p-2" style={{ background: 'rgba(0,0,0,0.12)' }}>
            <div style={{ color: 'var(--tx-3)' }}>{isTh ? 'ผู้ใหญ่หลัก/วันพรุ่งนี้' : '分主次貴人生肖'}</div>
            <div className="font-semibold mt-0.5 truncate" style={{ color: 'var(--ac)' }}>
              主:{gr.natalPrimary.zodiacs.join('、')} / 日:{gr.dailyTransit.zodiacs.join('、')}
            </div>
          </div>
        </div>
      </div>

      {/* 鎖定規律第 9 條提醒：先對帳前一日再預測隔日 */}
      {pendingReconciliations.length > 0 && (
        <div
          className="rounded-lg p-2.5 text-[10.5px] leading-relaxed"
          style={{
            background: 'rgba(245,158,11,0.12)',
            border: '1px solid rgba(245,158,11,0.42)',
            color: 'var(--tx-1)',
          }}
        >
          {isTh
            ? `⚠ กติกาข้อ 9: คุณมีบันทึกพยากรณ์ก่อนหน้านี้ ${pendingReconciliations.length} วัน ที่ยังไม่ได้เช็กผล กรุณากดเช็กผลด้านล่างก่อนล็อกวันพรุ่งนี้ครับ`
            : `⚠ 鎖定規律第 9 條提醒：尚有 ${pendingReconciliations.length} 筆前一日預測尚未對帳，建議先於下方完成雙欄對帳，再鎖定明日預測！`}
        </div>
      )}

      {/* 2. 睡前對隔日九段預測 */}
      <div
        className="rounded-lg p-3 space-y-2.5"
        style={{ background: 'var(--bg-1)', border: '1px solid var(--bdr)' }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[10.5px] font-semibold" style={{ color: 'var(--ac)' }}>
            {isTh
              ? `🌙 พยากรณ์ก่อนนอน 9 หัวข้อสำหรับพรุ่งนี้ (${forecast.forecastDate})`
              : `🌙 睡前對隔日九段預測（${forecast.forecastDate}）`}
          </span>
          <span className="text-[9.5px] font-mono" style={{ color: 'var(--tx-2)' }}>
            {isTh
              ? `ความมั่นใจ ${p.verificationLoop.confidence.score}%`
              : `信心程度 ${p.verificationLoop.confidence.score}%（${p.verificationLoop.confidence.level}）`}
          </span>
        </div>

        <div className="space-y-1.5">
          {([1, 2, 3, 4, 5, 6, 7, 8, 9] as const).map((idx) => (
            <div
              key={idx}
              className="rounded-md px-2.5 py-2 text-[10px] leading-relaxed"
              style={{ background: 'rgba(0,0,0,0.12)', color: 'var(--tx-2)' }}
            >
              {isTh && (
                <div className="text-[9.5px] font-semibold mb-0.5" style={{ color: 'var(--ac)' }}>
                  {SECTION_TITLES_TH[idx]}
                </div>
              )}
              <div>{forecast.sections[idx].replace(/\*\*/g, '')}</div>
            </div>
          ))}
        </div>

        {/* 操作按鈕：鎖定事前紀錄 ＋ 問 AI 轉譯 */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleLockPreEvent}
            className="flex-1 min-w-[150px] py-2 px-3 rounded-lg text-[10.5px] font-semibold cursor-pointer transition-all"
            style={{
              background: alreadyLockedTomorrow
                ? 'rgba(16,185,129,0.14)'
                : 'linear-gradient(135deg, #9a6210, #c88020)',
              border: alreadyLockedTomorrow ? '1px solid rgba(16,185,129,0.4)' : 'none',
              color: alreadyLockedTomorrow ? '#10b981' : '#fff8e8',
            }}
          >
            {alreadyLockedTomorrow
              ? isTh
                ? `✓ ล็อกวันพรุ่งนี้แล้ว (${forecast.forecastDate})`
                : `✓ 已事前鎖定（${forecast.forecastDate}）`
              : isTh
                ? '🔒 ล็อกบันทึกพยากรณ์ล่วงหน้า (ไม่แก้ย้อนหลัง)'
                : '🔒 鎖定事前預測紀錄（事後不改口）'}
          </button>

          {onAskAi && (
            <button
              type="button"
              onClick={() =>
                onAskAi(
                  isTh
                    ? `กรุณาช่วยแปลและสรุป「พยากรณ์ก่อนนอน 9 หัวข้อสำหรับพรุ่งนี้ (${forecast.forecastDate})」เป็นภาษาไทยที่อบอุ่นและเข้าใจง่าย โดยอิงจาก 8 โมดูลเต็ม (ทิศที่พัก ${residenceDir}, ทิศที่ทำงาน ${workDir}) พร้อมบอกช่วงเวลาและจุดที่ควรมีสติครับ`
                    : `請依《今生因果命理整合架構 v2》的「睡前對隔日九段格式」，結合我居住方位【${residenceDir}】、工作方位【${workDir}】與八大模組實算，為我溫和清晰地整理明天（${forecast.forecastDate}）的完整九段預測與覺察建議。`,
                )
              }
              className="py-2 px-3 rounded-lg text-[10.5px] font-semibold cursor-pointer"
              style={{
                background: 'rgba(212,168,67,0.16)',
                border: '1px solid rgba(212,168,67,0.42)',
                color: 'var(--ac)',
              }}
            >
              {isTh ? '💬 ให้ AI อธิบาย 9 หัวข้อเป็นภาษาไทย →' : '💬 問 AI 溫和整理明日九段 →'}
            </button>
          )}
        </div>

        {lockMessage && (
          <div className="text-[10px]" style={{ color: '#10b981' }}>
            {lockMessage}
          </div>
        )}
      </div>

      {/* 3. 驗證閉環：事前紀錄與雙欄對帳清單（事後不改口、錯誤保留） */}
      <div
        className="rounded-lg p-3 space-y-2.5"
        style={{ background: 'var(--bg-1)', border: '1px solid var(--bdr)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-semibold" style={{ color: 'var(--tx-1)' }}>
            {isTh
              ? `📋 บันทึกพยากรณ์และเช็กผลย้อนหลัง (${ledger.length} รายการ · เก็บในเครื่องเท่านั้น)`
              : `📋 事前紀錄與雙欄對帳本（共 ${ledger.length} 筆 · 本機另檔保管）`}
          </span>
        </div>

        {ledger.length === 0 ? (
          <div className="text-[10px] py-2" style={{ color: 'var(--tx-3)' }}>
            {isTh
              ? 'ยังไม่มีบันทึกที่ล็อกไว้ กดปุ่ม「🔒 ล็อกบันทึกพยากรณ์ล่วงหน้า」ด้านบนก่อนนอน แล้วกลับมาเช็กผล 2 ช่องในเย็นวันถัดไปครับ'
              : '尚無鎖定紀錄。睡前點擊上方「🔒 鎖定事前預測紀錄」，隔日晚間即可回來進行雙欄對帳（事後不改口、錯誤保留）。'}
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {ledger.map((rec) => {
              const isEditing = reconcilingId === rec.id;
              return (
                <div
                  key={rec.id}
                  className="rounded-lg p-2.5 space-y-1.5 text-[10px]"
                  style={{ background: 'rgba(0,0,0,0.14)', border: '1px solid var(--bdr)' }}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-semibold" style={{ color: 'var(--ac)' }}>
                      {rec.forecastDate} · {rec.summaryHeadline} ({rec.confidenceScore}%)
                    </span>
                    <span
                      className="text-[9px] px-1.5 py-0.5 rounded"
                      style={{
                        background: rec.reconciliation ? 'rgba(16,185,129,0.14)' : 'rgba(245,158,11,0.16)',
                        color: rec.reconciliation ? '#10b981' : '#f59e0b',
                      }}
                    >
                      {rec.reconciliation
                        ? isTh
                          ? `เช็กผลแล้ว (${rec.reconciliation.hitStatus})`
                          : `已對帳（${rec.reconciliation.hitStatus}）`
                        : isTh
                          ? 'รอเช็กผลวันถัดไป'
                          : '待隔日對帳'}
                    </span>
                  </div>

                  <div className="text-[9px]" style={{ color: 'var(--tx-3)' }}>
                    {isTh
                      ? `ล็อกเมื่อ ${rec.lockedAt.slice(0, 16).replace('T', ' ')} · ทิศพัก ${rec.residenceDirection} / ทิศงาน ${rec.workDirection}`
                      : `事前鎖定於 ${rec.lockedAt.slice(0, 16).replace('T', ' ')} · 居${rec.residenceDirection}／工${rec.workDirection}（原文鎖定不可改口）`}
                  </div>

                  {rec.reconciliation ? (
                    <div
                      className="rounded p-2 text-[9.5px] space-y-0.5"
                      style={{ background: 'rgba(16,185,129,0.06)', color: 'var(--tx-2)' }}
                    >
                      <div>
                        {isTh
                          ? `① เงื่อนไขเกิดจริง: ${rec.reconciliation.conditionOccurred} ｜ ② มีสติและปรับการกระทำ: ${rec.reconciliation.consciousActionTaken}`
                          : `① 條件是否出現：${rec.reconciliation.conditionOccurred} ｜ ② 當時是否覺察並行動：${rec.reconciliation.consciousActionTaken}`}
                      </div>
                      {rec.reconciliation.note && <div>{rec.reconciliation.note}</div>}
                    </div>
                  ) : isEditing ? (
                    <div className="space-y-2 pt-1">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <div className="text-[9px] mb-1" style={{ color: 'var(--tx-3)' }}>
                            {isTh ? '① เงื่อนไขเกิดจริงไหม' : '① 條件是否出現'}
                          </div>
                          <select
                            value={condChoice}
                            onChange={(e) => setCondChoice(e.target.value as 'yes' | 'partial' | 'no')}
                            className="w-full rounded px-2 py-1 text-[10px]"
                            style={{ background: 'var(--bg-card)', border: '1px solid var(--bdr-med)', color: 'var(--tx-0)' }}
                          >
                            <option value="yes">{isTh ? 'เกิดขึ้นจริง (有)' : '有出現'}</option>
                            <option value="partial">{isTh ? 'เกิดบางส่วน (部分)' : '部分出現'}</option>
                            <option value="no">{isTh ? 'ไม่เกิด (無・เก็บเป็นบทเรียน)' : '未出現（錯誤保留）'}</option>
                          </select>
                        </div>
                        <div>
                          <div className="text-[9px] mb-1" style={{ color: 'var(--tx-3)' }}>
                            {isTh ? '② มีสติปรับตัวไหม' : '② 當時是否覺察並行動'}
                          </div>
                          <select
                            value={actChoice}
                            onChange={(e) => setActChoice(e.target.value as 'yes' | 'partial' | 'no')}
                            className="w-full rounded px-2 py-1 text-[10px]"
                            style={{ background: 'var(--bg-card)', border: '1px solid var(--bdr-med)', color: 'var(--tx-0)' }}
                          >
                            <option value="yes">{isTh ? 'มีสติและปรับแล้ว (有)' : '有覺察並行動'}</option>
                            <option value="partial">{isTh ? 'ทำบางส่วน (部分)' : '部分覺察'}</option>
                            <option value="no">{isTh ? 'ยังไม่ได้ปรับ (無)' : '未覺察／未行動'}</option>
                          </select>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={recNote}
                        onChange={(e) => setRecNote(e.target.value)}
                        placeholder={isTh ? 'บันทึกเหตุการณ์จริงสั้นๆ…' : '簡記實際發生情況（原預測保留不動）…'}
                        className="w-full rounded px-2 py-1 text-[10px]"
                        style={{ background: 'var(--bg-card)', border: '1px solid var(--bdr-med)', color: 'var(--tx-0)' }}
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setReconcilingId(null)}
                          className="text-[9.5px] px-2 py-1 rounded cursor-pointer"
                          style={{ color: 'var(--tx-3)' }}
                        >
                          {isTh ? 'ยกเลิก' : '取消'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveReconcile(rec.id)}
                          className="text-[9.5px] font-semibold px-3 py-1 rounded cursor-pointer"
                          style={{ background: 'rgba(16,185,129,0.2)', color: '#10b981' }}
                        >
                          {isTh ? 'บันทึกผลเช็กย้อนหลัง' : '寫入雙欄對帳'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setReconcilingId(rec.id)}
                        className="text-[9.5px] font-medium px-2.5 py-1 rounded-full cursor-pointer"
                        style={{
                          background: 'rgba(212,168,67,0.14)',
                          border: '1px solid rgba(212,168,67,0.38)',
                          color: 'var(--ac)',
                        }}
                      >
                        {isTh ? '✓ เช็กผล 2 ช่อง (對帳)' : '✓ 填寫雙欄對帳'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
