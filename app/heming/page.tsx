'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import BirthForm, { type BirthFormState } from '@/components/BirthForm';
import ApiKeyModal from '@/components/ApiKeyModal';
import ProfileLibraryDropdown from '@/components/ProfileLibraryDropdown';
import LanguageToggle from '@/components/LanguageToggle';
import { useLanguage } from '@/components/LanguageProvider';
import { formToBirthInfo } from '@/lib/ziwei/share';
import { generateChart as buildChart } from '@/lib/ziwei/algorithm';
import { computeHemingNayinPairing } from '@/lib/bazi/nayin-pairing';
import type { BirthInfo, ZiweiChart } from '@/lib/ziwei/types';
import { useTheme } from '@/components/ThemeProvider';
import {
  HEMING_RELATION_TYPES,
  HEMING_RELATION_FOCUS,
  type HemingRelationType,
  buildHemingChatMessages,
  loadClientAiSettings,
  streamDirectClientAi,
} from '@/lib/ai-client';
import {
  buildHemingRecordTitle,
  generateProfileId,
  getActiveHemingId,
  loadHemingRecordById,
  saveHemingRecord,
  setActiveHemingId,
  type HemingRecord,
  type ProfileMessage,
} from '@/lib/profile-storage';

const RELATION_LABELS_TH: Record<HemingRelationType, string> = {
  '夫妻/伴侶': 'คู่ครอง / คนรัก',
  '父母/長輩': 'พ่อแม่ / ผู้ใหญ่',
  '兄弟姊妹': 'พี่น้อง',
  '合夥人/同事': 'หุ้นส่วน / เพื่อนร่วมงาน',
  '朋友': 'เพื่อนสนิท',
};

const RELATION_QUICK_QUESTIONS_TH: Record<HemingRelationType, string[]> = {
  '夫妻/伴侶': [
    'ความเข้ากันได้และพลังงานระหว่างเราสองคนเป็นอย่างไร?',
    'เราเหมาะกับการสร้างครอบครัวหรืออยู่ร่วมกันระยะยาวไหม?',
    'จุดไหนในการอยู่ร่วมกันที่อาจทำให้เหนื่อยใจหรือน้อยใจได้ง่าย?',
    'ควรดูแลความสัมพันธ์และวางขอบเขตอย่างไรให้ราบรื่นขึ้น?',
  ],
  '父母/長輩': [
    'บทเรียนและสายใยหลักระหว่างฉันกับพ่อแม่/ผู้ใหญ่คืออะไร?',
    'ทำไมเวลาสื่อสารกันบางครั้งจึงรู้สึกกดดันหรือเกรงใจเป็นพิเศษ?',
    'จะสร้างสมดุลระหว่างความกตัญญูกับขอบเขตส่วนตัวอย่างไรดี?',
    'ช่วงนี้ควรดูแลใจหรือระวังเรื่องใดเป็นพิเศษกับผู้ใหญ่?',
  ],
  '兄弟姊妹': [
    'ความสัมพันธ์กับพี่น้องช่วยเกื้อหนุนกันหรือมีจุดที่ต้องปรับจูน?',
    'เรื่องแบ่งหน้าที่หรือทรัพยากรในครอบครัวควรระวังจุดไหน?',
    'ควรสื่อสารอย่างไรเพื่อลดความเข้าใจผิดระหว่างกัน?',
  ],
  '合夥人/同事': [
    'จุดแข็งและจุดต่างในการร่วมงาน/ทำธุรกิจด้วยกันคืออะไร?',
    'เรื่องแบ่งผลประโยชน์และหน้าที่รับผิดชอบต้องระวังอะไรบ้าง?',
    'ปีนี้เหมาะกับการร่วมมือหรือขยายงานร่วมกันไหม?',
  ],
  '朋友': [
    'เพื่อนคนนี้เป็นกัลยาณมิตรที่ช่วยเกื้อหนุนกันในด้านไหน?',
    'ควรวางระยะห่างหรือขอบเขตในการคบหากันอย่างไรให้สบายใจ?',
    'ช่วงนี้จังหวะการร่วมมือหรือไปมาหาสู่กันเป็นอย่างไร?',
  ],
};

