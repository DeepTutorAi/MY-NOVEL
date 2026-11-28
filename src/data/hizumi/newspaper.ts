// Draft for author review
//
// Fictional newspaper for the Hizumi site, in two editions: "launch" (home-page
// hook and clipping above chapter 1) and "aftermath" (after chapter 12, before
// the extras). Article text is Thai; the masthead is Japanese. Read by
// components/hizumi/Newspaper.astro, NewspaperSheet.astro, PressStory.astro and
// PressClipping.astro. Every point below is a draft decision open to the author.
//
// 1. Masthead: 京浜日報 / Keihin Nippō / เคฮิน นิปโป, a fictional Tokyo-Yokohama
//    regional daily. Checked 2026-11-24: web searches for 京浜日報 and
//    "Keihin Nippo" found no newspaper or wire service of that name, and the
//    National Diet Library OpenSearch API returned 0 records for the title
//    京浜日報 (control title 京浜実業新報 returned 3). Similar names that did
//    exist: 京濱新聞 (Meiji era; an 1899 issue is held by the NDL), 京浜実業新報
//    (1903-1906, twice monthly) and the colonial Seoul daily 京城日報 (Keijō
//    Nippō), whose kanji differ but whose romaji is close.
// 2. Dates. Canon gives "mid-February 2020" and weekday hints only: Ch 1 has
//    boarding on a weekday morning, Ch 0 has Kawaida planning to travel "on
//    Saturday" on Day 5, Ch 3 has departure at 13:00 on Day 1 and the return
//    to Harumi on the afternoon of Day 5. Chosen: Day 1 = Monday 17 Feb 2020
//    (1 Feb 2020 was a Saturday), so Day 3 = Wed 19, Day 4 = Thu 20 and
//    Day 5 = Fri 21. Launch = morning edition of Mon 17 Feb; aftermath =
//    morning edition of Sat 22 Feb. The week avoids the 11 Feb and 23-24 Feb
//    holidays and keeps the quarantined ship at Yokohama in the news, as in
//    Ch 1 and the extras.
// 3. Invented Day 0 press preview. A Day 1 morning paper cannot show the dusk
//    boarding or the on-stage unveiling from Day 1: boarding is late morning,
//    and the Day 1 gala shows the machine only on a screen. The draft adds a
//    press preview on board at Harumi on the evening of Sun 16 Feb, calls the
//    stage capsule a demonstration unit and places the main unit in the stern
//    research room. If rejected, the launch edition can move to the Day 1
//    evening edition or the Day 2 morning edition.
// 4. Numbers. From canon: more than 900 guests and about 400 crew (Ch 5),
//    nearly 1,400 aboard (Ch 6). Invented placeholders, as of 23:00 on
//    21 Feb: at least 500 rescued, at least 20 confirmed dead, several hundred
//    unaccounted for. Canon sets no totals (Ch 0 masks the count; lifeboat
//    No. 7 carried forty-odd people).
// 5. Outsider facts taken from canon: contact lost at 12:13 on Day 3, AIS off,
//    no mayday (Ch 0 search-and-rescue call); Mikura left Yokohama on the
//    evening of Day 4 (vocab: 17:10); last radar contact at 21:00 on Day 4,
//    drifting south-east (Ch 0); EPIRB received at 05:27 on Day 5 (Ch 0; the
//    timeline's 05:24 is the transmit time); storm called the strongest in
//    seven years (Ch 6), waves over 6 m (Ch 10); a group project director
//    arrested on the evening of Day 4 for destroying evidence in a
//    document-forgery case (Ch 6, where he is named Higashi Toru; title only
//    here); search of Seiran HQ and Tokiwa from 10:30 on Day 5 (Ch 12; TV
//    footage in Extra 1). Unsure: whether that arrest was public by 22 Feb,
//    and when survivors came ashore (the survivors caption says 21 Feb).
// 6. Distortions, each attributed to a source and none stated as the paper's
//    own finding: the cause is told as power loss, fire and explosions in the
//    storm, with an expert guessing at an engine-room fire (canon: galley fire
//    on Deck 3, capacitor-bank explosions beside the Deck 2 research bay); the
//    company calls AETHEL Core a low-power air-ionising comfort device kept
//    apart from the ship's power systems (canon: ELF core using the hull as a
//    resonator, with its own capacitor banks); the company says it first read
//    the Day 3 silence as a weather fault; the police search is reported as a
//    separate import-document case that the company calls unrelated;
//    confusion aboard is put down to the storm, darkness, crowding,
//    hypothermia and lack of sleep.
// 7. Names and places: Seiran Marine Research (operator) comes from the drafts
//    (Ch 3, Ch 6) and is not yet in vocab.md. Ch 6 puts Seiran HQ at "Konan,
//    Shinagawa"; Konan lies in Minato ward, so the paper says ย่านชินางาวะ
//    (Shinagawa area). No passenger or crew member is named; executives,
//    officials and experts appear by title only. The captain's death is left
//    out because it is unclear whether outsiders knew it by the deadline.
// 8. Other invented details: the press conference at a Tokyo hotel on the
//    evening of 21 Feb and the third executive's title; the family centre at
//    Harumi; weather lines; issue numbers on a daily sequence; the ¥150 price;
//    the job-hunting, mask, traffic and investigation briefs. Real-world
//    COVID-19 items stay unnamed and without figures (passengers who tested
//    negative began leaving the quarantined ship on 19 Feb 2020).
// 9. Photographs, all credited to the paper's photo desk. The pier photograph
//    leads the launch edition because the components give the loupe's second
//    print (press-gala-warp) to press-gala only and the chapter 1 clipping
//    shows only the lead story. Not used: press-rescue (no article slot fits;
//    its calm sea matches Ch 12 only after 08:30 and would need a press
//    aircraft) and press-extra (its unmarked vessel cannot be tied to Mikura
//    or Sagami-3 without contradiction).
// 10. Formats follow the components: issueNo holds the number only
//    (NewspaperSheet prints "ฉบับที่" before it) and dateline holds the city
//    only (PressStory prints it after the byline with " · ").

