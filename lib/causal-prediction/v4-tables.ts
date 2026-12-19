import { getNayin, type FiveElement } from '@/lib/bazi/classical-tables';

const SHENG_TABLE42: Record<FiveElement, FiveElement> = {
  木: '火', 火: '土', 土: '金', 金: '水', 水: '木',
};
const KE_TABLE42: Record<FiveElement, FiveElement> = {
  木: '土', 土: '水', 水: '火', 火: '金', 金: '木',
};
const STEM_EL_TABLE41: Record<string, FiveElement> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土',
  己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
};
const BRANCH_EL_TABLE6: Record<string, FiveElement> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
};

export type Table42RelationName = '比和' | '生入' | '生出（洩）' | '剋出（耗）' | '剋入';

export interface Table42RelationResult {
  name: Table42RelationName;
  shortName: '比和' | '生入' | '生出' | '剋出' | '剋入';
  imageZh: string;
  imageTh: string;
}

/**
 * 表 4-2：五行生剋與關係名稱（以「A 對 B」判斷）
 */
export function compareFiveElementTable42(a: FiveElement, b: FiveElement): Table42RelationResult {
  if (a === b) {
    return { name: '比和', shortName: '比和', imageZh: '同氣相助，力量集中', imageTh: 'พลังธาตุเดียวกันเสริมกัน (比和)' };
  }
  if (SHENG_TABLE42[b] === a) {
    return { name: '生入', shortName: '生入', imageZh: '被滋養、被支持', imageTh: 'ได้รับการเกื้อหนุนและหล่อเลี้ยง (生入)' };
  }
  if (SHENG_TABLE42[a] === b) {
    return { name: '生出（洩）', shortName: '生出', imageZh: '付出、輸出', imageTh: 'ถ่ายเทพลังและลงแรงออกไป (生出)' };
  }
  if (KE_TABLE42[a] === b) {
    return { name: '剋出（耗）', shortName: '剋出', imageZh: '出力去掌控', imageTh: 'ใช้แรงควบคุมและจัดการ (剋出)' };
  }
  return { name: '剋入', shortName: '剋入', imageZh: '受壓、受制約', imageTh: 'ได้รับแรงกดดันหรือขอบเขตกำกับ (剋入)' };
}

export interface TriLayerPillarComparison {
  ganZhi: string;
  stemEl: FiveElement;
  branchEl: FiveElement;
  nayinName: string;
  nayinEl: FiveElement;
  ganToZhi: Table42RelationResult;
  nayinToGan: Table42RelationResult;
  nayinToZhi: Table42RelationResult;
  compactTriple: string;
  summaryZh: string;
}

/**
 * 表 4-3：單柱三層五行對照（柱內三組：天干對地支本氣、納音對天干、納音對地支本氣）
 */
export function computeTriLayerPillarComparison(ganZhi: string): TriLayerPillarComparison | null {
  if (!ganZhi || ganZhi.length < 2) return null;
  const stemEl = STEM_EL_TABLE41[ganZhi[0]];
  const branchEl = BRANCH_EL_TABLE6[ganZhi[1]];
  const ny = getNayin(ganZhi);
  if (!stemEl || !branchEl || !ny) return null;

  const ganToZhi = compareFiveElementTable42(stemEl, branchEl);
  const nayinToGan = compareFiveElementTable42(ny.el, stemEl);
  const nayinToZhi = compareFiveElementTable42(ny.el, branchEl);

  return {
    ganZhi,
    stemEl,
    branchEl,
    nayinName: ny.name,
    nayinEl: ny.el,
    ganToZhi,
    nayinToGan,
    nayinToZhi,
    compactTriple: `${ganToZhi.shortName}・${nayinToGan.shortName}・${nayinToZhi.shortName}`,
    summaryZh: `${ganZhi}（干${stemEl}/支${branchEl}/納${ny.name}${ny.el}）｜干對支:${ganToZhi.name}｜納對干:${nayinToGan.name}｜納對支:${nayinToZhi.name}`,
  };
}

/**
 * 表 4-3 柱間對照：A 柱納音 對 B 柱納音（例如：年柱納音對日柱納音；流年納音對本命年/日柱納音）
 */
