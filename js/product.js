// js/product.js
// صفحة القطعة: product.html?p=رقم_القطعة (&color=اسم_اللون)
// اللينك ده هو اللي بتنزله وتشاركه، ولما حد يدوس عليه بيفتح القطعة على طول.
import { $, esc, money, imgUrl, firstImage, secondImage, toast, openModal, waNum, watchLoad, loadErrorHtml, WHATSAPP_NUMBER, sizeLabel, isNoSize, ONE_SIZE } from "./utils.js";
import { railHtml, initRails } from "./rail.js";
import { sizesFor, db } from "./firebase.js";
import { initShell, subscribeProducts, subscribeCollections, subscribeSettings } from "./shell.js";
import { addToCart } from "./cart.js";
import { doc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { quickHtml } from "./quick.js";
import { sectionsOfProduct, primaryGender, sectionsOf, sectionName } from "./catalog.js";

initShell();
document.body.classList.add("pp-page");

const params = new URLSearchParams(location.search);
const productId = params.get("p") || "";
const wantedColor = params.get("color") || "";

let products = [];
let collections = [];
let settings = {};
let ready = { p: false, c: false, s: false };
let lastSig = "";
let built = false;
let selInit = false;
let viewed = false;

// ما اخترناه: اللون والمقاس والكمية والصورة الظاهرة. descDraft = اللي الأدمن بيكتبه في وضع التعديل.
const st = { color: null, size: null, qty: 1, img: 0, descDraft: null };

/* ---------- أيقونات ---------- */
const svg = (inner, cls = "") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const ICON = {
  share: `<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>`,
  zoom: `<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>`,
  prev: `<path d="M15 18l-6-6 6-6"/>`,
  next: `<path d="M9 18l6-6-6-6"/>`,
  cash: `<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>`,
  truck: `<path d="M1 6h13v10H1zM14 10h4l3 3v3h-7z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>`,
  box: `<path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/>`,
  close: `<path d="M18 6L6 18M6 6l12 12"/>`
};

// أيقونات أزرار عرض الصورة الكاملة
$("#ppLightbox [data-lb=close]").innerHTML = svg(ICON.close);
$("#ppLightbox [data-lb=prev]").innerHTML = svg(ICON.prev);
$("#ppLightbox [data-lb=next]").innerHTML = svg(ICON.next);

/* ---------- مساعدات ---------- */
const stockOf = (color, size) => Number(color?.stock?.[size] || 0);
const availOf = color => (color ? sizesFor(getProduct()).filter(s => stockOf(color, s) > 0) : []);
const getProduct = () => products.find(p => p.id === productId) || null;
const getColor = p => (p.colors || []).find(c => c.name === st.color) || (p.colors || [])[0] || null;
const isEditing = () => document.body.classList.contains("edit-mode");
const inIds = (sec, id) => !!sec && Array.isArray(sec.ids) && sec.ids.includes(id);

function discountPct(p) {
  const old = Number(p.oldPrice) || 0;
  const price = Number(p.price) || 0;
  return old > price && price > 0 ? Math.round((1 - price / old) * 100) : 0;
}

// لينك القطعة (ومعاه اللون لو القطعة فيها أكتر من لون)
function productUrl(p, color) {
  const u = new URL("product.html", location.href);
  u.search = "";
  u.hash = "";
  u.searchParams.set("p", p.id);
  if (color && (p.colors || []).length > 1) u.searchParams.set("color", color.name);
  return u.href;
}

function syncUrl(p) {
  try {
    const next = productUrl(p, getColor(p));
    if (next !== location.href) history.replaceState(null, "", next);
  } catch (e) {}
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0;top:0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e2) {}
    ta.remove();
    return ok;
  }
}

function currentImgs(p) {
  const color = getColor(p);
  return ((color && color.images) || [])
    .map(i => ({ big: imgUrl(i, 1200), small: imgUrl(i, 200) }))
    .filter(x => x.big);
}

