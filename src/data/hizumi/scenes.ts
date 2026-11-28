/**
 * Per-scene metadata for Hizumi (歪み): one entry per draft in
 * src/plan/hizumi/work/drafts/. Scene i of a draft is the text before the first
 * line that is exactly `* * *` (i = 0), then the text between successive breaks.
 *
 * Scene counts, verified by counting `* * *` lines + 1 in each draft:
 *   chapter-00 6, chapter-01 16, chapter-02 8, chapter-03 11, chapter-04 13,
 *   chapter-05 13, chapter-06 12, chapter-07 8, chapter-08 8, chapter-09 8,
 *   chapter-10 12, chapter-11 13, chapter-12 10, extra-01 6, extra-02 9,
 *   extra-03 3 (156 scenes).
 *
 * How the fields were filled:
 * - time: the first clock time a scene states for its own present (narration,
 *   a visible clock, or a line spoken as the current time). Past and future
 *   references, schedules, log entries and clock-face bearings are skipped, and
 *   so are approximate words such as เกือบเที่ยง or ห้าทุ่มกว่า. When that first
 *   time falls late in a scene, it marks that moment rather than the opening.
 * - day: calendar day of the voyage, taken from the outline and timeline when a
 *   scene states no date. Night 4 crosses midnight in chapter-11 scene 10.
 * - place: built from the scene's own wording; one room keeps one label across
 *   scenes. The drafts call the bridge both ห้องบังคับการเรือ and สะพานเดินเรือ;
 *   the first is used throughout.
 * - deck: from the scene's text or the location the drafts give that room
 *   elsewhere. A range marks a scene that moves between decks, and "4–7" marks
 *   a scene that covers the whole atrium. Omitted for the bridge (the drafts
 *   give it no deck number), lifeboats, the rescue ship and land.
 * - frame: the first frame label that gives the characters' present position.
 *   Labels that only name distances, flashlight targets or notebook entries
 *   are not used.
 */

/** a = on the ship, b = mainland investigation, r = record (outside view / after the voyage), c = convergence (rescue reaching the survivors). */
export type HizumiTrack = "a" | "b" | "r" | "c";

export interface HizumiSceneMeta {
  track: HizumiTrack;
  /** Voyage day 1–5 by calendar date (00:00 starts a new day). Omit only for scenes after the voyage. */
  day?: 1 | 2 | 3 | 4 | 5;
  /** 24-hour "HH:MM", only when the scene states the time (Thai clock words such as ตีสามสิบนาที = "03:10", สามทุ่มสิบนาที = "21:10", เจ็ดโมงสิบห้านาที = "07:15"). */
  time?: string;
  /** Short Thai place label taken from the scene's own wording, e.g. "ห้องทำงานแผนกสืบสวนที่ 2". */
  place?: string;
  /** Ship deck as a string ("2", "3", "5", "4–7" for the atrium), Track A/C only, when the place is on a known deck. */
  deck?: string;
  /** Frame label exactly as written in the text, e.g. "FR 22". */
  frame?: string;
  /** Point-of-view character's Thai name as the text uses it, when clear. */
  pov?: string;
  /** For scenes after the voyage: a Thai date label from the text, e.g. "ปลายเดือนเมษายน". */
  dateLabel?: string;
}

