// Thai copy for each hub theme. Build time only: rendered into markup, never
// serialised to the client. Rows follow the registry order in theme-core.

import { HUB_THEMES } from "../../scripts/hub/theme-core.mjs";
import type { HubThemeKey } from "../../scripts/hub/world/types";

export type { HubThemeKey };

export interface HubThemeCopy {
  key: HubThemeKey;
  /** Display name: picker, picker button, kicker, auto option. */
  placeTh: string;
  /** Picker one-liner. */
  blurbTh: string;
  /** The theme has a second scene for wide screens, chosen in the picker. */
  hasV2?: boolean;
  /** Listed only while the theme's season is open. */
  seasonal: boolean;
  /** Name of the stage button, for screen readers only: the scenes do not explain themselves on screen. */
  stageHitTh: string;
  /** Name of the mid button, for screen readers only. */
  midHitTh: string;
}

const COPY: Record<HubThemeKey, Omit<HubThemeCopy, "key" | "seasonal">> = {
  xmas: {
    placeTh: "เมืองเล็กปลายธันวา",
    blurbTh: "เมืองพิกเซลกลางหิมะที่เดินตามเวลาจริงของไทย แต่ละชั่วโมงมีผู้คนและเรื่องราวไม่เหมือนกัน เปิดให้เลือกถึงวันที่ 2 มกราคม",
    stageHitTh: "กดเพื่อมองเมืองในหิมะ",
    midHitTh: "กดเพื่อมองถนนในเมือง",
  },
  fusuma: {
    placeTh: "เรือนทองสี่ฤดู",
    blurbTh: "ห้องบานเลื่อนปิดทองสี่ห้อง เดินจากซากุระไปถึงหิมะ แล้วเปิดออกไปเจอฟูจิก่อนรุ่งสาง",
    stageHitTh: "กดบานเลื่อนให้แสงวิ่งไปบนแผ่นทอง",
    midHitTh: "กดผนังให้ใบไม้กับผงทองปลิว",
  },
  "pages-stars": {
    placeTh: "หอสมุดใต้เพดานดาว",
    blurbTh: "หอสมุดยามดึกใต้เพดานที่วาดเป็นแผนที่ดาว หน้ากระดาษลอยขึ้นไปเป็นดาวของเรื่องที่คุณอ่าน",
    stageHitTh: "กดเพื่อดึงหนังสือออกจากชั้น",
    midHitTh: "กดสมุดบนแท่นเพื่อปล่อยหน้ากระดาษ",
    hasV2: true,
  },
  skyglass: {
    placeTh: "หอกระจกยามเย็น",
    blurbTh: "ตึกกระจกของเมืองในวันข้างหน้ายามค่ำ วงแหวนบนฟ้ายังรับแสงสุดท้าย หน้าต่างของเรื่องที่อ่านอยู่จะเปิดไฟ",
    stageHitTh: "กดเพื่อหมุนโมบายกระจก",
    midHitTh: "กดเพื่อเรียกรถรางลอยฟ้า",
    hasV2: true,
  },
  constellation: {
    placeTh: "สายแสงกลางดาว",
    blurbTh: "สายไหมแสงสีทองทิ้งตัวจากฟ้า ร้อยแต่ละเรื่องแขวนไว้กลางดาว",
    hasV2: true,
    stageHitTh: "กดผิวน้ำให้แสงกระเพื่อม",
    midHitTh: "กดกี่ทอเพื่อส่งกระสวยแสง",
  },
  mothlight: {
    placeTh: "สวนแสงจันทร์",
    blurbTh: "สวนยามค่ำใต้แสงจันทร์ ผีเสื้อกลางคืนบินหาแสงตะเกียง",
    stageHitTh: "กดตะเกียงให้แกว่ง",
    midHitTh: "กดเพื่อแขวนหรือเก็บตะเกียงในสวน",
    hasV2: true,
  },
  firefly: {
    placeTh: "หิ่งห้อยริมคลอง",
    blurbTh: "ต้นลำพูริมคลองยามค่ำ หิ่งห้อยกะพริบพร้อมกันทั้งต้น",
    hasV2: true,
    stageHitTh: "กดกิ่งลำพูเพื่อเรียกหิ่งห้อย",
    midHitTh: "กดซ้ำๆ ให้หิ่งห้อยกะพริบตาม",
  },
};

export const HUB_THEME_COPY: readonly HubThemeCopy[] = HUB_THEMES.map((row) => ({ key: row.key, seasonal: Boolean(row.season), ...COPY[row.key] }));
