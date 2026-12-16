// js/quick.js
// إضافة سريعة للسلة من كارت القطعة (اختيار المقاس مباشرة). بيشتغل بأول لون عنده مخزون.
import { addToCart } from "./cart.js";
import { getProducts } from "./shell.js";
import { sizesFor } from "./firebase.js";
import { esc, sizeLabel } from "./utils.js";

export function quickHtml(p) {
  const cols = (p && p.colors) || [];
  const SIZES = sizesFor(p);
  const ci = cols.findIndex(c => SIZES.some(s => Number(c.stock && c.stock[s]) > 0));
  if (ci < 0) return "";
  const c = cols[ci];
  const btns = SIZES.filter(s => Number(c.stock[s]) > 0)
    .map(s => `<button type="button" class="q-size" data-qs data-p="${esc(p.id)}" data-c="${ci}" data-s="${s}" aria-label="${esc(sizeLabel(s))}">${esc(sizeLabel(s))}</button>`)
    .join("");
  return `<div class="p-quick"><span class="q-lbl">إضافة سريعة</span>${btns}</div>`;
}

document.addEventListener("click", e => {
  const b = e.target instanceof Element ? e.target.closest("[data-qs]") : null;
  if (!b) return;
  e.preventDefault();
  e.stopPropagation();
  const p = getProducts().find(x => x.id === b.dataset.p);
  const color = p && (p.colors || [])[Number(b.dataset.c)];
  if (p && color) addToCart({ product: p, color, size: b.dataset.s, qty: 1 });
});
