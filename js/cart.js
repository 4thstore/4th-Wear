// js/cart.js
import { $, $$, esc, money, toast, colorImage, sizeLabel, ONE_SIZE, NO_COLOR } from "./utils.js";

const STORAGE_KEY = "4th_cart_v1";

let cart = loadCart();
let settings = { freeMinItems: 2 };
let lastProducts = [];
let shownKeys = new Set();
let lastCount = null;
let bound = false;

/* ---------- Storage ---------- */
function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    // لو نفس القطعة/اللون/المقاس اتكرر (بيانات قديمة)، الكميات بتتجمع في سطر واحد
    const merged = new Map();
    for (const i of list) {
      if (!(i && i.key && i.productId && i.colorName && i.size && Number(i.qty) > 0)) continue;
      const prev = merged.get(i.key);
      if (prev) prev.qty = Number(prev.qty) + Number(i.qty);
      else merged.set(i.key, { ...i });
    }
    return [...merged.values()];
  } catch (err) {
    console.error("cart load", err);
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch (err) {
    console.error("cart save", err);
  }
}

function keyOf(productId, colorName, size) {
  return `${productId}|${colorName}|${size}`;
}

/* ---------- Stock helpers ---------- */
// null = products not synced yet, 0 = not available anymore
function stockOfItem(item) {
  const p = lastProducts.find(x => x.id === item.productId);
  if (!p) return null;
  if (p.active === false) return 0;
  const c = (p.colors || []).find(x => x.name === item.colorName);
  if (!c) return 0;
  return Number(c.stock?.[item.size] || 0);
}

function totals() {
  const count = cart.reduce((n, i) => n + Number(i.qty), 0);
  const subtotal = cart.reduce((n, i) => n + Number(i.price) * Number(i.qty), 0);
  return { count, subtotal };
}

/* ---------- Public API ---------- */
export function getCart() {
  return cart.map(i => ({ ...i }));
}

export function setCartSettings(s) {
  settings = { ...settings, ...(s || {}) };
  render();
}

// product: full product object (with id, colors, price...)
// color: one color object from product.colors
export function addToCart({ product, color, size, qty = 1 }) {
  const amount = Math.max(1, Number(qty) || 1);
  const stock = Number(color?.stock?.[size] || 0);

  if (stock <= 0) {
    toast(size === ONE_SIZE ? "القطعة دي خلصت" : "المقاس ده خلص", "err");
    return false;
  }

  const key = keyOf(product.id, color.name, size);
  const existing = cart.find(i => i.key === key);
  const current = existing ? Number(existing.qty) : 0;

  if (current + amount > stock) {
    toast(size === ONE_SIZE
      ? `المتاح ${stock} قطعة بس`
      : current > 0
        ? `المتاح ${stock} قطعة بس من المقاس ده (عندك ${current} في السلة)`
        : `المتاح ${stock} قطعة بس من المقاس ده`, "err");
    return false;
  }

  if (existing) {
    existing.qty = current + amount;
    existing.price = Number(product.price) || 0;
    existing.name = product.name;
    existing.code = product.code || "";
    existing.image = colorImage(color, 200) || existing.image;
  } else {
    cart.push({
      key,
      productId: product.id,
      name: product.name,
      code: product.code || "",
      price: Number(product.price) || 0,
      colorName: color.name,
      colorHex: color.hex || "#111111",
      image: colorImage(color, 200),
      size,
      qty: amount
    });
  }

  saveCart();
  render();
  window.dispatchEvent(new CustomEvent("cart:add", {
    detail: { id: product.id, name: product.name, price: Number(product.price) || 0, qty: amount }
  }));
  toast("اتضافت للسلة", "ok");
  return true;
}

export function clearCart() {
  cart = [];
  saveCart();
  render();
}

// all: array of all products (from the live listener)
// Removes items that are gone, caps quantities at stock,
// and refreshes name, price, and image from the latest data.
export function syncCart(all, { prune = true } = {}) {
  if (Array.isArray(all)) lastProducts = all;

  // بيانات الكاش ممكن تكون قديمة: نحدّث بيها بس، ومانشيلش حاجة من السلة غير لما السيرفر يأكد
  if (!prune) {
    render();
    return;
  }

  const byId = new Map(lastProducts.map(p => [p.id, p]));
  const before = cart.length;
  const beforeJson = JSON.stringify(cart);
  const next = [];

  for (const item of cart) {
    const p = byId.get(item.productId);
    if (!p || p.active === false) continue;

    const color = (p.colors || []).find(c => c.name === item.colorName);
    if (!color) continue;

    const stock = Number(color.stock?.[item.size] || 0);
    if (stock <= 0) continue;

    next.push({
      ...item,
      name: p.name || item.name,
      code: p.code || item.code || "",
      price: Number(p.price) || 0,
      colorHex: color.hex || item.colorHex,
      image: colorImage(color, 200) || item.image,
      qty: Math.min(Number(item.qty), stock)
    });
  }

  cart = next;

  if (JSON.stringify(cart) !== beforeJson) saveCart();

  const removed = before - cart.length;
  if (removed > 0) {
    toast(`اتشال ${removed} صنف من السلة لأنه مبقاش متاح`, "err");
  }

  render();
}