export interface PressPhoto { src: string; alt: string; caption: string; credit: string }
export interface PressArticle {
  id: string;
  kicker?: string;          // small label above the headline
  headline: string;         // Thai, newspaper style, short
  decks?: string[];         // 1–3 sub-headlines
  dateline?: string;        // city only, e.g. "โตเกียว"
  byline?: string;          // e.g. "ฝ่ายข่าวเศรษฐกิจ"
  body: string[];           // paragraphs, Thai
  photo?: PressPhoto;
}
export interface PressBrief { headline: string; body: string }
export interface PressEdition {
  id: "launch" | "aftermath";
  masthead: { kanji: string; romaji: string; thai: string };
  dateLabel: string;        // Thai date line, e.g. "วันจันทร์ที่ 17 กุมภาพันธ์ 2020"
  editionLabel: string;     // e.g. "ฉบับเช้า", "ฉบับพิเศษ"
  issueNo: string;          // number only, e.g. "24,817"
  price: string;            // e.g. "¥150"
  weather: string;          // one short line
  lead: PressArticle;
  secondary: PressArticle[];   // 1–2
  briefs: PressBrief[];        // 3–5 short items
}

const MASTHEAD: PressEdition["masthead"] = {
  kanji: "京浜日報",
  romaji: "Keihin Nippō",
  thai: "เคฮิน นิปโป",
};

const PHOTO_DESK = "ฝ่ายภาพ เคฮิน นิปโป";

