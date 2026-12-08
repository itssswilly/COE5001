const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType,
  AlignmentType, HeadingLevel, ShadingType, BorderStyle, LevelFormat, Footer, PageNumber, PageBreak,
} = require("docx");

const IMG = path.join(__dirname, "img");
const OUT = process.argv[2];
const F = { ascii: "Microsoft JhengHei", hAnsi: "Microsoft JhengHei", eastAsia: "Microsoft JhengHei", cs: "Microsoft JhengHei" };
const CONTENT_W = 11906 - 2 * 1247; // A4 width minus margins (DXA)

// "**粗體**" -> bold runs
function runs(text, opts = {}) {
  return text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(s =>
    s.startsWith("**") ? new TextRun({ text: s.slice(2, -2), bold: true, font: F, ...opts })
                       : new TextRun({ text: s, font: F, ...opts }));
}
const P = (t, o = {}) => new Paragraph({ children: runs(t), spacing: { after: 120 }, ...o });
const H1 = t => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t, font: F })] });
const H2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t, font: F })] });
const LI = t => new Paragraph({ numbering: { reference: "bul", level: 0 }, children: runs(t), spacing: { after: 60 } });
const NUM = (t, ref = "num") => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(t), spacing: { after: 60 } });

function pngSize(file) {
  const b = fs.readFileSync(file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
let figNo = 0;
function FIG(file, caption, widthCm = 13.5) {
  const f = path.join(IMG, file);
  const [w, h] = pngSize(f);
  const wpx = widthCm / 2.54 * 96;
  figNo++;
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60 },
      children: [new ImageRun({ type: "png", data: fs.readFileSync(f), transformation: { width: wpx, height: wpx * h / w } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 },
      children: runs(`圖 ${figNo}　${caption}`, { size: 20, color: "555555" }) }),
  ];
}
// shaded call-out box (one bordered paragraph per line, merged visually)
function BOX(lines, fill = "EEF5FF", border = "3B6FD6") {
  const bd = { style: BorderStyle.SINGLE, size: 6, color: border, space: 6 };
  return lines.map((t, i) => new Paragraph({
    children: runs(t),
    shading: { type: ShadingType.CLEAR, fill, color: "auto" },
    border: { left: { ...bd, size: 24 }, right: bd, top: i === 0 ? bd : undefined, bottom: i === lines.length - 1 ? bd : undefined },
    spacing: { after: i === lines.length - 1 ? 200 : 0, before: i === 0 ? 120 : 0 },
    indent: { left: 160, right: 160 },
  }));
}
function TABLE(header, rows, widths) {
  const total = widths.reduce((a, b) => a + b, 0);
  const cell = (t, i, head) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA },
    shading: head ? { type: ShadingType.CLEAR, fill: "DCE6F5", color: "auto" } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ spacing: { after: 0, line: 240 }, children: runs(t, { size: 21, bold: head || undefined }) })],
  });
  return new Table({
    width: { size: total, type: WidthType.DXA }, columnWidths: widths,
    rows: [new TableRow({ tableHeader: true, children: header.map((t, i) => cell(t, i, true)) }),
           ...rows.map(r => new TableRow({ children: r.map((t, i) => cell(t, i, false)) }))],
  });
}
const GAP = () => new Paragraph({ children: [], spacing: { after: 120 } });
const BREAK = () => new Paragraph({ children: [new PageBreak()] });

