'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import BirthForm, { type BirthFormState } from '@/components/BirthForm';
import ChartBoard from '@/components/ChartBoard';
import ChartSidePanel from '@/components/ChartSidePanel';
import InsightPanel from '@/components/InsightPanel';
import ApiKeyModal from '@/components/ApiKeyModal';
import ProfileLibraryDropdown from '@/components/ProfileLibraryDropdown';
import LanguageToggle from '@/components/LanguageToggle';
import { useLanguage } from '@/components/LanguageProvider';
import TimeNav, { type TimeView } from '@/components/TimeNav';
import { generateChart } from '@/lib/ziwei/algorithm';
import { computeBazi } from '@/lib/bazi/chart';
import type { BirthInfo, ZiweiChart, Palace } from '@/lib/ziwei/types';
import {
  generateProfileId,
  getActiveProfileName,
  getAllProfiles,
  loadProfile,
  PROFILES_CHANGED_EVENT,
  saveProfile,
  setActiveProfileName,
  type Profile,
  type ProfileMessage,
} from '@/lib/profile-storage';

interface DuplicatePromptState {
  existing: Profile;
  incomingBirthInfo: BirthInfo;
  incomingForm?: BirthFormState;
}

/**
 * 命盘页 —— 紫微斗数排盘 + 八字/飞星推演 + 高维辨证问诊 + 本机私密多档案库
 */
