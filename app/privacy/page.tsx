'use client';

import BilingualPageBar from '@/components/BilingualPageBar';
import { useLanguage } from '@/components/LanguageProvider';

export default function PrivacyPage() {
  const { lang } = useLanguage();
  const isTh = lang === 'th';

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg-0)' }}>
      <BilingualPageBar
        titleZh="隱私政策 · 本機優先"
        titleTh="นโยบายความเป็นส่วนตัว · Local First"
        rightHref="/terms"
        rightLabelZh="服務條款 →"
        rightLabelTh="ข้อกำหนดการใช้งาน →"
      />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 leading-relaxed" style={{ color: 'var(--tx-1)' }}>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">
          {isTh ? 'นโยบายความเป็นส่วนตัว (เก็บข้อมูลบนเครื่องของคุณเท่านั้น)' : '隱私政策（純本機儲存・不建置雲端用戶庫）'}
        </h1>
        <p className="text-xs mb-8" style={{ color: 'var(--tx-3)' }}>
          {isTh ? 'อัปเดตล่าสุด: 2026 · ออกแบบโดย Jack Yang' : '最後更新：2026 年 · 設計者：Jack Yang'}
        </p>

        {isTh ? (
          <div className="space-y-6 text-sm">
            <section>
              <h2 className="text-base font-bold mb-2" style={{ color: 'var(--ac)' }}>1. ข้อมูลทั้งหมดเก็บอยู่ในอุปกรณ์ของคุณ</h2>
              <p>
                วันเดือนปีเกิด ผังดวง ประวัติการสนทนา การตั้งค่าภาษา ธีมสี และ DeepInfra API Token ของคุณจะถูกบันทึกไว้เฉพาะใน <strong>localStorage / IndexedDB ของเบราว์เซอร์บนเครื่องคุณเองเท่านั้น</strong> ระบบไม่มีฐานข้อมูลกลางสำหรับเก็บข้อมูลส่วนตัว ไม่มีระบบสมาชิก และไม่มีการเก็บข้อมูลการชำระเงิน
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold mb-2" style={{ color: 'var(--ac)' }}>2. การส่งข้อมูลเมื่อเรียกใช้ AI</h2>
              <p>
                เมื่อคุณกดใช้ฟังก์ชัน AI วิเคราะห์ดวง เบราว์เซอร์จะส่งเฉพาะข้อมูลผังดวงและคำถามของคุณตรงไปยังปลายทาง API ที่คุณเลือกเอง (เช่น DeepInfra) โดยใช้ Token ของคุณเอง คุณสามารถลบข้อมูลทั้งหมดหรือล้าง API Token ออกจากเครื่องได้ทุกเมื่อผ่านปุ่ม「ตั้งค่า API」หรือ「คลังดวง」
              </p>
            </section>
          </div>
        ) : (
          <div className="space-y-6 text-sm">
            <section>
              <h2 className="text-base font-bold mb-2" style={{ color: 'var(--ac)' }}>1. 本機優先儲存原則</h2>
              <p>
                您的姓名（選填）、出生時間、個人命盤、合盤紀錄、AI 對話紀錄、語言與主題設定，以及您自行填入的 DeepInfra API Token，<strong>全部僅儲存在您自己的手機或電腦瀏覽器中（localStorage / IndexedDB）</strong>。本網站沒有雲端會員資料庫，也不會收集您的手機號碼或任何付款資訊。
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold mb-2" style={{ color: 'var(--ac)' }}>2. 呼叫 AI 解讀時的資料傳輸</h2>
              <p>
                當您主動使用 AI 解讀或追問時，瀏覽器會使用您自備的 API Token，將該次演算後的命盤結構與提問直接送往您指定的 AI 服務商（如 DeepInfra）。您隨時可透過右上角的「API 設定」清除密鑰，或於「檔案庫」刪除任何已保存的命盤紀錄。
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