export const PRESS_EDITIONS: Record<PressEdition["id"], PressEdition> = {
  launch: {
    id: "launch",
    masthead: MASTHEAD,
    dateLabel: "วันจันทร์ที่ 17 กุมภาพันธ์ 2020",
    editionLabel: "ฉบับเช้า",
    issueNo: "24,817",
    price: "¥150",
    weather: "โตเกียว เมฆมาก ไม่มีฝน ลมแรงริมอ่าว สูงสุด 9 ต่ำสุด 3 องศา",
    lead: {
      id: "aethel-launch",
      kicker: "เทคโนโลยีสุขภาพ",
      headline: "เซย์รันเปิดตัว AETHEL Core บนเรือชิโนโนเมะ",
      decks: [
        "เรือออกจากท่าฮารุมิบ่ายนี้ ทริปปิด 5 วัน 4 คืน เปิดใช้เครื่องตลอดการเดินทาง",
        "บริษัทเผยผลทดลอง ผู้ร่วมทดลองร้อยละ 94 หลับลึกขึ้น",
      ],
      dateline: "โตเกียว",
      byline: "ฝ่ายข่าวเศรษฐกิจ",
      body: [
        "เซย์รัน โฮลดิ้งส์ เปิดตัวเครื่อง AETHEL Core ในงานแถลงข่าวบนเรือสำราญชิโนโนเมะ ซึ่งจอดเทียบท่าอยู่ที่อาคารผู้โดยสารฮารุมิ เขตชูโอ เมื่อค่ำวันที่ 16 ก.พ. โดยมีสื่อมวลชน คู่ค้า และนักวิเคราะห์เข้าร่วม บริษัทระบุว่าเครื่องนี้ช่วยลดอาการเมาคลื่น ลดความเครียด และช่วยให้ผู้โดยสารหลับลึกขึ้นระหว่างเดินทางทางทะเล โดยจะเปิดใช้งานตลอดการเดินทางของเรือซึ่งออกจากท่าในวันนี้",
        "เรือชิโนโนเมะ ซึ่งบริษัทเซย์รัน มารีน รีเสิร์ช ในเครือเซย์รัน โฮลดิ้งส์ เป็นผู้ดำเนินการ มีกำหนดออกจากท่าเทียบเรือฮารุมิเวลา 13.00 น. การเดินทางครั้งนี้เปิดเฉพาะแขกรับเชิญ คู่ค้า สื่อมวลชน และครอบครัวพนักงาน รวมผู้โดยสารกว่า 900 คน เรือจะแล่นอยู่ในน่านน้ำแปซิฟิกทางใต้ของอ่าวโตเกียว และมีกำหนดกลับเข้าท่าฮารุมิในช่วงบ่ายวันที่ 21 ก.พ. คืนนี้มีงานเลี้ยงเปิดตัวในโถงกลางสูง 4 ชั้นของเรือ",
        "ผลการทดลองที่บริษัทนำเสนอระบุว่า ผู้ร่วมทดลองร้อยละ 94 หลับลึกขึ้น อาการเมาคลื่นลดลงร้อยละ 87 และระดับฮอร์โมนความเครียดลดลงอย่างมีนัยสำคัญ รองประธานบริษัทในเครือเซย์รันซึ่งดูแลงานวิจัยด้านสุขภาพกล่าวว่า “คนจำนวนมากอยากเดินทางทางทะเล แต่ร่างกายไม่ยอมรับการโคลงของเรือ เราอยากให้การเดินทางเป็นช่วงเวลาที่ร่างกายได้พักจริงๆ”",
        "ในช่วงที่ไวรัสโคโรนาสายพันธุ์ใหม่ยังแพร่ระบาด เจ้าหน้าที่จะวัดไข้ผู้ร่วมเดินทางทุกคนที่จุดตรวจบัตร และขอให้ล้างมือด้วยเจลแอลกอฮอล์ก่อนเดินขึ้นสะพานเชื่อมเรือ",
      ],
      photo: {
        src: "/assets/hizumi/images/web/press-gala.webp",
        alt: "เรือสำราญลำใหญ่ประดับไฟเป็นสายจากเสากระโดงลงมาถึงหัวเรือ จอดเทียบท่าในช่วงพลบค่ำ มีคนเดินขึ้นสะพานเชื่อมเรือที่มีหลังคาครอบ และมีคนเดินอยู่บนท่า ฝั่งตรงข้ามเป็นแสงไฟของเมือง",
        caption: "เรือชิโนโนเมะเปิดไฟประดับขณะจอดเทียบท่าที่อาคารผู้โดยสารฮารุมิ ผู้ได้รับเชิญทยอยเดินขึ้นสะพานเชื่อมเรือ เมื่อค่ำวันที่ 16 ก.พ.",
        credit: PHOTO_DESK,
      },
    },
    secondary: [
      {
        id: "aethel-unveiled",
        kicker: "เบื้องหลังเทคโนโลยี",
        headline: "AETHEL Core ใช้สนาม ELF คู่กับไอออน",
        decks: ["เครื่องหลักติดตั้งในห้องวิจัยทางทะเล ทำงานในโหมดพาณิชย์ตลอดการเดินทาง"],
        dateline: "โตเกียว",
        byline: "ฝ่ายข่าวเศรษฐกิจ",
        body: [
          "ตามคำอธิบายของบริษัท เครื่อง AETHEL Core ใช้สนามแม่เหล็กไฟฟ้าความถี่ต่ำมาก (ELF) ร่วมกับการปรับสภาพอากาศด้วยไอออน เพื่อช่วยปรับสมดุลของร่างกายขณะอยู่บนเรือ ตัวเครื่องหลักติดตั้งอยู่ในห้องวิจัยทางทะเลบริเวณท้ายเรือ ส่วนเครื่องที่ผู้บริหารเปิดผ้าคลุมบนเวทีเป็นเครื่องสาธิต ระหว่างการเดินทาง เครื่องจะทำงานในโหมดพาณิชย์ที่ผ่านการปรับเทียบแล้ว",
          "อาจารย์ด้านเวชศาสตร์การนอนหลับของมหาวิทยาลัยแห่งหนึ่งในโตเกียว ซึ่งไม่ได้เกี่ยวข้องกับโครงการ ให้ความเห็นว่าตัวเลขผลการทดลองน่าสนใจ แต่ควรรอผลการศึกษาฉบับเต็มที่ผ่านการตรวจสอบจากนักวิจัยภายนอกก่อน",
        ],
        photo: {
          src: "/assets/hizumi/images/web/press-launch-stage.webp",
          alt: "ชายในชุดสูทดึงผ้าคลุมสีดำออกจากเครื่องทรงแคปซูลสีขาวบนเวที ชายอีกสองคนยืนมองอยู่ข้างแท่นพูด ด้านหน้าเป็นช่างภาพหลายคนยกกล้องถ่ายและมีแสงแฟลช",
          caption: "ผู้บริหารกลุ่มเซย์รันเปิดผ้าคลุมเครื่องสาธิต AETHEL Core บนเวทีงานแถลงข่าวในเรือชิโนโนเมะ เมื่อวันที่ 16 ก.พ.",
          credit: PHOTO_DESK,
        },
      },
    ],
    briefs: [
      {
        headline: "นักศึกษาปีสุดท้ายยังเร่งหางาน",
        body: "ศูนย์แนะแนวอาชีพของมหาวิทยาลัยหลายแห่งในโตเกียวเปิดนัดปรึกษาเพิ่มสำหรับนักศึกษาที่จะจบการศึกษาในเดือนมีนาคมแต่ยังไม่ได้รับข้อเสนองาน บางบริษัทขยายรอบสัมภาษณ์ไปจนถึงปลายเดือนนี้",
      },
      {
        headline: "เรือกักโรคที่โยโกฮามาเตรียมให้ผู้โดยสารลงเรือ",
        body: "ทางการยังตรวจหาเชื้อไวรัสโคโรนาสายพันธุ์ใหม่ในผู้โดยสารของเรือสำราญที่จอดกักโรคอยู่ที่ท่าเรือโยโกฮามา ผู้ที่ผลตรวจเป็นลบคาดว่าจะเริ่มลงจากเรือได้ภายในสัปดาห์นี้",
      },
      {
        headline: "ร้านขายยาจำกัดการซื้อหน้ากาก",
        body: "ร้านขายยาหลายแห่งในโตเกียวและคานางาวะติดป้ายแจ้งว่าหน้ากากอนามัยหมด บางร้านจำกัดการซื้อคนละหนึ่งกล่องเมื่อมีสินค้าเข้า",
      },
      {
        headline: "รถหนาแน่นรอบฮารุมิช่วงสาย",
        body: "เซย์รัน มารีน รีเสิร์ช แจ้งว่ารถรับส่งผู้ร่วมเดินทางจะเข้าออกอาคารผู้โดยสารฮารุมิตั้งแต่ 9.00 น. ถึงเที่ยงวันนี้ ผู้ใช้ถนนในย่านนั้นควรเผื่อเวลาเดินทาง",
      },
    ],
  },

  aftermath: {
    id: "aftermath",
    masthead: MASTHEAD,
    dateLabel: "วันเสาร์ที่ 22 กุมภาพันธ์ 2020",
    editionLabel: "ฉบับเช้า",
    issueNo: "24,822",
    price: "¥150",
    weather: "โยโกฮามา ฟ้าโปร่ง ลมตะวันตกเฉียงเหนือ สูงสุด 13 ต่ำสุด 4 องศา คลื่นนอกหมู่เกาะอิซุสูง 2 เมตร",
    lead: {
      id: "shinonome-sinks",
      kicker: "เรือสำราญอับปาง",
      headline: "เรือชิโนโนเมะจมนอกหมู่เกาะอิซุ",
      decks: [
        "ช่วยผู้รอดชีวิตได้อย่างน้อย 500 คน อีกหลายร้อยยังไม่ทราบชะตากรรม",
        "ไฟฟ้าดับและไฟไหม้กลางพายุ ก่อนเรือจมช่วงเช้ามืด",
      ],
      dateline: "โยโกฮามา",
      byline: "ฝ่ายข่าวสังคม",
      body: [
        "เรือสำราญชิโนโนเมะของบริษัทเซย์รัน มารีน รีเสิร์ช ในเครือเซย์รัน โฮลดิ้งส์ ซึ่งมีผู้โดยสารกว่า 900 คนและลูกเรือราว 400 คน จมลงในทะเลเปิดนอกหมู่เกาะอิซุเมื่อเช้ามืดวันที่ 21 ก.พ. หน่วยยามฝั่งญี่ปุ่นระบุว่า จนถึงเวลา 23.00 น. ช่วยเหลือผู้รอดชีวิตได้แล้วอย่างน้อย 500 คน และพบผู้เสียชีวิตแล้วอย่างน้อย 20 คน ส่วนผู้ร่วมเดินทางอีกหลายร้อยคนยังไม่ทราบชะตากรรม",
        "เรือลำนี้ออกจากท่าเรือฮารุมิเมื่อวันที่ 17 ก.พ. ในการเดินทางเปิดตัวเทคโนโลยีของบริษัท และมีกำหนดกลับเข้าท่าในบ่ายวันที่ 21 หน่วยยามฝั่งระบุว่าเรือขาดการติดต่อตั้งแต่เวลา 12.13 น. วันที่ 19 ระบบแสดงตำแหน่งเรืออัตโนมัติ (AIS) หยุดส่งสัญญาณ และไม่ได้รับสัญญาณขอความช่วยเหลือจากเรือ หน่วยยามฝั่งส่งเรือตรวจการณ์มิกุระออกจากท่าเรือโยโกฮามาเมื่อเย็นวันที่ 20 แต่พายุฤดูหนาวที่พยากรณ์อากาศระบุว่ารุนแรงที่สุดในรอบ 7 ปี กับคลื่นสูงกว่า 6 เมตร ทำให้เฮลิคอปเตอร์ขึ้นบินไม่ได้จนถึงเช้าวันที่ 21",
        "เครื่องบินลาดตระเวนของหน่วยยามฝั่งจับเป้าขนาดเท่าเรือบนจอเรดาร์ได้ครั้งสุดท้ายเมื่อเวลา 21.00 น. คืนวันที่ 20 ขณะลอยช้าๆ ไปทางตะวันออกเฉียงใต้ จากนั้นเวลา 05.27 น. วันที่ 21 ระบบของหน่วยยามฝั่งรับสัญญาณจากเครื่องส่งสัญญาณฉุกเฉินพกพา (EPIRB) ที่ลงทะเบียนกับเรือลำนี้ เมื่อพายุสงบลงในช่วงเช้า เฮลิคอปเตอร์จากฐานบินฮาเนดะและเรือตรวจการณ์พบเรือชูชีพหลายลำลอยกระจายอยู่ในทะเล",
        "แหล่งข่าวในหน่วยยามฝั่งเปิดเผยว่า ผู้รอดชีวิตบางรายเล่าให้เจ้าหน้าที่ฟังว่าเรือหยุดเครื่องและลอยลำอยู่กลางคลื่นลมแรง ไฟฟ้าบนเรือดับ และเกิดไฟไหม้พร้อมเสียงระเบิดในคืนวันที่ 20 บางรายเล่าว่ามีความโกลาหลในความมืด มีผู้บาดเจ็บจากการเบียดเสียด และมีผู้ตกทะเล เจ้าหน้าที่รายหนึ่งกล่าวว่า “พายุ ความมืด และความตื่นตระหนก ทำให้การสละเรือยากลำบากมาก” ขณะที่ผู้เชี่ยวชาญด้านความปลอดภัยทางทะเลรายหนึ่งตั้งข้อสังเกตว่า หากไฟลามเข้าห้องเครื่อง ระบบไฟฟ้าและเครื่องสูบน้ำอาจหยุดทำงานพร้อมกัน จนน้ำทะเลทะลักเข้าตัวเรือได้เร็ว",
        "ผู้บาดเจ็บสาหัสถูกส่งตัวด้วยเฮลิคอปเตอร์ไปยังโรงพยาบาลในโยโกฮามา ส่วนผู้รอดชีวิตคนอื่นทยอยขึ้นฝั่งพร้อมเรือของหน่วยยามฝั่ง แพทย์ของโรงพยาบาลแห่งหนึ่งที่รับผู้ป่วยกล่าวว่า ผู้รอดชีวิตจำนวนมากมีภาวะตัวเย็นเกิน ขาดน้ำ และมีบาดแผล บางรายสับสนและเล่าลำดับเหตุการณ์ไม่ได้ ซึ่งพบได้ในผู้ที่ตากลมทะเลและอดนอนเป็นเวลานาน",
        "หน่วยยามฝั่งจะค้นหาผู้สูญหายต่อในวันที่ 22 ส่วนบริษัทยังตรวจรายชื่อผู้ร่วมเดินทางเทียบกับรายชื่อผู้ได้รับการช่วยเหลือไม่แล้วเสร็จ จึงยังไม่มีตัวเลขผู้สูญหายที่ชัดเจน",
      ],
      photo: {
        src: "/assets/hizumi/images/web/press-survivors.webp",
        alt: "เจ้าหน้าที่กู้ภัยสวมหมวกนิรภัยและเสื้อชูชีพพาผู้รอดชีวิตที่ห่มผ้าห่มฟอยล์เดินบนท่าเรือที่เปียก อีกกลุ่มหามเปลไปยังรถพยาบาลที่เปิดประตูหลังรออยู่ ด้านหน้าเป็นรั้วกั้นและตำรวจสองนายยืนหันหลัง ไกลออกไปเป็นประภาคารบนเขื่อนกันคลื่น",
        caption: "ผู้รอดชีวิตห่มผ้าห่มฟอยล์เดินไปกับเจ้าหน้าที่กู้ภัย ขณะอีกชุดหนึ่งหามเปลไปยังรถพยาบาล ที่ท่าเรือแห่งหนึ่งในจังหวัดคานางาวะ เมื่อวันที่ 21 ก.พ.",
        credit: PHOTO_DESK,
      },
    },
    secondary: [
      {
        id: "seiran-apology",
        kicker: "แถลงข่าว",
        headline: "เซย์รันโค้งขอโทษ ยังไม่ทราบสาเหตุ",
        decks: [
          "เผยขาดการติดต่อตั้งแต่ 19 ก.พ. เข้าใจในตอนแรกว่าระบบสื่อสารขัดข้องจากสภาพอากาศ",
          "ระบุ AETHEL Core เป็นอุปกรณ์ปรับอากาศกำลังไฟต่ำ แยกจากระบบไฟฟ้าหลัก",
        ],
        dateline: "โตเกียว",
        byline: "ฝ่ายข่าวเศรษฐกิจ",
        body: [
          "ประธานบริษัทเซย์รัน โฮลดิ้งส์ ประธานบริษัทเซย์รัน มารีน รีเสิร์ช และผู้บริหารที่ดูแลศูนย์ปฏิบัติการเรือ แถลงข่าวที่โรงแรมแห่งหนึ่งในกรุงโตเกียวเมื่อค่ำวันที่ 21 ก.พ. ผู้บริหารทั้งสามลุกขึ้นโค้งศีรษะขอโทษก่อนตอบคำถาม ประธานเซย์รัน โฮลดิ้งส์กล่าวว่า “ขอแสดงความเสียใจอย่างสุดซึ้งต่อผู้เสียชีวิตและครอบครัว และขออภัยผู้ร่วมเดินทาง ครอบครัว และสังคม ที่ต้องเผชิญความทุกข์ครั้งนี้”",
          "บริษัทระบุว่าขาดการติดต่อกับเรือตั้งแต่ช่วงเที่ยงวันที่ 19 และในตอนแรกเข้าใจว่าระบบสื่อสารผ่านดาวเทียมขัดข้องจากสภาพอากาศ เมื่อผู้สื่อข่าวถามถึงช่วงเวลากว่าหนึ่งวันก่อนเริ่มการค้นหา ผู้บริหารตอบว่าบริษัทแจ้งหน่วยงานที่เกี่ยวข้องตามขั้นตอน และจะตรวจสอบลำดับเหตุการณ์อีกครั้ง ส่วนสาเหตุที่เรือจม บริษัทระบุเพียงว่าได้รับรายงานเบื้องต้นว่ามีเพลิงไหม้บนเรือ",
          "ต่อคำถามถึงเครื่อง AETHEL Core ที่บริษัทเพิ่งเปิดตัวบนเรือ ประธานเซย์รัน มารีน รีเสิร์ชกล่าวว่าเป็นอุปกรณ์ปรับสภาพอากาศด้วยไอออนที่ใช้กำลังไฟต่ำ เพื่อความสบายของผู้โดยสาร ติดตั้งแยกจากระบบขับเคลื่อนและระบบไฟฟ้าหลักของเรือ และ “ยังไม่มีข้อมูลใดที่บ่งชี้ว่าเกี่ยวข้องกับเหตุครั้งนี้”",
          "ประธานเซย์รัน โฮลดิ้งส์กล่าวว่าจะพิจารณาความรับผิดชอบของตนเองเมื่อทราบสาเหตุแล้ว บริษัทเปิดศูนย์ช่วยเหลือครอบครัวที่อาคารผู้โดยสารฮารุมิ และจะรับผิดชอบค่ารักษาพยาบาลของผู้รอดชีวิตทั้งหมด",
        ],
        photo: {
          src: "/assets/hizumi/images/web/press-apology.webp",
          alt: "ชายสามคนในชุดสูทสีเข้มโค้งตัวลึกอยู่หลังโต๊ะปูผ้าขาวที่มีไมโครโฟนและแก้วน้ำ ด้านหน้าเป็นศีรษะของช่างภาพและแสงแฟลช",
          caption: "ผู้บริหารเซย์รัน โฮลดิ้งส์และเซย์รัน มารีน รีเสิร์ชโค้งศีรษะขอโทษระหว่างการแถลงข่าวในกรุงโตเกียว เมื่อค่ำวันที่ 21 ก.พ.",
          credit: PHOTO_DESK,
        },
      },
      {
        id: "police-search",
        kicker: "คดีเศรษฐกิจ",
        headline: "ตำรวจค้นสำนักงานใหญ่เซย์รัน คดีเอกสารบริษัทในเครือ",
        decks: [
          "ตรวจสอบเอกสารนำเข้าอุปกรณ์ของโทคิวะ เมดิคอล โลจิสติกส์",
          "ตำรวจยังไม่ระบุว่าเกี่ยวข้องกับเหตุเรือจมหรือไม่",
        ],
        dateline: "โตเกียว",
        byline: "ฝ่ายข่าวสังคม",
        body: [
          "แผนกสืบสวนที่ 2 กองบังคับการตำรวจนครบาลโตเกียว ซึ่งรับผิดชอบคดีอาชญากรรมทางเศรษฐกิจ เข้าตรวจค้นสำนักงานใหญ่ของเซย์รัน โฮลดิ้งส์ ย่านชินางาวะ และสำนักงานของบริษัทในเครือ โทคิวะ เมดิคอล โลจิสติกส์ ตั้งแต่เวลาราว 10.30 น. วันที่ 21 ก.พ. เจ้าหน้าที่ทยอยขนกล่องเอกสารออกจากอาคารจนถึงช่วงบ่าย",
          "แหล่งข่าวที่เกี่ยวข้องกับการสอบสวนเปิดเผยว่า ตำรวจกำลังตรวจสอบใบแจ้งหนี้และเอกสารสำแดงการนำเข้าอุปกรณ์ทางการแพทย์ของโทคิวะ เมดิคอล โลจิสติกส์ ซึ่งอาจถูกแก้ไขย้อนหลัง ก่อนหน้านี้เมื่อค่ำวันที่ 20 ตำรวจจับกุมผู้อำนวยการโครงการวิจัยของกลุ่มบริษัทเซย์รันรายหนึ่ง ในข้อหาทำลายพยานหลักฐานในคดีปลอมแปลงเอกสาร",
          "การตรวจค้นเกิดขึ้นในเช้าวันเดียวกับที่หน่วยยามฝั่งเริ่มช่วยเหลือผู้รอดชีวิตจากเรือชิโนโนเมะ ตำรวจปฏิเสธที่จะให้ความเห็นว่าคดีนี้เกี่ยวข้องกับเหตุเรือจมหรือไม่ ด้านเซย์รัน โฮลดิ้งส์ออกแถลงการณ์ว่าการตรวจค้นเป็นเรื่องขั้นตอนทางบัญชีของบริษัทในเครือ ไม่เกี่ยวข้องกับเหตุเรืออับปาง และบริษัทให้ความร่วมมือกับเจ้าหน้าที่อย่างเต็มที่",
        ],
      },
    ],
    briefs: [
      {
        headline: "ญาติรอข่าวที่ฮารุมิ",
        body: "ญาติของผู้ร่วมเดินทางทยอยมารอฟังข่าวที่อาคารผู้โดยสารฮารุมิ ซึ่งเป็นท่าที่เรือมีกำหนดกลับเข้าเทียบเมื่อบ่ายวันที่ 21 บริษัทเปิดห้องรับรองและสายด่วนสำหรับครอบครัวตลอด 24 ชั่วโมง",
      },
      {
        headline: "โรงพยาบาลจำกัดผู้เยี่ยม",
        body: "โรงพยาบาลในโยโกฮามาที่รับผู้บาดเจ็บขอให้ญาติโทรติดต่อก่อนเดินทางมา และอนุญาตให้เยี่ยมได้วันละหนึ่งคน ครั้งละ 15 นาที ตามมาตรการป้องกันการแพร่ระบาดของไวรัสโคโรนาสายพันธุ์ใหม่",
      },
      {
        headline: "เตือนเรือประมงระวังซากลอยน้ำ",
        body: "หน่วยยามฝั่งเตือนเรือประมงและเรือขนาดเล็กที่แล่นนอกหมู่เกาะอิซุให้ระวังเศษซากและคราบน้ำมันที่ลอยกระจายอยู่ในพื้นที่เกิดเหตุ",
      },
      {
        headline: "กระทรวงคมนาคมเตรียมสอบสวน",
        body: "เจ้าหน้าที่สอบสวนอุบัติเหตุทางทะเลของกระทรวงคมนาคมมีกำหนดสอบปากคำลูกเรือที่รอดชีวิต และจะขอเอกสารการตรวจสภาพเรือจากบริษัทผู้ดำเนินการ",
      },
    ],
  },
};
