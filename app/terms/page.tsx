'use client';

import BilingualPageBar from '@/components/BilingualPageBar';
import { useLanguage } from '@/components/LanguageProvider';

export default function TermsPage() {
  const { lang } = useLanguage();
  const isTh = lang === 'th';

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg-0)' }}>
      <BilingualPageBar
        titleZh="服務條款 · MIT 開源"
        titleTh="ข้อกำหนดการใช้งาน · MIT Open Source"
        rightHref="/privacy"
        rightLabelZh="隱私政策 →"
        rightLabelTh="นโยบายความเป็นส่วนตัว →"
      />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 leading-relaxed" style={{ color: 'var(--tx-1)' }}>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">
          {isTh ? 'ข้อกำหนดการใช้งาน (MIT Open Source)' : '服務條款（MIT 開源非商業系統）'}
        </h1>
        <p className="text-xs mb-8" style={{ color: 'var(--tx-3)' }}>
          {isTh ? 'อัปเดตล่าสุด: 2026 · ออกแบบโดย Jack Yang' : '最後更新：2026 年 · 設計者：Jack Yang'}
        </p>

        {isTh ? (
          <div className="space-y-6 text-sm">
            <section>
              <h2 className="text-base font-bold mb-2" style={{ color: 'var(--ac)' }}>1. ขอบเขตของระบบ</h2>
              <p>
                ระบบโหราศาสตร์แห่งเหตุและผลนี้พัฒนาโดย Jack Yang และเผยแพร่ภายใต้สัญญาอนุญาต MIT Open Source เพื่อการศึกษาและใช้งานส่วนตัวแบบไม่แสวงหาผลกำไร ระบบพูดเฉพาะเหตุและผลในปัจจุบันชาติ ไม่พูดเรื่องชาติก่อนหรือดวงตายตัว และ<strong>ไม่ถือเป็นคำแนะนำทางการแพทย์ การลงทุน กฎหมาย หรือการตัดสินใจสำคัญในชีวิต</strong>
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold mb-2" style={{ color: 'var(--ac)' }}>2. ค่าใช้จ่าย API Token</h2>
              <p>
                การคำนวณผังดวงและฐานข้อมูลในระบบใช้งานได้ฟรี สำหรับฟังก์ชัน AI อธิบายดวง ผู้ใช้สามารถสมัครและเติมเครดิตผ่านผู้ให้บริการภายนอก เช่น DeepInfra ($5 USD) และนำ API Token ของตนเองมาใส่ไว้ในเบราว์เซอร์ ระบบไม่ได้เก็บค่าบริการหรือส่วนแบ่งใดๆ
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold mb-2" style={{ color: 'var(--ac)' }}>3. ข้อจำกัดความรับผิดชอบ</h2>
              <p>
                ผลลัพธ์จากระบบเป็นเพียงกรอบอ้างอิงเพื่อฝึกสติและวางแผนชีวิต เงื่อนไขความเป็นจริง (สุขภาพ การเงิน สัญญา และการลงมือทำของคุณ) มีความสำคัญสูงสุด ผู้ใช้เป็นผู้ตัดสินใจและรับผิดชอบต่อการกระทำของตนเองทั้งหมด
              </p>
            </section>
          </div>
        ) : (
          <div className="space-y-6 text-sm">
            <section>
              <h2 className="text-base font-bold mb-2" style={{ color: 'var(--ac)' }}>1. 系統性質與開源授權</h2>
              <p>
                本因果命理系統由 Jack Yang 設計並以 <strong>MIT License</strong> 開源釋出，提供非商業用途之自我覺察、規劃與傳統文化研究使用。本系統只講今生因果，不講前世宿命或註定；所有輸出內容僅供參考，<strong>絕不構成任何醫療、投資、法律、心理診斷或重大決策建議</strong>。
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold mb-2" style={{ color: 'var(--ac)' }}>2. 自備 AI 算力 Token 說明</h2>
              <p>
                排盤演算本身完全免費；因本系統為非商業開源專案，不附帶免費付費算力。若需啟用 AI 深度解讀功能，用戶可自行於 DeepInfra 等 OpenAI 相容服務商購買算力（例如儲值 $5 USD），並將建立好的 Token 填入「API 設定」即可使用，本系統不收取任何費用或抽成。
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold mb-2" style={{ color: 'var(--ac)' }}>3. 免責聲明</h2>
              <p>
                命盤僅顯示傾向與時機，不顯示結局；現實條件（健康、財務、法律、合約與當下的實際選擇）永遠優先於任何推演結果。使用者應理性看待並為自身決策負全責。
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