/* ---------- اختيار اللون والمقاس ---------- */
function syncSize(color) {
  const av = availOf(color);
  if (st.size && !av.includes(st.size)) st.size = null;
  // لو مفيش غير مقاس واحد متاح، بنختاره. غير كده العميل هو اللي يختار عشان ما يطلبش مقاس غلط.
  if (!st.size && av.length === 1) st.size = av[0];
}

function initSelection(p) {
  const colors = p.colors || [];
  const c = colors.find(x => x.name === wantedColor)
    || colors.find(x => availOf(x).length)
    || colors[0]
    || null;
  st.color = c ? c.name : null;
  syncSize(c);
}

/* ---------- الرسم ---------- */
function render() {
  if (!ready.p || !ready.c || !ready.s) return;

  const p = getProduct();
  if (!p || p.active === false) {
    renderMissing();
    return;
  }

  // لو مفيش حاجة اتغيرت في القطعة أو اللي حواليها، منعيدش رسم الصفحة (بيمنع وميض الصور)
  const sig = JSON.stringify([
    p, settings, collections,
    products.map(x => [x.id, x.price, x.oldPrice, x.name, x.code, x.collectionId, firstImage(x, 200)])
  ]);
  if (built && sig === lastSig) return;
  lastSig = sig;

  if (!selInit) {
    selInit = true;
    initSelection(p);
  } else {
    syncSize(getColor(p));
  }

  if (!built) {
    $("#ppRoot").innerHTML = `<div class="pp-gallery" id="ppGallery"></div><div class="pp-info" id="ppInfo"></div>`;
    built = true;
  }

  paintHead(p);
  renderGallery(p);
  renderInfo(p);
  renderRelated(p);

  if (!viewed) {
    viewed = true;
    window.dispatchEvent(new CustomEvent("product:view", {
      detail: { id: p.id, name: p.name, price: Number(p.price) || 0 }
    }));
  }
}

function renderMissing() {
  built = false;
  $("#ppRoot").innerHTML = `
    <div class="pp-missing">
      <h1>القطعة دي مش متاحة دلوقتي</h1>
      <p>ممكن تكون اتشالت أو اللينك مش صحيح.</p>
      <a class="btn btn-neon" href="collection.html?c=all">تسوق كل المنتجات</a>
    </div>`;
  $("#ppCrumbName").textContent = "-";
  $("#ppRelated").hidden = true;
}

function paintHead(p) {
  const col = collections.find(c => c.id === p.collectionId);
  const secs = sectionsOf(settings);
  const pg = col ? "" : primaryGender(p, collections, secs);      // من غير كوليكشن: قسم القطعة
  const a = $("#ppCrumbCol");
  a.textContent = col ? col.name : pg ? sectionName(pg, secs) : "كل المنتجات";
  a.href = `collection.html?c=${encodeURIComponent(col ? col.id : pg || "all")}`;
  $("#ppCrumbName").textContent = p.name;
  document.title = `${p.name} | 4th`;
  const setMeta = (sel, attr, val) => {
    let m = document.querySelector(sel);
    if (!m) { m = document.createElement("meta"); m.setAttribute(attr[0], attr[1]); document.head.appendChild(m); }
    m.setAttribute("content", val);
  };
  const ogImg = (() => { const c = (p.colors || [])[0]; const i = c && c.images && c.images[0]; return i ? imgUrl(i, 1200) : ""; })();
  const ogDesc = `${p.name} - ${money(p.price)}. الدفع عند الاستلام وشحن لكل المحافظات.`;
  setMeta('meta[property="og:title"]', ["property", "og:title"], `${p.name} | 4th`);
  setMeta('meta[property="og:description"]', ["property", "og:description"], ogDesc);
  setMeta('meta[property="og:url"]', ["property", "og:url"], location.href);
  setMeta('meta[property="og:type"]', ["property", "og:type"], "product");
  if (ogImg) setMeta('meta[property="og:image"]', ["property", "og:image"], ogImg);
  const meta = document.querySelector('meta[name="description"]');
  if (meta) {
    meta.setAttribute("content", `${p.name} - ${money(p.price)}. الدفع عند الاستلام وشحن لكل المحافظات.`);
  }
}

