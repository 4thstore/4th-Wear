// js/home.js
import { listen } from "./firebase.js";
import { quickHtml } from "./quick.js";
import { initShell, subscribeProducts, subscribeCollections, subscribeSettings } from "./shell.js";
import { $, esc, money, byOrder, coverOf, firstImage, secondImage, observeReveal, setHtml, watchLoad, loadErrorHtml } from "./utils.js";
import { railHtml, setRailHtml } from "./rail.js";

let products = [];
let collections = [];
let offers = [];
let siteSettings = {};
let colsReady = false;

initShell();

subscribeProducts(list => {
  products = list;
  renderCollections();
  renderFeatured();
});

subscribeSettings(s => {
  siteSettings = s || {};
  renderFeatured();
  renderReviews();
  renderTicker();
});

subscribeCollections(list => {
  collections = list;
  colsReady = true;
  renderCollections();
});

// لو الكوليكشنات ما جتش، نوري رسالة وزرار إعادة بدل شبكة فاضية
watchLoad(() => colsReady, () => {
  const grid = $("#colGrid");
  if (grid) setHtml(grid, loadErrorHtml());
});

listen("offers", list => {
  offers = list.sort(byOrder);
  renderOffers();
});

/* ---------- Collections: كل كوليكشن قسم لوحده بكل قطعه، واحد ورا التاني ---------- */
const GROUPS = [
  { key: "men", title: "قسم الرجالي", en: "Men's Section" },
  { key: "women", title: "قسم الحريمي", en: "Women's Section" }
];
const gOf = x => (x && ["men", "women", "unisex"].includes(x.gender) ? x.gender : "men");

function colBlock(c, list) {
  const body = list.length
    ? railHtml(list.map(featCard).join(""), `col-${c.id}`, list.length)
    : `<div class="col-soon"><span>4th</span><p>قريبًا</p></div>`;
  return `
      <section class="col-block" id="col-${esc(c.id)}">
        <header class="col-head reveal">
          <h3>${esc(c.name)}</h3>
          <span class="col-count">${list.length ? `${list.length} قطعة` : "قريبًا"}</span>
          ${list.length ? `<a class="col-all" href="collection.html?c=${encodeURIComponent(c.id)}">عرض الكل</a>` : ""}
        </header>
        ${body}
      </section>`;
}

function renderCollections() {
  const grid = $("#colGrid");
  if (!grid) return;
  if (!colsReady) return;

  const active = products.filter(p => p.active !== false);
  const colIds = new Set(collections.map(c => c.id));
  let html = "";

  // قسم الرجالي ثم قسم الحريمي (الكوليكشن "للجنسين" بيظهر في الاتنين)
  GROUPS.forEach(g => {
    const cols = collections.filter(c => gOf(c) === g.key || gOf(c) === "unisex");
    if (!cols.length) return;
    const blocks = cols.map(c => {
      const own = active.filter(p => p.collectionId === c.id);
      // كوليكشن "للجنسين" بيظهر في الاتنين، والقطعة المحددة لقسم معين بتظهر في قسمها بس
      const list = gOf(c) === "unisex" ? own.filter(p => !p.gender || gOf(p) === "unisex" || gOf(p) === g.key) : own;
      return colBlock({ ...c, id: c.id }, list);
    }).join("");
    html += `
      <div class="gender-sec" id="sec-${g.key}">
        <h2 class="sec-title gender-title">${g.title}</h2>
        ${blocks}
      </div>`;
  });

  // قطع مش في أي كوليكشن
  const loose = active.filter(p => !p.collectionId || !colIds.has(p.collectionId));
  // القطع اللي في كوليكشن مخفي بتتشال من الشاشة (متفلترة في shell)
  if (loose.length) {
    html += `
      <section class="col-block more-pieces" id="more-pieces">
        <header class="col-head reveal"><h3>منتجات أخرى</h3><span class="col-count">${loose.length} قطعة</span></header>
        ${railHtml(loose.map(featCard).join(""), "more-pieces", loose.length)}
      </section>`;
  }

  if (!html) html = `<div class="empty">الكوليكشنات هتظهر هنا قريب</div>`;
  if (setRailHtml(grid, html)) observeReveal(grid);
}

/* ---------- Featured sections (best sellers / new arrivals) ---------- */
// بتتحكم فيها من لوحة التحكم > إضافات الموقع
const FEATURED = [
  { key: "best", fallback: "الأكثر مبيعًا" },
  { key: "news", fallback: "وصل حديثًا" }
];

function discountPct(p) {
  const old = Number(p.oldPrice) || 0;
  const price = Number(p.price) || 0;
  return old > price && price > 0 ? Math.round((1 - price / old) * 100) : 0;
}

