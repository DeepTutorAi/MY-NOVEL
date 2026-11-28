// The newspaper (components/hizumi/Newspaper.astro).
//
// - Every photograph prints as halftone over its greyscale source when it comes into view; the
//   source <img> stays underneath as the no-script and failed-load picture.
// - The loupe redraws the dots at three times the detail (it does not enlarge pixels). On the launch
//   edition's pier photograph it reads a second print of the same frame, in which someone stands at
//   the bow rail who is not in the printed picture.
// - A headline folds the paper down to its story (a modal <dialog>).
// - On the home page the sheet prints itself once (press run), and a reader who has finished chapter
//   12 can stop the press to print the later edition ([data-stop-press]).
// Motion follows the console switch and prefers-reduced-motion: without it, everything is printed.
import { samplerFor, screenDots, type Dot, type Sampler } from "./halftone-core";
import { motionAllowed } from "./settings-core";

const PITCH = 4.5;
const LOUPE_SCALE = 3;
const LOUPE_RADIUS = 66;
const PAPER = "#e9e7e1";
const INK = "#121317";
const PRINT_MS = 1100;

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

const moving = () => motionAllowed(store, window.matchMedia("(prefers-reduced-motion: reduce)").matches);

const images = new Map<string, Promise<HTMLImageElement>>();
const loadImage = (src: string) => {
  let pending = images.get(src);
  if (!pending) {
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`could not load ${src}`));
      img.src = src;
    });
    images.set(src, pending);
  }
  return pending;
};

const sampleImage = (img: HTMLImageElement, width: number, height: number): Sampler => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return () => 1;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return samplerFor(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
};

const drawDots = (ctx: CanvasRenderingContext2D, dots: readonly Dot[], from: number, to: number) => {
  ctx.fillStyle = INK;
  ctx.beginPath();
  for (let i = from; i < to; i += 1) {
    const dot = dots[i];
    ctx.moveTo(dot.x + dot.r, dot.y);
    ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
  }
  ctx.fill();
};

interface PlateState {
  printed: boolean;
  width: number;
  height: number;
}

function printPlate(plate: HTMLElement, animate: boolean): void {
  const source = plate.querySelector<HTMLImageElement>("img[data-halftone-src]");
  const canvas = plate.querySelector<HTMLCanvasElement>("canvas[data-halftone]");
  if (!source || !canvas) return;
  void loadImage(source.currentSrc || source.src).then(
    (img) => {
      const width = plate.clientWidth;
      const height = plate.clientHeight;
      if (width === 0 || height === 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, width, height);
      const dots = screenDots(width, height, PITCH, sampleImage(img, width, height));
      plate.classList.add("is-printed");
      (plate as HTMLElement & { hzPlate?: PlateState }).hzPlate = { printed: true, width, height };
      if (!animate) {
        drawDots(ctx, dots, 0, dots.length);
        return;
      }
      const start = performance.now();
      let drawn = 0;
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / PRINT_MS);
        const edge = progress * (height + PITCH * 2);
        let upto = drawn;
        while (upto < dots.length && dots[upto].y <= edge) upto += 1;
        drawDots(ctx, dots, drawn, upto);
        drawn = upto;
        if (progress < 1) requestAnimationFrame(step);
        else drawDots(ctx, dots, drawn, dots.length);
      };
      requestAnimationFrame(step);
    },
    (error: unknown) => console.warn("[hizumi press] the photograph stays unprinted", error),
  );
}

function bindLoupe(plate: HTMLElement): void {
  const loupe = plate.querySelector<HTMLCanvasElement>("canvas[data-loupe]");
  const source = plate.querySelector<HTMLImageElement>("img[data-halftone-src]");
  if (!loupe || !source) return;
  const size = LOUPE_RADIUS * 2;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  loupe.width = Math.round(size * dpr);
  loupe.height = Math.round(size * dpr);
  const ctx = loupe.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let fine: Sampler | null = null;
  let fineFor = "";
  let at = { x: plate.clientWidth / 2, y: plate.clientHeight / 2 };

  const ensureSampler = async () => {
    const key = `${plate.clientWidth}x${plate.clientHeight}`;
    if (fine && fineFor === key) return fine;
    const src = plate.dataset.warpSrc || source.currentSrc || source.src;
    const img = await loadImage(src);
    fine = sampleImage(img, plate.clientWidth * LOUPE_SCALE, plate.clientHeight * LOUPE_SCALE);
    fineFor = key;
    return fine;
  };

  const render = async () => {
    const sample = await ensureSampler();
    const x = Math.min(plate.clientWidth, Math.max(0, at.x));
    const y = Math.min(plate.clientHeight, Math.max(0, at.y));
    loupe.style.transform = `translate(${x - LOUPE_RADIUS}px, ${y - LOUPE_RADIUS}px)`;
    const originX = x * LOUPE_SCALE - LOUPE_RADIUS;
    const originY = y * LOUPE_SCALE - LOUPE_RADIUS;
    ctx.save();
    ctx.clearRect(0, 0, size, size);
    ctx.beginPath();
    ctx.arc(LOUPE_RADIUS, LOUPE_RADIUS, LOUPE_RADIUS, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, size, size);
    const dots = screenDots(size, size, PITCH, (dx, dy) => sample(originX + dx, originY + dy));
    drawDots(ctx, dots, 0, dots.length);
    ctx.restore();
  };

  const show = (x: number, y: number) => {
    at = { x, y };
    plate.classList.add("is-looking");
    void render();
  };
  const hide = () => plate.classList.remove("is-looking");

  plate.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse" || event.buttons > 0) {
      const box = plate.getBoundingClientRect();
      show(event.clientX - box.left, event.clientY - box.top);
    }
  });
  plate.addEventListener("pointerdown", (event) => {
    const box = plate.getBoundingClientRect();
    if (event.pointerType !== "mouse") plate.setPointerCapture(event.pointerId);
    show(event.clientX - box.left, event.clientY - box.top);
  });
  plate.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") hide();
  });
  plate.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "mouse") hide();
  });
  plate.addEventListener("keydown", (event) => {
    const moves: Record<string, [number, number]> = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] };
    if (event.key === "Escape") {
      hide();
      return;
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    show(at.x + move[0], at.y + move[1]);
  });
  plate.addEventListener("focus", () => show(at.x, at.y));
  plate.addEventListener("blur", hide);
}