export const HIZUMI_SCENES = {
  // บทนำ พิกัดว่างเปล่า
  "chapter-00": [
    // Search-and-rescue record cover block; the text gives only "กุมภาพันธ์ 2020". Day 5 is the operation day.
    { track: "r", day: 5 },
    { track: "r", day: 5, time: "04:50", place: "ห้องวิทยุ ซางามิ-3", pov: "มิยาซากิ" },
    { track: "r", day: 5, time: "05:41", place: "ห้องวิทยุ ซางามิ-3", pov: "มิยาซากิ" },
    { track: "r", day: 5, time: "08:50", place: "เขตค้นหาด้านใต้", pov: "มิยาซากิ" },
    // "สองนาฬิกา" in this scene is a bearing, not a time.
    { track: "r", day: 5, time: "09:24", place: "หลังคาห้องบังคับเรือ", pov: "มิยาซากิ" },
    // Text says only แดดเกือบสิบโมง (approximate).
    { track: "r", day: 5, place: "เรือชูชีพในเขตใต้", pov: "มิยาซากิ" },
  ],
  // บทที่ 1 งานเลี้ยงบนผืนน้ำ
  "chapter-01": [
    // Harumi passenger terminal before boarding, so no deck.
    { track: "a", day: 1, place: "อาคารผู้โดยสารฮารุมิ", pov: "เรย์กะ" },
    { track: "a", day: 1, place: "ห้องพักชั้นแปด", deck: "8", pov: "เรย์กะ" },
    // Top deck; no deck number in the text.
    { track: "a", day: 1, place: "ดาดฟ้าชั้นบนสุด", pov: "เรย์กะ" },
    { track: "a", day: 1, place: "ระเบียงชั้นเจ็ด โถงกลาง", deck: "7", pov: "เรย์กะ" },
    { track: "a", day: 1, place: "ห้องอาหารบุฟเฟต์ชั้นเก้า", deck: "9", pov: "เรย์กะ" },
    { track: "a", day: 1, place: "ทางเดินลูกเรือชั้นสาม", deck: "3", pov: "เรย์กะ" },
    { track: "a", day: 1, time: "15:30", place: "บูธนิทรรศการรอบโถงกลาง", deck: "4", pov: "เรย์กะ" },
    { track: "a", day: 1, time: "18:40", place: "ห้องพักชั้นแปด", deck: "8", pov: "เรย์กะ" },
    { track: "a", day: 1, place: "บาร์เลานจ์ชั้นห้า", deck: "5", pov: "เรย์กะ" },
    { track: "a", day: 1, time: "19:00", place: "ระเบียงชั้นห้า โถงกลาง", deck: "5", pov: "เรย์กะ" },
    { track: "a", day: 1, place: "มุมระเบียงชั้นห้า", deck: "5", pov: "เรย์กะ" },
    { track: "a", day: 1, time: "20:00", place: "บูธเซย์รัน", deck: "4", pov: "เรย์กะ" },
    { track: "a", day: 1, place: "บูธฝ่ายบุคคลเครือเซย์รัน", deck: "4", pov: "เรย์กะ" },
    { track: "a", day: 1, place: "บันไดหลังเวที", deck: "4", pov: "เรย์กะ" },
    { track: "a", day: 1, time: "22:00", place: "ดาดฟ้าทางเดินรอบลำชั้นสี่", deck: "4", pov: "เรย์กะ" },
    { track: "a", day: 1, place: "ห้องพักชั้นแปด", deck: "8", pov: "เรย์กะ" },
  ],
  // บทที่ 2 บัญชีที่ไม่มีใครอยากอ่าน
  "chapter-02": [
    { track: "b", day: 1, time: "07:15", place: "ห้องทำงานแผนกสืบสวนที่ 2", pov: "เรียวยะ" },
    { track: "b", day: 1, time: "08:28", place: "ห้องทำงานแผนกสืบสวนที่ 2", pov: "เรียวยะ" },
    { track: "b", day: 1, place: "ห้องกระจกของสารวัตรซารุวาตาริ", pov: "เรียวยะ" },
    { track: "b", day: 1, place: "รถสายตรวจบนถนนฮารุมิโดริ", pov: "เรียวยะ" },
    { track: "b", day: 1, place: "โกดังของโทคิวะ ย่านชินคิบะ", pov: "เรียวยะ" },
    { track: "b", day: 1, place: "ลานหน้าโกดัง", pov: "เรียวยะ" },
    { track: "b", day: 1, time: "19:15", place: "ห้องทำงานแผนกสืบสวนที่ 2", pov: "เรียวยะ" },
    { track: "b", day: 1, time: "22:05", place: "ทางเดินข้างตู้กดน้ำ", pov: "เรียวยะ" },
  ],
  // บทที่ 3 สัญญาณสะดุด
  "chapter-03": [
    { track: "a", day: 2, time: "07:00", place: "หน้าประตู CREW ONLY", deck: "3", pov: "เรย์กะ" },
    { track: "a", day: 2, place: "ห้องอาหารพนักงานชั้นสาม", deck: "3", pov: "เรย์กะ" },
    { track: "a", day: 2, time: "10:15", place: "บูธเซย์รัน", deck: "4", pov: "ฮินะ" },
    { track: "b", day: 2, time: "11:40", place: "ห้องทำงานแผนกสืบสวนที่ 2", pov: "เรียวยะ" },
    // Set entirely at police headquarters (Ryoya's end of the noon call): mainland, corrected from "a" on reading.
    { track: "b", day: 2, place: "ทางเดินข้างตู้กดน้ำ", pov: "เรียวยะ" },
    { track: "a", day: 2, place: "ห้องบังคับการเรือ", pov: "ฮินะ" },
    { track: "a", day: 2, time: "18:00", place: "ร้านค้าชั้นห้า", deck: "5", pov: "เรย์กะ" },
    { track: "a", day: 2, time: "18:32", place: "ทางเดินลูกเรือชั้นสาม", deck: "3", pov: "เรย์กะ" },
    { track: "b", day: 2, time: "21:10", place: "ห้องกระจกของสารวัตรซารุวาตาริ", pov: "เรียวยะ" },
    { track: "b", day: 2, time: "23:47", place: "รถไฟสายมารุโนะอุจิ", pov: "เรียวยะ" },
    { track: "a", day: 2, time: "23:14", place: "ห้องพักชั้นแปด", deck: "8", pov: "เรย์กะ" },
  ],
  // บทที่ 4 ปลายสายเงียบ
  "chapter-04": [
    // The establishing paragraph also mentions แดดเจ็ดโมงครึ่ง as description; 07:20 is the marker for Ryoya.
    { track: "b", day: 3, time: "07:20", place: "ห้องทำงานแผนกสืบสวนที่ 2", pov: "เรียวยะ" },
    { track: "b", day: 3, time: "09:10", place: "ห้องทำงานแผนกสืบสวนที่ 2", pov: "เรียวยะ" },
    { track: "b", day: 3, time: "10:00", place: "ห้องกระจกของสารวัตรซารุวาตาริ", pov: "เรียวยะ" },
    { track: "b", day: 3, time: "11:40", place: "ตู้กดกาแฟข้างห้องถ่ายเอกสาร", pov: "เรียวยะ" },
    // Opens "เกือบเที่ยง"; 12:07 is the first exact time.
    { track: "b", day: 3, time: "12:07", place: "เกาะโต๊ะของทีมสาม", pov: "เรียวยะ" },
    // 12:14 is the screen clock when the call drops, at the end of the scene.
    { track: "b", day: 3, time: "12:14", place: "ปลายทางเดินข้างบันไดหนีไฟ", pov: "เรียวยะ" },
    { track: "b", day: 3, time: "12:40", place: "ห้องทำงานแผนกสืบสวนที่ 2", pov: "เรียวยะ" },
    { track: "a", day: 3, time: "12:14", place: "ดาดฟ้าชั้นสี่ด้านนอก", deck: "4", pov: "นาโอะ" },
    { track: "a", day: 3, time: "12:30", place: "โถงกลางแกรนด์เอเทรียม", deck: "4–7", pov: "นาโอะ" },
    { track: "a", day: 3, place: "บูธเซย์รัน", deck: "4", pov: "นาโอะ" },
    { track: "a", day: 3, place: "ชานพักบันไดหนีไฟชั้นสาม", deck: "3", pov: "นาโอะ" },
    { track: "a", day: 3, time: "13:40", place: "ระเบียงท้ายเรือชั้นห้า", deck: "5", pov: "นาโอะ" },
    { track: "a", day: 3, time: "14:10", place: "ห้องพักของมินาเสะ", deck: "7", pov: "นาโอะ" },
  ],
  // บทที่ 5 สิ่งที่ซุกไว้ใต้พรม
  "chapter-05": [
    { track: "a", day: 3, place: "บันไดวนในโถงกลาง", deck: "4–5", pov: "เรย์กะ" },
    // "บ่ายสามแล้ว" is spoken mid-scene.
    { track: "a", day: 3, time: "15:00", place: "บูธเซย์รัน", deck: "4", pov: "เรย์กะ" },
    { track: "a", day: 3, place: "บูธฝ่ายบุคคลเครือเซย์รัน", deck: "4", pov: "เรย์กะ" },
    { track: "a", day: 3, time: "15:40", place: "ทางเดินชั้นห้าด้านท้ายเรือ", deck: "5", pov: "นาโอะ" },
    { track: "a", day: 3, place: "ชานพักระหว่างชั้นห้ากับชั้นหก", deck: "5–6", pov: "นาโอะ" },
    { track: "a", day: 3, time: "17:30", place: "บาร์ชั้นสี่ โถงกลาง", deck: "4", pov: "เรย์กะ" },
    { track: "a", day: 3, time: "17:52", place: "ปล่องบันไดหนีไฟท้ายเรือ", deck: "3", pov: "เรย์กะ" },
    { track: "a", day: 3, time: "18:12", place: "หน้าประตู CREW ONLY", deck: "3", pov: "เรย์กะ" },
    { track: "a", day: 3, time: "18:30", place: "หน้าประตู CREW ONLY", deck: "3", pov: "เรย์กะ" },
    { track: "a", day: 3, time: "21:00", place: "ห้องพักของมินาเสะ", deck: "7", pov: "นาโอะ" },
    // The lift travels from deck 4 toward deck 8, so no single deck.
    { track: "a", day: 3, time: "21:15", place: "ลิฟต์ฝั่งกลางลำ", pov: "เรย์กะ" },
    { track: "a", day: 3, place: "ห้องพักชั้นแปด", deck: "8", pov: "เรย์กะ" },
    // Text says only ห้าทุ่มกว่า (approximate).
    { track: "a", day: 3, place: "ห้องพักชั้นแปด", deck: "8", pov: "เรย์กะ" },
  ],
  // บทที่ 6 นาฬิกาเจ็ดสิบสองชั่วโมง
  "chapter-06": [
    { track: "b", day: 4, time: "05:40", place: "ห้องทำงานแผนกสืบสวนที่ 2", pov: "เรียวยะ" },
    { track: "b", day: 4, time: "07:40", place: "ทางด่วนชูโตะสายวงแหวน", pov: "เรียวยะ" },
    { track: "b", day: 4, time: "08:00", place: "ศูนย์ปฏิบัติการ อาคารเซย์รัน", pov: "เรียวยะ" },
    { track: "b", day: 4, time: "10:15", place: "ห้องประชุมข้างห้องเซิร์ฟเวอร์", pov: "เรียวยะ" },
    { track: "b", day: 4, place: "ร้านกาแฟหลังสถานีชิมบาชิ", pov: "เรียวยะ" },
    { track: "b", day: 4, time: "11:59", place: "สะพานข้ามแม่น้ำทามะ", pov: "เรียวยะ" },
    { track: "b", day: 4, place: "บ้านของอิวาโมโตะ จุน", pov: "เรียวยะ" },
    { track: "b", day: 4, time: "15:50", place: "ห้องกระจกของสารวัตรซารุวาตาริ", pov: "เรียวยะ" },
    { track: "b", day: 4, time: "17:00", place: "ชั้นยี่สิบแปด อาคารเซย์รัน", pov: "เรียวยะ" },
    { track: "b", day: 4, time: "19:05", place: "ห้องทำงานแผนกสืบสวนที่ 2", pov: "เรียวยะ" },
    // Deck not stated. The text says the ducts run down to the main galley on ชั้นสาม,
    // while kb/worldbuilding/vessel_layout.md places the banquet pantry on Deck 3.
    { track: "a", day: 4, time: "15:00", place: "ห้องจัดเตรียมอาหารหลังโถงกลาง", pov: "ฮินะ" },
    // Dusk (พลบค่ำ); no clock time stated.
    { track: "a", day: 4, place: "โถงกลางแกรนด์เอเทรียม", deck: "4–7", pov: "ฮินะ" },
  ],
  // บทที่ 7 โถงที่แตกเป็นเสี่ยง
  "chapter-07": [
    { track: "a", day: 4, place: "ระเบียงชั้นห้า โถงกลาง", deck: "5", pov: "เรย์กะ" },
    { track: "a", day: 4, place: "ห้องหลังบาร์ชั้นห้า", deck: "5", pov: "เรย์กะ" },
    { track: "a", day: 4, place: "พื้นหินอ่อนชั้นสี่", deck: "4", pov: "ฮินะ" },
    { track: "a", day: 4, place: "หลังเวทีเล็กข้างน้ำพุ", deck: "4", pov: "ฮินะ" },
    // Deck from the linen room this group hides in, which the drafts place on ชั้นสี่ (chapter-07 s5, chapter-09 s3).
    { track: "a", day: 4, place: "ทางเดินพนักงานหลังโถงกลาง", deck: "4", pov: "ฮินะ" },
    { track: "a", day: 4, place: "ปีกพนักงาน", deck: "3–4", pov: "ฮินะ" },
    { track: "a", day: 4, time: "17:20", place: "ห้องบังคับการเรือ", pov: "นาโอะ" },
    { track: "a", day: 4, time: "18:40", place: "ห้องบังคับการเรือ", pov: "นาโอะ" },
  ],
  // บทที่ 8 เหล็กที่ฮัมเพลง
  "chapter-08": [
    { track: "a", day: 4, place: "ปีกพนักงานด้านหัวเรือ", deck: "3", pov: "ฮินะ" },
    // 19:35 is when the group leaves the room, at the end of the scene.
    { track: "a", day: 4, time: "19:35", place: "ห้องดับเพลิงหมายเลขสาม", deck: "3", pov: "ฮินะ" },
    { track: "a", day: 4, time: "19:52", place: "ทางเดินหลักชั้นสาม", deck: "3", pov: "ฮินะ" },
    { track: "a", day: 4, time: "19:10", place: "ห้องบังคับการเรือ", pov: "นาโอะ" },
    { track: "a", day: 4, time: "19:24", place: "ห้องบังคับการเรือ", pov: "นาโอะ" },
    { track: "a", day: 4, time: "19:40", place: "ห้องบังคับการเรือ", pov: "นาโอะ" },
    { track: "a", day: 4, time: "20:02", place: "ห้องบังคับการเรือ", pov: "นาโอะ" },
    { track: "a", day: 4, time: "20:25", place: "ห้องบังคับการเรือ", pov: "นาโอะ" },
  ],
  // บทที่ 9 ห้องที่ยังมีแสง
  "chapter-09": [
    { track: "a", day: 4, time: "20:25", place: "ห้องหลังบาร์ชั้นห้า", deck: "5", pov: "เรย์กะ" },
    { track: "a", day: 4, time: "21:20", place: "ห้องพยาบาลชั้นสาม", deck: "3", pov: "เรย์กะ" },
    { track: "a", day: 4, time: "20:05", place: "ทางเดินห้องพักลูกเรือ", deck: "3", pov: "ฮินะ" },
    { track: "a", day: 4, place: "ทางเดินห้องพักลูกเรือช่วงท้าย", deck: "3", pov: "ฮินะ" },
    { track: "a", day: 4, time: "21:19", place: "ทางเดินหลักช่วงท้ายเรือ", deck: "3", pov: "ฮินะ" },
    { track: "a", day: 4, time: "21:30", place: "ห้องพยาบาลชั้นสาม", deck: "3", pov: "ฮินะ" },
    { track: "a", day: 4, time: "22:12", place: "บันไดพนักงานด้านท้ายเรือ", deck: "3", pov: "ฮินะ" },
    { track: "b", day: 4, time: "23:30", place: "ห้องทำงานแผนกสืบสวนที่ 2", pov: "เรียวยะ" },
  ],
  // บทที่ 10 ตู้เบรกเกอร์ ซ้ายมือ
  "chapter-10": [
    // Scenes 0-7 state no time; day 4 because they precede the 23:00 radio call in chapter-11 s0.
    { track: "a", day: 4, place: "ทางเดินซ่อมบำรุงท้ายเรือ", deck: "2", frame: "FR 40", pov: "เรย์กะ" },
    { track: "a", day: 4, place: "ทางเดินชั้นสองช่วงสุดท้าย", deck: "2", frame: "FR 22", pov: "ฮินะ" },
    { track: "a", day: 4, place: "หน้าประตูเหล็กบานเล็กสีเทา", deck: "2", frame: "FR 23", pov: "เรย์กะ" },
    { track: "a", day: 4, place: "ห้องตู้เบรกเกอร์ 2-D", deck: "2", pov: "เรย์กะ" },
    { track: "a", day: 4, place: "ห้องตู้เบรกเกอร์ 2-D", deck: "2", pov: "เรย์กะ" },
    { track: "a", day: 4, place: "หน้าประตูห้องตู้เบรกเกอร์ 2-D", deck: "2", pov: "เรย์กะ" },
    { track: "a", day: 4, place: "ห้องตู้เบรกเกอร์ 2-D", deck: "2", pov: "เรย์กะ" },
    // FR 28 and FR 24 here are points the flashlight beam reaches, not the scene's position.
    { track: "a", day: 4, place: "หน้าประตูห้องตู้เบรกเกอร์ 2-D", deck: "2", pov: "เรย์กะ" },
    { track: "b", day: 5, time: "03:10", place: "ห้องปฏิบัติการหน่วยยามฝั่ง", pov: "เรียวยะ" },
    { track: "b", day: 5, time: "03:31", place: "ทางเดินหน้าลิฟต์ชั้นห้า", pov: "เรียวยะ" },
    { track: "b", day: 5, time: "03:40", place: "ทางด่วนสายวงแหวนอ่าวโตเกียว", pov: "เรียวยะ" },
    { track: "b", day: 5, time: "04:22", place: "ฐานบินฮาเนดะ", pov: "เรียวยะ" },
  ],
  // บทที่ 11 คนที่ยืนฟัง
  "chapter-11": [
    { track: "a", day: 4, time: "23:00", place: "ทางเดินชั้นสองท้ายเรือ", deck: "2", frame: "FR 24", pov: "เรย์กะ" },
    { track: "a", day: 4, place: "ทางเดินชั้นสองท้ายเรือ", deck: "2", pov: "เรย์กะ" },
    { track: "a", day: 4, place: "ทางเดินชั้นสองท้ายเรือ", deck: "2", frame: "FR 30", pov: "นาโอะ" },
    // About 23:30 by inference (the 23:00 call was "half an hour ago"), so no time is set.
    { track: "a", day: 4, place: "ทางเดินชั้นสองท้ายเรือ", deck: "2", pov: "นาโอะ" },
    { track: "a", day: 4, place: "ทางเดินชั้นสองท้ายเรือ", deck: "2", pov: "ฮินะ" },
    { track: "a", day: 4, place: "ทางเดินชั้นสองท้ายเรือ", deck: "2", pov: "ฮินะ" },
    { track: "a", day: 4, place: "ทางเดินชั้นสองท้ายเรือ", deck: "2", pov: "นาโอะ" },
    { track: "a", day: 4, place: "ทางเดินชั้นสองท้ายเรือ", deck: "2", pov: "นาโอะ" },
    { track: "a", day: 4, time: "23:39", place: "ทางเดินชั้นสองท้ายเรือ", deck: "2", frame: "FR 24", pov: "นาโอะ" },
    { track: "a", day: 4, place: "บันไดพนักงานด้านท้ายเรือ", deck: "2–3", pov: "นาโอะ" },
    // Opens just before midnight; Nakamura says "เที่ยงคืนแล้ว" mid-scene and boat 7 is launched at 00:15.
    { track: "a", day: 5, time: "00:00", place: "ดาดฟ้าด้านนอกชั้นสี่", deck: "4", pov: "นาโอะ" },
    { track: "a", day: 5, time: "00:30", place: "เรือชูชีพลำที่เจ็ด", pov: "เรย์กะ" },
    { track: "a", day: 5, time: "01:00", place: "เรือชูชีพลำที่เจ็ด", pov: "เรย์กะ" },
  ],
  // บทที่ 12 ผิวน้ำ
  "chapter-12": [
    { track: "a", day: 5, time: "03:00", place: "เรือชูชีพลำที่เจ็ด", pov: "เรย์กะ" },
    { track: "a", day: 5, time: "06:05", place: "เรือชูชีพลำที่เจ็ด", pov: "เรย์กะ" },
    // "FR 18" in this scene is a notebook entry, not the scene's position.
    { track: "a", day: 5, time: "07:00", place: "เรือชูชีพลำที่เจ็ด", pov: "นาโอะ" },
    { track: "a", day: 5, time: "08:30", place: "เรือชูชีพลำที่เจ็ด", pov: "นาโอะ" },
    { track: "b", day: 5, time: "05:27", place: "ฐานบินฮาเนดะ", pov: "เรียวยะ" },
    { track: "b", day: 5, time: "07:12", place: "ประตูโรงเก็บเครื่องบิน", pov: "เรียวยะ" },
    { track: "b", day: 5, place: "ห้องโดยสารเฮลิคอปเตอร์", pov: "เรียวยะ" },
    // Ryoya is lowered into lifeboat 7 mid-scene and meets the survivors: convergence, corrected from "b" on reading.
    { track: "c", day: 5, place: "เฮลิคอปเตอร์เหนือเรือชูชีพ", pov: "เรียวยะ" },
    { track: "c", day: 5, time: "10:20", place: "ดาดฟ้าท้ายเรือมิกุระ", pov: "เรียวยะ" },
    // Text says only แดดเกือบเที่ยง (approximate); no point-of-view character.
    { track: "c", day: 5, place: "ทะเลข้างหลังเรือมิกุระ" },
  ],
  // ตอนพิเศษ 1 ข้างมือ
  "extra-01": [
    { track: "a", day: 4, place: "ทางเดินชั้นสองท้ายเรือ", deck: "2", pov: "ฮินะ" },
    // Fragments from the flooding corridor through the lifeboat to the helicopter; begins on day 4
    // and runs into day 5, so no single place or deck.
    { track: "a", day: 4, pov: "ฮินะ" },
    // dateLabel from "ถ้านับจากวันที่เฮลิคอปเตอร์มา น่าจะผ่านไปสองวัน"; scenes 2-5 share that day.
    { track: "r", place: "โรงพยาบาล ชั้นเก้า", pov: "ฮินะ", dateLabel: "สองวันหลังเฮลิคอปเตอร์มา" },
    { track: "r", time: "10:00", place: "โรงพยาบาล ชั้นเก้า", pov: "ฮินะ", dateLabel: "สองวันหลังเฮลิคอปเตอร์มา" },
    { track: "r", time: "12:30", place: "โรงพยาบาล ชั้นเก้า", pov: "ฮินะ", dateLabel: "สองวันหลังเฮลิคอปเตอร์มา" },
    { track: "r", time: "15:00", place: "โรงพยาบาล ชั้นเก้า", pov: "ฮินะ", dateLabel: "สองวันหลังเฮลิคอปเตอร์มา" },
  ],
  // ตอนพิเศษ 2 ตีหนึ่ง
  "extra-02": [
    // No calendar date in scenes 0-2; dateLabel from "หมอบอกว่าวันนี้ฉันออกได้แล้ว".
    { track: "r", time: "09:00", place: "โรงพยาบาล ชั้นเจ็ด", pov: "เรย์กะ", dateLabel: "วันออกจากโรงพยาบาล" },
    { track: "r", time: "09:18", place: "โรงพยาบาล ชั้นเก้า", pov: "เรย์กะ", dateLabel: "วันออกจากโรงพยาบาล" },
    { track: "r", place: "โถงชั้นล่าง โรงพยาบาล", pov: "เรย์กะ", dateLabel: "วันออกจากโรงพยาบาล" },
    { track: "r", time: "05:30", place: "อพาร์ตเมนต์ไม้สองชั้น", pov: "เรย์กะ", dateLabel: "ปลายเดือนเมษายน" },
    { track: "r", time: "12:30", place: "ร้านขายยาหน้าสถานี", pov: "เรย์กะ", dateLabel: "ปลายเดือนเมษายน" },
    { track: "r", place: "สะพานข้ามแม่น้ำทามะ", pov: "เรย์กะ", dateLabel: "ปลายเดือนเมษายน" },
    { track: "r", place: "คลินิกของหมออันโด", pov: "เรย์กะ", dateLabel: "ปลายเดือนเมษายน" },
    { track: "r", place: "คลินิกของหมออันโด", pov: "เรย์กะ", dateLabel: "ปลายเดือนเมษายน" },
    { track: "r", time: "16:00", place: "สะพานข้ามแม่น้ำทามะ", pov: "เรย์กะ", dateLabel: "ปลายเดือนเมษายน" },
  ],
  // ตอนพิเศษ 3 รองเท้าห้าคู่
  "extra-03": [
    // 18:34 is Nao's arrival time as Misaki states it.
    { track: "r", time: "18:34", place: "ร้านเหล้าใต้ทางรถไฟยกระดับ", pov: "นาโอะ", dateLabel: "กลางเดือนมิถุนายน" },
    { track: "r", time: "20:15", place: "ใต้กันสาดหน้าร้าน", pov: "นาโอะ", dateLabel: "กลางเดือนมิถุนายน" },
    { track: "r", time: "20:40", place: "ร้านเหล้าใต้ทางรถไฟยกระดับ", pov: "เรียวยะ", dateLabel: "กลางเดือนมิถุนายน" },
  ],
} as const satisfies Record<string, readonly HizumiSceneMeta[]>;

export type HizumiEntryId = keyof typeof HIZUMI_SCENES;