function renderGallery(p) {
  const el = $("#ppGallery");
  if (!el) return;

  const imgs = currentImgs(p);
  if (st.img >= imgs.length) st.img = 0;

  const f = settings.featured || {};
  const d = discountPct(p);
  const badges = [
    inIds(f.best, p.id) ? `<span class="pp-badge best">★ الأكثر مبيعًا</span>` : inIds(f.news, p.id) ? `<span class="pp-badge">وصل حديثًا</span>` : "",
    d ? `<span class="pp-badge sale" dir="ltr">-${d}%</span>` : ""
  ].join("");

  const main = imgs.length
    ? `<img class="pp-main" src="${esc(imgs[st.img].big)}" alt="${esc(p.name)}" draggable="false" data-pp="zoom">`
    : `<div class="pp-main ph">4th</div>`;

  const thumbs = imgs.length > 1
    ? `<div class="pp-thumbs">${imgs.map((im, i) =>
        `<button type="button" class="pp-thumb${i === st.img ? " on" : ""}" data-pp="thumb" data-i="${i}" aria-label="${i + 1}"><img src="${esc(im.small)}" alt=""></button>`
      ).join("")}</div>`
    : "";

  const nav = imgs.length > 1
    ? `<button type="button" class="pp-nav prev" data-pp="prev" aria-label="السابق">${svg(ICON.prev)}</button>
       <button type="button" class="pp-nav next" data-pp="next" aria-label="التالي">${svg(ICON.next)}</button>
       <div class="pp-dots">${imgs.map((_, i) => `<i class="${i === st.img ? "on" : ""}"></i>`).join("")}</div>`
    : "";

  el.classList.toggle("single", imgs.length <= 1);
  el.innerHTML = `
    ${thumbs}
    <div class="pp-stage">
      <div class="pp-badges">${badges}</div>
      <button type="button" class="pp-fab share" data-pp="share" aria-label="مشاركة">${svg(ICON.share)}</button>
      ${main}
      ${imgs.length ? `<button type="button" class="pp-fab zoom" data-pp="zoom" aria-label="تكبير">${svg(ICON.zoom)}</button>` : ""}
      ${nav}
    </div>`;
}

// زرار "اسأل على واتساب": الرسالة فيها اسم القطعة ولينكها، فتوصلك جاهزة
function askHref(p) {
  const w = settings.whatsapp || {};
  const num = waNum(w.number) || waNum(WHATSAPP_NUMBER);
  const on = w.number ? w.enabled : true;
  if (!on || num.length < 10 || num.length > 15) return "";
  const intro = String(w.message || "").trim();
  const c = getColor(p);
  const img = (() => { const i = c && c.images && c.images[0]; return i ? imgUrl(i, 1200) : ""; })();
  const msg = `${intro ? intro + "\n" : ""}${p.name}\nكود: ${p.code || "-"}\nالمقاس: ${st.size ? sizeLabel(st.size) : "لسه مختارتش"}\nالسعر: ${money(p.price)}\n${window.location.href}${img ? "\n" + img : ""}`;
  return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
}

function shipText() {
  const free = Number(settings.freeMinItems) || 2;
  const fees = Object.values(settings.shippingFees || {})
    .filter(v => v !== "" && v != null)
    .map(Number)
    .filter(n => Number.isFinite(n) && n >= 0);
  const base = settings.defaultShipping;
  if (base !== "" && base != null && Number.isFinite(Number(base))) fees.push(Number(base));
  const min = fees.length ? Math.min(...fees) : 60;
  return `الدفع عند الاستلام فقط. الشحن لكل المحافظات وبيبدأ من ${min} ج.م، ومجاني لما تطلب ${free} قطع أو أكتر.`;
}