export function computeInterPillarNayinComparison(
  labelA: string,
  gzA: string,
  labelB: string,
  gzB: string,
): { relation: Table42RelationResult; summaryZh: string } | null {
  const nyA = getNayin(gzA);
  const nyB = getNayin(gzB);
  if (!nyA || !nyB) return null;
  const relation = compareFiveElementTable42(nyA.el, nyB.el);
  return {
    relation,
    summaryZh: `${labelA}${nyA.name}(${nyA.el}) 對 ${labelB}${nyB.name}(${nyB.el})：${relation.name}（${relation.imageZh}）`,
  };
}

export interface EarthRemedySpec {
  element: FiveElement;
  colorsZh: string;
  colorsTh: string;
  toneZh: string;
  toneTh: string;
  directionZh: string;
  directionTh: string;
  hoursZh: string;
  hoursTh: string;
  generatedBy: FiveElement;
}

export interface HumanRemedySpec {
  element: FiveElement;
  natureZh: string;
  natureTh: string;
  whenLackingZh: string;
  whenLackingTh: string;
  actionsZh: string;
  actionsTh: string;
  tomorrowChoiceZh: string;
  tomorrowChoiceTh: string;
}

/** 表 15：五行對應（地補用）— 嚴格對齊《命理架構_02_查表資料 (v4)》 */
export const V4_EARTH_REMEDY_TABLE: Readonly<Record<FiveElement, EarthRemedySpec>> = {
  木: {
    element: '木',
    colorsZh: '綠、青',
    colorsTh: 'สีเขียว, สีเขียวน้ำทะเล',
    toneZh: '角',
    toneTh: 'เสียงเจวี๋ย (角 · โทนดนตรีธรรมชาติ/ขลุ่ย)',
    directionZh: '東',
    directionTh: 'ทิศตะวันออก (東)',
    hoursZh: '寅卯（03:00–07:00）',
    hoursTh: 'ยามอิ๋น-เหม่า 寅卯 (03:00–07:00)',
    generatedBy: '水',
  },
  火: {
    element: '火',
    colorsZh: '紅、紫',
    colorsTh: 'สีแดง, สีม่วง, โทนอบอุ่น',
    toneZh: '徵',
    toneTh: 'เสียงจื่อ (徵 · จังหวะคึกคักมีพลัง)',
    directionZh: '南',
    directionTh: 'ทิศใต้ (南)',
    hoursZh: '巳午（09:00–13:00）',
    hoursTh: 'ยามซื่อ-อู่ 巳午 (09:00–13:00)',
    generatedBy: '木',
  },
  土: {
    element: '土',
    colorsZh: '黃、咖啡',
    colorsTh: 'สีเหลือง, สีน้ำตาล, เอิร์ธโทน',
    toneZh: '宮',
    toneTh: 'เสียงกง (宮 · โทนทุ้มนุ่มมั่นคง)',
    directionZh: '中',
    directionTh: 'จุดศูนย์กลาง / พื้นที่สงบมั่นคง (中)',
    hoursZh: '辰戌丑未（換季與四庫時辰）',
    hoursTh: 'ยาม 辰戌丑未 (ช่วงเปลี่ยนผ่าน)',
    generatedBy: '火',
  },
  金: {
    element: '金',
    colorsZh: '白、金屬色',
    colorsTh: 'สีขาว, สีเงิน, สีทอง, โทนเมทัลลิก',
    toneZh: '商',
    toneTh: 'เสียงซาง (商 · เสียงใสคมชัด)',
    directionZh: '西',
    directionTh: 'ทิศตะวันตก (西)',
    hoursZh: '申酉（15:00–19:00）',
    hoursTh: 'ยามเซิน-โหย่ว 申酉 (15:00–19:00)',
    generatedBy: '土',
  },
  水: {
    element: '水',
    colorsZh: '黑、深藍',
    colorsTh: 'สีดำ, สีน้ำเงินเข้ม, สีกรมท่า',
    toneZh: '羽',
    toneTh: 'เสียงอวี่ (羽 · เสียงฝน/คลื่น/สายน้ำ)',
    directionZh: '北',
    directionTh: 'ทิศเหนือ (北)',
    hoursZh: '亥子（21:00–01:00）',
    hoursTh: 'ยามไห่-จื่อ 亥子 (21:00–01:00)',
    generatedBy: '金',
  },
};