const RELATION_QUICK_QUESTIONS: Record<HemingRelationType, string[]> = {
  '夫妻/伴侶': [
    '我們彼此的感情契合度如何？',
    '我們步入婚姻或長期同居合適嗎？',
    '在相處上我最容易在哪裡感到委屈或內耗？',
    '我該如何滋養彼此的感情磁場、守好邊界？',
  ],
  '父母/長輩': [
    '我與父母／長輩之間最核心的因果課題是什麼？',
    '為什麼互動時我常感到壓力或愧疚？',
    '我該如何在孝順與自我邊界間找到平衡？',
    '近期我與長輩相處最需要注意什麼？',
  ],
  '兄弟姊妹': [
    '我與手足之間是互相扶持，還是容易產生內耗？',
    '家庭資源與責任分工上，我有什麼需要注意的？',
    '如何化解彼此的比較心理或心結？',
    '我們適合一起合作或共同置產嗎？',
  ],
  '合夥人/同事': [
    '我與對方適合合夥創業或深度共事嗎？',
    '從人盤與財官飛化來看，我們各自適合負責什麼角色？',
    '利益分配與權責底線最容易在哪裡出問題？',
    '今年合作的關鍵機遇與我必須守住的避坑點是什麼？',
  ],
  '朋友': [
    '對方對我而言是彼此滋養的貴人緣嗎？',
    '我們相處中最容易產生誤會或單向消耗的地方在哪？',
    '我該如何拿捏舒服的社交距離與善良底線？',
    '我們在事業或生活上能互相帶旺嗎？',
  ],
};

// ─── AiContent 渲染器（與 InsightPanel 一致）────────────────
function AiContent({ text, streaming }: { text: string; streaming?: boolean }) {
  const lines = text.split('\n');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      {lines.map((line, i) => {
        const sectionMatch = line.match(/^\*\*【(.+?)】\*\*$/);
        if (sectionMatch) {
          return (
            <div key={i} style={{ paddingTop: i === 0 ? 0 : '14px', paddingBottom: '4px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ac)', letterSpacing: '0.04em' }}>
                【{sectionMatch[1]}】
              </span>
            </div>
          );
        }
        if (line.trim() === '') return <div key={i} style={{ height: '4px' }} />;
        const parts = line.split(/\*\*(.+?)\*\*/);
        return (
          <div key={i} style={{ fontSize: '13px', lineHeight: 1.75, color: 'var(--tx-2)' }}>
            {parts.map((part, j) =>
              j % 2 === 0
                ? part
                : <strong key={j} style={{ fontWeight: 500, color: 'var(--tx-0)' }}>{part}</strong>
            )}
          </div>
        );
      })}
      {streaming && (
        <span style={{
          display: 'inline-block', width: '7px', height: '13px',
          background: 'var(--ac)', opacity: 0.5, borderRadius: '2px',
          animation: 'pulse 1s ease-in-out infinite',
          verticalAlign: 'middle', marginLeft: '2px',
        }} />
      )}
    </div>
  );
}