// ───────────────────────── content ─────────────────────────
const cover = [
  new Paragraph({ spacing: { before: 1000, after: 200 }, alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: "AI 資料中心液冷廢熱驅動", font: F, size: 44, bold: true, color: "1F3A68" }),
               new TextRun({ text: "吸附式冰機之可行性評估", font: F, size: 44, bold: true, color: "1F3A68", break: 1 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 },
    children: [new TextRun({ text: "以臺南 10 MW AI 資料中心之全年逐時模擬為例", font: F, size: 28, color: "444444" })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: runs("115 學年度第 1 學期　期末書面報告", { size: 24 }) }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: runs("組員：＿＿＿＿＿＿＿＿＿＿＿＿", { size: 24 }) }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 }, children: runs("2026 年 11 月", { size: 24 }) }),
  new Paragraph({ children: runs("**摘要**", { size: 26, color: "1F3A68" }), spacing: { after: 100 } }),
  ...BOX([
    "AI 伺服器所消耗的電力幾乎全數轉換為熱。本研究探討以液冷系統排出之溫水驅動吸附式冰機、藉以降低電動冰機負荷之可行性。",
    "本研究以 Python 建立模擬模型，採用臺南全年 8,760 小時之逐時氣象資料，計算 10 MW AI 資料中心於不同操作條件下之耗電量與經濟效益。主要結果如下：",
    "一、在原題目設定之冷水基準（情境 A）下，提高回水溫度所造成之晶片耗電增加量大於冰機節電量，**於所有回水溫度下皆無節能效益**。",
    "二、若資料中心原本即採用 40 °C 溫水冷卻（情境 B），回水溫度 **52–62 °C** 時具節能效益，年平均最大節電量約 **61–100 kW**（約占總耗電 0.5–0.9%），且效益集中於 **10 月至翌年 4 月**。",
    "三、以現行設備價格估算，初期投資約新臺幣 3,300 萬元，**15 年內無法回收**；設備單價須降至現行估計值約八分之一，方能達到損益兩平。",
    "影響結論最顯著之因素為**吸附式冰機設備單價**，以及**晶片耗電對冷卻液溫度之敏感度**。",
  ], "F4F8FF"),
  BREAK(),
];