/** 表 16：五行性情（人補用）— 嚴格對齊《命理架構_02_查表資料 (v4)》 */
export const V4_HUMAN_REMEDY_TABLE: Readonly<Record<FiveElement, HumanRemedySpec>> = {
  木: {
    element: '木',
    natureZh: '仁、生長',
    natureTh: 'เมตตาและการเติบโต (仁・生長)',
    whenLackingZh: '缺乏方向、不敢開始',
    whenLackingTh: 'ขาดทิศทางชัดเจน หรือลังเลไม่กล้าเริ่มต้น',
    actionsZh: '定目標、學新東西、早起、接觸植物',
    actionsTh: 'ตั้งเป้าหมายเป็นข้อๆ เรียนรู้สิ่งใหม่ ตื่นเช้า และอยู่ใกล้ต้นไม้ธรรมชาติ',
    tomorrowChoiceZh: '明天早起寫下一個明確小目標，並實際跨出第一步',
    tomorrowChoiceTh: 'พรุ่งนี้ลองตื่นเช้าขึ้น เขียนเป้าหมายเล็กๆ 1 ข้อแล้วลงมือทำก้าวแรกทันที',
  },
  火: {
    element: '火',
    natureZh: '禮、熱情',
    natureTh: 'มารยาท ความอบอุ่น และความกระตือรือร้น (禮・熱情)',
    whenLackingZh: '冷淡、缺乏表現',
    whenLackingTh: 'เก็บตัว เฉยชา หรือไม่ค่อยแสดงผลงานให้คนเห็น',
    actionsZh: '主動打招呼、上台分享、運動流汗、曬太陽',
    actionsTh: 'ทักทายผู้คนก่อน กล้าแบ่งปันความคิด ออกกำลังกายให้เหงื่อออก และรับแดดอ่อนยามเช้า',
    tomorrowChoiceZh: '明天主動向一位夥伴或長輩打招呼並分享近況，搭配短時間運動曬太陽',
    tomorrowChoiceTh: 'พรุ่งนี้ลองทักทายเพื่อนร่วมงานหรือผู้ใหญ่ก่อน และออกกำลังกายเบาๆ รับแสงแดด',
  },
  土: {
    element: '土',
    natureZh: '信、穩定',
    natureTh: 'สัจจะ ความน่าเชื่อถือ และความมั่นคง (信・穩定)',
    whenLackingZh: '不踏實、說了做不到',
    whenLackingTh: 'รู้สึกไม่มั่นคง วอกแวก หรือทำตามแผนไม่ต่อเนื่อง',
    actionsZh: '守承諾、固定作息、整理收納',
    actionsTh: 'รักษาคำพูด จัดเวลาตื่น-นอนให้สม่ำเสมอ และจัดระเบียบโต๊ะทำงาน/ห้องพัก',
    tomorrowChoiceZh: '明天整理好書桌與待辦清單，確實兌現一件自己答應過的小承諾',
    tomorrowChoiceTh: 'พรุ่งนี้จัดระเบียบโต๊ะทำงานและทำตามสัญญาเล็กๆ ที่ตั้งใจไว้ให้สำเร็จ 1 อย่าง',
  },
  金: {
    element: '金',
    natureZh: '義、決斷',
    natureTh: 'ความยุติธรรม ขอบเขต และการตัดสินใจเด็ดขาด (義・決斷)',
    whenLackingZh: '猶豫、拖延、界線不清',
    whenLackingTh: 'ลังเล ผัดวันประกันพรุ่ง หรือเกรงใจจนวางขอบเขตไม่ชัด',
    actionsZh: '練習說不、斷捨離、訂規則並執行',
    actionsTh: 'ฝึกปฏิเสธอย่างสุภาพ ตัดสิ่งไม่จำเป็นออก ตั้งกติกาชัดเจนและทำตามจริง',
    tomorrowChoiceZh: '明天對一件消耗你精力的事溫和而堅定地說「不」，並清理一項拖延事項',
    tomorrowChoiceTh: 'พรุ่งนี้ลองปฏิเสธเรื่องที่บั่นทอนพลังอย่างสุภาพ 1 เรื่อง และสะสางงานที่ค้างไว้',
  },
  水: {
    element: '水',
    natureZh: '智、流動',
    natureTh: 'ปัญญา ความยืดหยุ่น และการไหลเวียน (智・流動)',
    whenLackingZh: '固執、卡住、不懂變通',
    whenLackingTh: 'ยึดติดทางเดิม คิดวน หรือปรับตัวยากเมื่อสถานการณ์เปลี่ยน',
    actionsZh: '多聽少說、閱讀、旅行、換位思考、順勢而為',
    actionsTh: 'ฟังให้มากกว่าพูด อ่านหนังสือ เปิดมุมมองใหม่ เอาใจเขามาใส่ใจเรา และปรับตัวตามจังหวะ',
    tomorrowChoiceZh: '明天重要對話先聽完對方再回應，並留 20 分鐘閱讀或換位思考',
    tomorrowChoiceTh: 'พรุ่งนี้ในการคุยงานสำคัญ ลองฟังอีกฝ่ายให้จบก่อนตอบ และเผื่อเวลาอ่านหนังสือ 20 นาที',
  },
};