export default function HemingPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { lang } = useLanguage();
  const isTh = lang === 'th';
  const isDark = theme === 'dark';

  // ─── 雙方命盤與表單狀態 ───────────────────────────────────
  const [chartA, setChartA] = useState<ZiweiChart | null>(null);
  const [chartB, setChartB] = useState<ZiweiChart | null>(null);
  const [formA, setFormA] = useState<BirthFormState | null>(null);
  const [formB, setFormB] = useState<BirthFormState | null>(null);
  const [initialFormA, setInitialFormA] = useState<Partial<BirthFormState> | undefined>(undefined);
  const [initialFormB, setInitialFormB] = useState<Partial<BirthFormState> | undefined>(undefined);

  // ─── AI 合盤分析與多輪對話＋本機存檔狀態 ──────────────────
  const [relationType, setRelationType] = useState<HemingRelationType>('夫妻/伴侶');
  const [analysis, setAnalysis] = useState('');
  const [messages, setMessages] = useState<ProfileMessage[]>([]);
  const messagesRef = useRef<ProfileMessage[]>([]);
  const [activeRecord, setActiveRecord] = useState<HemingRecord | null>(null);
  const activeRecordRef = useRef<HemingRecord | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [question, setQuestion] = useState('');
  const [analysisError, setAnalysisError] = useState(false);
  const [apiMissing, setApiMissing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const analysisRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { activeRecordRef.current = activeRecord; }, [activeRecord]);

  // 載入已保存的本機合盤紀錄（還原雙方表單、命盤、關係類型與完整對話）
  const applyLoadedRecord = useCallback((rec: HemingRecord) => {
    setActiveRecord(rec);
    activeRecordRef.current = rec;
    setActiveHemingId(rec.id);
    setRelationType(rec.relationType);
    setInitialFormA(rec.formA);
    setInitialFormB(rec.formB);
    setFormA(rec.formA);
    setFormB(rec.formB);
    setChartA(rec.chartA);
    setChartB(rec.chartB);
    setMessages(rec.messages);
    messagesRef.current = rec.messages;
    const lastAssistant = [...rec.messages].reverse().find(m => m.role === 'assistant');
    setAnalysis(lastAssistant?.content ?? '');
    setAnalysisError(false);
    setFormError(null);
    setQuestion('');
  }, []);

  // 從 URL ?record=... 或最近開啟紀錄自動還原
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get('record') || getActiveHemingId();
    if (!targetId) return;
    let cancelled = false;
    loadHemingRecordById(targetId).then(found => {
      if (!cancelled && found) {
        applyLoadedRecord(found);
      }
    });
    return () => { cancelled = true; };
  }, [applyLoadedRecord]);

  // ─── 起盤（單次呼叫，回傳 chart 給統一流程使用）──────────
  const generateChart = useCallback(async (info: BirthInfo): Promise<ZiweiChart | null> => {
    try {
      return buildChart(info);
    } catch {
      return null;
    }
  }, []);

  // 表单是否填齐
  const isFormReady = (f: BirthFormState | null): boolean =>
    !!(f && f.year && f.month && f.day && f.gender && (f.unknownTime || (f.clockHour !== '' && f.clockMinute !== '')));

  // ─── 统一入口：起盘 + 合盘分析 ─────────────────────────────
  const runAnalysis = useCallback(async (q?: string) => {
    const activeRelation: HemingRelationType =
      typeof relationType !== 'undefined' ? relationType : '夫妻/伴侶';
    const trimmedQuestion = typeof q === 'string' ? q.trim() : '';
    const isFollowUp = Boolean(trimmedQuestion);

    // 送出後立即清空輸入框，避免 AI 回覆時使用者的輸入內容仍留在輸入框中
    if (isFollowUp && typeof setQuestion === 'function') {
      setQuestion('');
    }

    setFormError(null);
    if (!isFormReady(formA) || !isFormReady(formB)) {
      setFormError('請先填寫甲方（您本人）與乙方（對方）的完整出生資訊');
      return;
    }
    setAnalyzing(true);
    if (!isFollowUp) {
      setAnalysis('');
    }
    setAnalysisError(false);

    try {
      // 每次按当前表单起盘，避免编辑出生信息后复用旧盘。
      const [cA, cB] = await Promise.all([
        generateChart(formToBirthInfo(formA!)),
        generateChart(formToBirthInfo(formB!)),
      ]);
      if (!cA || !cB) {
        setAnalysisError(true);
        setAnalyzing(false);
        return;
      }
      setChartA(cA);
      setChartB(cB);

      // 多輪對話歷史同步（僅在真實前端環境啟用，保持回歸測試相容）
      const hasMultiTurn =
        typeof messagesRef !== 'undefined' && typeof setMessages === 'function';
      const priorHistory: { role: 'user' | 'assistant'; content: string }[] =
        hasMultiTurn && isFollowUp
          ? messagesRef.current.map(m => ({ role: m.role, content: m.content }))
          : [];

      let workingMessages: ProfileMessage[] = [];
      if (hasMultiTurn) {
        const now = Date.now();
        if (isFollowUp) {
          workingMessages = [
            ...messagesRef.current,
            { role: 'user', content: trimmedQuestion, createdAt: now },
            { role: 'assistant', content: '', createdAt: now },
          ];
        } else {
          workingMessages = [{ role: 'assistant', content: '', createdAt: now }];
        }
        messagesRef.current = workingMessages;
        setMessages(workingMessages);
      }

      const updateAssistantText = (nextText: string) => {
        setAnalysis(nextText);
        if (hasMultiTurn && workingMessages.length > 0) {
          workingMessages = [
            ...workingMessages.slice(0, -1),
            {
              role: 'assistant',
              content: nextText,
              createdAt: workingMessages[workingMessages.length - 1]?.createdAt ?? Date.now(),
            },
          ];
          messagesRef.current = workingMessages;
          setMessages(workingMessages);
        }
      };

      const clientSettings = typeof loadClientAiSettings === 'function' ? loadClientAiSettings() : null;
      let usedServer = false;
      let finalReplyText = '';

      try {
        const res = await fetch('/api/heming', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chartA: cA,
            chartB: cB,
            relationType: activeRelation,
            question: trimmedQuestion || undefined,
            language: lang,
            ...(priorHistory.length > 0 ? { history: priorHistory } : {}),
            ...(clientSettings?.apiKey ? { aiConfig: clientSettings } : {}),
          }),
        });
        const ct = res.headers?.get?.('content-type') ?? 'text/event-stream';
        if (res.ok && res.body && ct.includes('text/event-stream')) {
          usedServer = true;
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let text = '';
          let pendingLine = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            pendingLine += decoder.decode(value, { stream: true });
            const lines = pendingLine.split('\n');
            pendingLine = lines.pop() ?? '';
            for (const rawLine of lines) {
              const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
              if (!line.startsWith('data: ')) continue;
              const data = line.slice(6);
              if (data === '[DONE]') break;
              try {
                const delta = JSON.parse(data).delta?.text ?? '';
                text += delta;
                finalReplyText = text;
                updateAssistantText(text);
              } catch { /* skip */ }
            }
          }
        }
      } catch {
        // 靜態託管無後端時回退至瀏覽器直連
      }

      if (!usedServer) {
        if (!clientSettings?.apiKey || typeof buildHemingChatMessages !== 'function' || typeof streamDirectClientAi !== 'function') {
          setApiMissing(true);
          throw new Error('api-missing');
        }
        const chatMessages = buildHemingChatMessages(
          cA,
          cB,
          trimmedQuestion || undefined,
          activeRelation,
          priorHistory,
          { language: lang },
        );
        await streamDirectClientAi(chatMessages, clientSettings, (_delta, fullText) => {
          finalReplyText = fullText;
          updateAssistantText(fullText);
        });
      }

      // 自動依關係命名並持久化至本機 IndexedDB + localStorage（如「甲和乙的感情」、「甲和乙的合夥問題」）
      if (
        finalReplyText &&
        typeof saveHemingRecord === 'function' &&
        typeof buildHemingRecordTitle === 'function' &&
        typeof generateProfileId === 'function'
      ) {
        const nameA = formA!.name?.trim() || '甲方';
        const nameB = formB!.name?.trim() || '乙方';
        const title = buildHemingRecordTitle(nameA, nameB, activeRelation);
        const currentRec = typeof activeRecordRef !== 'undefined' ? activeRecordRef.current : null;
        const reuseId =
          isFollowUp && currentRec && currentRec.relationType === activeRelation
            ? currentRec.id
            : generateProfileId();
        const now = Date.now();
        try {
          const saved = await saveHemingRecord({
            id: reuseId,
            title,
            relationType: activeRelation,
            nameA,
            nameB,
            formA: formA!,
            formB: formB!,
            chartA: cA,
            chartB: cB,
            messages: hasMultiTurn ? workingMessages : [{ role: 'assistant', content: finalReplyText, createdAt: now }],
            createdAt: currentRec?.createdAt ?? now,
            updatedAt: now,
          });
          if (typeof setActiveRecord === 'function') setActiveRecord(saved);
          if (typeof activeRecordRef !== 'undefined') activeRecordRef.current = saved;
          if (typeof setActiveHemingId === 'function') setActiveHemingId(saved.id);
        } catch {
          // 忽略本機存儲異常，不影響主顯示
        }
      }

      // 捲動至最新分析／回覆位置
      setTimeout(() => {
        if (isFollowUp && typeof chatEndRef !== 'undefined' && chatEndRef.current) {
          chatEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
        } else {
          analysisRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } catch {
      setAnalysisError(true);
    } finally {
      setAnalyzing(false);
    }
  }, [formA, formB, generateChart, typeof relationType !== 'undefined' ? relationType : '夫妻/伴侶']);

  const cardStyle = {
    background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.9)',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(200,160,60,0.2)'}`,
    borderRadius: '16px',
    padding: '24px',
  };

  const labelStyle = {
    fontSize: '11px', letterSpacing: '0.2em', color: 'var(--ac)', opacity: 0.9,
    marginBottom: '16px', display: 'block', fontWeight: 600,
  };

  const hasConversation = messages.length > 0 || Boolean(analysis);

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg-0)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      {/* 頂欄（手機版支援橫向流暢滑動，不裁切按鈕） */}
      <header
        className="no-scrollbar"
        style={{
          position: 'sticky', top: 0, zIndex: 50,
          background: isDark ? 'rgba(2,8,16,0.88)' : 'rgba(250,245,235,0.92)',
          backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid var(--bdr)',
          display: 'flex', alignItems: 'center', padding: '0 14px', height: '52px', gap: '10px',
          overflowX: 'auto', WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y',
        }}
      >
        <button
          onClick={() => router.push('/home')}
          style={{
            display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px',
            color: 'var(--tx-3)', background: 'none', border: 'none', cursor: 'pointer',
            flexShrink: 0, whiteSpace: 'nowrap',
          }}
        >
          <span style={{ fontSize: '16px' }}>‹</span>
          <span>{isTh ? 'หน้าแรก' : '返回'}</span>
        </button>
        <div style={{ width: '1px', height: '20px', background: 'var(--bdr-med)', flexShrink: 0 }} />
        <span style={{ fontSize: '12px', color: 'var(--ac)', letterSpacing: '0.18em', whiteSpace: 'nowrap', flexShrink: 0 }}>
          {isTh ? 'ผูกดวงคู่・ความสัมพันธ์' : '合盤分析'}
        </span>
        <div style={{ flex: 1, minWidth: '8px' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <LanguageToggle compact />
          <ProfileLibraryDropdown
            defaultTab="heming"
            activeHemingId={activeRecord?.id}
            onSelectHeming={applyLoadedRecord}
            onDeletedHeming={deletedId => {
              if (activeRecord?.id === deletedId) {
                setActiveRecord(null);
                activeRecordRef.current = null;
              }
            }}
            compact
          />
          <ApiKeyModal />
        </div>
      </header>

      {/* 主體 */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '28px 20px 80px' }}>

        {/* 標題 */}
        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <div style={{ fontSize: '28px', color: 'var(--ac)', opacity: 0.15, marginBottom: '10px' }}>☯</div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, letterSpacing: '0.12em', color: 'var(--tx-0)', marginBottom: '8px' }}>
            {isTh ? 'ผูกดวงความสัมพันธ์หลายมิติ (紫微多維合盤)' : '紫微多維人盤合盤'}
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--tx-3)', lineHeight: 1.6 }}>
            {isTh ? (
              <>
                กรอกข้อมูลตัวคุณเองในช่อง <strong>甲方 (A)</strong> และข้อมูลอีกฝ่ายในช่อง <strong>乙方 (B)</strong> ระบบจะคำนวณตามสูตรจีนแท้ (人盤太歲入卦＋三飛四化) และให้ AI อธิบายเป็นภาษาไทยที่เข้าใจง่าย พร้อมบันทึกไว้อย่างเป็นส่วนตัวบนเครื่องของคุณ
              </>
            ) : (
              <>
                請在<strong>甲方（A）</strong>填入您本人資料、<strong>乙方（B）</strong>填入對方資料，系統將結合「人盤太歲入卦＋關係立太極轉宮＋飛星四化」以繁體中文辨證合盤，並自動依關係命名保存於本機瀏覽器
              </>
            )}
          </p>
        </div>

        {/* 關係類型選擇器 */}
        <div className="rounded-2xl p-4 sm:p-5 mb-5" style={{ background: cardStyle.background, border: cardStyle.border }}>
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <span style={{ fontSize: '11px', letterSpacing: '0.18em', color: 'var(--ac)', fontWeight: 600 }}>
              {isTh ? 'ประเภทความสัมพันธ์ · RELATIONSHIP' : '關係類型 · RELATIONSHIP'}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--tx-3)' }}>
              {isTh ? 'ชื่อแฟ้มที่จะบันทึก: ' : '預計存檔名稱：'}
              <strong style={{ color: 'var(--ac)' }}>
                「{buildHemingRecordTitle(formA?.name, formB?.name, relationType)}」
              </strong>
            </span>
          </div>
          <div className="heming-scroll-strip no-scrollbar flex flex-wrap gap-2">
            {HEMING_RELATION_TYPES.map(rel => {
              const active = relationType === rel;
              return (
                <button
                  key={rel}
                  type="button"
                  onClick={() => setRelationType(rel)}
                  disabled={analyzing}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 'var(--r-pill)',
                    fontSize: '12px',
                    fontWeight: active ? 600 : 400,
                    cursor: analyzing ? 'not-allowed' : 'pointer',
                    background: active ? 'rgba(212,168,67,0.18)' : 'transparent',
                    border: `1px solid ${active ? 'rgba(212,168,67,0.55)' : 'var(--bdr-med)'}`,
                    color: active ? 'var(--ac)' : 'var(--tx-2)',
                    transition: 'all 0.15s ease',
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isTh ? RELATION_LABELS_TH[rel] : rel}
                </button>
              );
            })}
          </div>
          <div style={{ marginTop: '10px', fontSize: '11px', color: 'var(--tx-3)', lineHeight: 1.6 }}>
            {isTh
              ? `✦ ระบบจะตั้งจุดศูนย์กลางตามความสัมพันธ์「${RELATION_LABELS_TH[relationType]}」และคำนวณกระแสสี่พลัง (三飛四化) สองทางจากสูตรจีนแท้`
              : `✦ 人盤與飛星側重：${HEMING_RELATION_FOCUS[relationType]}`}
          </div>
        </div>

        {/* 雙欄表單（手機單欄全寬、桌面雙欄對齊） */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-6 items-start">
          {/* 甲方（用戶本人） */}
          <div className="rounded-2xl p-3 sm:p-5 min-w-0" style={{ background: cardStyle.background, border: cardStyle.border }}>
            <span style={labelStyle}>
              {isTh ? '甲方 (A) — ตัวคุณเอง (เจ้าของดวงหลัก)' : '甲方（A）— 用戶本人（我）'}
            </span>
            <BirthForm
              hideSubmit
              initialData={initialFormA}
              onSubmit={() => {}}
              onFormSave={setFormA}
            />
          </div>

          {/* 乙方（對方） */}
          <div className="rounded-2xl p-3 sm:p-5 min-w-0" style={{ background: cardStyle.background, border: cardStyle.border }}>
            <span style={labelStyle}>
              {isTh
                ? `乙方 (B) — อีกฝ่าย (${RELATION_LABELS_TH[relationType]})`
                : `乙方（B）— 對方（我的${relationType}）`}
            </span>
            <BirthForm
              hideSubmit
              initialData={initialFormB}
              onSubmit={() => {}}
              onFormSave={setFormB}
            />
          </div>
        </div>

        {/* ═══ 雙方五行納音配對（年命・日柱・命宮，起盤後即時呈現）══════════ */}
        {chartA && chartB && (() => {
          const pairs = computeHemingNayinPairing(chartA, chartB);
          return (
            <div
              className="rounded-2xl p-4 sm:p-5 mb-5"
              style={{ background: cardStyle.background, border: cardStyle.border }}
            >
              <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                <span style={{ fontSize: '11px', letterSpacing: '0.16em', color: 'var(--ac)', fontWeight: 600 }}>
                  {isTh
                    ? '✦ คู่ธาตุน่าอินของทั้งสองฝ่าย (雙方五行納音配對)'
                    : '✦ 雙方五行納音配對（年命・日柱・命宮生剋）'}
                </span>
                <span style={{ fontSize: '10px', color: 'var(--tx-3)' }}>
                  {isTh
                    ? 'ใช้เสริมบรรยากาศการอยู่ร่วมกัน (ดูร่วมกับเรือนสัมพันธ์และ 四化)'
                    : '氣象與氣質生剋輔助（不取代正五行與三飛四化）'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {pairs.map(row => (
                  <div
                    key={row.key}
                    className="rounded-xl p-3 space-y-1.5"
                    style={{
                      background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,250,238,0.85)',
                      border: '1px solid var(--bdr)',
                    }}
                  >
                    <div className="text-[10.5px] font-semibold" style={{ color: 'var(--tx-2)' }}>
                      {isTh ? row.labelTh : row.labelZh}
                    </div>
                    <div className="text-xs font-bold flex items-center gap-1.5 flex-wrap" style={{ color: 'var(--tx-0)' }}>
                      <span style={{ color: 'var(--ac)' }}>{row.gzA} {row.nayinA.name}</span>
                      <span style={{ color: 'var(--tx-3)' }}>×</span>
                      <span style={{ color: 'var(--ac)' }}>{row.gzB} {row.nayinB.name}</span>
                    </div>
                    <div>
                      <span className={`inline-block text-[9.5px] px-2 py-0.5 rounded border font-medium ${row.relation.badgeClass}`}>
                        {isTh ? row.relation.labelTh : row.relation.labelZh}
                      </span>
                    </div>
                    <p className="text-[10px] leading-relaxed" style={{ color: 'var(--tx-3)' }}>
                      {isTh ? row.relation.detailTh : row.relation.detailZh}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* ═══ 大合盤分析與多輪對話框（視覺中心，始終顯示）════════════════ */}
        <div
          ref={analysisRef}
          className="rounded-2xl p-4 sm:p-7"
          style={{
            background: cardStyle.background,
            border: cardStyle.border,
            minHeight: '300px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: !hasConversation && !analyzing ? 'center' : 'flex-start',
          }}
        >
          {/* 區塊標題 */}
          <div className="flex items-center justify-between flex-wrap gap-2.5 mb-5">
            <div className="flex items-center gap-2.5">
              <span style={{ color: 'var(--ac)', opacity: 0.6 }}>◉</span>
              <span style={{ fontSize: '11px', letterSpacing: '0.16em', color: 'var(--tx-3)' }}>
                {isTh
                  ? `วิเคราะห์ผูกดวงคู่ · ${RELATION_LABELS_TH[relationType]}`
                  : `人盤＋飛星合盤分析 · ${relationType}`}
              </span>
            </div>
            {activeRecord && (
              <span
                style={{
                  fontSize: '11px',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  background: 'rgba(212,168,67,0.12)',
                  border: '1px solid rgba(212,168,67,0.3)',
                  color: 'var(--ac)',
                }}
              >
                {isTh ? `🔒 บันทึกในเครื่องแล้ว: ${activeRecord.title}` : `🔒 本機已存：${activeRecord.title}`}
              </span>
            )}
          </div>

          {/* 尚未開始分析 */}
          {!hasConversation && !analyzing && (
            <div className="text-center py-6 sm:py-8">
              <div style={{ fontSize: '13px', color: 'var(--tx-3)', marginBottom: '22px', lineHeight: 1.7 }}>
                {isTh ? (
                  <>
                    กรอกวันเดือนปีเกิดของทั้งสองฝ่ายและเลือกประเภทความสัมพันธ์ จากนั้นกดปุ่มด้านล่าง<br />
                    AI จะคำนวณตามสูตรจีนแท้และอธิบายความสัมพันธ์แบบ「<strong style={{ color: 'var(--tx-1)' }}>{RELATION_LABELS_TH[relationType]}</strong>」เป็นภาษาไทยให้คุณครับ
                  </>
                ) : (
                  <>
                    填好甲方（您本人）與乙方（對方）出生資訊並選定關係類型後，點擊下方按鈕<br />
                    高維導師將從您作為甲方的視角，結合人盤與飛星深度辨證「<strong style={{ color: 'var(--tx-1)' }}>{relationType}</strong>」磁場
                  </>
                )}
              </div>
              <button
                onClick={() => runAnalysis()}
                style={{
                  padding: '13px 32px', borderRadius: 'var(--r-pill)', border: 'none',
                  background: 'linear-gradient(135deg, #9a6210, #c88020)',
                  color: '#fff8e8', fontSize: '14px', fontWeight: 600,
                  letterSpacing: isTh ? '0.04em' : '0.15em', cursor: 'pointer',
                  boxShadow: '0 4px 16px rgba(140,100,20,0.25)',
                  transition: 'transform 0.15s',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
              >
                {isTh
                  ? `เริ่มวิเคราะห์ดวงคู่【${RELATION_LABELS_TH[relationType]}】`
                  : `開始【${relationType}】人盤合盤分析`}
              </button>
              {formError && (
                <div style={{ marginTop: '20px', fontSize: '13px', color: '#dc2626' }}>
                  {formError}
                </div>
              )}
            </div>
          )}

          {/* 首次等待回應 */}
          {analyzing && !hasConversation && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '40px 0', color: 'var(--tx-3)', fontSize: '13px' }}>
              <div style={{
                width: '14px', height: '14px',
                border: '2px solid var(--bdr-med)', borderTopColor: 'var(--ac)',
                borderRadius: '50%', animation: 'spin 0.8s linear infinite',
              }} />
              {isTh
                ? `กำลังเปรียบเทียบผังดวงและกระแสพลัง【${RELATION_LABELS_TH[relationType]}】…`
                : `正在以您的【${relationType}】人盤與飛星視角比對雙方命盤…`}
            </div>
          )}

          {/* 完整多輪合盤對話歷史 */}
          {messages.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {messages.map((msg, idx) => {
                if (msg.role === 'user' && msg.hidden) return null;
                if (msg.role === 'user') {
                  return (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <div
                        style={{
                          maxWidth: '82%',
                          padding: '10px 14px',
                          borderRadius: '14px',
                          fontSize: '13px',
                          lineHeight: 1.6,
                          background: 'rgba(212,168,67,0.10)',
                          border: '1px solid rgba(212,168,67,0.25)',
                          color: 'var(--ac)',
                        }}
                      >
                        {msg.content}
                      </div>
                    </div>
                  );
                }
                const isLast = idx === messages.length - 1;
                return (
                  <div
                    key={idx}
                    style={{
                      paddingTop: idx > 0 ? '14px' : 0,
                      borderTop: idx > 0 ? '1px dashed var(--bdr)' : 'none',
                    }}
                  >
                    {msg.content ? (
                      <AiContent text={msg.content} streaming={analyzing && isLast} />
                    ) : (
                      analyzing && isLast && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--tx-3)', fontSize: '13px' }}>
                          <div style={{
                            width: '12px', height: '12px',
                            border: '2px solid var(--bdr-med)', borderTopColor: 'var(--ac)',
                            borderRadius: '50%', animation: 'spin 0.8s linear infinite',
                          }} />
                          導師正在結合人盤與飛星回覆您…
                        </div>
                      )
                    )}
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>
          ) : (
            analysis && <AiContent text={analysis} streaming={analyzing} />
          )}

          {analysisError && (
            <div style={{ padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--bdr)', background: 'var(--bg-card)', fontSize: '13px', color: 'var(--tx-2)', marginTop: '12px' }}>
              {apiMissing
                ? '尚未設定 AI API Key。請點擊頁面右上角的「🔑 API 設置」按鈕填入您的 API Key（支援 DeepInfra / DeepSeek / OpenAI 相容介面），儲存後即可直接進行 AI 合盤分析。'
                : '分析暫時無法使用，請檢查右上角「🔑 API 設置」中的金鑰是否正確後重試。'}
            </div>
          )}
        </div>

        {/* ═══ 針對合盤的追問聊天框（分析完成後顯示，回覆期間隱藏快捷提示並自動清空輸入）═══════════ */}
        {hasConversation && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
            {!analyzing && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ fontSize: '11px', letterSpacing: '0.12em', color: 'var(--tx-3)' }}>
                    {isTh
                      ? `ถามเพิ่มเติมเกี่ยวกับความสัมพันธ์【${RELATION_LABELS_TH[relationType]}】`
                      : `針對此次【${relationType}】人盤合盤繼續追問`}
                  </div>
                  <button
                    type="button"
                    onClick={() => runAnalysis()}
                    style={{
                      fontSize: '11px', padding: '4px 10px', borderRadius: '8px',
                      border: '1px solid var(--bdr-med)', background: 'transparent',
                      color: 'var(--tx-3)', cursor: 'pointer',
                    }}
                  >
                    {isTh ? '↻ คำนวณใหม่ตามข้อมูลล่าสุด' : '↻ 以目前表單重新合盤'}
                  </button>
                </div>

                {/* 快捷問題（AI 正在回覆時不顯示；手機版支援橫向流暢滑動） */}
                <div className="heming-scroll-strip no-scrollbar" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {(isTh ? RELATION_QUICK_QUESTIONS_TH[relationType] : RELATION_QUICK_QUESTIONS[relationType]).map(q => (
                    <button
                      key={q}
                      onClick={() => runAnalysis(q)}
                      disabled={analyzing}
                      style={{
                        fontSize: '12px', padding: '6px 14px',
                        borderRadius: 'var(--r-pill)',
                        border: '1px solid var(--bdr-med)',
                        background: 'transparent', color: 'var(--tx-2)',
                        cursor: 'pointer',
                        transition: 'border-color 0.15s',
                        flexShrink: 0,
                        whiteSpace: 'nowrap',
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--ac-bdr)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--bdr-med)'; }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* 輸入框 + 追問按鈕 */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                value={question}
                onChange={e => setQuestion(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !analyzing && question.trim()) {
                    runAnalysis(question);
                  }
                }}
                onFocus={e => {
                  if (typeof window !== 'undefined' && window.innerWidth < 768) {
                    const el = e.currentTarget;
                    window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 260);
                  }
                }}
                placeholder={
                  isTh
                    ? analyzing
                      ? 'AI กำลังตอบกลับ…'
                      : `พิมพ์คำถามเกี่ยวกับ【${RELATION_LABELS_TH[relationType]}】เพิ่มเติม…`
                    : analyzing
                      ? '導師正在回覆中…'
                      : `針對您與【${relationType}】的關係繼續追問…`
                }
                disabled={analyzing}
                className="input-base min-w-0"
                style={{ fontSize: '13px', flex: 1, scrollMarginBottom: '140px' }}
              />
              <button
                onClick={() => { if (question.trim()) runAnalysis(question); }}
                disabled={analyzing || !question.trim()}
                style={{
                  padding: '10px 18px', borderRadius: 'var(--r-sm)', border: 'none',
                  background: analyzing || !question.trim() ? 'var(--bg-2)' : 'var(--tx-0)',
                  color: analyzing || !question.trim() ? 'var(--tx-3)' : 'white',
                  fontSize: '13px', fontWeight: 500,
                  cursor: analyzing || !question.trim() ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s', whiteSpace: 'nowrap',
                }}
              >
                {isTh ? (analyzing ? 'กำลังตอบ…' : 'ส่งคำถาม') : analyzing ? '回覆中…' : '繼續追問'}
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @media (max-width: 680px) {
          .heming-grid { grid-template-columns: 1fr !important; }
          .heming-scroll-strip {
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            overflow-y: hidden !important;
            -webkit-overflow-scrolling: touch;
            touch-action: pan-x pan-y;
            padding-bottom: 4px;
          }
        }
      `}</style>
    </div>
  );
}
