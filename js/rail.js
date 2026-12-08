// js/rail.js
// صف منتجات أفقي: سوايب على الموبايل، سحب بالماوس + أسهم + شريط تقدّم على الكمبيوتر.
// بيشتغل مع RTL/LTR تلقائيًا (الأسهم والشريط بيتقلبوا لوحدهم).
import { setHtml, observeReveal } from "./utils.js";

const ARROW = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;
const isRtl = () => document.documentElement.dir === "rtl";

/**
 * cardsHtml: كروت المنتجات (a.p-card ...) بدون .reveal على الكارت نفسه
 * id: معرّف ثابت عشان مكان السكرول يتحفظ لو الرسم اتعاد
 * count: عدد الكروت (لو أكتر من اللي ظاهر نعرض جزء من الكارت اللي بعده كإشارة)
 */
export function railHtml(cardsHtml, id, count = 0) {
  const visD = count > 4 ? 4.35 : 4;
  const visM = count > 2 ? 2.25 : 2;
  return `
    <div class="rail reveal" data-rail="${id}" style="--vis-d:${visD};--vis-m:${visM}">
      <button type="button" class="rail-btn prev" data-rail-dir="-1" aria-label="السابق" tabindex="-1">${ARROW}</button>
      <div class="rail-track feat-grid" tabindex="0" role="region" aria-label="products">${cardsHtml}</div>
      <button type="button" class="rail-btn next" data-rail-dir="1" aria-label="التالي" tabindex="-1">${ARROW}</button>
      <div class="rail-bar" aria-hidden="true"><i></i></div>
    </div>`;
}

/* ---------- تحديث الأسهم وشريط التقدّم ---------- */
function update(rail) {
  const t = rail.querySelector(".rail-track");
  if (!t) return;
  const max = t.scrollWidth - t.clientWidth;
  const scrollable = max > 4;
  rail.classList.toggle("is-scrollable", scrollable);
  if (!scrollable) return;

  const pos = Math.min(1, Math.max(0, Math.abs(t.scrollLeft) / max));   // RTL: scrollLeft سالب، فبناخد القيمة المطلقة
  const w = Math.max(14, (t.clientWidth / t.scrollWidth) * 100);
  const thumb = rail.querySelector(".rail-bar i");
  if (thumb) {
    thumb.style.width = w + "%";
    thumb.style.insetInlineStart = (pos * (100 - w)) + "%";
  }
  rail.classList.toggle("at-start", pos < 0.01);
  rail.classList.toggle("at-end", pos > 0.99);
}

const queued = new Set();
function queue(rail) {
  if (queued.has(rail)) return;
  queued.add(rail);
  requestAnimationFrame(() => { queued.delete(rail); update(rail); });
}

export function initRails(root = document) {
  root.querySelectorAll(".rail").forEach(r => {
    update(r);
    // الصور بتتحمّل متأخر وبتغيّر العرض
    r.querySelectorAll("img").forEach(img => {
      if (!img.complete) img.addEventListener("load", () => queue(r), { once: true });
    });
  });
}

/* ---------- رسم من غير ما نخسر مكان السكرول أو نخبّي حاجة ---------- */
export function setRailHtml(el, html) {
  if (!el) return false;
  const saved = {};
  el.querySelectorAll(".rail[data-rail]").forEach(r => {
    const t = r.querySelector(".rail-track");
    if (t) saved[r.dataset.rail] = t.scrollLeft;
  });
  const changed = setHtml(el, html);
  if (!changed) return false;

  // أي صف كان ظاهر قبل كده يفضل ظاهر على طول
  el.querySelectorAll(".rail[data-rail]").forEach(r => {
    const t = r.querySelector(".rail-track");
    if (t && saved[r.dataset.rail] != null) t.scrollLeft = saved[r.dataset.rail];
  });
  observeReveal(el);
  initRails(el);
  return true;
}

/* ---------- الأسهم ---------- */
document.addEventListener("click", e => {
  const b = e.target instanceof Element ? e.target.closest("[data-rail-dir]") : null;
  if (!b) return;
  e.preventDefault();
  const t = b.closest(".rail").querySelector(".rail-track");
  const dir = Number(b.dataset.railDir) * (isRtl() ? -1 : 1);   // RTL: التالي = ناحية الشمال
  t.scrollBy({ left: dir * Math.max(240, t.clientWidth * 0.85), behavior: "smooth" });
});

/* ---------- سكرول (capture لأن السكرول مش بيعمل bubble) ---------- */
document.addEventListener("scroll", e => {
  const t = e.target;
  if (t instanceof Element && t.classList.contains("rail-track")) queue(t.closest(".rail"));
}, true);

window.addEventListener("resize", () => document.querySelectorAll(".rail").forEach(queue));
window.addEventListener("load", () => initRails(document));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => initRails(document));

/* ---------- سحب بالماوس (الكمبيوتر) ---------- */
let drag = null;

document.addEventListener("pointerdown", e => {
  if (e.pointerType !== "mouse" || e.button !== 0) return;
  const t = e.target instanceof Element ? e.target.closest(".rail-track") : null;
  if (!t || t.scrollWidth - t.clientWidth <= 4) return;
  drag = { t, x: e.clientX, left: t.scrollLeft, moved: false, id: e.pointerId };
});

document.addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) < 6) return;
  if (!drag.moved) {
    drag.moved = true;
    drag.t.classList.add("dragging");     // بيقفل الـsnap أثناء السحب عشان يبقى ناعم
    try { drag.t.setPointerCapture(drag.id); } catch (err) {}
  }
  drag.t.scrollLeft = drag.left - dx;
});

function endDrag(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const { t, moved } = drag;
  drag = null;
  if (!moved) return;
  // نمنع الضغطة اللي بعد السحب من فتح الكارت
  const stop = ev => { ev.preventDefault(); ev.stopPropagation(); };
  t.addEventListener("click", stop, { capture: true, once: true });
  setTimeout(() => t.removeEventListener("click", stop, true), 0);
  // نرجّع الـsnap بعد ما السحب يخلص (المتصفح بيثبّت على أقرب كارت)
  requestAnimationFrame(() => t.classList.remove("dragging"));
}
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);

// منع سحب الصور/اللينكات الافتراضي جوه الصف
document.addEventListener("dragstart", e => {
  if (e.target instanceof Element && e.target.closest(".rail-track")) e.preventDefault();
});

/* ---------- كيبورد ---------- */
document.addEventListener("keydown", e => {
  const t = e.target instanceof Element ? e.target.closest(".rail-track") : null;
  if (!t || t !== e.target) return;
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  e.preventDefault();
  const dir = e.key === "ArrowRight" ? 1 : -1;
  t.scrollBy({ left: dir * t.clientWidth * 0.6, behavior: "smooth" });
});