/* ---------- Item actions ---------- */
function removeItem(key) {
  cart = cart.filter(i => i.key !== key);
  saveCart();
  render();
}

function changeQty(key, delta) {
  const item = cart.find(i => i.key === key);
  if (!item) return;

  const next = Number(item.qty) + delta;
  if (next <= 0) {
    removeItem(key);
    return;
  }

  const stock = stockOfItem(item);
  if (stock !== null && next > stock) {
    toast(item.size === ONE_SIZE ? `المتاح ${stock} قطعة بس` : `المتاح ${stock} قطعة بس من المقاس ده`, "err");
    return;
  }

  item.qty = next;
  saveCart();
  render();
}

/* ---------- Rendering ---------- */
function itemHtml(i, isNew) {
  const stock = stockOfItem(i);
  const atMax = stock !== null && Number(i.qty) >= stock;
  const animStyle = isNew ? "" : ' style="animation:none"';

  const img = i.image
    ? `<img class="ci-img" src="${esc(i.image)}" alt="${esc(i.name)}">`
    : `<div class="ci-img"></div>`;

  return `
    <div class="cart-item" data-key="${esc(i.key)}"${animStyle}>
      ${img}
      <div class="ci-info">
        <div class="ci-name">${esc(i.name)}</div>
        <div class="ci-meta">
          ${i.colorName === NO_COLOR ? "" : `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${esc(i.colorHex)};margin-inline-end:4px;vertical-align:middle"></span>${esc(i.colorName)}`}${i.colorName === NO_COLOR || i.size === ONE_SIZE ? "" : " · "}${i.size === ONE_SIZE ? "" : `<span class="ci-size">${esc(sizeLabel(i.size))}</span>`}
        </div>
        <div class="ci-meta">${money(i.price)}</div>
        <div class="ci-ctrl">
          <div class="qty small">
            <button type="button" data-act="dec" aria-label="قلل" ${Number(i.qty) <= 1 ? "disabled" : ""}>−</button>
            <span>${Number(i.qty)}</span>
            <button type="button" data-act="inc" aria-label="زود" ${atMax ? "disabled" : ""}>+</button>
          </div>
          <button type="button" class="ci-remove" data-act="remove" aria-label="احذف">× حذف</button>
        </div>
      </div>
    </div>`;
}

function render() {
  const { count, subtotal } = totals();

  // Drawer items
  const box = $("#cartItems");
  if (box) {
    if (!cart.length) {
      box.innerHTML = `<div class="empty">السلة فاضية دلوقتي</div>`;
      shownKeys = new Set();
    } else {
      const fresh = new Set(cart.map(i => i.key));
      box.innerHTML = cart.map(i => itemHtml(i, !shownKeys.has(i.key))).join("");
      shownKeys = fresh;
    }
  }

  // Subtotal (shipping is decided at checkout)
  const totalEl = $("#cartTotal");
  if (totalEl) totalEl.textContent = money(subtotal);

  // Free shipping note + progress bar
  const note = $("#shipNote");
  if (note) {
    const min = Number(settings.freeMinItems) || 2;
    const done = count >= min;
    const need = Math.max(0, min - count);
    const msg = done
      ? "الشحن مجاني ✓"
      : need === 1 ? "أضف قطعة كمان والشحن يبقى مجاني" : `أضف ${need} قطعة كمان والشحن يبقى مجاني`;
    note.innerHTML = `<span class="ship-msg">${msg}</span><span class="ship-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${min}" aria-valuenow="${Math.min(count, min)}"><i style="width:${Math.min(100, Math.round(count / min * 100))}%"></i></span>`;
    note.classList.toggle("free", done);
  }

  // Checkout button
  const co = $("#checkoutBtn");
  if (co) co.disabled = count === 0;

  // Header badges
  $$("[data-cart-count]").forEach(el => {
    el.textContent = count;
    el.classList.toggle("is-zero", count === 0);
    if (lastCount !== null && count !== lastCount) {
      el.classList.remove("bump");
      void el.offsetWidth;
      el.classList.add("bump");
    }
  });
  lastCount = count;

  window.dispatchEvent(new CustomEvent("cart:change", {
    detail: { count, subtotal }
  }));
}

/* ---------- Init ---------- */
// Called by shell.js after the header and drawer are in the page.
export function initCart() {
  if (!bound) {
    bound = true;

    // Delegated clicks, so it works even if the drawer content is re-rendered
    document.addEventListener("click", e => {
      const btn = e.target.closest("#cartItems [data-act]");
      if (!btn) return;
      const row = btn.closest("[data-key]");
      if (!row) return;
      const key = row.dataset.key;
      const act = btn.dataset.act;

      if (act === "inc") changeQty(key, 1);
      else if (act === "dec") changeQty(key, -1);
      else if (act === "remove") removeItem(key);
    });

    // Keep other open tabs in sync
    window.addEventListener("storage", e => {
      if (e.key === STORAGE_KEY) {
        cart = loadCart();
        render();
      }
    });
  }

  render();
}