function featCard(p, i) {
  const img = firstImage(p, 600);
  const alt = secondImage(p, 600);
  const pct = discountPct(p);
  const href = `product.html?p=${encodeURIComponent(p.id)}`;
  const old = Number(p.oldPrice) || 0;
  const price = Number(p.price) || 0;
  return `
    <a class="p-card" href="${href}" style="--index:${i % 8}">
      <div class="p-img">${pct ? `<span class="p-badge" dir="ltr">-${pct}%</span>` : ""}${img ? `<img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy">` : `<div class="ph">4th</div>`}${alt ? `<img class="alt" src="${esc(alt)}" alt="" loading="lazy">` : ""}${quickHtml(p)}</div>
      <div class="p-info">
        <span class="p-code">${esc(p.code || "")}</span>
        <span class="p-name">${esc(p.name)}</span>
        <span class="p-price">${old > price ? `<s>${money(old)}</s>` : ""}${money(price)}</span>
      </div>
    </a>`;
}

function renderFeatured() {
  const box = $("#featuredSections");
  if (!box) return;

  const byId = new Map(products.map(p => [p.id, p]));
  const cfg = siteSettings.featured || {};

  const html = FEATURED.map(({ key, fallback }) => {
    const c = cfg[key];
    if (!c || !c.enabled) return "";
    const list = (Array.isArray(c.ids) ? c.ids : [])
      .map(id => byId.get(id))
      .filter(p => p && p.active !== false);
    if (!list.length) return "";
    return `
      <section class="section feat" id="feat-${key}">
        <h2 class="sec-title">${esc(c.title || fallback)}</h2>
        ${railHtml(list.map(featCard).join(""), `feat-${key}`, list.length)}
      </section>`;
  }).join("");

  if (setRailHtml(box, html)) observeReveal(box);
}

/* ---------- Ticker (شريط متحرك بعد الهيرو) ---------- */
// بتتحكم فيه من لوحة التحكم > إضافات الموقع. لو مفيش إعدادات، بيظهر بالنصوص دي.
const TICKER_DEFAULT = [
  "الدفع عند الاستلام",
  "شحن لكل المحافظات",
  "قطع مختارة بعناية",
  "ملابس وأحذية بتجمع بين الراحة والأناقة"
];

function renderTicker() {
  const box = $("#ticker");
  const track = $("#tickerTrack");
  if (!box || !track) return;

  const t = siteSettings.ticker;
  const enabled = t ? t.enabled !== false : true;
  box.hidden = !enabled;
  if (!enabled) return;

  let items = (t && Array.isArray(t.items) ? t.items : TICKER_DEFAULT)
    .map(x => String(x || "").trim())
    .filter(Boolean);
  if (!items.length) items = TICKER_DEFAULT;

  const sig = items.join("|");
  if (track.dataset.sig === sig) return;
  track.dataset.sig = sig;

  // نكرر العناصر لحد ما الشريط يبقى أعرض من الشاشة، وبعدين نسختين عشان اللف يبقى متصل
  let row = items;
  while (row.length < 8) row = row.concat(items);
  const html = row.map(x => `<span class="ticker-item">${esc(x)}</span>`).join("");
  track.innerHTML = html + html;
  track.style.setProperty("--tick-dur", Math.max(26, row.length * 5) + "s");
}

/* ---------- Customer reviews (written by the owner from the admin panel) ---------- */
function renderReviews() {
  const box = $("#reviewsSection");
  if (!box) return;

  const r = siteSettings.reviews || {};
  const items = (Array.isArray(r.items) ? r.items : [])
    .filter(x => x && String(x.name || "").trim() && String(x.text || "").trim());

  if (!r.enabled || !items.length) {
    setHtml(box, "");
    return;
  }

  const html = `
    <section class="section" id="reviews">
      <h2 class="sec-title">${esc(r.title || "آراء العملاء")}</h2>
      <div class="rev-grid">
        ${items.map((x, i) => {
          const n = Math.max(1, Math.min(5, Number(x.rating) || 5));
          return `
            <figure class="rev-card reveal" style="--d:${i * 70}ms">
              <div class="rev-stars" role="img" aria-label="${n}/5">${"★".repeat(n)}${"☆".repeat(5 - n)}</div>
              <blockquote>${esc(x.text)}</blockquote>
              <figcaption>${esc(x.name)}</figcaption>
            </figure>`;
        }).join("")}
      </div>
    </section>`;

  if (setHtml(box, html)) observeReveal(box);
}

/* ---------- Offers ---------- */
function renderOffers() {
  const grid = $("#offersGrid");
  if (!grid) return;

  const list = offers.filter(o => o.active !== false);

  setHtml(grid, list.map((o, i) => `
    <article class="offer-card" data-offer style="animation:fadeUp .7s var(--ease) both;animation-delay:${i * 90}ms">
      <button class="offer-close" type="button" data-offer-close aria-label="اقفل">&times;</button>
      <span class="tag">عرض</span>
      <h3>${esc(o.title)}</h3>
      <p>${esc(o.text)}</p>
    </article>`).join(""));
}

// Visitor can close an offer card for this visit
$("#offersGrid")?.addEventListener("click", e => {
  const btn = e.target.closest("[data-offer-close]");
  if (!btn) return;
  btn.closest("[data-offer]")?.remove();
});