/** 表 7：四庫與六沖開庫對照 */
export const FOUR_TREASURIES: Readonly<
  Record<string, { clashBranch: string; nameZh: string; nameTh: string; hiddenZh: string; bureau: string }>
> = {
  辰: { clashBranch: '戌', nameZh: '辰（水庫）', nameTh: '辰 (คลังน้ำ)', hiddenZh: '戊土、乙木、癸水', bureau: '申子辰水局' },
  戌: { clashBranch: '辰', nameZh: '戌（火庫）', nameTh: '戌 (คลังไฟ)', hiddenZh: '戊土、辛金、丁火', bureau: '寅午戌火局' },
  丑: { clashBranch: '未', nameZh: '丑（金庫）', nameTh: '丑 (คลังทอง)', hiddenZh: '己土、癸水、辛金', bureau: '巳酉丑金局' },
  未: { clashBranch: '丑', nameZh: '未（木庫）', nameTh: '未 (คลังไม้)', hiddenZh: '己土、丁火、乙木', bureau: '亥卯未木局' },
};

export function detectTreasuryClashes(
  natalBranches: string[],
  transitBranches: Array<{ label: string; branch: string }>,
): Array<{
  natalBranch: string;
  transitLabel: string;
  transitBranch: string;
  noteZh: string;
  noteTh: string;
}> {
  const hits: Array<{
    natalBranch: string;
    transitLabel: string;
    transitBranch: string;
    noteZh: string;
    noteTh: string;
  }> = [];

  for (const nb of natalBranches) {
    const info = FOUR_TREASURIES[nb];
    if (!info) continue;
    for (const tb of transitBranches) {
      if (tb.branch === info.clashBranch) {
        hits.push({
          natalBranch: nb,
          transitLabel: tb.label,
          transitBranch: tb.branch,
          noteZh: `${tb.label}【${tb.branch}】沖開本命${info.nameZh}（庫中藏干：${info.hiddenZh}）`,
          noteTh: `${tb.label}【${tb.branch}】เปิดคลัง ${info.nameTh} (ธาตุแฝงในคลัง: ${info.hiddenZh})`,
        });
      }
    }
  }
  return hits;
}

export interface ComputedRemedyAdvice {
  usefulConfirmed: boolean;
  usefulElement: FiveElement | null;
  avoidElement: FiveElement | null;
  weakNoRootUseMother: boolean;
  motherElement: FiveElement | null;
  missingAvoidWarningZh: string | null;
  missingAvoidWarningTh: string | null;
  earth: EarthRemedySpec | null;
  motherEarth: EarthRemedySpec | null;
  human: HumanRemedySpec | null;
  basisTag: string;
}

/**
 * 依《01_核心規則》第七節計算地補與人補（含：喜用極弱無根先補生我者、缺五行但為忌神明確寫不宜補）
 */