function bindFold(section: HTMLElement): void {
  const dialog = section.querySelector<HTMLDialogElement>("dialog[data-fold-dialog]");
  const body = dialog?.querySelector<HTMLElement>("[data-fold-body]");
  if (!dialog || !body) return;
  let opener: HTMLElement | null = null;

  section.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("button[data-fold]");
    if (!button || !section.contains(button)) return;
    const story = button.closest<HTMLElement>("[data-story]");
    if (!story) return;
    const copy = story.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("canvas, [data-fold]").forEach((node) => {
      if (node instanceof HTMLButtonElement) node.replaceWith(document.createTextNode(node.textContent ?? ""));
      else node.remove();
    });
    copy.querySelectorAll("[tabindex]").forEach((node) => node.removeAttribute("tabindex"));
    copy.querySelectorAll("[role='group']").forEach((node) => node.removeAttribute("role"));
    body.replaceChildren(copy);
    opener = button;
    dialog.classList.toggle("is-folding", moving());
    dialog.showModal();
  });
  dialog.querySelector("[data-fold-close]")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => opener?.focus());
}

/** Prints every photograph of a sheet; `run` also runs the roller over the whole sheet first. */
function printSheet(section: HTMLElement, run: boolean): void {
  const animate = run && moving();
  section.classList.remove("is-waiting");
  if (animate) {
    section.classList.remove("is-running");
    void section.offsetWidth;
    section.classList.add("is-running");
    window.setTimeout(() => section.classList.remove("is-running"), PRINT_MS + 500);
  }
  const plates = Array.from(section.querySelectorAll<HTMLElement>("[data-plate]"));
  if (!("IntersectionObserver" in window)) {
    plates.forEach((plate) => printPlate(plate, false));
    return;
  }
  const watch = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        watch.unobserve(entry.target);
        printPlate(entry.target as HTMLElement, moving());
      }
    },
    { rootMargin: "200px 0px" },
  );
  plates.forEach((plate) => watch.observe(plate));
}

function bindSection(section: HTMLElement, run: boolean): void {
  if (section.dataset.bound === "true") return;
  section.dataset.bound = "true";
  section.style.setProperty("--hz-sheet-height", `${section.offsetHeight}px`);
  if (run && "IntersectionObserver" in window) {
    // The press runs when the reader reaches the paper, not while they are still on the title;
    // until then the sheet is blank paper.
    if (moving()) section.classList.add("is-waiting");
    const waiting = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        waiting.disconnect();
        printSheet(section, true);
      },
      { threshold: 0.12 },
    );
    waiting.observe(section);
  } else {
    printSheet(section, run);
  }
  section.querySelectorAll<HTMLElement>("[data-plate]").forEach(bindLoupe);
  bindFold(section);
}

function bindStopPress(): void {
  const button = document.querySelector<HTMLButtonElement>("[data-stop-press]");
  const status = document.querySelector<HTMLElement>("[data-press-status]");
  const template = document.querySelector<HTMLTemplateElement>("template[data-press-template='aftermath']");
  const launch = document.querySelector<HTMLElement>("section[data-press][data-edition='launch']");
  if (!button || !template || !launch) return;
  let later: HTMLElement | null = null;
  button.addEventListener("click", () => {
    const showingLaunch = launch.isConnected;
    if (showingLaunch) {
      later ??= template.content.firstElementChild?.cloneNode(true) as HTMLElement | null;
      if (!later) return;
      launch.replaceWith(later);
      later.dataset.bound = "";
      bindSection(later, true);
    } else if (later) {
      later.replaceWith(launch);
      printSheet(launch, true);
    }
    const nowLater = !launch.isConnected;
    button.setAttribute("aria-pressed", String(nowLater));
    button.querySelector("[data-stop-label]")!.textContent = nowLater ? "พิมพ์ฉบับวันเปิดตัวอีกครั้ง" : "หยุดแท่นพิมพ์ · พิมพ์ฉบับล่าสุด";
    if (status) status.textContent = nowLater ? "พิมพ์ฉบับหลังเหตุการณ์แล้ว" : "พิมพ์ฉบับวันเปิดตัวแล้ว";
  });
}

export function setupPress(): void {
  const sections = Array.from(document.querySelectorAll<HTMLElement>("section[data-press]"));
  for (const section of sections) bindSection(section, section.dataset.context === "home");
  bindStopPress();
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>("[data-plate].is-printed").forEach((plate) => printPlate(plate, false));
    }, 200);
  });
}
