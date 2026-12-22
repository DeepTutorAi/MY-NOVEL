// @ts-check
import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import remarkDirective from "remark-directive";
import { visit } from "unist-util-visit";
import { remarkHand } from "./src/plugins/remark-hand.mjs";
import { journalClassName } from "./src/plugins/remark-journal-kind.mjs";
import { SEA_CLOSED } from "./src/scripts/sea/seal-core.mjs";
import { sealSeaPages } from "./src/scripts/sea/seal-pages.mjs";
import { rehypeHizumiScenes, remarkHizumiScenes } from "./src/plugins/hizumi-scenes.mjs";
import { HIZUMI_CLOSED } from "./src/scripts/hizumi/seal-core.mjs";
import { sealHizumiPages } from "./src/scripts/hizumi/seal-pages.mjs";

const isGitHubPagesBuild = process.env.GITHUB_ACTIONS === "true";

// Every container directive (`:::`) in this project is an in-world "journal"
// box, of the kind named on its opening line (`{kind=elena|hand|print}`, see
// src/plugins/remark-journal-kind.mjs). Chapters author the fence in Thai
// (`:::สมุดบันทึก`); micromark does not treat the non-ASCII name as a directive
// name, so we match the container directive by node type rather than by name —
// this avoids Unicode-normalisation or empty-name parsing silently dropping the
// styling. If a non-journal container directive is ever introduced, special-case
// it by name here.
function remarkJournalDirective() {
  /** @param {any} tree @param {any} file */
  const transform = (tree, file) => {
    visit(tree, (node) => {
      if (node.type !== "containerDirective") {
        return;
      }

      const where = `${file?.path ?? "markdown"}:${node.position?.start.line ?? "?"}`;
      const data = node.data || (node.data = {});
      data.hName = "div";
      data.hProperties = { className: journalClassName(node.attributes, where) };
    });
  };

  return transform;
}

// Inline sentence-level emphasis directives (Quality Guard D4).
// Usage in chapter markdown: :clue[ข้อความ], :memory[...], :whisper[...],
// :danger[...], :cold-detail[...] → <span class="clue">…</span>
const EMPHASIS_TONES = new Set(["clue", "memory", "whisper", "danger", "cold-detail"]);

function remarkEmphasisDirective() {
  /** @param {any} tree */
  const transform = (tree) => {
    visit(tree, (node) => {
      if (node.type !== "textDirective" || !EMPHASIS_TONES.has(node.name)) {
        return;
      }

      const data = node.data || (node.data = {});
      data.hName = "span";
      data.hProperties = { className: [node.name] };
    });
  };

  return transform;
}

// remark-directive greedily reads ":NN" and "::NN" sequences as directives, so
// in-prose timestamps like "01:14am" or "3:14" get parsed as stray text/leaf
// directives and their text is dropped from the output. This plugin runs after
// the directive parser and turns any directive that is NOT one of our intended
// ones (the journal container, or the inline emphasis tones) back into the
// literal text the author wrote — restoring timestamps without touching any
// chapter file.

/** @param {any} node */
function directiveChildrenToText(node) {
  if (typeof node.value === "string") {
    return node.value;
  }
  if (Array.isArray(node.children)) {
    return node.children.map(directiveChildrenToText).join("");
  }
  return "";
}

function remarkNeutralizeStrayDirectives() {
  /** @param {any} tree */
  const transform = (tree) => {
    visit(tree, (node) => {
      if (node.type !== "textDirective" && node.type !== "leafDirective") {
        return;
      }
      // Keep the intentional inline directives (`:clue[...]` etc. and Lodge's `:hand[...]`).
      if (node.type === "textDirective" && (EMPHASIS_TONES.has(node.name) || node.name === "hand")) {
        return;
      }

      // Reconstruct the literal source: marker + name + optional [label].
      const marker = node.type === "leafDirective" ? "::" : ":";
      const label =
        Array.isArray(node.children) && node.children.length > 0
          ? `[${node.children.map(directiveChildrenToText).join("")}]`
          : "";

      node.type = "text";
      node.value = `${marker}${node.name ?? ""}${label}`;
      delete node.children;
      delete node.name;
      delete node.attributes;
      delete node.data;
    });
  };

  return transform;
}