const s1 = [
  H1("一、研究動機與目的"),
  P("生成式 AI 之運算仰賴大量 GPU（圖形處理器）。一座 IT 負載 10 MW 之 AI 資料中心，年耗電量約 9.6 萬 MWh，約相當於兩萬餘戶家庭之年用電量。依能量守恆定律，上述電力最終**幾乎全數轉換為熱**，須持續排除以維持晶片正常運作。"),
  P("現行 AI 伺服器多採用液冷技術，即以冷卻液流經貼附於晶片之金屬冷板以帶走熱量。冷板出口溫度約 35–45 °C，一般直接送至冷卻塔排放至大氣，其熱能未獲利用。另一方面，資料中心內仍有部分設備以空氣散熱，需由電動冰機產生冰水供空調使用，耗電量可觀。"),
  P("吸附式冰機為一種以熱能驅動之製冷設備，可利用 50 °C 以上之熱水產生冰水。若以液冷廢熱驅動吸附式冰機，理論上可降低電動冰機之耗電，兼具廢熱回收與節能之效果。然而，提高冷卻液溫度亦將增加晶片耗電，其淨效益有待量化評估。本研究之目的在於回答下列三項問題："),
  NUM("液冷回水溫度應提高至何種程度，方能使資料中心總耗電量最低？"),
  NUM("全年之中，此系統於哪些季節具有效益？"),
  NUM("納入設備投資與營運成本後，此系統是否具經濟可行性？影響結果之關鍵因素為何？"),
  GAP(),
  H1("二、相關原理"),
  H2("2.1 液冷與氣冷"),
  P("本研究假設伺服器產生之熱量中，**82% 由液冷系統帶走**，其餘 **18%（約 1.8 MW）由空氣帶走**，主要來自電源供應器、儲存裝置及網路設備。氣冷部分由空調箱提供冷風，空調箱所需之 18 °C 冰水原由**電動冰機**供應。"),
  H2("2.2 冰機與性能係數（COP）"),
  P("冰機之原理與家用冷氣相同，係消耗能量將熱由低溫處移至高溫處。其效率以**性能係數（Coefficient of Performance, COP）**表示："),
  ...BOX(["**COP ＝ 移除之熱量 ÷ 消耗之能量**", "電動冰機之 COP 約為 5–6，即每消耗 1 kWh 電能可移除 5–6 kWh 之熱量。COP 愈高，代表能源效率愈佳。"], "F3FBF5", "2E9E5B"),
  H2("2.3 吸附式冰機之運作原理"),
  P("吸附式冰機以**矽膠**作為吸附劑、水作為冷媒，並於接近真空之密閉容器中運作。其循環包含下列兩個階段，由兩組吸附床交替進行以維持連續製冷："),
  LI("**吸附製冷階段**：矽膠吸附水蒸氣，使蒸發器內之壓力降低，水因而於低溫下蒸發。蒸發過程吸收潛熱，藉此將流經蒸發器之水冷卻為冰水。"),
  LI("**脫附再生階段**：矽膠吸附飽和後，以熱水加熱使水分脫附，恢復其吸附能力。此階段需 **50 °C 以上之熱水**，可由資料中心之液冷廢熱提供。"),
  P("吸附式冰機之熱力 COP 約為 0.5–0.6，即每輸入 1 單位熱量可產生 0.5–0.6 單位冷量。此外，吸附式冰機須以冷卻水排除吸附熱，**冷卻水溫度愈低，其製冷能力愈高**；因此其性能於冬季較佳、夏季明顯下降。"),
  H2("2.4 濕球溫度"),
  P("冷卻塔係藉水之蒸發排熱，其可達到之最低出水溫度取決於**濕球溫度**。濕球溫度為考量空氣濕度後，水分蒸發所能達到之最低溫度；空氣愈乾燥，濕球溫度愈低。臺南夏季高溫潮濕，濕球溫度可達約 28 °C，冬季則約為 10–20 °C。"),
  H2("2.5 晶片溫度與耗電之關係"),
  P("欲以液冷廢熱驅動吸附式冰機，須提高冷卻液溫度，晶片溫度亦隨之上升。半導體元件溫度升高時，**漏電流**增加，致使相同運算量下之耗電量上升。本研究以參數 **k_leak** 描述此效應，其定義為冷卻液溫度每升高 1 °C，液冷部分 IT 耗電量之增加比例。"),
  ...BOX(["本研究採用基準值 **k_leak ＝ 0.15 %/°C**，即液冷 IT 負載 8.2 MW × 0.15% ≈ **冷卻液每升高 1 °C，耗電增加約 12 kW**。", "此參數為本模型中**不確定性最高**者，文獻數值介於 0.05% 至 1% 之間，故本研究另進行敏感度分析。"], "FFF5F5", "D64545"),
];

