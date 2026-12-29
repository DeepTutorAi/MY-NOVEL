// QA data owned by the painted rooms (theme `fusuma`): what they do for slots M1-M12 (self-reported, one row per slot,
// every cell filled) and the colours behind text without a panel of its own. qa/mechanics.ts and
// qa/contrast-backdrops.ts aggregate every theme's file. The theme has only a live scene, so touch screens and still
// readers see pictures of the same rooms.

import type { ThemeBackdrops } from "../contrast-backdrops";
import type { MechanicRow } from "../mechanics";

const row = (slot: MechanicRow["slot"], pointer: string, touch: string, keyboard: string, still: string): MechanicRow => ({
  theme: "fusuma",
  slot,
  pointer,
  touch,
  keyboard,
  still,
});

export const mechanics: readonly MechanicRow[] = [
  row(
    "M1",
    "hovering a card: the paper lamps burn up, the candle takes some of the story's colour, --w-glow lights the gold thread of its scroll",
    "none: the pictures do not react; the card keeps its own pressed style",
    "focusing a card does the same through hub:attention focus",
    "none: the pictures do not react",
  ),
  row(
    "M2",
    "reading state comes from the cards (--card-read, data-card-finished)",
    "the same marks on the cards: cord along the picture, stamp on a finished story",
    "the same as for the pointer",
    "the marks on the cards",
  ),
  row(
    "M3",
    "click the closed doors: light runs outwards over the leaf from that place, petals and flakes of gold leaf fly up",
    "none: the picture stands still",
    "stage hit button: Enter does it in the middle of the window, ArrowLeft and ArrowRight send a draught to that side",
    "none",
  ),
  row(
    "M4",
    "click the walls behind the coming stories: the same with maple leaves, or with snow once the next doors stand open; arrows send a draught",
    "none: the picture stands still",
    "mid hit button: Enter does it in the middle of the window",
    "none",
  ),
  row(
    "M5",
    "click a wall beside the cards: as M3 with that room's own pieces; click the sky behind the last doors: a paper lantern rises from there",
    "none: the picture stands still",
    "reached through M3 and M4",
    "none",
  ),
  row(
    "M6",
    "scrolling is the way through the rooms: doors slide open ahead, spring, summer, autumn and winter follow each other, the last doors open on the mountain",
    "the picture of the room changes with the scroll position",
    "keyboard scrolling does the same",
    "the picture of the room changes at once, without a fade",
  ),
  row(
    "M7",
    "a candle follows the pointer and its light plays over leaf, relief and shadow; lamps flicker, lines of gold run in the stream, petals, leaves and snow fall, dragonflies dart among the irises",
    "none: the picture stands still",
    "the candle rests to the right of the middle; everything else moves by itself",
    "none",
  ),
  row(
    "M8",
    "more paper lanterns rise over the sea of cloud the more has been read, up to 90",
    "none: one picture for every reader",
    "the same as for the pointer",
    "none: one picture for every reader",
  ),
  row(
    "M9",
    "hub:pick: the lamps burn up, light runs over the leaf on both sides of the chosen card, its gold thread flashes, a folded crane flies there",
    "the crane flies to the card, which carries a sign",
    "the same as for the pointer (pick buttons are keyboard reachable)",
    "the crane stands at the card, which carries a sign",
  ),
  row(
    "M10",
    "none: the first room stands there as a picture until the live one takes its place",
    "none: the first room is a picture in the style sheet",
    "none: as for the pointer",
    "none",
  ),
  row(
    "M11",
    "locked: closed paper windows over the picture; coming: a reed blind half let down, tied with red cords, and a vermilion sign",
    "the same",
    "the same",
    "the same",
  ),
  row(
    "M12",
    "pressing a card: a draught goes through the room, lamps burn up, the gold thread flashes",
    "none beyond the pressed style",
    "the same on Enter (hub:press)",
    "none",
  ),
];

/**
 * page: the lacquer of beams and frames, gold leaf in shade and where the light stands on it, the silver room. hero:
 * lacquer, leaf and blossoms behind the title. footer: the boards. coverEdges: the frame of a scroll
 * with the focus on it. plate: the cloud of pale gold behind the title.
 */
export const backdrops: ThemeBackdrops | undefined = {
  page: ["#17100c", "#a87a33", "#fdf0c8", "#56627d"],
  hero: ["#17100c", "#b98f42", "#f7dfe0"],
  footer: ["#4a2c1c", "#25140c"],
  coverEdges: ["#e6bd67"],
  plate: { extendPx: 32, blurPx: 15 },
};
