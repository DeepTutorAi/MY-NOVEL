// A canvas that lies on the page and scrolls with it, a little larger than the window, so the browser
// moves it between two frames and what stands beside page elements never slips against them. It sits on
// the theme's track ([data-hub-track], at the top of the document) and stays inside the page's length.

/** How far the canvas reaches past the window above and below, in page px. */
export const MARGIN = 72;

export interface PageCanvas {
  /** For StageSpec.frame: measures the page and sizes the canvas. */
  frame(): { w: number; h: number };
  /** The page may have a new length. */
  measure(): void;
  /** Puts the canvas where the reader is; call once per drawn frame. Returns the page y of its top edge. */
  place(scroll: number): number;
  readonly width: number;
  readonly height: number;
  readonly pageHeight: number;
}

export function createPageCanvas(canvas: HTMLCanvasElement, root: HTMLElement): PageCanvas {
  const html = document.documentElement;
  let width = 0;
  let height = 0;
  let pageHeight = 0;
  let top = Number.NaN;
  return {
    get width() {
      return width;
    },
    get height() {
      return height;
    },
    get pageHeight() {
      return pageHeight;
    },
    frame() {
      const ratio = devicePixelRatio || 1;
      pageHeight = html.scrollHeight;
      width = root.clientWidth;
      // Whole device pixels, so the picture is never resampled on its way to the screen.
      height = Math.min(Math.ceil((innerHeight + 2 * MARGIN) * ratio) / ratio, pageHeight);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      return { w: width, h: height };
    },
    measure() {
      pageHeight = html.scrollHeight;
    },
    place(scroll) {
      const ratio = devicePixelRatio || 1;
      const next = Math.round(Math.min(Math.max(0, scroll - MARGIN), Math.max(0, pageHeight - height)) * ratio) / ratio;
      if (next !== top) {
        top = next;
        canvas.style.transform = `translate3d(0, ${top}px, 0)`;
      }
      return top;
    },
  };
}