const s2 = [
  H1("三、研究方法"),
  H2("3.1 系統架構"),
  P("圖 1 左側為**基準系統（Baseline）**：液冷熱量直接由冷卻塔排放，氣冷所需之冷量全數由電動冰機供應。右側為**改善方案（Scenario）**：將液冷回水溫度提高至 52–62 °C，先用以驅動吸附式冰機產生冰水，不足之冷量再由電動冰機補足。"),
  ...FIG("diag_管路.png", "基準系統（左）與改善方案（右）之系統示意圖", 16.6),
  P("改善方案之效益與代價可歸納如下式，本研究即以此式比較兩系統之耗電差異："),
  ...BOX([
    "**淨節電量 ＝ 電動冰機節電量 － 晶片升溫增加之耗電 － 輔助設備增加之耗電**",
    "　效益：吸附式冰機分擔部分冷量，降低電動冰機耗電。",
    "　代價一：回水溫度提高導致晶片溫度上升，漏電流增加。",
    "　代價二：吸附式冰機本體、熱水泵及冷卻塔額外排熱所需之電力。",
  ]),
  H2("3.2 基準情境設定"),
  P("基準系統之液冷供水溫度對分析結果影響甚鉅，故本研究設定兩種基準情境進行比較："),
  TABLE(["情境", "基準液冷供水溫度", "說明"], [
    ["**A 冷水基準**", "隨氣候變化，約 25–34 °C（濕球溫度 + 6 °C）", "原題目設定；欲將回水提高至 52 °C，所需升溫幅度較大"],
    ["**B 溫水基準**", "固定 40 °C", "對應新一代 GPU 常見之溫水冷卻設計；所需升溫幅度較小"],
  ], [1800, 3300, CONTENT_W - 5100]),
  GAP(),
  H2("3.3 模擬流程"),
  P("本研究以 Python 撰寫模擬程式，流程如下："),
  NUM("**氣象資料建立**：以中央氣象署臺南測站 1991–2020 年之月平均氣溫與相對濕度為基礎，疊加日夜變化與隨機擾動，合成全年 8,760 小時之逐時氣象資料，並計算濕球溫度。", "num2"),
  NUM("**逐時耗電計算**：依各小時之濕球溫度，計算電動冰機 COP、吸附式冰機產冷量、晶片增加之耗電，以及泵浦與冷卻塔之耗電。", "num2"),
  NUM("**回水溫度掃描**：液冷回水溫度自 40 °C 至 70 °C，以 0.5 °C 為間隔逐一計算，以求得最佳操作溫度。另評估「逐日選擇最佳回水溫度，無效益之日則停用吸附式冰機」之動態操作策略。", "num2"),
  NUM("**經濟評估**：納入設備費、安裝費、每年節省之電費與水費及維護費用，計算 15 年期之**淨現值（Net Present Value, NPV）**。", "num2"),
  ...BOX([
    "**淨現值（NPV）**：由於資金具時間價值，未來之收益須依折現率換算為現值。NPV 為各年淨收益之現值總和減去初期投資額（本研究折現率取 7%）。**NPV 大於 0 表示投資具經濟效益；小於 0 則表示投資無法回收。**",
  ], "FFFBEF", "E8892B"),
  H2("3.4 主要假設參數"),
  TABLE(["項目", "數值", "來源與說明"], [
    ["IT 負載", "10 MW（液冷 82%、氣冷 18%）", "題目給定"],
    ["場址與氣象", "臺南，年平均濕球溫度 21.4 °C", "中央氣象署 1991–2020 年氣候平均值合成"],
    ["電動冰機 COP", "約 5.3（夏季）至 6.4（年平均）", "依溫度計算，對應題目 COP 5–6"],
    ["吸附式冰機", "COP 0.5–0.6；驅動熱水須達 50 °C 以上", "德國廠商產品規格及相關文獻"],
    ["晶片溫度耗電係數 k_leak", "0.15 %/°C（敏感度範圍 0.05–0.50）", "依實測文獻估計，不確定性最高"],
    ["電價／水價", "4.3 元/kWh；12.075 元/m³", "2025 年產業平均電價；台水第 4 段水價"],
    ["設備單價", "16,000 元/kW（冷量），安裝係數 1.6", "文獻範圍 €220–1,018/kW 之中間值"],
    ["電力排碳係數", "0.466 kg CO₂e/kWh", "經濟部能源署 2025 年度公告"],
    ["分析年限／折現率", "15 年／7%", "考量 AI 設備世代更替週期"],
  ], [2400, 3300, CONTENT_W - 5700]),
  GAP(),
];