export function computeEarthHumanRemedies(params: {
  usefulElement: FiveElement | null;
  avoidElement: FiveElement | null;
  elementCounts: Record<FiveElement, number>;
  hiddenElementCounts: Record<FiveElement, number>;
}): ComputedRemedyAdvice {
  const { usefulElement, avoidElement, elementCounts, hiddenElementCounts } = params;

  if (!usefulElement) {
    return {
      usefulConfirmed: false,
      usefulElement: null,
      avoidElement,
      weakNoRootUseMother: false,
      motherElement: null,
      missingAvoidWarningZh: null,
      missingAvoidWarningTh: null,
      earth: null,
      motherEarth: null,
      human: null,
      basisTag: '〔依據：本命／八字喜用神／需先確認喜用神，暫不指定五行〕',
    };
  }

  const earth = V4_EARTH_REMEDY_TABLE[usefulElement];
  const human = V4_HUMAN_REMEDY_TABLE[usefulElement];
  const usefulVisible = elementCounts[usefulElement] ?? 0;
  const usefulHidden = hiddenElementCounts[usefulElement] ?? 0;
  const weakNoRootUseMother = usefulVisible === 0 && usefulHidden <= 1;
  const motherElement = weakNoRootUseMother ? earth.generatedBy : null;
  const motherEarth = motherElement ? V4_EARTH_REMEDY_TABLE[motherElement] : null;

  let missingAvoidWarningZh: string | null = null;
  let missingAvoidWarningTh: string | null = null;
  if (avoidElement && (elementCounts[avoidElement] ?? 0) === 0) {
    missingAvoidWarningZh = `命盤表面缺「${avoidElement}」，但【${avoidElement}】為忌神 → 明確「不宜補${avoidElement}」，以免助長失衡。`;
    missingAvoidWarningTh = `ผังหลักไม่มีธาตุ「${avoidElement}」แต่ธาตุนี้เป็นธาตุให้โทษ (忌神) → ชัดเจนว่า「ไม่ควรเสริมธาตุ ${avoidElement}」เพื่อไม่ให้เสียสมดุลครับ`;
  }

  return {
    usefulConfirmed: true,
    usefulElement,
    avoidElement,
    weakNoRootUseMother,
    motherElement,
    missingAvoidWarningZh,
    missingAvoidWarningTh,
    earth,
    motherEarth,
    human,
    basisTag: `〔依據：本命／八字喜用神／喜用${usefulElement}${avoidElement ? `・忌${avoidElement}` : ''}${weakNoRootUseMother && motherElement ? `・${usefulElement}弱無根優先補${motherElement}` : ''}〕`,
  };
}

/** 《03_轉譯範例庫》精選摘要（供系統提示詞注入，教會 LLM 三步驟古今轉譯） */
export const V4_TRANSLATION_GUIDE_PROMPT = `## 古今轉譯三步驟與示範原則（對齊《03_轉譯範例庫 v4》）
- 三步驟：① 找能量本質 → ② 找現代出口 → ③ 在此人的命盤與現實條件下判斷是資源還是阻礙（轉譯不是把凶全說成吉，壓力依然是壓力，差別在現代有正當出口可承接；範例庫未收錄之項目套三步驟並標註「轉譯推論」）。
- 示範對照：紫微＝領導自主領域｜女命外放＝業務公關對外連結（旺家）｜桃花＝人脈與客戶緣基本功｜驛馬＝出差外派國際業務遠距｜傷官＝創意設計講師自媒體改革者｜七殺＝開創主管業務衝刺危機處理｜華蓋＝研究藝術專技獨立工作者｜偏印＝非主流領悟力（玄學心理研發）｜比劫＝合夥團隊分潤社群｜擎羊＝銳利執行力（外科精密技術）｜天機＝企劃工程師IT策略顧問｜文昌文曲＝證照寫作教育訓練｜財多身弱＝機會多但需先提升能力與團隊才接得住。
- 納音意象與表 4-3 三層五行對照示範：丙午天河水＝火極生水、盛夏午後雷陣雨；甲子柱（天干甲木／地支子水／納音海中金）柱內三組對照：天干對地支＝生入、納音對天干＝剋入（約束）、納音對地支＝生入（支持）；柱間對照（年對日、流年對本命年日）僅作氣象補充，不推翻正五行結論。
- 天定／地可選／人可為：命好不等於躺著賺（天給條件，行動是因，結果是果又成新因）；地補查表15（顏色、五音、方位、時辰、生我者），人補查表16（行為練習），每次至少一項地補、一項人補、一件明天可主動選擇的事。`;
