import { SEA_CLOSED } from "../scripts/sea/seal-core.mjs";

export type NovelStatus = "เผยแพร่" | "เร็วๆ นี้";

export interface NovelMeta {
  slug: string;
  titleTh: string;
  titleEn: string;
  subtitle: string;
  mood: string;
  length: string;
  heroImage: string;
  heroState?: "image" | "placeholder";
  accent: string;
  href: string;
  status: NovelStatus;
  /** Short label shown on the hub card footer until the reader has progress. */
  badge?: string;
}

export const NOVELS = [
  {
    slug: "lodge",
    titleTh: "ฮวิตเวลต์ ลอดจ์",
    titleEn: "Hvitveldt Lodge",
    subtitle: "เจ็ดวันในลอดจ์กลางป่าหิมะ ที่ความเงียบเรียบร้อยไม่ได้แปลว่าปลอดภัย",
    mood: "สยองขวัญ · ปริศนา",
    length: "18 บท · ประมาณ 14 ชั่วโมง",
    heroImage: "/assets/lodge/images/backgrounds/home-hero.webp",
    heroState: "image",
    accent: "#D2D7DF",
    href: "/lodge/",
    status: "เผยแพร่",
  },
  {
    slug: "tsukinomi",
    titleTh: "สถานีทะเลพระจันทร์",
    titleEn: "Tsukinomi no Eki",
    subtitle: "ค่ำฝนพาเด็กชายเข้าสถานีร้าง และพบเธอที่ยังนั่งรอขบวนรถไฟที่มาไม่ถึง",
    mood: "สงบ · เหงา",
    length: "5 ภาค · 18 บท · ประมาณ 12 ชั่วโมง",
    heroImage: "/assets/tsukinomi/images/hero-station.webp",
    heroState: "image",
    accent: "#ECA8B7",
    href: "/tsukinomi/",
    status: "เผยแพร่",
  },
  {
    slug: "sea",
    titleTh: "ทะเลเหนือโลก",
    titleEn: "The Sea That Hung Above The World",
    subtitle: "เมื่อมหาสมุทรบนฟ้าร่วงหล่นลงมาทวงคืนแผ่นดิน และสปอร์น้ำเค็มเริ่มกลืนกินร่างกายและความทรงจำ",
    mood: "ดาร์กแฟนตาซี · ผจญภัย",
    length: "บทนำ + 5 บท (อาร์กที่ 1) · ประมาณ 5 ชั่วโมง",
    heroImage: "/assets/sea/images/hub-sea-dark-adventure.webp",
    heroState: "image",
    accent: "#00F3C5",
    href: "/sea/",
    status: SEA_CLOSED ? "เร็วๆ นี้" : "เผยแพร่",
    badge: "ใหม่ · อาร์กที่ 1",
  },
  {
    slug: "kusabi",
    titleTh: "บ้านคุซาบิบนเขาคุโระมิโซะ",
    titleEn: "Kusabi House",
    subtitle: "ทริปพักร้อนของเพื่อนห้าคน ข่าวลือเรื่องเจ้าสาวภูเขา และบ้านหินบนเขาที่ตกลงกันว่าจะแวะดูแค่ยี่สิบนาที",
    mood: "ระทึกขวัญ · จิตวิทยา",
    length: "12 บท · 5 บทเสริม · ประมาณ 16 ชั่วโมง",
    heroImage: "/assets/kusabi/images/cover/card.webp",
    heroState: "image",
    accent: "#E53935",
    href: "/kusabi/",
    status: "เผยแพร่",
  },
] as const satisfies readonly NovelMeta[];

/**
 * A story announced on the hub before it is published: a cover, no length. A story whose pages exist
 * behind a password gate also gets `opens`, its gate's path; the card stays an upcoming card.
 */
export interface UpcomingNovelMeta {
  slug: string;
  titleTh: string;
  titleEn: string;
  teaser: string;
  mood: string;
  heroImage: string;
  accent: string;
  opens?: string;
}

// Hub order is reading order across the grid: Hizumi takes the left column, Ruin the right.
export const UPCOMING_NOVELS = [
  {
    slug: "hizumi",
    titleTh: "ฮิซุมิ",
    titleEn: "Hizumi",
    teaser: "ห้าวันบนเรือสำราญที่ออกไปเปิดตัวเครื่องจักรรุ่นใหม่กลางทะเล และเสียงฮัมใต้ท้องเรือที่เริ่มฟังไม่เหมือนเดิม",
    mood: "ไซไฟ · สยองขวัญจิตวิทยา",
    heroImage: "/assets/hizumi/images/hub-card.webp",
    accent: "#A99BFF",
    // Pages exist behind the title gate (scripts/hizumi/seal-core.mjs); the card itself stays "coming soon".
    opens: "/hizumi/",
  },
  {
    slug: "ruin",
    titleTh: "รูน",
    titleEn: "Ruin",
    teaser: "ค.ศ. 2061 ประเทศที่ให้ AI ชื่อ EDEN เป็นผู้ตัดสินใจสูงสุด กับเด็กสาวคนหนึ่งที่ไม่มีประวัติอยู่ในระบบ",
    mood: "ไซไฟการเมือง · สงครามปัญญา",
    heroImage: "/assets/ruin/images/hub-card.webp",
    accent: "#8CCFFF",
  },
] as const satisfies readonly UpcomingNovelMeta[];