const s3 = [
  H1("四、研究結果與討論"),
  H2("4.1 最佳回水溫度"),
  P("圖 2 為兩情境於不同回水溫度下之年平均淨節電量（吸附式冰機容量為氣冷負載之 1.5 倍）。數值大於 0 表示具節能效益，小於 0 則表示耗電量反較基準系統增加。"),
  ...FIG("c1_net_saving.png", "液冷回水溫度與年平均淨節電量之關係"),
  LI("**情境 A 於所有回水溫度下之淨節電量皆為負值**。由於基準供水溫度僅約 25–34 °C，欲使回水達 52 °C 以上，供水溫度須提高約 8–17 °C，其造成之晶片耗電增加量大於冰機節電量，**故不存在具效益之回水溫度**。"),
  LI("**情境 B 於回水溫度 52–62 °C 間具節能效益**。最佳點位於 **52 °C**，年平均淨節電量約 **61 kW**，約占資料中心總耗電（約 11,020 kW）之 0.55%。"),
  LI("曲線於 51–52 °C 間之不連續變化，係因吸附式冰機須以 50 °C 以上熱水驅動（回水 52 °C 經熱交換後約為 50 °C），屬模型設定之結果，並非計算誤差。"),
  P("為說明最佳溫度並非愈高愈佳之原因，圖 3 將情境 B 之淨節電量分解為效益與代價兩部分："),
  ...FIG("c2_breakdown.png", "情境 B 淨節電量之組成分析"),
  P("電動冰機節電量（綠線）於吸附式冰機啟動後迅速趨近飽和，其上限受氣冷負載（1.8 MW）限制，約為 260 kW；晶片增加之耗電（紅線）則隨回水溫度上升而持續增加。因此，最佳操作點位於**可驅動吸附式冰機之最低回水溫度**，進一步提高溫度僅會增加晶片耗電。"),
  H2("4.2 季節性分析"),
  P("本研究採用逐日動態操作策略，由模型逐日判斷是否啟用吸附式冰機。圖 4 為情境 B 各月份之吸附式冰機啟用天數比例與月平均濕球溫度。"),
  ...FIG("c3_monthly.png", "情境 B 各月份吸附式冰機啟用比例與月平均濕球溫度"),
  P("吸附式冰機主要於 **10 月至翌年 4 月**運轉，全年啟用約 238 天。5 至 9 月濕球溫度達 25 °C 以上，冷卻水溫度偏高，吸附式冰機之產冷量降至額定值之一成左右，啟用反而增加耗電，故幾乎停用。值得注意的是，**夏季為冷房需求最高之季節，吸附式冰機之貢獻卻最為有限**。"),
  H2("4.3 經濟可行性分析"),
  P("綜合比較各種容量與回水溫度組合後，經濟效益最佳之方案為：情境 B、吸附式冰機額定容量 900 kW、採逐日動態操作策略。其評估結果如表所示："),
  TABLE(["項目", "數值"], [
    ["初期投資（設備、安裝及系統整合）", "約 3,304 萬元"],
    ["年節電量／節水量／減碳量", "200 MWh／813 m³／93 公噸 CO₂e"],
    ["年淨收益（電費＋水費－維護費）", "約 51–68 萬元"],
    ["15 年淨現值（NPV）", "**－2,780 萬元**"],
    ["折現回收年限", "超過 15 年"],
  ], [5200, CONTENT_W - 5200]),
  GAP(),
  ...FIG("c4_money.png", "(a) 情境 B 最佳方案之累積現金流量；(b) 現行估計單價與損益兩平單價之比較", 15.5),
  P("由圖 5(a) 可知，該方案每年淨收益僅約 50–68 萬元，相較於 3,300 萬元之初期投資明顯偏低，至第 15 年累積現金流量（未折現）仍約為 －2,420 萬元。若擴大吸附式冰機容量，節電量雖隨之增加（1.5 倍容量時約 77 kW），惟設備費用等比例上升，且增加之容量僅於非夏季期間發揮作用，故容量愈大，淨現值愈低。圖 5(b) 顯示，**安裝後單價須由約 25,600 元/kW 降至約 3,300 元/kW**（約為現值之八分之一），方能達到損益兩平。"),
  H2("4.4 敏感度分析"),
  P("由於部分參數具相當程度之不確定性，本研究採單一參數變動法檢驗結論之穩健性。首先針對不確定性最高之 k_leak 進行分析："),
  ...FIG("c5_kleak.png", "不同 k_leak 值下兩情境之最大淨節電量"),
  P("k_leak 愈大，晶片升溫之代價愈高，淨節電量愈低。情境 A 僅於 k_leak 低至 0.05 %/°C 時具節能效益；情境 B 則於 k_leak 達 0.50 %/°C 時已無節能效益。由此可知，**晶片耗電對溫度之敏感度為本系統能否節能之決定性因素**。"),
  P("各參數對淨現值之影響以龍捲風圖呈現（圖 7），長條愈長表示該參數之影響愈大："),
  ...FIG("c6_tornado.png", "各參數對 15 年淨現值之影響（情境 B 最佳方案，基準值 －2,780 萬元）"),
  P("影響程度最高之三項參數依序為**設備單價、k_leak 及吸附式冰機最低驅動溫度**；電價、折現率與碳價之影響則相對有限。此外，**即使個別參數取最樂觀值，淨現值仍未達損益兩平**，顯示須多項有利條件同時成立，本系統方具經濟可行性。"),
  H2("4.5 延伸分析"),
  P("本研究另進行初步延伸分析，以探討可能改變結論之條件："),
  LI("**改用吸收式冰機**（以溴化鋰水溶液吸收水蒸氣，原理相近）：熱力 COP 較高（約 0.72–0.76），惟若驅動熱水須達 55 °C 以上，晶片升溫代價隨之增加，於原設定之資料中心中淨現值反而較低。"),
  LI("**提高氣冷負載比例**（氣冷 3.5 MW、液冷 6.5 MW）：冷量需求增加，吸附式冰機可發揮之空間擴大，淨現值之虧損幅度縮小。"),
  ...FIG("c7_extension.png", "不同冰機型式與資料中心條件下之 15 年淨現值（情境 B）"),
  P("僅於「氣冷負載較高、採用吸收式冰機，**且設備單價降至約 1 萬元/kW**」三項條件同時成立時，淨現值方轉為正值（約 ＋2,530 萬元，內部報酬率約 12%），再次顯示**設備單價為經濟可行性之關鍵**。惟此部分屬初步試算，相關參數尚待進一步查證。"),
];

