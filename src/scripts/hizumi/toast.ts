// A short notice in the style of a ship announcement (unlocks, new names). One at a time, polite
// live region, closes by itself after a while or with its button.
const SHOW_MS = 7000;

export const TOAST_EVENT = "hzm:toast";

export function showToast(title: string, body: string): void {
  document.querySelector(".hz-toast")?.remove();
  const toast = document.createElement("div");
  toast.className = "hz-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");

  const chime = document.createElement("span");
  chime.className = "hz-toast__chime";
  chime.setAttribute("aria-hidden", "true");
  chime.textContent = "PA";

  const text = document.createElement("div");
  text.className = "hz-toast__text";
  const strong = document.createElement("strong");
  strong.textContent = title;
  const span = document.createElement("span");
  span.textContent = body;
  text.append(strong, span);

  const close = document.createElement("button");
  close.type = "button";
  close.className = "hz-icon-btn";
  close.setAttribute("aria-label", "ปิดประกาศ");
  close.textContent = "×";
  close.addEventListener("click", () => toast.remove());

  toast.append(chime, text, close);
  document.body.append(toast);
  window.dispatchEvent(new CustomEvent(TOAST_EVENT));
  window.setTimeout(() => toast.remove(), SHOW_MS);
}
