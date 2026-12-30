'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import {
  deleteHemingRecord,
  deleteProfile,
  exportAllLibraryData,
  getAllHemingRecords,
  getAllProfiles,
  importAllLibraryData,
  PROFILES_CHANGED_EVENT,
  rescueAllLocalData,
  setActiveHemingId,
  setActiveProfileName,
  type HemingRecord,
  type Profile,
} from '@/lib/profile-storage';

interface ProfileLibraryDropdownProps {
  /** 目前正在查看的個人檔案名（高亮顯示） */
  activeProfileName?: string | null;
  /** 目前正在查看的合盤紀錄 ID（高亮顯示） */
  activeHemingId?: string | null;
  /** 選中某個個人檔案時的回調（未傳時自動跳轉 /chart） */
  onSelectProfile?: (profile: Profile) => void;
  /** 選中某個合盤紀錄時的回調（未傳時自動跳轉 /heming） */
  onSelectHeming?: (record: HemingRecord) => void;
  /** 刪除個人檔案後的可選回調 */
  onDeletedProfile?: (deletedName: string) => void;
  /** 刪除合盤紀錄後的可選回調 */
  onDeletedHeming?: (deletedId: string) => void;
  /** 預設顯示分頁 */
  defaultTab?: 'personal' | 'heming';
  /** 緊湊樣式（適配導覽列） */
  compact?: boolean;
}