const s4 = [
  H1("五、結論"),
  NUM("**以廢熱驅動製冷未必能夠節能。**提高冷卻液溫度將使晶片耗電增加；於原題目之冷水基準下，其增加量大於冰機節電量，於任何回水溫度下皆無節能效益。", "num3"),
  NUM("**本系統適用於原本即採溫水冷卻之資料中心。**若基準供水溫度為 40 °C，回水溫度 52–62 °C 時具節能效益，最佳操作溫度為可驅動吸附式冰機之最低回水溫度 52 °C，年平均淨節電量約 61 kW（擴大容量時最高約 100 kW）。", "num3"),
  NUM("**節能效益具明顯季節性。**吸附式冰機主要於 10 月至翌年 4 月運轉，夏季因冷卻水溫度偏高而幾乎無法發揮作用。", "num3"),
  NUM("**現階段不具經濟可行性。**初期投資約 3,300 萬元，15 年淨現值約 －2,780 萬元；設備單價須降至現行估計值約八分之一，或多項條件同時改善，方能回收投資。", "num3"),
  P("綜上所述，評估本系統之可行性時，應優先確認**晶片之 k_leak 實測值**及**吸附式冰機之實際報價**，此二者為決定本系統是否值得導入之關鍵參數。"),
  H1("六、研究限制與未來展望"),
  LI("**氣象資料為合成資料**：本研究以月平均值疊加隨機擾動產生逐時氣象資料，未來可改採中央氣象署 CODiS 之實測逐時資料。"),
  LI("**k_leak 不確定性高**：目前尚未取得新一代 GPU（如 GB200／GB300）功率與溫度關係之一手數據，若能取得廠商資料，將可提升結論之可信度。"),
  LI("**價格參數為估計值**：設備單價與安裝係數係依文獻推估，宜向設備廠商詢價後更新。"),
  LI("**模型經簡化**：吸附式冰機性能以簡化特性方程式計算，未考慮啟停過程、備援設備配置及時間電價。"),
  LI("**廢熱之其他用途**：液冷廢熱亦可應用於熱水供應、溫室或區域供暖，未來可比較不同用途之效益。"),
  GAP(),
  H1("名詞解釋"),
  TABLE(["名詞", "說明"], [
    ["MW／kW／MWh", "MW（百萬瓦）、kW（千瓦）為功率單位，表示單位時間之耗電量；MWh 為能量單位，1 MWh ＝ 1,000 kWh（度）"],
    ["液冷／氣冷", "分別以液體或空氣作為介質，帶走伺服器所產生之熱量"],
    ["CDU", "冷卻液分配單元（Coolant Distribution Unit），負責分配冷卻液至各機櫃並進行熱交換"],
    ["回水／供水", "回水為自晶片流回之較高溫冷卻液；供水為送往晶片之冷卻液（本研究設定供水 ＝ 回水 － 10 °C）"],
    ["冷卻塔", "藉水之蒸發將熱量排放至大氣之設備，運轉時會消耗水"],
    ["COP", "性能係數，即移除之熱量與消耗能量之比值，數值愈高效率愈佳"],
    ["濕球溫度", "考量空氣濕度後，水分蒸發所能達到之最低溫度"],
    ["k_leak", "冷卻液溫度每升高 1 °C，液冷 IT 耗電量之增加比例"],
    ["PUE", "電力使用效率（Power Usage Effectiveness）＝ 資料中心總耗電 ÷ IT 耗電，愈接近 1 表示能源效率愈佳"],
    ["NPV", "淨現值，即各年淨收益折現後之總和減去初期投資；大於 0 表示具經濟效益"],
  ], [2200, CONTENT_W - 2200]),
  GAP(),
  H1("參考文獻"),
  ...[
    "中央氣象署。臺南測站 1991–2020 年氣候平均值（經 Wikipedia “Tainan” 氣候表轉載）。",
    "經濟部能源署（2026）。114 年度電力排碳係數公告（經科技新報、聯合報轉載）。",
    "Fahrenheit GmbH. Silica gel–water adsorption chiller product information. https://fahrenheit.cool",
    "Bry-Air (2025). Adsorption chiller technical specifications.",
    "ASHRAE TC 9.9. Liquid cooling guidelines for datacom equipment (W45 class).",
    "Electronics Cooling (2019). The impact of hybrid cooling on the power and computational efficiency of cloud computing racks.",
    "The cost of manufacturing adsorption chillers (2023). ScienceDirect／ResearchGate.",
    "台灣自來水公司。水價表；聯合報（2025）。產業平均電價相關報導。",
  ].map(t => NUM(t, "ref")),
];

const numCfg = ref => ({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: ref === "ref" ? "[%1]" : "%1.", alignment: AlignmentType.LEFT,
  style: { paragraph: { indent: { left: 480, hanging: 360 } } } }] });

const doc = new Document({
  creator: "", title: "AI 資料中心液冷廢熱驅動吸附式冰機之可行性評估",
  styles: {
    default: { document: { run: { font: F, size: 24 }, paragraph: { spacing: { line: 264 } } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: F, size: 32, bold: true, color: "1F3A68" }, paragraph: { spacing: { before: 360, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: F, size: 27, bold: true, color: "2C5AA0" }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [
    { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 480, hanging: 300 } } } }] },
    numCfg("num"), numCfg("num2"), numCfg("num3"), numCfg("ref"),
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1247, bottom: 1247, left: 1247, right: 1247 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], font: F, size: 20, color: "777777" })] })] }) },
    children: [...cover, ...s1, ...s2, ...s3, ...s4],
  }],
});

Packer.toBuffer(doc).then(b => { fs.writeFileSync(OUT, b); console.log("wrote", OUT); });