export default function ChartPage() {
  const { lang } = useLanguage();
  const isTh = lang === 'th';
  const [chart, setChart] = useState<ZiweiChart | null>(null);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const activeProfileRef = useRef<Profile | null>(null);
  activeProfileRef.current = activeProfile;
  const [savedProfiles, setSavedProfiles] = useState<Profile[]>([]);
  const [duplicatePrompt, setDuplicatePrompt] = useState<DuplicatePromptState | null>(null);
  const [savedForm, setSavedForm] = useState<BirthFormState | undefined>(undefined);
  const [showRechartForm, setShowRechartForm] = useState(false);
  const [chartKey, setChartKey] = useState(0);
  const [selectedPalace, setSelectedPalace] = useState<Palace | null>(null);
  const [view, setView] = useState<TimeView>('mingpan');
  const [liunianYear, setLiunianYear] = useState(() => new Date().getFullYear());
  const [rightMode, setRightMode] = useState<'sidePanel' | 'ai' | 'both'>('ai');
  const [externalQuestion, setExternalQuestion] = useState<{ id: number; text: string } | null>(null);

  const handlePalaceSelect = useCallback((palace: Palace) => {
    setSelectedPalace(palace);
    setRightMode(prev => (prev === 'sidePanel' ? 'ai' : prev));
  }, []);

  const handleAskAiFromSidePanel = useCallback((questionText: string) => {
    const clean = questionText.trim();
    if (!clean) return;
    setRightMode(prev => (prev === 'sidePanel' ? 'ai' : prev));
    setExternalQuestion({ id: Date.now(), text: clean });
  }, []);

  /** 加载已保存的本地档案（含命盘、八字与完整对话记录） */
  const applyLoadedProfile = useCallback((profile: Profile) => {
    setActiveProfile(profile);
    setActiveProfileName(profile.name);
    setChart(profile.chartData);
    if (profile.birthInfo.formSnapshot) {
      setSavedForm(profile.birthInfo.formSnapshot);
    }
    setSelectedPalace(null);
    setView('mingpan');
    setShowRechartForm(false);
    setDuplicatePrompt(null);
    setChartKey(k => k + 1);
  }, []);

  /** 执行新排盘（并在有姓名时保存到本机 IndexedDB） */
  const createAndOpenChart = useCallback(
    async (info: BirthInfo, formSnapshot?: BirthFormState, overwriteExistingId?: string) => {
      const nextChart = generateChart(info);
      const baziData = computeBazi({
        chart: nextChart,
        gender: info.gender === 'male' ? 'M' : 'F',
        referenceYear: new Date().getFullYear(),
      });

      const cleanName =
        info.name?.trim() ||
        `命主（${info.year}-${info.month}-${info.day} ${info.gender === 'male' ? '男' : '女'}）`;
      const now = Date.now();
      const saved = await saveProfile({
        id: overwriteExistingId || generateProfileId(),
        name: cleanName,
        birthInfo: {
          ...info,
          name: cleanName,
          ...(formSnapshot ? { formSnapshot } : {}),
        },
        chartData: nextChart,
        baziData,
        messages: [],
        createdAt: now,
        updatedAt: now,
      });
      setActiveProfile(saved);
      setActiveProfileName(saved.name);

      setChart(nextChart);
      setSelectedPalace(null);
      setView('mingpan');
      setShowRechartForm(false);
      setDuplicatePrompt(null);
      setChartKey(k => k + 1);
    },
    [],
  );

  /** 提交起盘：先检测本机是否已有同名档案 */
  const handleGenerateChart = useCallback(
    async (info: BirthInfo) => {
      const cleanName = info.name?.trim() || '';
      if (cleanName) {
        const existing = await loadProfile(cleanName);
        if (existing) {
          setDuplicatePrompt({
            existing,
            incomingBirthInfo: info,
            incomingForm: savedForm,
          });
          return;
        }
      }
      await createAndOpenChart(info, savedForm);
    },
    [createAndOpenChart, savedForm],
  );

  /** 當從首頁「我的命盤庫」或本機記憶恢復時自動加載檔案，並同步本機所有已救援檔案列表 */
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    const syncProfiles = () => {
      getAllProfiles().then(list => {
        if (!cancelled) setSavedProfiles(list);
      });
    };
    syncProfiles();
    window.addEventListener(PROFILES_CHANGED_EVENT, syncProfiles);

    const params = new URLSearchParams(window.location.search);
    const targetName = params.get('profile') || getActiveProfileName();
    if (targetName) {
      loadProfile(targetName).then(found => {
        if (!cancelled && found) {
          applyLoadedProfile(found);
        }
      });
    }
    return () => {
      cancelled = true;
      window.removeEventListener(PROFILES_CHANGED_EVENT, syncProfiles);
    };
  }, [applyLoadedProfile]);

  /** 每次 AI 回复完成后自动持久化对话记录到当前档案 */
  const handleMessagesChange = useCallback(
    (nextMessages: ProfileMessage[]) => {
      const current = activeProfileRef.current;
      if (!current) return;
      const updated: Profile = {
        ...current,
        messages: nextMessages,
        updatedAt: Date.now(),
      };
      activeProfileRef.current = updated;
      setActiveProfile(updated);
      saveProfile(updated).catch(() => {
        // 忽略偶发存储异常，避免打断对话
      });
    },
    [],
  );

  const handleDeletedProfile = useCallback((deletedName: string) => {
    setActiveProfile(prev => (prev?.name === deletedName ? null : prev));
  }, []);

  /** 同名档案冲突弹窗 */
  const duplicateModal = duplicatePrompt && (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.62)', backdropFilter: 'blur(6px)' }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl"
        style={{
          background: 'var(--bg-0, #0c1220)',
          border: '1px solid rgba(212,168,67,0.35)',
        }}
      >
        <div className="flex items-center gap-2">
          <span style={{ color: 'var(--ac, #d4a843)', fontSize: 16 }}>✦</span>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--tx-0)' }}>
            檢測到已有本機檔案
          </h2>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--tx-2)' }}>
          檢測到已有 <strong style={{ color: 'var(--ac)' }}>【{duplicatePrompt.existing.name}】</strong> 的檔案
          （{duplicatePrompt.existing.birthInfo.year}年{duplicatePrompt.existing.birthInfo.month}月
          {duplicatePrompt.existing.birthInfo.day}日 · 共{' '}
          {duplicatePrompt.existing.messages.filter(m => !m.hidden).length} 則對話紀錄），
          請問是要「載入歷史紀錄與命盤」還是「覆蓋並重新起盤」？
        </p>
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            onClick={() => applyLoadedProfile(duplicatePrompt.existing)}
            className="flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold cursor-pointer border-none"
            style={{
              background: 'linear-gradient(135deg, #9a6210, #c88020)',
              color: '#fff8e8',
            }}
          >
            載入歷史紀錄與命盤
          </button>
          <button
            type="button"
            onClick={() =>
              createAndOpenChart(
                duplicatePrompt.incomingBirthInfo,
                duplicatePrompt.incomingForm,
                duplicatePrompt.existing.id,
              )
            }
            className="flex-1 py-2.5 px-3 rounded-xl text-xs font-medium cursor-pointer"
            style={{
              background: 'rgba(212,168,67,0.1)',
              border: '1px solid rgba(212,168,67,0.35)',
              color: 'var(--ac)',
            }}
          >
            覆蓋並重新起盤
          </button>
        </div>
        <button
          type="button"
          onClick={() => setDuplicatePrompt(null)}
          className="w-full py-1.5 text-[11px] cursor-pointer bg-transparent border-none"
          style={{ color: 'var(--tx-3)' }}
        >
          取消
        </button>
      </div>
    </div>
  );

  // ── 未起盤：展示出生資訊表單 ──
  if (!chart) {
    return (
      <main
        className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-14 min-h-[100dvh]"
      >
        {duplicateModal}
        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              href="/home"
              className="text-xs no-underline"
              style={{ color: 'var(--tx-3)' }}
            >
              {isTh ? '‹ หน้าแรก' : '‹ 首頁'}
            </Link>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--tx-0)' }}>
              {isTh ? 'ผูกดวงโหราศาสตร์จีน (紫微・八字)' : '因果命理・紫微八字排盤'}
            </h1>
          </div>
          <div
            className="flex items-center gap-2 flex-nowrap overflow-x-auto no-scrollbar max-w-full py-0.5"
            style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}
          >
            <LanguageToggle compact />
            <ProfileLibraryDropdown
              activeProfileName={activeProfile?.name}
              onSelectProfile={applyLoadedProfile}
              onDeletedProfile={handleDeletedProfile}
            />
            <Link
              href="/heming"
              className="flex-shrink-0 whitespace-nowrap text-xs px-3 py-1.5 rounded-lg no-underline"
              style={{
                border: '1px solid var(--bdr-med)',
                color: 'var(--tx-2)',
              }}
            >
              {isTh ? 'ผูกดวงคู่' : '雙人合盤'}
            </Link>
            <ApiKeyModal />
          </div>
        </div>
        <p style={{ color: 'var(--tx-3, #888)', marginBottom: 20, fontSize: 13, lineHeight: 1.7 }}>
          {isTh
            ? 'กรอกวันเดือนปีและเวลาเกิดเพื่อคำนวณผังดวงภาษาจีนแท้ครบทั้ง 8 โมดูล (紫微斗數・八字・三飛四化・五行納音・九宮飛星) และให้ AI อธิบายเป็นภาษาไทยที่เข้าใจง่าย ข้อมูลจะบันทึกอย่างเป็นส่วนตัวบนเบราว์เซอร์ของคุณเท่านั้น'
            : '輸入出生年月日時，即時生成八大模組因果命盤（紫微三方四正、四柱八字藏干、三飛四化、五行納音與九宮飛星），並保留「倪師 AI 聊天看命」與新增「因果十段」等推演方式。填寫姓名後，命盤與聊天紀錄將自動私密保存在本機瀏覽器中。'}
        </p>

        {savedProfiles.length > 0 && (
          <div
            className="mb-5 rounded-2xl p-4 space-y-2.5"
            style={{
              background: 'rgba(212,168,67,0.07)',
              border: '1px solid rgba(212,168,67,0.32)',
            }}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs font-semibold" style={{ color: 'var(--ac, #d4a843)' }}>
                {isTh
                  ? `✦ กู้คืนผังดวงและประวัติแชตในเครื่องของคุณ (${savedProfiles.length} รายการ)`
                  : `✦ 已為您保留／救回本機記憶體內的命盤與聊天紀錄（共 ${savedProfiles.length} 筆）`}
              </div>
              <span className="text-[11px]" style={{ color: 'var(--tx-3)' }}>
                {isTh ? 'คลิกเพื่อเปิดดูและคุยต่อได้ทันที' : '點擊即可恢復命盤與歷史對話'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {savedProfiles.slice(0, 6).map(prof => {
                const msgCount = prof.messages.filter(m => !m.hidden).length;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => applyLoadedProfile(prof)}
                    className="text-left rounded-xl px-3 py-2.5 cursor-pointer transition-all hover:opacity-90"
                    style={{
                      background: 'var(--bg-1, rgba(12,18,32,0.7))',
                      border: '1px solid rgba(212,168,67,0.28)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate" style={{ color: 'var(--tx-0)' }}>
                        {prof.name}
                      </span>
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full flex-shrink-0"
                        style={{
                          background: 'rgba(212,168,67,0.14)',
                          color: 'var(--ac, #d4a843)',
                        }}
                      >
                        {isTh ? `${msgCount} ข้อความ` : `${msgCount} 則聊天紀錄`}
                      </span>
                    </div>
                    <div className="text-[11px] mt-1" style={{ color: 'var(--tx-3)' }}>
                      {prof.birthInfo.year}-{String(prof.birthInfo.month).padStart(2, '0')}-
                      {String(prof.birthInfo.day).padStart(2, '0')} ·{' '}
                      {prof.birthInfo.gender === 'male' ? (isTh ? 'ชาย' : '男') : isTh ? 'หญิง' : '女'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <BirthForm
          initialData={savedForm}
          onFormSave={setSavedForm}
          onSubmit={handleGenerateChart}
        />
      </main>
    );
  }

  // ── 已起盤：命盤 + 右側面板（八字盤 / 磁場化 / 命中規則 / AI問診） ──
  return (
    <main
      className="w-full max-w-[1360px] mx-auto px-3 sm:px-6 pt-4 sm:pt-6 pb-10 min-h-[100dvh]"
    >
      {duplicateModal}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setChart(null);
              setActiveProfile(null);
              setActiveProfileName(null);
              setSelectedPalace(null);
              setView('mingpan');
              setShowRechartForm(false);
            }}
            style={{
              padding: '6px 12px', cursor: 'pointer',
              border: '1px solid var(--bdr-med, #ccc)', borderRadius: 8, background: 'transparent',
              color: 'var(--tx-1, inherit)', fontSize: 12,
            }}
          >
            {isTh ? '← ผูกดวงใหม่' : '← 重新起盤'}
          </button>
          <button
            type="button"
            onClick={() => setShowRechartForm(prev => !prev)}
            style={{
              padding: '6px 12px', cursor: 'pointer',
              border: '1px solid rgba(212,168,67,0.4)', borderRadius: 8,
              background: showRechartForm ? 'rgba(212,168,67,0.18)' : 'rgba(212,168,67,0.08)',
              color: 'var(--ac, #d4a843)', fontSize: 12, fontWeight: 500,
            }}
          >
            {showRechartForm
              ? isTh
                ? '✕ ซ่อนแบบฟอร์ม'
                : '✕ 收起生辰表單'
              : isTh
                ? '✎ แก้ไขวันเกิด'
                : '✎ 修改生辰'}
          </button>
          {activeProfile && (
            <span
              className="text-[11px] px-2.5 py-1 rounded-full"
              style={{
                background: 'rgba(212,168,67,0.10)',
                border: '1px solid rgba(212,168,67,0.28)',
                color: 'var(--ac)',
              }}
            >
              {isTh ? `แฟ้ม: ${activeProfile.name} (บันทึกในเครื่อง)` : `目前檔案：${activeProfile.name}（本機已存）`}
            </span>
          )}
        </div>
        <div
          className="flex items-center gap-2 flex-nowrap overflow-x-auto no-scrollbar max-w-full py-0.5 sm:justify-end"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}
        >
          <LanguageToggle compact />
          <ProfileLibraryDropdown
            activeProfileName={activeProfile?.name}
            onSelectProfile={applyLoadedProfile}
            onDeletedProfile={handleDeletedProfile}
          />
          <Link
            href="/heming"
            className="flex-shrink-0 whitespace-nowrap text-xs px-2.5 py-1.5 rounded-lg no-underline"
            style={{
              border: '1px solid var(--bdr-med)',
              color: 'var(--tx-2)',
            }}
          >
            {isTh ? 'ผูกดวงคู่' : '合盤'}
          </Link>
          <ApiKeyModal />
        </div>
      </div>

      {isTh && (
        <details
          className="mb-4 rounded-xl px-3.5 py-2.5 text-xs"
          style={{
            background: 'rgba(212,168,67,0.08)',
            border: '1px solid rgba(212,168,67,0.32)',
            color: 'var(--tx-2)',
          }}
        >
          <summary className="cursor-pointer font-semibold" style={{ color: 'var(--ac, #d4a843)' }}>
            🇹🇭 คู่มืออ่านศัพท์จีนบนผังดวง (ผังดวงคำนวณด้วยสูตรจีนแท้ · AI จะอธิบายเป็นภาษาไทยพร้อมคำอ่านทับศัพท์)
          </summary>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 text-[11px] leading-relaxed">
            <div><strong>命宮 (หมิงกง)</strong>: เรือนชะตาหลักและตัวตน</div>
            <div><strong>財帛宮 (ไฉป๋อกง)</strong>: เรือนการเงินและทรัพยากร</div>
            <div><strong>官祿宮 (กวนลู่กง)</strong>: เรือนการงานและตำแหน่ง</div>
            <div><strong>遷移宮 (เชียนอี๋กง)</strong>: การเดินทางและสังคมภายนอก</div>
            <div><strong>化祿 (ฮว่าลู่)</strong>: โอกาสและทรัพยากรไหลเข้า</div>
            <div><strong>化權 (ฮว่าเฉวียน)</strong>: อำนาจการตัดสินใจและการคุมทิศทาง</div>
            <div><strong>化科 (ฮว่าเคอ)</strong>: ชื่อเสียง ผู้ใหญ่เมตตา และการเยียวยา</div>
            <div><strong>化忌 (ฮว่าจี้)</strong>: บททดสอบและจุดที่ต้องตั้งสติรอบคอบ</div>
            <div><strong>藏干 / 納音 (ฉางกาน / น่าอิน)</strong>: ธาตุแฝงและบรรยากาศประจำปี/วัน</div>
          </div>
        </details>
      )}

      {showRechartForm && (
        <div style={{ maxWidth: 640, marginBottom: 20 }}>
          <BirthForm
            initialData={savedForm}
            onFormSave={setSavedForm}
            onSubmit={handleGenerateChart}
          />
        </div>
      )}

      <TimeNav
        chart={chart}
        view={view}
        liunianYear={liunianYear}
        onViewChange={setView}
        onYearChange={setLiunianYear}
      />

      <div
        className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_440px] gap-5 mt-4 items-start"
      >
        {/* 左側：紫微命盤 */}
        <div className="w-full min-w-0">
          <ChartBoard
            key={`board-${chartKey}`}
            chart={chart}
            view={view}
            liunianYear={liunianYear}
            onViewChange={setView}
            onYearChange={setLiunianYear}
            onPalaceSelect={handlePalaceSelect}
          />
        </div>

        {/* 右側：桌面端對齊，手機端自適應全寬 */}
        <div className="w-full min-w-0 space-y-3">
          {/* 頂層切換欄 */}
          <div
            className="flex items-center rounded-xl p-1 gap-1"
            style={{
              background: 'var(--bg-1)',
              border: '1px solid var(--bdr-med)',
            }}
          >
            <button
              type="button"
              onClick={() => setRightMode('ai')}
              className="flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer"
              style={{
                background:
                  rightMode === 'ai' ? 'rgba(212,168,67,0.15)' : 'transparent',
                border:
                  rightMode === 'ai'
                    ? '1px solid rgba(212,168,67,0.35)'
                    : '1px solid transparent',
                color: rightMode === 'ai' ? 'var(--ac)' : 'var(--tx-2)',
              }}
            >
              {isTh ? 'AI คุยดูดวง (อาจารย์หนี)' : '倪師 AI 聊天看命'}
            </button>
            <button
              type="button"
              onClick={() => setRightMode('sidePanel')}
              className="flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium transition-all cursor-pointer"
              style={{
                background:
                  rightMode === 'sidePanel' ? 'rgba(212,168,67,0.15)' : 'transparent',
                border:
                  rightMode === 'sidePanel'
                    ? '1px solid rgba(212,168,67,0.35)'
                    : '1px solid transparent',
                color: rightMode === 'sidePanel' ? 'var(--ac)' : 'var(--tx-2)',
              }}
            >
              {isTh ? 'ปาจื้อ・พลัง・กติกา・10 ขั้น' : '八字・磁場・規則・因果十段'}
            </button>
            <button
              type="button"
              onClick={() => setRightMode('both')}
              className="py-1.5 px-2 rounded-lg text-[10px] font-medium transition-all cursor-pointer"
              style={{
                background:
                  rightMode === 'both' ? 'rgba(212,168,67,0.15)' : 'transparent',
                border:
                  rightMode === 'both'
                    ? '1px solid rgba(212,168,67,0.35)'
                    : '1px solid transparent',
                color: rightMode === 'both' ? 'var(--ac)' : 'var(--tx-3)',
              }}
              title={isTh ? 'แสดงทั้งแผงคำนวณและแชต AI พร้อมกัน' : '同時展開推演面板與 AI 問診'}
            >
              {isTh ? 'แสดงคู่กัน' : '同屏展開'}
            </button>
          </div>

          {/* AI 问诊面板（移动端采用 dvh 动态高度，避免键盘弹出时跳动） */}
          <div
            className={
              rightMode === 'sidePanel'
                ? 'hidden'
                : 'block h-[72dvh] min-h-[420px] max-h-[680px] lg:h-[560px]'
            }
          >
            <InsightPanel
              key={`insight-${chartKey}-${activeProfile?.id ?? 'anon'}`}
              chart={chart}
              selectedPalace={selectedPalace}
              liunianYear={liunianYear}
              initialMessages={activeProfile?.messages}
              onMessagesChange={handleMessagesChange}
              profileName={activeProfile?.name}
              externalQuestion={externalQuestion}
            />
          </div>

          {/* 八字盘 + 磁场化 + 命中规则面板 */}
          <div className={rightMode === 'ai' ? 'hidden' : 'block'}>
            <ChartSidePanel
              key={`side-${chartKey}`}
              chart={chart}
              referenceYear={liunianYear}
              initialBazi={activeProfile?.baziData}
              onAskAi={handleAskAiFromSidePanel}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