function renderInfo(p) {
  const el = $("#ppInfo");
  if (!el) return;

  const _c = getColor(p);
  const _im = _c && _c.images && _c.images[0];
  window.__4thProduct = { name: p.name, size: st.size && st.size !== ONE_SIZE ? sizeLabel(st.size) : "", price: money(p.price), image: _im ? imgUrl(_im, 1200) : "" };

  const color = getColor(p);
  if (!color) {
    el.innerHTML = `<h1 class="pp-title">${esc(p.name)}</h1><p class="pp-desc">القطعة دي مفيهاش ألوان لسه</p>`;
    return;
  }

  const colors = p.colors || [];
  const noSize = isNoSize(p);
  const av = availOf(color);
  const total = sizesFor(p).reduce((n, s) => n + stockOf(color, s), 0);
  const left = st.size ? stockOf(color, st.size) : 0;
  const price = Number(p.price) || 0;
  const old = Number(p.oldPrice) || 0;
  const d = discountPct(p);
  st.qty = Math.max(1, Math.min(st.qty, left || 1));

  const chip = total === 0
    ? `<span class="pp-chip out">نفدت الكمية</span>`
    : total <= 5
      ? `<span class="pp-chip low">آخر قطع</span>`
      : `<span class="pp-chip ok">متوفر</span>`;

  const sg = settings.sizeGuide || {};
  const hasGuide = !noSize && !!sg.enabled && Array.isArray(sg.rows) && sg.rows.some(r => r && String(r.size || "").trim());

  const swatches = colors.length > 1
    ? `<div class="pp-opt">
         <div class="pp-label"><span>اللون: <b>${esc(color.name)}</b></span></div>
         <div class="pp-swatches">${colors.map(c =>
           `<button type="button" class="pp-swatch${c.name === color.name ? " on" : ""}" data-pp="color" data-color="${esc(c.name)}" title="${esc(c.name)}" aria-label="${esc(c.name)}" style="--c:${esc(c.hex || "#111111")}"></button>`
         ).join("")}</div>
       </div>`
    : "";

  const sizes = sizesFor(p).map(s => {
    const n = stockOf(color, s);
    const hint = n === 0 ? "خلص" : n <= 3 ? `متبقي ${n}` : "";
    return `<button type="button" class="pp-size${s === st.size ? " on" : ""}" data-pp="size" data-size="${esc(s)}" ${n === 0 ? "disabled" : ""}><b>${esc(sizeLabel(s))}</b>${hint ? `<small>${hint}</small>` : ""}</button>`;
  }).join("");

  const descHtml = isEditing()
    ? `<div class="pp-desc-edit">
         <span class="pp-label">وصف القطعة</span>
         <textarea id="ppDescInput" maxlength="1200" placeholder="اكتب وصف القطعة هنا">${esc(st.descDraft ?? p.description ?? "")}</textarea>
         <button class="btn btn-neon btn-sm" id="ppDescSave" type="button" data-pp="descsave">حفظ الوصف</button>
       </div>`
    : "";

  let ctaLabel = "أضف للسلة";
  let ctaDisabled = false;
  if (!av.length) { ctaLabel = "نفدت الكمية"; ctaDisabled = true; }
  else if (!st.size) ctaLabel = "اختار المقاس";
  const ctaPrice = av.length && st.size ? `<span class="pp-cta-price">· ${money(price * st.qty)}</span>` : "";

  const stockBar = st.size && left > 0 && left <= 10
    ? `<div class="pp-stock">
         <span>${left === 1 ? "متبقي قطعة واحدة بس" : `متبقي ${left} قطع بس`}</span>
         <div class="pp-bar"><i style="--w:${Math.max(8, left * 10)}%"></i></div>
       </div>`
    : "";

  const item = (n, html) => `<div class="pp-row" style="--i:${n}">${html}</div>`;

  // نحفظ الأكورديون المفتوح عشان إعادة الرسم ما تقفلوش
  const openAcc = [...el.querySelectorAll(".pp-acc details")].map(d => d.open);

  el.innerHTML = [
    item(0, chip),
    item(1, `<h1 class="pp-title">${esc(p.name)}</h1>${p.code ? `<div class="pp-code">كود: ${esc(p.code)}</div>` : ""}`),
    item(2, `<div class="pp-price-row">
        <span class="pp-price">${money(price)}</span>
        ${old > price ? `<s class="pp-old">${money(old)}</s>` : ""}
        ${d ? `<span class="pp-save">وفّر ${money(old - price)}</span>` : ""}
      </div>`),
    descHtml ? item(3, descHtml) : "",
    swatches ? item(4, swatches) : "",
    noSize
      ? item(5, `<div class="pp-opt"><div class="pp-label"><span>المقاس: <b>${sizeLabel(ONE_SIZE)}</b></span></div></div>`)
      : item(5, `<div class="pp-opt">
        <div class="pp-label"><span>المقاس: <b>${st.size ? esc(sizeLabel(st.size)) : "-"}</b></span>${hasGuide ? `<button type="button" class="pp-link" data-size-guide>دليل المقاسات</button>` : ""}</div>
        <div class="pp-sizes" id="ppSizes" style="--n:${sizesFor(p).length}">${sizes}</div>
      </div>`),
    item(6, `<div class="pp-buy">
        <div class="pp-qty">
          <button type="button" data-pp="qty" data-d="-1" aria-label="قلل" ${st.qty <= 1 ? "disabled" : ""}>−</button>
          <span>${st.qty}</span>
          <button type="button" data-pp="qty" data-d="1" aria-label="زود" ${left && st.qty >= left ? "disabled" : ""}>+</button>
        </div>
        <button type="button" class="btn btn-neon pp-cta" id="ppAdd" data-pp="add" ${ctaDisabled ? "disabled" : ""}><span class="pp-cta-label">${ctaLabel}</span>${ctaPrice}</button>
      </div>
      ${stockBar}`),
    item(7, `<div class="pp-trust">
        <div>${svg(ICON.cash)}<span>الدفع عند الاستلام</span></div>
        <div>${svg(ICON.truck)}<span>شحن لكل المحافظات</span></div>
        <div>${svg(ICON.box)}<span>تتبع طلبك</span></div>
      </div>`),
    item(8, `<div class="pp-acc">
        ${p.description ? `<details><summary>التفاصيل</summary><div class="pp-desc">${esc(p.description)}</div></details>` : ""}
        ${p.material ? `<details><summary>الخامة</summary><div>${esc(p.material)}</div></details>` : ""}
        <details><summary>الشحن والدفع</summary><div>${esc(shipText())}</div></details>
      </div>
      <div class="pp-extra">
        <button type="button" class="btn btn-ghost pp-share-btn-main" data-pp="share">${svg(ICON.share)}<span>مشاركة القطعة</span></button>
        ${askHref(p) ? `<a class="btn btn-ghost pp-ask" id="ppAsk" href="${esc(askHref(p))}" target="_blank" rel="noopener">استفسر عبر واتساب</a>` : ""}
      </div>`)
  ].join("");

  el.querySelectorAll(".pp-acc details").forEach((d, i) => { if (openAcc[i]) d.open = true; });
  // بعد أول رسم: مفيش حركة دخول تاني (بتمنع اختفاء/وميض الصفوف عند أي تحديث)
  clearTimeout(settleT);
  settleT = setTimeout(() => $("#ppRoot").classList.add("pp-settled"), 1300);

  // الشريط الثابت على الموبايل
  $("#ppStickyName").textContent = p.name;
  $("#ppStickyPrice").textContent = money(price);
  const sb = $("#ppStickyBtn");
  sb.textContent = ctaLabel;
  sb.disabled = ctaDisabled;

  observeAdd();
}

/* ---------- قطع تانية ---------- */
function cardHtml(p, i) {
  const img = firstImage(p, 600);
  const alt = secondImage(p, 600);
  const pct = discountPct(p);
  const old = Number(p.oldPrice) > Number(p.price) ? `<s>${money(p.oldPrice)}</s>` : "";
  return `
    <a class="p-card" href="product.html?p=${encodeURIComponent(p.id)}" style="--index:${i % 8}">
      <div class="p-img">${pct ? `<span class="p-badge" dir="ltr">-${pct}%</span>` : ""}${img ? `<img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy">` : `<div class="ph">4th</div>`}${alt ? `<img class="alt" src="${esc(alt)}" alt="" loading="lazy">` : ""}${quickHtml(p)}</div>
      <div class="p-info">
        ${p.code ? `<span class="p-code">${esc(p.code)}</span>` : ""}
        <span class="p-name">${esc(p.name)}</span>
        <span class="p-price">${old}${money(p.price)}</span>
      </div>
    </a>`;
}

function renderRelated(p) {
  const live = products.filter(x => x.id !== p.id && x.active !== false);
  const secs = sectionsOf(settings);
  const mine = sectionsOfProduct(p, collections, secs);
  const sameCol = x => p.collectionId && x.collectionId === p.collectionId;
  const sameSec = x => [...sectionsOfProduct(x, collections, secs)].some(g => mine.has(g));
  const list = [
    ...live.filter(sameCol),
    ...live.filter(x => !sameCol(x) && sameSec(x)),
    ...live.filter(x => !sameCol(x) && !sameSec(x))
  ].slice(0, 4);

  const sec = $("#ppRelated");
  sec.hidden = !list.length;
  const relHtml = list.map(cardHtml).join("");
  const relBox = $("#ppRelatedGrid");
  if (relBox.__html !== relHtml) {
    const keep = relBox.querySelector(".rail-track");
    const left = keep ? keep.scrollLeft : 0;
    relBox.__html = relHtml;
    relBox.innerHTML = railHtml(relHtml, "related", list.length);
    relBox.querySelectorAll(".reveal").forEach(e => { e.classList.add("in", "in-now"); });
    const t = relBox.querySelector(".rail-track");
    if (t && left) t.scrollLeft = left;
    initRails(relBox);
  }
}

/* ---------- الشراء ---------- */
function hintSize() {
  const box = $("#ppSizes");
  if (box) {
    box.classList.remove("shake");
    void box.offsetWidth;
    box.classList.add("shake");
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  toast("اختار المقاس الأول", "err");
}

function changeQty(delta) {
  const p = getProduct();
  const color = p && getColor(p);
  if (!color) return;
  const max = st.size ? stockOf(color, st.size) : 99;
  const next = st.qty + delta;
  if (next < 1) return;
  if (next > max) {
    toast(st.size === ONE_SIZE ? `المتاح ${max} قطعة بس` : `المتاح ${max} قطعة بس من المقاس ده`, "err");
    return;
  }
  st.qty = next;
  renderInfo(p);
}

function addCurrent() {
  const p = getProduct();
  const color = p && getColor(p);
  if (!p || !color) return;
  if (!availOf(color).length) return;
  if (!st.size) {
    hintSize();
    return;
  }

  const ok = addToCart({ product: p, color, size: st.size, qty: st.qty });
  if (!ok) return;

  const b = $("#ppAdd");
  if (b) {
    b.classList.add("added");
    b.querySelector(".pp-cta-label").textContent = "اتضافت للسلة";
    const price = b.querySelector(".pp-cta-price");
    if (price) price.remove();
    setTimeout(() => renderInfo(getProduct() || p), 1500);
  }
}

/* ---------- شريط الشراء الثابت (موبايل) ---------- */
let settleT = 0;
let io = null;
let ioBtn = null;
let stickyOn = false;

function setSticky(on) {
  const show = on && window.matchMedia("(max-width: 860px)").matches;
  if (show === stickyOn) return;          // مفيش تغيير ← مفيش لمس للـDOM (بيمنع الرعشة)
  stickyOn = show;
  $("#ppSticky").classList.toggle("show", show);
  $("#ppSticky").setAttribute("aria-hidden", show ? "false" : "true");
  document.body.classList.toggle("pp-sticky-on", show);
}

function observeAdd() {
  const btn = $("#ppAdd");
  if (!btn || !("IntersectionObserver" in window)) return;
  if (io && ioBtn === btn) return;        // نفس الزرار: نفس الـobserver
  if (io) io.disconnect();
  ioBtn = btn;
  io = new IntersectionObserver(([en]) => {
    // الشريط يظهر بس لما زرار الإضافة يطلع من الشاشة، ومايختفيش وهو لسه جزء منه ظاهر
    setSticky(!en.isIntersecting);
  }, { threshold: [0, 0.01], rootMargin: "0px 0px -8px 0px" });
  io.observe(btn);
}

/* ---------- الصور: تنقل وتكبير ---------- */
function step(dir) {
  const p = getProduct();
  if (!p) return;
  const n = currentImgs(p).length;
  if (n < 2) return;
  st.img = (st.img + dir + n) % n;
  renderGallery(p);
  if ($("#ppLightbox").classList.contains("open")) paintLightbox(p);
}

function paintLightbox(p) {
  const imgs = currentImgs(p);
  if (!imgs.length) return;
  $("#ppLbImg").src = imgs[st.img].big;
  $("#ppLbCount").textContent = imgs.length > 1 ? `${st.img + 1} / ${imgs.length}` : "";
  $("#ppLightbox").classList.toggle("single", imgs.length < 2);
}

function openLightbox() {
  const p = getProduct();
  if (!p || !currentImgs(p).length) return;
  const lb = $("#ppLightbox");
  paintLightbox(p);
  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  const lb = $("#ppLightbox");
  lb.classList.remove("open");
  lb.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

/* ---------- المشاركة ---------- */
async function share() {
  const p = getProduct();
  if (!p) return;
  const url = productUrl(p, getColor(p));
  const text = `${p.name} · ${money(p.price)}`;

  // على الموبايل: قايمة المشاركة بتاعة التليفون. على الكمبيوتر: قايمتنا.
  if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ title: p.name, text, url });
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }
  openShareSheet(p, url, text);
}

function openShareSheet(p, url, text) {
  let m = $("#shareModal");
  if (!m) {
    m = document.createElement("div");
    m.className = "modal";
    m.id = "shareModal";
    m.addEventListener("click", async e => {
      if (e.target.closest("#ppCopyLink")) {
        const ok = await copyText($("#ppShareLink").value);
        toast(ok ? "اتنسخ الرابط" : "حصل خطأ، جرب تاني", ok ? "ok" : "err");
      }
    });
    document.body.appendChild(m);
  }

  const q = encodeURIComponent;
  const img = firstImage(p, 200);
  m.innerHTML = `
    <div class="modal-box pp-share">
      <button class="close-x" type="button" data-close-modal="shareModal" aria-label="اقفل" style="left:12px;right:auto">${svg(ICON.close)}</button>
      <div class="modal-title">مشاركة القطعة</div>
      <div class="pp-share-prod">
        ${img ? `<img src="${esc(img)}" alt="">` : `<div class="ph">4th</div>`}
        <div><b>${esc(p.name)}</b><span>${money(p.price)}</span></div>
      </div>
      <div class="pp-linkbox">
        <input id="ppShareLink" type="text" readonly dir="ltr" value="${esc(url)}">
        <button class="btn btn-neon btn-sm" id="ppCopyLink" type="button">نسخ الرابط</button>
      </div>
      <div class="pp-share-grid">
        <a class="pp-share-btn" target="_blank" rel="noopener" href="https://wa.me/?text=${q(text + "\n" + url)}">واتساب</a>
        <a class="pp-share-btn" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${q(url)}">فيسبوك</a>
        <a class="pp-share-btn" target="_blank" rel="noopener" href="https://t.me/share/url?url=${q(url)}&text=${q(text)}">تيليجرام</a>
        <a class="pp-share-btn" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${q(text)}&url=${q(url)}">X</a>
      </div>
    </div>`;
  openModal(m);
}

/* ---------- وصف القطعة (الأدمن في وضع التعديل) ---------- */
async function saveDescription(p) {
  const ta = $("#ppDescInput");
  const btn = $("#ppDescSave");
  if (!ta || !btn) return;

  btn.disabled = true;
  btn.textContent = "جاري الحفظ...";
  try {
    await updateDoc(doc(db, "products", p.id), {
      description: ta.value.replace(/\r/g, "").trim(),
      updatedAt: serverTimestamp()
    });
    st.descDraft = null;
    toast("اتحفظ الوصف", "ok");
  } catch (err) {
    console.error("saveDescription", err);
    toast(
      err && err.code === "permission-denied"
        ? "مفيش صلاحية للحفظ، اتأكد إنك داخل بحساب الأدمن"
        : "حصل خطأ في الحفظ، جرب تاني",
      "err"
    );
  } finally {
    const b = $("#ppDescSave");
    if (b) {
      b.disabled = false;
      b.textContent = "حفظ الوصف";
    }
  }
}

/* ---------- الأحداث ---------- */
document.addEventListener("click", e => {
  const lb = e.target.closest("[data-lb]");
  if (lb) {
    const a = lb.dataset.lb;
    if (a === "close") closeLightbox();
    else if (a === "prev") step(-1);
    else if (a === "next") step(1);
    return;
  }
  // الضغط على الخلفية السودا يقفل الصورة
  if (e.target.id === "ppLightbox") {
    closeLightbox();
    return;
  }

  const t = e.target.closest("[data-pp]");
  if (!t) return;
  const p = getProduct();
  if (!p) return;

  switch (t.dataset.pp) {
    case "thumb":
      st.img = Number(t.dataset.i) || 0;
      renderGallery(p);
      break;
    case "prev": step(-1); break;
    case "next": step(1); break;
    case "zoom": openLightbox(); break;
    case "share": share(); break;
    case "color":
      st.color = t.dataset.color;
      st.img = 0;
      st.qty = 1;
      syncSize(getColor(p));
      syncUrl(p);
      renderGallery(p);
      renderInfo(p);
      break;
    case "size":
      if (!t.disabled) {
        st.size = t.dataset.size;
        st.qty = 1;
        renderInfo(p);
        const wa = document.getElementById("waFloat"); if (wa) wa.dispatchEvent(new Event("pointerdown"));
      }
      break;
    case "qty": changeQty(Number(t.dataset.d)); break;
    case "add": addCurrent(); break;
    case "descsave": saveDescription(p); break;
  }
});

document.addEventListener("input", e => {
  if (e.target && e.target.id === "ppDescInput") st.descDraft = e.target.value;
});

document.addEventListener("keydown", e => {
  if (!$("#ppLightbox").classList.contains("open")) return;
  if (e.key === "Escape") closeLightbox();
  // في العربي السهم الشمال = التالي
  const rtl = document.documentElement.dir === "rtl";
  if (e.key === "ArrowLeft") step(rtl ? 1 : -1);
  if (e.key === "ArrowRight") step(rtl ? -1 : 1);
});

// السحب بالصباع على الصورة (موبايل): أي سحب لليسار = الصورة التالية
let touchX = null;
let touchY = null;
$("#ppRoot").addEventListener("touchstart", e => {
  if (!e.target.closest(".pp-stage")) return;
  touchX = e.touches[0].clientX;
  touchY = e.touches[0].clientY;
}, { passive: true });
$("#ppRoot").addEventListener("touchend", e => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  const dy = e.changedTouches[0].clientY - touchY;
  touchX = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
}, { passive: true });

// تكبير الصورة مع حركة الماوس (كمبيوتر)
$("#ppRoot").addEventListener("mousemove", e => {
  const stage = e.target.closest(".pp-stage");
  if (!stage) return;
  const img = stage.querySelector(".pp-main");
  if (!img) return;
  const r = stage.getBoundingClientRect();
  img.style.setProperty("--zx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
  img.style.setProperty("--zy", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
});

// وضع التعديل بيتفتح ويتقفل: نعيد رسم الوصف
new MutationObserver(() => {
  const p = getProduct();
  if (p && built) renderInfo(p);
}).observe(document.body, { attributes: true, attributeFilter: ["class"] });

window.addEventListener("resize", () => {
  if (!window.matchMedia("(max-width: 860px)").matches) setSticky(false);
});

/* ---------- البيانات ---------- */
subscribeProducts(list => {
  products = list;
  ready.p = true;
  render();
});

subscribeCollections(list => {
  collections = list;
  ready.c = true;
  render();
});

subscribeSettings(s => {
  settings = s || {};
  ready.s = true;
  render();
});

// لو البيانات ما جتش (نت أو صلاحيات) نوري رسالة وزرار إعادة بدل التحميل للأبد
watchLoad(() => ready.p && ready.c && ready.s, () => {
  $("#ppRoot").innerHTML = loadErrorHtml();
});
