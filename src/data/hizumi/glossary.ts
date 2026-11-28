// Glossary for the Hizumi reader. Like the character cards, an entry opens once the reader has
// finished its firstChapter: the first chapter in which the term (or, for FR, the word it stands
// for) appears in src/plan/hizumi/work/drafts/. Definitions say only what is true and shown by
// then; AETHEL Core is described as the company presents it.

export interface HizumiTerm { id: string; term: string; reading?: string; firstChapter: number; definition: string }

/**
 * Ordered by firstChapter, then by first appearance. `term` is the form the text prints;
 * `reading` is the original spelling (Latin or kanji) for a Thai rendering, or the Thai
 * pronunciation for a Latin acronym.
 */
export const HIZUMI_GLOSSARY: readonly HizumiTerm[] = [
  {
    id: "coast-guard-region-3",
    term: "หน่วยยามฝั่งเขตที่ 3",
    reading: "第三管区海上保安本部 · Japan Coast Guard",
    firstChapter: 0,
    definition:
      "หน่วยยามฝั่งญี่ปุ่นเป็นหน่วยงานของรัฐที่ดูแลความปลอดภัย การค้นหา และการกู้ภัยในทะเล ไม่ใช่กองทัพเรือ ในบทนำ ศูนย์ปฏิบัติการเขตสามสั่งเรือตรวจการณ์ซางามิ-3 ซึ่งประจำท่าเรือเล็กบนเกาะหนึ่งในหมู่เกาะอิซุ ให้ออกค้นหาเรือโดยสารที่ขาดการติดต่อ",
  },
  {
    id: "ais",
    term: "AIS",
    firstChapter: 0,
    definition:
      "ระบบระบุตัวตนเรืออัตโนมัติ (Automatic Identification System) ที่ส่งชื่อเรือ ตำแหน่ง และความเร็วออกอากาศเป็นระยะ ให้เรือลำอื่นและสถานีชายฝั่งติดตามได้",
  },
  {
    id: "epirb",
    term: "EPIRB",
    reading: "อีเพิร์บ",
    firstChapter: 0,
    definition:
      "ทุ่นวิทยุบอกตำแหน่งฉุกเฉิน (Emergency Position-Indicating Radio Beacon) เมื่อเปิดใช้จะส่งสัญญาณขอความช่วยเหลือพร้อมพิกัดผ่านดาวเทียม และลงทะเบียนไว้กับเรือของมัน แบบพกพาไม่ได้ลอยออกจากเรือเอง ต้องมีคนถอดจากที่ยึดบนสะพานเดินเรือแล้วเปิดสวิตช์",
  },
  // The prologue blacks out the ship's name, so the entry opens with chapter 1.
  {
    id: "mv-shinonome",
    term: "เรือสำราญชิโนโนเมะ",
    reading: "M.V. Shinonome · 東雲",
    firstChapter: 1,
    definition:
      "เรือสำราญสีขาวหลายชั้นที่ออกจากท่าเรือโดยสารฮารุมิ กรุงโตเกียว ในเดือนกุมภาพันธ์ 2020 เพื่อทริปเปิดตัวเทคโนโลยีของเครือเซย์รัน M.V. ย่อมาจาก Motor Vessel แปลว่าเรือยนต์",
  },
  {
    id: "seiran-holdings",
    term: "เซย์รัน โฮลดิ้งส์",
    reading: "Seiran Holdings · 青嵐ホールディングス",
    firstChapter: 1,
    definition:
      "เครือบริษัทใหญ่ผู้จัดทริปเปิดตัวบนเรือชิโนโนเมะ และเป็นผู้สนับสนุนโครงการ AETHEL Core มีบริษัทและฝ่ายในเครือหลายแห่ง เช่น Seiran Wellness Division ที่ตั้งบูธใหญ่กลางงาน",
  },
  {
    id: "aethel-core",
    term: "AETHEL Core",
    reading: "เอเธล คอร์",
    firstChapter: 1,
    definition:
      "เครื่องที่เครือเซย์รันเปิดตัวในงานเลี้ยงคืนแรก บริษัทนำเสนอว่าเป็นเทคโนโลยีปรับสมดุลสิ่งแวดล้อมที่ช่วยลดอาการเมาคลื่น คลายความเครียด และทำให้หลับลึกอย่างเป็นธรรมชาติ ผู้บริหารบอกว่าเครื่องจริงทำงานอยู่บนเรือในโหมดพาณิชย์ที่ผ่านการปรับเทียบแล้ว",
  },
  {
    id: "grand-atrium",
    term: "โถงกลางแกรนด์เอเทรียม",
    reading: "Grand Atrium",
    firstChapter: 1,
    definition:
      "โถงกลางลำเรือที่เปิดโล่งสูงสี่ชั้น ตั้งแต่ชั้น 4 ถึงชั้น 7 พื้นชั้น 4 ปูหินอ่อนและมีระเบียงล้อมทุกชั้น เป็นที่ตั้งเวที บูธนิทรรศการ และงานเลี้ยงเปิดตัว",
  },
  {
    id: "deck-2-aft-service-corridor",
    term: "โถงทางเดินซ่อมบำรุงท้ายเรือ ชั้น 2",
    reading: "Deck 2 Aft Service Corridor",
    firstChapter: 1,
    definition:
      "ทางเดินของช่างในเขตห้ามผู้โดยสารเข้า อยู่ชั้น 2 ด้านท้ายเรือ ลงไปได้จากประตูเหล็กป้าย DECK 2 AFT – SERVICE ที่สุดทางเดินลูกเรือชั้น 3 ซึ่งต้องแตะบัตรพนักงาน ทางซ้ายของทางเดินมีช่องตู้เบรกเกอร์ที่ช่างไฟเข้ากะ",
  },
  // The drafts print "แผนกสืบสวนที่ 2"; the romanized name never appears in the text.
  {
    id: "sosa-nika",
    term: "แผนกสืบสวนที่ 2",
    reading: "捜査二課 · Sōsa Nika",
    firstChapter: 2,
    definition:
      "แผนกของกองบังคับการตำรวจนครบาลโตเกียวที่ทำคดีอาชญากรรมทางเศรษฐกิจ เช่น ฉ้อโกง ฮั้วประมูล และเลี่ยงภาษี งานส่วนใหญ่คือไล่อ่านบัญชีและเอกสาร ส่วนคดีฆาตกรรมเป็นงานของแผนกสืบสวนที่ 1",
  },
  {
    id: "tokiwa-medical-logistics",
    term: "โทคิวะ เมดิคอล โลจิสติกส์",
    reading: "Tokiwa Medical Logistics · 常盤メディカル物流",
    firstChapter: 2,
    definition:
      "บริษัทกระจายอุปกรณ์การแพทย์ เวชภัณฑ์ และตู้แช่ยาให้โรงพยาบาลและคลินิกในเขตคันโต สำนักงานใหญ่อยู่ชินางาวะ โกดังอยู่ชินคิบะ เป็นบริษัทลูกที่เซย์รัน โฮลดิ้งส์ถือหุ้นทั้งหมด",
  },
  {
    id: "first-officer",
    term: "ต้นเรือ",
    reading: "First Officer",
    firstChapter: 3,
    definition:
      "นายเรือตำแหน่งรองจากกัปตัน ดูแลงานเดินเรือและเวรในห้องบังคับการเรือ บนเรือลำนี้ต้นเรือติดอินทรธนูสามแถบ ส่วนกัปตันติดสี่แถบ",
  },
  // "SMR" is printed on crate labels in chapter 2 without explanation; chapter 4 spells it out.
  {
    id: "smr",
    term: "SMR",
    reading: "Seiran Marine Research",
    firstChapter: 4,
    definition: "ชื่อย่อของเซย์รัน มารีน รีเสิร์ช บริษัทในเครือเซย์รันที่เป็นผู้ดำเนินการเรือชิโนโนเมะ",
  },
  // Chapter 8 prints "FRAMES" on a drawing; the walls marked "FR 40", "FR 38" come in chapter 10.
  // Chapter 10 shows the numbers falling as the corridor runs aft, hence "counted from the stern".
  {
    id: "frame-number",
    term: "FR",
    reading: "frame",
    firstChapter: 8,
    definition:
      "เลขกงเรือ (frame) กงคือโครงเหล็กที่เรียงเป็นช่วงตามความยาวลำเรือ แบบแปลนและช่างใช้เลขนี้บอกตำแหน่งหน้า-หลังบนเรือ บนแบบแปลนเขียนเต็มว่า FRAMES บนเรือลำนี้เลขนับจากท้ายเรือ ยิ่งเลขน้อยยิ่งใกล้ท้ายเรือ",
  },
];