export default function ProfileLibraryDropdown({
  activeProfileName,
  activeHemingId,
  onSelectProfile,
  onSelectHeming,
  onDeletedProfile,
  onDeletedHeming,
  defaultTab = 'personal',
  compact = false,
}: ProfileLibraryDropdownProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const isTh = lang === 'th';
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<'personal' | 'heming'>(defaultTab);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [hemingRecords, setHemingRecords] = useState<HemingRecord[]>([]);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [panelPos, setPanelPos] = useState<{ top: number; right: number; left?: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updatePanelPos = () => {
    if (typeof window === 'undefined' || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const top = Math.max(8, Math.min(rect.bottom + 8, window.innerHeight - 200));
    if (window.innerWidth < 640) {
      setPanelPos({ top, left: 12, right: 12 });
      return;
    }
    const panelWidth = 320;
    const rawRight = Math.max(12, window.innerWidth - rect.right);
    const maxRight = Math.max(12, window.innerWidth - panelWidth - 12);
    setPanelPos({ top, right: Math.min(rawRight, maxRight) });
  };

  const refresh = async () => {
    const [pList, hList] = await Promise.all([getAllProfiles(), getAllHemingRecords()]);
    setProfiles(pList);
    setHemingRecords(hList);
  };

  useEffect(() => {
    setMounted(true);
    refresh();
    const onChanged = () => {
      refresh();
    };
    window.addEventListener(PROFILES_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(PROFILES_CHANGED_EVENT, onChanged);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
      setConfirmDeleteKey(null);
    };
    const onViewportChange = () => updatePanelPos();
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    if (next) {
      updatePanelPos();
      refresh();
    } else {
      setConfirmDeleteKey(null);
    }
    setOpen(next);
  };

  const handleRescue = async () => {
    if (busyAction) return;
    setBusyAction(true);
    setStatusNotice(null);
    try {
      const summary = await rescueAllLocalData();
      await refresh();
      if (summary.rescuedCount > 0) {
        setStatusNotice(
          isTh
            ? `กู้คืนสำเร็จ ${summary.rescuedCount} รายการ (รวม ${summary.profilesCount} ดวงส่วนตัว / ${summary.totalMessages} ข้อความ)`
            : `已成功救回 ${summary.rescuedCount} 筆舊紀錄！（目前共 ${summary.profilesCount} 筆個人命盤、${summary.hemingCount} 筆合盤、${summary.totalMessages} 則對話）`,
        );
      } else if (summary.profilesCount > 0 || summary.hemingCount > 0) {
        setStatusNotice(
          isTh
            ? `ตรวจสอบแล้ว: มี ${summary.profilesCount} ดวงส่วนตัว, ${summary.hemingCount} ดวงคู่, ${summary.totalMessages} ข้อความ`
            : `掃描完成：本機目前有 ${summary.profilesCount} 筆個人命盤、${summary.hemingCount} 筆合盤、${summary.totalMessages} 則對話。若舊通話錄在電腦或其他瀏覽器，請於原瀏覽器點「匯出備份」再於此「匯入還原」。`,
        );
      } else {
        setStatusNotice(
          isTh
            ? 'ไม่พบข้อมูลเก่าในเบราว์เซอร์นี้ (หากบันทึกไว้ในเครื่องอื่น/Safari ให้ใช้ปุ่มส่งออกและนำเข้า)'
            : '此瀏覽器暫無更早的本機舊紀錄。若舊通話錄在電腦、Safari 或另一瀏覽器，請於原處點「匯出備份」再於此「匯入還原」。',
        );
      }
    } catch {
      setStatusNotice(isTh ? 'สแกนไม่สำเร็จ กรุณาลองใหม่' : '掃描失敗，請重試。');
    } finally {
      setBusyAction(false);
    }
  };

  const handleExport = async () => {
    if (busyAction) return;
    setBusyAction(true);
    try {
      const json = await exportAllLibraryData();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const d = new Date();
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
      a.href = url;
      a.download = `ziwei-library-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusNotice(isTh ? 'ส่งออกไฟล์สำรองข้อมูลเรียบร้อยแล้ว' : '已匯出本機命盤與對話備份檔（.json）');
    } catch {
      setStatusNotice(isTh ? 'ส่งออกไม่สำเร็จ' : '匯出備份失敗，請重試。');
    } finally {
      setBusyAction(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || busyAction) return;
    setBusyAction(true);
    try {
      const text = await file.text();
      const res = await importAllLibraryData(text);
      await refresh();
      setStatusNotice(
        isTh
          ? `นำเข้าสำเร็จ: ดวงส่วนตัว ${res.profilesImported} รายการ, ดวงคู่ ${res.hemingImported} รายการ`
          : `匯入完成：已合併 ${res.profilesImported} 筆個人命盤、${res.hemingImported} 筆合盤紀錄`,
      );
    } catch {
      setStatusNotice(isTh ? 'ไฟล์สำรองข้อมูลไม่ถูกต้อง' : '備份檔格式不正確，無法匯入。');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSelectProfile = (p: Profile) => {
    setOpen(false);
    setConfirmDeleteKey(null);
    if (onSelectProfile) {
      onSelectProfile(p);
    } else {
      setActiveProfileName(p.name);
      router.push(`/chart?profile=${encodeURIComponent(p.name)}`);
    }
  };

  const handleSelectHeming = (r: HemingRecord) => {
    setOpen(false);
    setConfirmDeleteKey(null);
    if (onSelectHeming) {
      onSelectHeming(r);
    } else {
      setActiveHemingId(r.id);
      router.push(`/heming?record=${encodeURIComponent(r.id)}`);
    }
  };

  const handleDeletePersonal = async (name: string) => {
    await deleteProfile(name);
    setConfirmDeleteKey(null);
    await refresh();
    onDeletedProfile?.(name);
  };

  const handleDeleteHeming = async (id: string) => {
    await deleteHemingRecord(id);
    setConfirmDeleteKey(null);
    await refresh();
    onDeletedHeming?.(id);
  };

  const totalCount = profiles.length + hemingRecords.length;

  const panelContent = open ? (
    <div
      ref={panelRef}
      className="fixed sm:w-80 rounded-xl shadow-xl z-[120] overflow-hidden"
      style={{
        top: panelPos ? `${panelPos.top}px` : '56px',
        right: panelPos ? `${panelPos.right}px` : '12px',
        ...(panelPos?.left !== undefined ? { left: `${panelPos.left}px` } : {}),
        background: 'var(--bg-0, #0c1220)',
        border: '1px solid var(--bdr-heavy, rgba(212,168,67,0.25))',
        boxShadow: '0 14px 40px rgba(0,0,0,0.45)',
      }}
    >
          {/* 分頁切換：個人命盤 / 合盤紀錄 */}
          <div
            className="p-2 grid grid-cols-2 gap-1.5"
            style={{
              background: 'var(--bg-1, rgba(255,255,255,0.03))',
              borderBottom: '1px solid var(--bdr, rgba(255,255,255,0.08))',
            }}
          >
            <button
              type="button"
              onClick={() => { setTab('personal'); setConfirmDeleteKey(null); }}
              className="py-1.5 px-2 rounded-lg text-[11px] font-medium cursor-pointer transition-all"
              style={{
                background: tab === 'personal' ? 'rgba(212,168,67,0.16)' : 'transparent',
                border: `1px solid ${tab === 'personal' ? 'rgba(212,168,67,0.38)' : 'transparent'}`,
                color: tab === 'personal' ? 'var(--ac)' : 'var(--tx-2)',
              }}
            >
              {isTh ? `ดวงส่วนตัว (${profiles.length})` : `個人命盤 (${profiles.length})`}
            </button>
            <button
              type="button"
              onClick={() => { setTab('heming'); setConfirmDeleteKey(null); }}
              className="py-1.5 px-2 rounded-lg text-[11px] font-medium cursor-pointer transition-all"
              style={{
                background: tab === 'heming' ? 'rgba(212,168,67,0.16)' : 'transparent',
                border: `1px solid ${tab === 'heming' ? 'rgba(212,168,67,0.38)' : 'transparent'}`,
                color: tab === 'heming' ? 'var(--ac)' : 'var(--tx-2)',
              }}
            >
              {isTh ? `ดวงคู่ (${hemingRecords.length})` : `合盤紀錄 (${hemingRecords.length})`}
            </button>
          </div>

          {/* 個人命盤列表 */}
          {tab === 'personal' && (
            <div className="max-h-72 overflow-y-auto divide-y" style={{ borderColor: 'var(--bdr)' }}>
              {profiles.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs leading-relaxed" style={{ color: 'var(--tx-3)' }}>
                  {isTh ? (
                    <>
                      ยังไม่มีประวัติดวงที่บันทึกไว้<br />
                      เมื่อผูกดวง ระบบจะบันทึกไว้อย่างเป็นส่วนตัวบนเบราว์เซอร์ของคุณอัตโนมัติ
                    </>
                  ) : (
                    <>
                      暫無保存的個人命盤檔案。<br />
                      起盤後系統會自動將命盤與 AI 對話私密保存在本機瀏覽器中。
                    </>
                  )}
                </div>
              ) : (
                profiles.map(p => {
                  const isActive = activeProfileName === p.name;
                  const visibleMsgCount = p.messages.filter(m => !m.hidden).length;
                  const birthSummary = `${p.birthInfo.year}/${p.birthInfo.month}/${p.birthInfo.day} · ${
                    p.birthInfo.gender === 'male' ? '男' : '女'
                  }`;
                  const delKey = `p:${p.id}`;
                  const isConfirming = confirmDeleteKey === delKey;

                  return (
                    <div
                      key={p.id}
                      className="px-3.5 py-2.5 flex items-center gap-2 transition-colors"
                      style={{
                        background: isActive ? 'rgba(212,168,67,0.10)' : 'transparent',
                        borderBottom: '1px solid var(--bdr)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectProfile(p)}
                        className="flex-1 text-left min-w-0 cursor-pointer bg-transparent border-none p-0"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="text-xs font-semibold truncate"
                            style={{ color: isActive ? 'var(--ac)' : 'var(--tx-0)' }}
                          >
                            {p.name}
                          </span>
                          {isActive && (
                            <span
                              className="text-[9px] px-1.5 py-0.5 rounded"
                              style={{ background: 'rgba(212,168,67,0.2)', color: 'var(--ac)' }}
                            >
                              目前
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] mt-0.5 flex items-center gap-2" style={{ color: 'var(--tx-3)' }}>
                          <span>{birthSummary}</span>
                          <span>·</span>
                          <span>{visibleMsgCount > 0 ? `${visibleMsgCount} 則對話` : '尚無對話'}</span>
                        </div>
                      </button>

                      {isConfirming ? (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDeletePersonal(p.name)}
                            className="text-[10px] px-2 py-1 rounded cursor-pointer border-none"
                            style={{ background: '#dc2626', color: '#fff' }}
                          >
                            確認刪
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="text-[10px] px-1.5 py-1 rounded cursor-pointer"
                            style={{
                              background: 'transparent',
                              border: '1px solid var(--bdr-med)',
                              color: 'var(--tx-3)',
                            }}
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(delKey)}
                          className="text-[10px] px-2 py-1 rounded cursor-pointer flex-shrink-0 transition-opacity opacity-65 hover:opacity-100"
                          style={{
                            background: 'transparent',
                            border: '1px solid var(--bdr-med)',
                            color: 'var(--tx-3)',
                          }}
                          title={`刪除「${p.name}」的本機檔案`}
                        >
                          刪除
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 多維合盤列表 */}
          {tab === 'heming' && (
            <div className="max-h-72 overflow-y-auto divide-y" style={{ borderColor: 'var(--bdr)' }}>
              {hemingRecords.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs leading-relaxed" style={{ color: 'var(--tx-3)' }}>
                  暫無保存的合盤紀錄。<br />
                  完成任何類型的合盤分析後，系統將自動依關係命名並保存在本機瀏覽器（例如「甲和乙的感情」、「甲和乙的合夥問題」）。
                </div>
              ) : (
                hemingRecords.map(r => {
                  const isActive = activeHemingId === r.id;
                  const visibleMsgCount = r.messages.filter(m => !m.hidden).length;
                  const delKey = `h:${r.id}`;
                  const isConfirming = confirmDeleteKey === delKey;

                  return (
                    <div
                      key={r.id}
                      className="px-3.5 py-2.5 flex items-center gap-2 transition-colors"
                      style={{
                        background: isActive ? 'rgba(212,168,67,0.10)' : 'transparent',
                        borderBottom: '1px solid var(--bdr)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectHeming(r)}
                        className="flex-1 text-left min-w-0 cursor-pointer bg-transparent border-none p-0"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="text-xs font-semibold truncate"
                            style={{ color: isActive ? 'var(--ac)' : 'var(--tx-0)' }}
                          >
                            {r.title}
                          </span>
                          {isActive && (
                            <span
                              className="text-[9px] px-1.5 py-0.5 rounded flex-shrink-0"
                              style={{ background: 'rgba(212,168,67,0.2)', color: 'var(--ac)' }}
                            >
                              目前
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] mt-0.5 flex items-center gap-1.5" style={{ color: 'var(--tx-3)' }}>
                          <span
                            className="px-1.5 py-0.2 rounded"
                            style={{
                              background: 'rgba(212,168,67,0.1)',
                              color: 'var(--ac)',
                            }}
                          >
                            {r.relationType}
                          </span>
                          <span>·</span>
                          <span>{visibleMsgCount} 則對話</span>
                        </div>
                      </button>

                      {isConfirming ? (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDeleteHeming(r.id)}
                            className="text-[10px] px-2 py-1 rounded cursor-pointer border-none"
                            style={{ background: '#dc2626', color: '#fff' }}
                          >
                            確認刪
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="text-[10px] px-1.5 py-1 rounded cursor-pointer"
                            style={{
                              background: 'transparent',
                              border: '1px solid var(--bdr-med)',
                              color: 'var(--tx-3)',
                            }}
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(delKey)}
                          className="text-[10px] px-2 py-1 rounded cursor-pointer flex-shrink-0 transition-opacity opacity-65 hover:opacity-100"
                          style={{
                            background: 'transparent',
                            border: '1px solid var(--bdr-med)',
                            color: 'var(--tx-3)',
                          }}
                          title={`刪除「${r.title}」的本機合盤紀錄`}
                        >
                          刪除
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          <div
            className="px-3 py-2 space-y-2"
            style={{
              background: 'var(--bg-1, rgba(255,255,255,0.02))',
              borderTop: '1px solid var(--bdr)',
            }}
          >
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={busyAction}
                onClick={handleRescue}
                className="flex-1 text-[10px] px-2 py-1.5 rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50"
                style={{
                  background: 'rgba(212,168,67,0.14)',
                  border: '1px solid rgba(212,168,67,0.35)',
                  color: 'var(--ac, #d4a843)',
                }}
              >
                {isTh ? '🔄 กู้คืนข้อมูลเก่า' : '🔄 救援舊資料'}
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleExport}
                className="text-[10px] px-2 py-1.5 rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50"
                style={{
                  background: 'transparent',
                  border: '1px solid var(--bdr-med)',
                  color: 'var(--tx-2)',
                }}
              >
                {isTh ? '匯出 / ส่งออก' : '匯出備份'}
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => fileInputRef.current?.click()}
                className="text-[10px] px-2 py-1.5 rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50"
                style={{
                  background: 'transparent',
                  border: '1px solid var(--bdr-med)',
                  color: 'var(--tx-2)',
                }}
              >
                {isTh ? 'นำเข้า' : '匯入還原'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            {statusNotice && (
              <div
                className="text-[10px] leading-relaxed px-2.5 py-1.5 rounded-lg"
                style={{
                  background: 'rgba(212,168,67,0.10)',
                  border: '1px solid rgba(212,168,67,0.28)',
                  color: 'var(--tx-1)',
                }}
              >
                {statusNotice}
              </div>
            )}

            <div className="text-[10px] flex items-center gap-1.5" style={{ color: 'var(--tx-3)' }}>
              <span>🔒</span>
              <span>
                {isTh
                  ? 'ข้อมูลทั้งหมดบันทึกบนเบราว์เซอร์นี้เท่านั้น ไม่อัปโหลดขึ้นเซิร์ฟเวอร์'
                  : '所有個人命盤、合盤與對話僅保存在本機瀏覽器，絕不上傳伺服器'}
              </span>
            </div>
          </div>
        </div>
  ) : null;

  return (
    <div ref={rootRef} className="relative inline-block flex-shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        className={
          compact
            ? 'flex items-center gap-1.5 text-[11px] sm:text-xs px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full transition-all duration-200 cursor-pointer whitespace-nowrap touch-manipulation select-none'
            : 'flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-lg transition-all duration-200 cursor-pointer whitespace-nowrap touch-manipulation select-none'
        }
        style={{
          border: '1px solid rgba(212,168,67,0.35)',
          background: open ? 'rgba(212,168,67,0.16)' : 'rgba(212,168,67,0.08)',
          color: 'var(--ac, #d4a843)',
          touchAction: 'manipulation',
        }}
        title={isTh ? 'ดูประวัติดวงส่วนตัวและดวงคู่ที่บันทึกไว้บนเครื่องนี้' : '查看保存在本機瀏覽器的個人命盤與合盤對話紀錄'}
      >
        <span>{isTh ? 'คลังดวง' : '檔案庫'}</span>
        <span className="hidden sm:inline">{isTh ? '· ประวัติของฉัน' : '· 我的命盤庫'}</span>
        {totalCount > 0 && (
          <span
            className="text-[10px] px-1.5 py-0.2 rounded-full font-mono"
            style={{
              background: 'rgba(212,168,67,0.2)',
              color: 'var(--ac, #d4a843)',
            }}
          >
            {totalCount}
          </span>
        )}
        <span className="text-[9px] opacity-70">{open ? '▲' : '▼'}</span>
      </button>

      {mounted && panelContent ? createPortal(panelContent, document.body) : null}
    </div>
  );
}
