// Character cards for the Hizumi characters page. Only the protagonist is open at first; every
// other card opens once the reader has finished its firstChapter. Facts are plain and true as of
// that chapter: no fates, betrayals or later revelations.
//
// firstChapter is the first chapter (0-12) in which the reader meets the person on the page and
// can tell who they are, taken from src/plan/hizumi/work/drafts/. An unnamed glimpse that only
// later proves to be the same person does not count, and neither does an alias until the text
// ties it to the real name. People who appear on the page only in the extras are not listed:
// the extras unlock separately, after chapter 12.
//
// Names, kanji and ages follow src/plan/hizumi/kb/vocab.md and kb/characters/cast_biography.md;
// Thai spellings match the drafts. Where the drafts print the surname alone, the given name comes
// from vocab.md. Everyone working aboard wears a staff pass, so ship crew, Seiran staff and the
// event agency's staff carry a badge; guests get a manifest line. Badge codes are invented for
// the page (fictional): no source sets them.

export type HizumiSide = "ship" | "mainland";

export interface HizumiCharacterFact { label: string; value: string }

export interface HizumiCharacter {
  /** Kebab-case romaji, e.g. "shiraishi-reika". */
  id: string;
  /** As the drafts write it. */
  nameTh: string;
  /** Kanji, when canon gives it. */
  nameJa?: string;
  /** Family name first, as canon writes it. */
  romaji: string;
  side: HizumiSide;
  /** Short plain Thai role. */
  role: string;
  /** 0-12: first chapter where the person appears on the page (see the note at the top). */
  firstChapter: number;
  /** 2-4 plain facts true as of firstChapter, in Thai. */
  facts: HizumiCharacterFact[];
  /** Staff aboard and police: an ID label. Codes are fictional. */
  badge?: { department: string; code: string };
  /** Passengers: their line on the passenger manifest. */
  manifest?: { category: string };
}