function rehypeHeadingIds() {
  /** @param {any} tree */
  const transform = (tree) => {
    visit(tree, "element", (node) => {
      if (!/^h[1-6]$/.test(node.tagName) || !Array.isArray(node.children)) {
        return;
      }

      const lastChild = node.children[node.children.length - 1];
      if (lastChild?.type !== "text" || typeof lastChild.value !== "string") {
        return;
      }

      const match = lastChild.value.match(/\s+\{#([A-Za-z0-9_-]+)\}$/);
      if (!match) {
        return;
      }

      lastChild.value = lastChild.value.replace(/\s+\{#[A-Za-z0-9_-]+\}$/, "");
      node.properties = { ...(node.properties || {}), id: match[1] };
    });
  };

  return transform;
}

function rehypeStoryDividers() {
  /**
   * @param {any} tree
   * @param {any} file
   */
  const transform = (tree, file) => {
    const sourcePath = String(file?.path || file?.history?.[0] || "").replaceAll("\\", "/");
    const isTsukinomi = sourcePath.includes("/src/content/tsukinomi/sections/");
    const isSea = sourcePath.includes("/src/content/the-sea-that-hung-above-the-world/");
    const isKusabi = sourcePath.includes("/src/content/kusabi/");

    visit(tree, "element", (node) => {
      if (node.tagName !== "hr") {
        return;
      }

      if (isTsukinomi) {
        node.tagName = "div";
        node.properties = { className: ["tape-divider"], ariaHidden: "true" };
        node.children = [
          { type: "element", tagName: "span", properties: { className: ["tape-line"] }, children: [] },
          {
            type: "element",
            tagName: "span",
            properties: { className: ["tape-mark"] },
            children: [{ type: "text", value: "▶︎ ‖" }],
          },
          { type: "element", tagName: "span", properties: { className: ["tape-line"] }, children: [] },
        ];
        return;
      }

      if (isSea) {
        node.tagName = "div";
        node.properties = { className: ["current-divider"], ariaHidden: "true" };
        node.children = [
          { type: "element", tagName: "span", properties: { className: ["current-line"] }, children: [] },
          { type: "element", tagName: "span", properties: { className: ["current-drop"] }, children: [] },
          { type: "element", tagName: "span", properties: { className: ["current-line"] }, children: [] },
        ];
        return;
      }

      if (isKusabi) {
        node.tagName = "div";
        node.properties = { className: ["kusabi-divider"], ariaHidden: "true" };
        node.children = [
          { type: "element", tagName: "span", properties: { className: ["kusabi-line"] }, children: [] },
          {
            type: "element",
            tagName: "span",
            properties: { className: ["kusabi-mark"] },
            children: [{ type: "text", value: "✦" }],
          },
          { type: "element", tagName: "span", properties: { className: ["kusabi-line"] }, children: [] },
        ];
        return;
      }

      node.tagName = "div";
      node.properties = { className: ["rune-divider"], ariaHidden: "true" };
      node.children = [
        {
          type: "element",
          tagName: "svg",
          properties: {
            viewBox: "0 0 32 32",
            width: 32,
            height: 32,
            fill: "none",
          },
          children: [
            {
              type: "element",
              tagName: "path",
              properties: {
                d: "M16 4v24M9 10l7 6 6-9M16 18l7 5",
                stroke: "currentColor",
                strokeWidth: 1.5,
                strokeLinecap: "round",
                strokeLinejoin: "round",
              },
              children: [],
            },
          ],
        },
      ];
    });
  };

  return transform;
}

/** @param {any} node @returns {string} */
function hastText(node) {
  if (node.type === "text") {
    return node.value || "";
  }
  return Array.isArray(node.children) ? node.children.map(hastText).join("") : "";
}

/** @param {any} node @param {string} className */
function hasClass(node, className) {
  const value = node.properties?.className;
  return Array.isArray(value) ? value.includes(className) : value === className;
}

// Sea scene headings are written "## <time>: <title>" (e.g. "## เช้า: งาน").
// Split them into styled spans while keeping the real text for readers and
// screen readers, and give scenes and current dividers stable anchors
// (scene-N / part-N) so the chapter drawer can navigate chapters with or
// without "##" headings. Runs after rehypeStoryDividers (which creates the
// .current-divider nodes) and keeps ids set explicitly with {#id}. Exported
// for the unit test in src/scripts/sea/sea-ui-contract.test.ts.
/**
 * Kusabi prose: a paragraph holding only "◇" is a scene break, and a paragraph
 * holding only an image is a figure.
 */
export function rehypeKusabiProse() {
  /**
   * @param {any} tree
   * @param {any} file
   */
  const transform = (tree, file) => {
    const sourcePath = String(file?.path || file?.history?.[0] || "").replaceAll("\\", "/");
    if (!sourcePath.includes("/src/content/kusabi/")) return;
    visit(tree, "element", (node) => {
      if (node.tagName !== "p") return;
      const children = (node.children || []).filter((/** @type {any} */ child) => !(child.type === "text" && !child.value.trim()));
      if (children.length !== 1) return;
      const only = children[0];
      if (only.type === "text" && only.value.trim() === "◇") {
        node.tagName = "div";
        node.properties = { className: ["kusabi-divider"], ariaHidden: "true" };
        node.children = [
          { type: "element", tagName: "span", properties: { className: ["kusabi-line"] }, children: [] },
          { type: "element", tagName: "span", properties: { className: ["kusabi-mark"] }, children: [{ type: "text", value: "◇" }] },
          { type: "element", tagName: "span", properties: { className: ["kusabi-line"] }, children: [] },
        ];
      } else if (only.type === "element" && only.tagName === "img") {
        node.tagName = "figure";
        node.properties = { className: ["kusabi-figure"] };
      }
    });
  };

  return transform;
}

export function rehypeSeaScenes() {
  /**
   * @param {any} tree
   * @param {any} file
   */
  const transform = (tree, file) => {
    const sourcePath = String(file?.path || file?.history?.[0] || "").replaceAll("\\", "/");
    const isSea = sourcePath.includes("/src/content/the-sea-that-hung-above-the-world/");
    if (!isSea) {
      return;
    }

    let scene = 0;
    let part = 0;

    visit(tree, "element", (node) => {
      if (node.tagName === "div" && hasClass(node, "current-divider")) {
        part += 1;
        node.properties = { ...(node.properties || {}), id: `part-${part}` };
        return;
      }

      if (node.tagName !== "h2") {
        return;
      }

      scene += 1;
      const properties = node.properties || (node.properties = {});
      if (typeof properties.id !== "string") {
        properties.id = `scene-${scene}`;
      }
      const existing = Array.isArray(properties.className)
        ? properties.className
        : properties.className
          ? [properties.className]
          : [];
      properties.className = [...existing, "sea-scene"];

      const children = Array.isArray(node.children) ? node.children : [];
      const splitIndex = children.findIndex(
        (/** @type {any} */ child) => child.type === "text" && (child.value || "").includes(":"),
      );
      /** @param {any[]} nodes */
      const trimEdges = (nodes) => {
        const out = nodes.filter((child) => !(child.type === "text" && !child.value));
        const first = out[0];
        const last = out[out.length - 1];
        if (first?.type === "text") first.value = first.value.replace(/^\s+/, "");
        if (last?.type === "text") last.value = last.value.replace(/\s+$/, "");
        return out.filter((child) => !(child.type === "text" && !child.value));
      };
      /** @param {string} className @param {any[]} nodes */
      const span = (className, nodes) => ({
        type: "element",
        tagName: "span",
        properties: { className: [className] },
        children: nodes,
      });

      if (splitIndex < 0) {
        node.children = [span("sea-scene-title", trimEdges(children))];
        return;
      }

      const splitNode = children[splitIndex];
      const colon = splitNode.value.indexOf(":");
      const before = [
        ...children.slice(0, splitIndex),
        { type: "text", value: splitNode.value.slice(0, colon) },
      ];
      const after = [
        { type: "text", value: splitNode.value.slice(colon + 1) },
        ...children.slice(splitIndex + 1),
      ];
      const time = trimEdges(before);
      const title = trimEdges(after);
      if (hastText({ children: time }).trim() === "" || hastText({ children: title }).trim() === "") {
        node.children = [span("sea-scene-title", trimEdges(children))];
        return;
      }

      node.children = [
        span("sea-scene-time", time),
        span("sea-scene-sep", [{ type: "text", value: ": " }]),
        span("sea-scene-title", title),
      ];
    });

    // A mid-chapter POV line ("*POV: name — place*") directly under a scene
    // heading becomes an in-world plate. The "POV:" label is dropped; the
    // rest of the author's text is kept as written.
    /** @type {any} */
    let previous = null;
    for (const node of Array.isArray(tree.children) ? tree.children : []) {
      if (node.type === "text" && !(node.value || "").trim()) {
        continue;
      }
      if (
        previous?.tagName === "h2" &&
        hasClass(previous, "sea-scene") &&
        node.type === "element" &&
        node.tagName === "p"
      ) {
        const content = (node.children || []).filter(
          (/** @type {any} */ child) => !(child.type === "text" && !(child.value || "").trim()),
        );
        const em = content.length === 1 && content[0].type === "element" && content[0].tagName === "em" ? content[0] : null;
        const first = em?.children?.[0];
        if (first?.type === "text" && /^\s*POV:/.test(first.value || "")) {
          first.value = first.value.replace(/^\s*POV:\s*/, "");
          node.properties = { ...(node.properties || {}), className: ["sea-scene-plate"] };
          node.children = em.children;
        }
      }
      previous = node.type === "element" ? node : null;
    }
  };

  return transform;
}

// Thai drop caps via CSS `::first-letter` look broken when the opening
// paragraph is a single short line (a date stamp, a one-line sentence): the
// floated multi-line cap has no second line to sit beside, so it overhangs
// into the paragraph below ("วั" hanging crooked under the date). A cap can
// only sit flush against a paragraph that wraps to several lines. This plugin
// finds the first *substantial* top-level paragraph — one long enough to wrap —
// and tags it `has-dropcap`; short metadata/openers are left plain. The reader
// stylesheets target `> p.has-dropcap::first-letter` instead of `:first-of-type`.
const DROPCAP_MIN_CHARS = 64;

// `::first-letter` parts a Thai consonant from the vowels written beside it: the "เ"
// of "เครื่อง" is enlarged alone, the "า" of "ถ้า" is left to open the line. In the two
// stories that style caps, such an opening gets an element around the consonant, its
// marks and the vowels on either side instead.
const SIDE_VOWEL_ONSET =
  /^\s*["'“‘(]*(?:[เแโใไ][ก-ฮ][\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]*[ะาำ]?|[ก-ฮ][\u0E47-\u0E4E]*[ะาำ])/;
const DROPCAP_STORIES = /[\\/]content[\\/](?:lodge|tsukinomi)[\\/]/;

function rehypeOpeningDropcap() {
  /** @param {any} node @returns {number} */
  const textLength = (node) => {
    if (node.type === "text") {
      return (node.value || "").trim().length;
    }
    if (Array.isArray(node.children)) {
      let sum = 0;
      for (const child of node.children) {
        sum += textLength(child);
      }
      return sum;
    }
    return 0;
  };

  /** Wraps a side-vowel opening in place. @param {any} node @returns {boolean} */
  const wrapOnset = (node) => {
    const index = (node.children ?? []).findIndex((/** @type {any} */ child) => textLength(child) > 0);
    const child = node.children?.[index];
    if (!child) {
      return false;
    }
    if (child.type !== "text") {
      return wrapOnset(child);
    }
    const onset = SIDE_VOWEL_ONSET.exec(child.value)?.[0];
    if (!onset) {
      return false;
    }
    node.children.splice(
      index,
      1,
      {
        type: "element",
        tagName: "span",
        properties: { className: ["dropcap-onset"] },
        children: [{ type: "text", value: onset.trimStart() }],
      },
      { type: "text", value: child.value.slice(onset.length) },
    );
    return true;
  };

  /** @param {any} tree @param {any} file */
  const transform = (tree, file) => {
    if (!Array.isArray(tree.children)) {
      return;
    }

    for (const node of tree.children) {
      if (node.type !== "element" || node.tagName !== "p") {
        continue;
      }
      if (textLength(node) < DROPCAP_MIN_CHARS) {
        continue;
      }
      if (DROPCAP_STORIES.test(file?.path ?? "") && wrapOnset(node)) {
        break;
      }

      const properties = node.properties || (node.properties = {});
      const existing = Array.isArray(properties.className)
        ? properties.className
        : properties.className
          ? [properties.className]
          : [];
      properties.className = [...existing, "has-dropcap"];
      break;
    }
  };

  return transform;
}

// Source art stays in public/, where the author keeps every story's images, but must
// not ship: a direct URL would show the reveals and the pictures of the characters'
// future. The site only uses processed copies with neutral names.
const KUSABI_SOURCE_ART = ["characters", "extra", "home-hero.webp", "home-hero-v2.webp"];
const TSUKINOMI_SOURCE_ART = ["characters", "extra"];
const HIZUMI_SOURCE_ART = ["characters"];

function keepSourceArtOutOfBuild() {
  return {
    name: "keep-source-art-out-of-build",
    hooks: {
      /** @param {{ dir: URL }} options */
      "astro:build:done": async ({ dir }) => {
        const paths = [
          ...KUSABI_SOURCE_ART.map((path) => `assets/kusabi/images/${path}`),
          ...TSUKINOMI_SOURCE_ART.map((path) => `assets/tsukinomi/images/${path}`),
          ...HIZUMI_SOURCE_ART.map((path) => `assets/hizumi/images/${path}`),
        ];
        await Promise.all(paths.map((path) => rm(new URL(path, dir), { recursive: true, force: true })));
      },
    },
  };
}

// While Sea is closed, its pages reach the site only encrypted (scripts/sea/seal-core.mjs).
function sealClosedSea() {
  return {
    name: "seal-closed-sea",
    hooks: {
      /** @param {{ dir: URL, logger: { info(message: string): void, warn(message: string): void } }} options */
      "astro:build:done": async ({ dir, logger }) => {
        const seaDir = fileURLToPath(new URL("sea/", dir));
        if (!SEA_CLOSED) {
          await rm(new URL("gate/", new URL("sea/", dir)), { recursive: true, force: true });
          return;
        }
        const { pages, empty } = await sealSeaPages(seaDir, process.env.SEA_SITE_PASSWORD);
        if (empty) logger.warn(`SEA_SITE_PASSWORD is not set: ${pages} Sea pages ship with nothing to open.`);
        else logger.info(`Sealed ${pages} Sea pages.`);
      },
    },
  };
}

// While Hizumi is coming soon, its pages reach the site only encrypted (scripts/hizumi/seal-core.mjs).
function sealClosedHizumi() {
  return {
    name: "seal-closed-hizumi",
    hooks: {
      /** @param {{ dir: URL, logger: { info(message: string): void, warn(message: string): void } }} options */
      "astro:build:done": async ({ dir, logger }) => {
        const hizumiDir = new URL("hizumi/", dir);
        if (!HIZUMI_CLOSED) {
          await rm(new URL("gate/", hizumiDir), { recursive: true, force: true });
          return;
        }
        const { pages, empty } = await sealHizumiPages(fileURLToPath(hizumiDir), process.env.HIZUMI_SITE_PASSWORD);
        if (empty) logger.warn(`HIZUMI_SITE_PASSWORD is not set: ${pages} Hizumi pages ship with nothing to open.`);
        else logger.info(`Sealed ${pages} Hizumi pages.`);
      },
    },
  };
}

export default defineConfig({
  site: "https://deeptutorai.github.io",
  base: isGitHubPagesBuild ? "/MY-NOVEL" : "/",
  integrations: [keepSourceArtOutOfBuild(), sealClosedSea(), sealClosedHizumi()],
  markdown: {
    remarkPlugins: [
      remarkDirective,
      remarkJournalDirective,
      remarkEmphasisDirective,
      remarkHand,
      remarkHizumiScenes,
      remarkNeutralizeStrayDirectives,
    ],
    rehypePlugins: [
      rehypeHeadingIds,
      rehypeStoryDividers,
      rehypeKusabiProse,
      rehypeSeaScenes,
      rehypeHizumiScenes,
      rehypeOpeningDropcap,
    ],
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
