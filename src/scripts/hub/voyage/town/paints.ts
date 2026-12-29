// The colours of the December town. Every picture holds paint numbers; the palette moves through the day, so one picture
// is right in the morning, in the evening and at night. The order of the names is the numbering used by all art files.

export const PAINTS = [
  "ink", "night", "indigo", "slate", "peri", "haze", "mist", "white", "aqua", "teal", "deep",
  "plum", "mauve", "coral", "peach", "cream", "amber", "red", "pinkl", "pinkm", "pinkd",
  "sky1", "sky2", "sky3", "sky4",
] as const;

export type Paint = (typeof PAINTS)[number];

/** Number that means "nothing painted here". */
export const NONE = 255;

const NUMBER = Object.fromEntries(PAINTS.map((name, i) => [name, i])) as Record<Paint, number>;
export const paintNumber = (name: Paint): number => NUMBER[name];

// Hour of the Thai day at which each palette is pure; between two of them the colours are mixed.
const LOOKS: readonly [hour: number, colours: string][] = [
  [4.6, "15122c 231f44 363268 4a4e89 5d6ca6 7a90c1 a6bbdf eef0fb 74cfd0 1d738c 173f60 472449 853f63 d45f66 f09c80 ffdca2 ffad45 c23049 d9cdea b9a8d6 9285c0 232c63 2f3c7a 3f5291 566fac"],
  [6.3, "262446 3a3866 545590 7075b0 8f99cb b0bde0 cfdaf0 fff6f3 90dedc 2d8d9d 2a5c7e 5f3a62 a35a78 e67a72 fbae90 ffe4b4 ffb95a d4424f ffe3d8 fbbfb6 dca0b8 5a78b8 8ea3d2 d9bccb ffd0b0"],
  [8.2, "312e55 4a4a7e 6a6fa9 8898cc a4b9e2 c0d3f0 dce9fa fffefa 9fe8e2 35a3aa 35749a 7d4768 bc6780 f08874 ffbb96 ffebc6 ffc35f df4752 ffffff f1edf8 d9def3 6cabe2 8cc4ee b4dcf5 e2f2f8"],
  [14.6, "312e55 4a4a7e 6a6fa9 8898cc a4b9e2 c0d3f0 dce9fa fffefa 9fe8e2 35a3aa 35749a 7d4768 bc6780 f08874 ffbb96 ffebc6 ffc35f df4752 ffffff f1edf8 d9def3 6cabe2 8cc4ee b4dcf5 e2f2f8"],
  [16.6, "33294a 4b3c66 6b5488 8d74a4 b396b8 d6b3c3 f0cfcf fff1dc 9fe0d0 3b9696 386a80 74405c b55f6b ee8466 ffb585 ffe4ae ffb54a d84449 fff0da ffd2b4 f2a893 6b8fc8 9db0d2 e3c3bd ffd59a"],
  [17.9, "231b40 382c5c 523f82 6f559c 9470b0 bb8fc0 e0b4d0 ffe6ea 86d5d5 2a8496 28567c 5e2f5c a64c70 e6706a fb9f82 ffdca6 ffb24e d43c50 ffd3cf ff9f9f dc6f93 4a4590 8158a6 d8709a ff9f80"],
  [19.2, "1c1836 2d2852 443f7c 5a5f9f 6f80bd 8da4d6 b9cdee fcf9ff 7edcd9 23849a 1d4f72 542b55 994a70 e0696c f7a688 ffe0ab ffb54f d23a50 fddfe9 f6b4c6 e08fae 3a4a90 4b61a6 617dbb 7d9ccd"],
  [22.6, "1c1836 2d2852 443f7c 5a5f9f 6f80bd 8da4d6 b9cdee fcf9ff 7edcd9 23849a 1d4f72 542b55 994a70 e0696c f7a688 ffe0ab ffb54f d23a50 fddfe9 f6b4c6 e08fae 3a4a90 4b61a6 617dbb 7d9ccd"],
  [24.4, "15122c 231f44 363268 4a4e89 5d6ca6 7a90c1 a6bbdf eef0fb 74cfd0 1d738c 173f60 472449 853f63 d45f66 f09c80 ffdca2 ffad45 c23049 d9cdea b9a8d6 9285c0 232c63 2f3c7a 3f5291 566fac"],
];

const TABLE = LOOKS.map(([hour, colours]) => ({
  hour,
  rgb: colours.split(" ").map((hex) => [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16))),
}));

/** The palette at an hour of the day (0 to 24), as RGBA bytes for a 256 x 1 texture. */
export function paletteAt(hour: number, out = new Uint8Array(1024)): Uint8Array<ArrayBuffer> {
  const at = hour < TABLE[0].hour ? hour + 24 : hour;
  let next = TABLE.findIndex((look) => look.hour > at);
  // After the last look the night simply lasts until the first one of the next day.
  const a = TABLE[next === -1 ? TABLE.length - 1 : Math.max(0, next - 1)];
  if (next === -1) next = 0;
  const b = TABLE[next];
  const span = (b.hour - a.hour + 24) % 24 || 24;
  const raw = Math.min(1, Math.max(0, ((at - a.hour + 24) % 24) / span));
  const mix = raw * raw * (3 - 2 * raw);
  for (let i = 0; i < PAINTS.length; i++) {
    for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round(a.rgb[i][c] + (b.rgb[i][c] - a.rgb[i][c]) * mix);
    out[i * 4 + 3] = 255;
  }
  return out;
}