/** Protagonist first, then by firstChapter; within a chapter, in order of appearance. */
export const HIZUMI_CHARACTERS: readonly HizumiCharacter[] = [
  // First on the page in chapter 1; the page opens this card from the start through
  // HIZUMI_PROTAGONIST_ID, not through firstChapter.
  {
    id: "shiraishi-reika",
    nameTh: "ชิราอิชิ เรย์กะ",
    nameJa: "白石 麗華",
    romaji: "Shiraishi Reika",
    side: "ship",
    role: "นักศึกษามหาวิทยาลัยปี 4",
    firstChapter: 1,
    facts: [
      { label: "อายุ", value: "23 ปี" },
      { label: "การศึกษา", value: "ปี 4 คณะสื่อสารระหว่างประเทศและสื่อศึกษา" },
      { label: "งาน", value: "กำลังหางาน ก่อนเรียนจบเดือนมีนาคม" },
      { label: "ขึ้นเรือ", value: "ตามคำชวนของพ่อ ซึ่งทำงานเป็นช่างไฟบนเรือ" },
    ],
    manifest: { category: "ครอบครัวพนักงาน" },
  },
  {
    id: "shiraishi-shinji",
    nameTh: "ชิราอิชิ ชินจิ",
    nameJa: "白石 慎二",
    romaji: "Shiraishi Shinji",
    side: "ship",
    role: "ช่างไฟฟ้าและระบบระบายอากาศประจำเรือ",
    firstChapter: 1,
    facts: [
      { label: "อายุ", value: "51 ปี" },
      { label: "งาน", value: "ดูแลระบบไฟฟ้าและระบบระบายอากาศ ทำงานชั้นล่างของเรือ" },
      { label: "ครอบครัว", value: "พ่อของเรย์กะ ชวนลูกสาวขึ้นเรือในฐานะครอบครัวพนักงาน" },
    ],
    badge: { department: "ฝ่ายช่าง · ระบบไฟฟ้าและระบายอากาศ", code: "SHN-EL-017" },
  },
  {
    id: "takahashi-hina",
    nameTh: "ทาคาฮาชิ ฮินะ",
    nameJa: "高橋 陽菜",
    romaji: "Takahashi Hina",
    side: "ship",
    role: "นักศึกษาฝึกงานเอเจนซี่อีเวนต์ และพิธีกรงานเปิดตัว",
    firstChapter: 1,
    facts: [
      { label: "อายุ", value: "23 ปี" },
      { label: "การศึกษา", value: "ปี 4 คณะเดียวกับเรย์กะ" },
      { label: "งานบนเรือ", value: "ฝึกงานกับเอเจนซี่อีเวนต์ ประจำบูธ Seiran Wellness" },
      { label: "หน้าที่ในงาน", value: "พิธีกรงานเลี้ยงเปิดตัวคืนแรก" },
    ],
    badge: { department: "เอเจนซี่อีเวนต์ · ทีมบูธ Seiran Wellness", code: "EVT-IN-03" },
  },
  {
    id: "saeki-koharu",
    nameTh: "ซาเอกิ โคฮารุ",
    nameJa: "佐伯 小春",
    romaji: "Saeki Koharu",
    side: "ship",
    role: "นักศึกษาฝึกงานเอเจนซี่อีเวนต์",
    firstChapter: 1,
    facts: [
      { label: "อายุ", value: "23 ปี" },
      { label: "การศึกษา", value: "ปี 4 คณะเดียวกับเรย์กะและฮินะ" },
      { label: "งานบนเรือ", value: "ฝึกงานที่บูธเดียวกับฮินะ" },
      { label: "หลังเรียนจบ", value: "ได้งานที่ธนาคารชินคินในไซตามะแล้ว" },
    ],
    badge: { department: "เอเจนซี่อีเวนต์ · ทีมบูธ Seiran Wellness", code: "EVT-IN-04" },
  },
  // The drafts print only the surname; the given name is from vocab.md.
  {
    id: "yamasaki-ryota",
    nameTh: "ยามาซากิ เรียวตะ",
    nameJa: "山崎 亮太",
    romaji: "Yamasaki Ryota",
    side: "ship",
    role: "ผู้ควบคุมงานภาคสนามของเอเจนซี่อีเวนต์",
    firstChapter: 1,
    facts: [
      { label: "อายุ", value: "27 ปี" },
      { label: "ตำแหน่ง", value: "ผู้ควบคุมงานภาคสนาม ตามป้ายชื่อ" },
      { label: "หน้าที่", value: "ดูแลบูธ Seiran Wellness และนักศึกษาฝึกงานของทีม" },
    ],
    badge: { department: "เอเจนซี่อีเวนต์ · ทีมบูธ Seiran Wellness", code: "EVT-SV-01" },
  },
  {
    id: "ota-yuichi",
    nameTh: "โอตะ ยูอิจิ",
    nameJa: "太田 雄一",
    romaji: "Ota Yuichi",
    side: "ship",
    role: "ช่างเทคนิคเครื่อง AETHEL Core ของเซย์รัน",
    firstChapter: 1,
    facts: [
      { label: "อายุ", value: "28 ปี" },
      { label: "สังกัด", value: "ทีมช่างเทคนิค AETHEL Core ของเครือเซย์รัน" },
      { label: "ในงานเปิดตัว", value: "ประจำบูธ Seiran Wellness ตอบคำถามแขกเรื่องเครื่อง" },
    ],
    badge: { department: "เซย์รัน · ทีมเทคนิค AETHEL Core", code: "SRN-AC-08" },
  },
  // Kanji: vocab.md gives 新井 諒也; cast_biography.md lists "新井 良太 / 諒也". 良太 reads Ryota,
  // so 諒也 is used. Role: vocab.md labels him "สารวัตรสืบสวน", but the drafts keep สารวัตร for
  // Saruwatari, and in chapter 6 Saruwatari calls him "เจ้าหน้าที่สืบสวน".
  {
    id: "arai-ryoya",
    nameTh: "อาราอิ เรียวยะ",
    nameJa: "新井 諒也",
    romaji: "Arai Ryoya",
    side: "mainland",
    role: "เจ้าหน้าที่สืบสวน แผนกสืบสวนที่ 2",
    firstChapter: 2,
    facts: [
      { label: "อายุ", value: "28 ปี" },
      { label: "สังกัด", value: "ทีมสาม แผนกสืบสวนที่ 2 กองบังคับการตำรวจนครบาลโตเกียว" },
      { label: "ประวัติงาน", value: "อยู่แผนกนี้มาปีครึ่ง ก่อนหน้านั้นอยู่สถานีตำรวจประจำเขตสี่ปี" },
    ],
    badge: { department: "แผนกสืบสวนที่ 2 · ทีมสาม", code: "MPD-2K3-04" },
  },
  {
    id: "kawazura-eri",
    nameTh: "คาวาซุระ เอริ",
    nameJa: "川面 恵理",
    romaji: "Kawazura Eri",
    side: "mainland",
    role: "เจ้าหน้าที่สืบสวนรุ่นน้อง แผนกสืบสวนที่ 2",
    firstChapter: 2,
    facts: [
      { label: "อายุ", value: "28 ปี" },
      { label: "สังกัด", value: "ทีมสาม แผนกสืบสวนที่ 2" },
      { label: "ประวัติงาน", value: "ย้ายมาจากโต๊ะคดีฉ้อโกงของสถานีย่านอิเคะบุคุโระเมื่อหกเดือนก่อน" },
    ],
    badge: { department: "แผนกสืบสวนที่ 2 · ทีมสาม", code: "MPD-2K3-05" },
  },
  {
    id: "takeda-masayoshi",
    nameTh: "ทาเคดะ มาซาโยชิ",
    nameJa: "武田 正義",
    romaji: "Takeda Masayoshi",
    side: "mainland",
    role: "สายสืบอาวุโส แผนกสืบสวนที่ 2",
    firstChapter: 2,
    facts: [
      { label: "อายุ", value: "46 ปี" },
      { label: "สังกัด", value: "ทีมสาม แผนกสืบสวนที่ 2" },
      { label: "ประวัติงาน", value: "อยู่แผนกนี้มาสิบสองปี เข้าโรงเรียนตำรวจรุ่นเดียวกับสารวัตรซารุวาตาริ" },
    ],
    badge: { department: "แผนกสืบสวนที่ 2 · ทีมสาม", code: "MPD-2K3-02" },
  },
  {
    id: "matsuoka-kengo",
    nameTh: "มัตสึโอกะ เคนโกะ",
    nameJa: "松岡 健吾",
    romaji: "Matsuoka Kengo",
    side: "mainland",
    role: "เจ้าหน้าที่สืบสวนรุ่นพี่ แผนกสืบสวนที่ 2",
    firstChapter: 2,
    facts: [
      { label: "อายุ", value: "31 ปี" },
      { label: "สังกัด", value: "ทีมสาม แผนกสืบสวนที่ 2" },
      { label: "งานถนัด", value: "สอบปากคำ" },
    ],
    badge: { department: "แผนกสืบสวนที่ 2 · ทีมสาม", code: "MPD-2K3-03" },
  },
  // Age: the draft says "ราวห้าสิบ"; cast_biography.md gives about 48-50.
  {
    id: "saruwatari-yasuhiro",
    nameTh: "ซารุวาตาริ ยาสุฮิโระ",
    nameJa: "猿渡 泰宏",
    romaji: "Saruwatari Yasuhiro",
    side: "mainland",
    role: "สารวัตร หัวหน้าทีมสาม แผนกสืบสวนที่ 2",
    firstChapter: 2,
    facts: [
      { label: "อายุ", value: "ราว 50 ปี" },
      { label: "ยศ", value: "สารวัตร" },
      { label: "หน้าที่", value: "สั่งการทีมสามในคดีบัญชีของโทคิวะ เมดิคอล โลจิสติกส์" },
    ],
    badge: { department: "แผนกสืบสวนที่ 2 · ทีมสาม", code: "MPD-2K3-01" },
  },
  // On the page in chapter 1 as the guest "Minase" (มินาเสะ). Chapter 2 names him and replays the
  // same deck call from Ryoya's side, which ties the alias to him, so the card opens after
  // chapter 2: opening it after chapter 1 would unmask the alias a chapter early.
  {
    id: "amamiya-nao",
    nameTh: "อามามิยะ นาโอะ",
    nameJa: "天宮 直",
    romaji: "Amamiya Nao",
    side: "ship",
    role: "นักข่าวอิสระ",
    firstChapter: 2,
    facts: [
      { label: "อายุ", value: "28 ปี" },
      { label: "ขึ้นเรือ", value: "ด้วยบัตรแขกของบริษัทลงทุนที่สนับสนุนงาน ใช้ชื่อว่ามินาเสะ" },
      { label: "เหตุที่ขึ้นเรือ", value: "ตามเรื่องของเซย์รันที่ยังไม่มีใครเขียน" },
      { label: "คนรู้จัก", value: "เพื่อนสมัยมหาวิทยาลัยของอาราอิ เรียวยะ" },
    ],
    manifest: { category: "แขกผู้สนับสนุน (Partner Guest) ในชื่อ มินาเสะ" },
  },
  // The drafts print only the surname; the given name is from vocab.md.
  {
    id: "hayasaka-kenji",
    nameTh: "ฮายาซากะ เคนจิ",
    nameJa: "早坂 健二",
    romaji: "Hayasaka Kenji",
    side: "ship",
    role: "กัปตันเรือชิโนโนเมะ",
    firstChapter: 3,
    facts: [
      { label: "อายุ", value: "56 ปี" },
      { label: "ตำแหน่ง", value: "กัปตัน ผู้บังคับบัญชาสูงสุดบนเรือ" },
      { label: "ประจำ", value: "ห้องบังคับการเรือ" },
    ],
    badge: { department: "ฝ่ายเดินเรือ · ห้องบังคับการ", code: "SHN-DK-001" },
  },
  {
    id: "nakamura-sosuke",
    nameTh: "นากามูระ โซสุเกะ",
    nameJa: "中村 宗介",
    romaji: "Nakamura Sosuke",
    side: "ship",
    role: "ต้นเรือ",
    firstChapter: 3,
    facts: [
      { label: "อายุ", value: "36 ปี" },
      { label: "ตำแหน่ง", value: "ต้นเรือ รองจากกัปตัน" },
      { label: "ประจำ", value: "ห้องบังคับการเรือ" },
    ],
    badge: { department: "ฝ่ายเดินเรือ · ห้องบังคับการ", code: "SHN-DK-002" },
  },
  // The drafts print only the surname; the given name is from vocab.md.
  {
    id: "murakami-hiroshi",
    nameTh: "มุราคามิ ฮิโรชิ",
    nameJa: "村上 博",
    romaji: "Murakami Hiroshi",
    side: "ship",
    role: "แพทย์ประจำเรือ",
    firstChapter: 3,
    facts: [
      { label: "อายุ", value: "48 ปี" },
      { label: "ตำแหน่ง", value: "แพทย์อาวุโสประจำเรือ" },
      { label: "ประจำ", value: "ห้องพยาบาล ชั้น 3 เปิดตลอด 24 ชั่วโมง" },
    ],
    badge: { department: "ฝ่ายการแพทย์ · ห้องพยาบาล", code: "SHN-MD-001" },
  },
  // The drafts print only the surname and never state his title; given name and title are from
  // vocab.md.
  {
    id: "takai-keisuke",
    nameTh: "ทาคาอิ เคสุเกะ",
    nameJa: "高井 啓介",
    romaji: "Takai Keisuke",
    side: "ship",
    role: "ผู้ช่วยแพทย์ประจำห้องพยาบาล",
    firstChapter: 3,
    facts: [
      { label: "อายุ", value: "27 ปี" },
      { label: "ตำแหน่ง", value: "ผู้ช่วยแพทย์ ทำงานกับหมอมุราคามิ" },
      { label: "ประจำ", value: "ห้องพยาบาล ชั้น 3" },
    ],
    badge: { department: "ฝ่ายการแพทย์ · ห้องพยาบาล", code: "SHN-MD-003" },
  },
  // Chapter 4: the boy at the atrium fountain, named Sota by his mother. No source says how the
  // family came aboard what chapter 2 calls a trip for executives and invited guests.
  {
    id: "morita-sota",
    nameTh: "โมริตะ โซตะ",
    nameJa: "森田 颯太",
    romaji: "Morita Sota",
    side: "ship",
    role: "ผู้โดยสาร ลูกชายครอบครัวโมริตะ",
    firstChapter: 4,
    facts: [
      { label: "อายุ", value: "8 ขวบ" },
      { label: "เดินทางกับ", value: "พ่อและแม่" },
    ],
    manifest: { category: "ผู้โดยสาร" },
  },
  // On the page in chapter 4 as Sota's mother, unnamed; her name first appears in chapter 7.
  // A rule based on the printed name alone would give 7.
  {
    id: "morita-kanae",
    nameTh: "โมริตะ คานาเอะ",
    nameJa: "森田 香苗",
    romaji: "Morita Kanae",
    side: "ship",
    role: "ผู้โดยสาร แม่ของโซตะ",
    firstChapter: 4,
    facts: [
      { label: "อายุ", value: "36 ปี" },
      { label: "งาน", value: "ดูแลบ้านและครอบครัว" },
      { label: "เดินทางกับ", value: "สามีและลูกชาย" },
    ],
    manifest: { category: "ผู้โดยสาร" },
  },
  // On the page in chapter 4 as Sota's father, unnamed; his name first appears in chapter 7.
  // A rule based on the printed name alone would give 7.
  {
    id: "morita-shuji",
    nameTh: "โมริตะ ชูจิ",
    nameJa: "森田 修二",
    romaji: "Morita Shuji",
    side: "ship",
    role: "ผู้โดยสาร พ่อของโซตะ",
    firstChapter: 4,
    facts: [
      { label: "อายุ", value: "39 ปี" },
      { label: "งาน", value: "พนักงานบริษัท" },
      { label: "เดินทางกับ", value: "ภรรยาและลูกชาย" },
    ],
    manifest: { category: "ผู้โดยสาร" },
  },
  // Inoue, Kuroda and Sakai come from the act 3 outline and the drafts; the kb gives no given
  // name or kanji for them, so only the surname is shown.
  {
    id: "inoue",
    nameTh: "อิโนอุเอะ",
    romaji: "Inoue",
    side: "ship",
    role: "พนักงานแผนกแม่บ้าน",
    firstChapter: 7,
    facts: [
      { label: "อายุ", value: "สี่สิบกว่าปี" },
      { label: "สังกัด", value: "แผนกแม่บ้าน ดูแลห้องพักชั้น 6" },
    ],
    badge: { department: "ฝ่ายแม่บ้าน · ห้องพักชั้น 6", code: "SHN-HK-062" },
  },
  {
    id: "kuroda",
    nameTh: "คุโรดะ",
    romaji: "Kuroda",
    side: "ship",
    role: "ผู้โดยสาร",
    firstChapter: 7,
    facts: [
      { label: "อายุ", value: "ราว 60 ปี" },
      { label: "เดินทางกับ", value: "ภรรยา" },
    ],
    manifest: { category: "ผู้โดยสาร" },
  },
  // Named in chapter 7. The young officer at the port end of the bridge console in chapter 3
  // (same seat, same habit) is probably him, but the text does not say so.
  {
    id: "sakai",
    nameTh: "ซาไก",
    romaji: "Sakai",
    side: "ship",
    role: "ต้นหนที่สอง",
    firstChapter: 7,
    facts: [
      { label: "ตำแหน่ง", value: "ต้นหนที่สอง (Second Officer)" },
      { label: "ประจำ", value: "ห้องบังคับการเรือ" },
    ],
    badge: { department: "ฝ่ายเดินเรือ · ห้องบังคับการ", code: "SHN-DK-004" },
  },
];

/** Shiraishi Reika: open from the start, before any chapter is read. */
export const HIZUMI_PROTAGONIST_ID: string = "shiraishi-reika";
