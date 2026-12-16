// js/collection.js
// صفحة القطع (كل المنتجات أو كوليكشن معين). كل كارت لينك لصفحة القطعة: product.html?p=...
// التنقل بين الكوليكشنات (هودي ← جاكيت ...) بيحصل جوه نفس الصفحة من غير ما الصفحة تتحمّل من الأول.
import { $, esc, money, firstImage, secondImage, observeReveal, setHtml, watchLoad, loadErrorHtml, closePanel } from "./utils.js";
import { initShell, refreshNav, subscribeProducts, subscribeCollections, subscribeSettings } from "./shell.js";
import { quickHtml } from "./quick.js";
import { matchesKey, findCollection, SYSTEM, L, sectionsOf } from "./catalog.js";

const params = new URLSearchParams(location.search);
let collectionId = params.get("c") || "all";
const legacyP = params.get("p");

// لينكات قديمة اتشارت قبل كده (collection.html?...&p=...) بتفتح القطعة في صفحتها الجديدة
if (legacyP) {
  location.replace(`product.html?p=${encodeURIComponent(legacyP)}`);
} else {
  start();
}

function start() {
  let products = [];
  let collections = [];
  let productsReady = false;
  let collectionsReady = false;
  let settingsReady = false;
  let sections = sectionsOf({});

  initShell();

  // men / women / all أقسام ثابتة. غيرهم بيتدور عليه في الكوليكشنات (id أو slug أو الاسم).
  const isSystem = () => collectionId === "all" || sections.some(s => s.id === collectionId);
  const currentCollection = () => (isSystem() ? null : findCollection(collections, collectionId));
  const keyNow = () => { const col = currentCollection(); return isSystem() ? collectionId : col ? col.id : null; };

  // فلتر وترتيب (محلي، من غير ما نلمس Firebase)
  let onlySale = false;
  let sortBy = "featured";
  const isSale = p => Number(p.oldPrice) > Number(p.price);

  const visibleProducts = () => {
    const key = keyNow();
    let list = key === null ? [] : products.filter(p => p.active !== false && matchesKey(p, key, collections, sections));
    if (onlySale) list = list.filter(isSale);
    if (sortBy === "low") list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    else if (sortBy === "high") list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
    return list;
  };

  const tools = $("#cpTools");
  if (tools) {
    tools.addEventListener("click", e => {
      const b = e.target.closest("[data-filter]");
      if (!b) return;
      onlySale = b.dataset.filter === "sale";
      tools.querySelectorAll("[data-filter]").forEach(x => x.classList.toggle("on", x === b));
      renderPage();
    });
    const sel = $("#cpSort");
    if (sel) sel.addEventListener("change", () => { sortBy = sel.value; renderPage(); });
  }

  function cardHtml(p, i) {
    const img = firstImage(p, 600);
    const alt = secondImage(p, 600);
    const media = img
      ? `<img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy">`
      : `<div class="ph">4th</div>`;
    const old = Number(p.oldPrice) > Number(p.price) ? `<s>${money(p.oldPrice)}</s>` : "";
    const pct = Number(p.oldPrice) > Number(p.price) && Number(p.price) > 0
      ? Math.round((1 - Number(p.price) / Number(p.oldPrice)) * 100)
      : 0;

    return `
      <a class="p-card reveal" href="product.html?p=${encodeURIComponent(p.id)}" data-id="${esc(p.id)}" style="--index:${i % 8}">
        <div class="p-img">${pct ? `<span class="p-badge" dir="ltr">-${pct}%</span>` : ""}${media}${alt ? `<img class="alt" src="${esc(alt)}" alt="" loading="lazy">` : ""}${quickHtml(p)}</div>
        <div class="p-info">
          ${p.code ? `<div class="p-code">${esc(p.code)}</div>` : ""}
          <div class="p-name">${esc(p.name)}</div>
          <div class="p-price">${old}${money(p.price)}</div>
        </div>
      </a>`;
  }

  function renderPage() {
    if (!productsReady || !collectionsReady || !settingsReady) return;

    const isAll = collectionId === "all";
    const col = currentCollection();
    const missing = !isSystem() && !col;
    const sec = sections.find(s => s.id === collectionId);
    const sys = SYSTEM[collectionId] || (sec && { label: sec.name, en: sec.nameEn });
    const title = sys ? sys.label : (col ? col.name : "الكوليكشن ده مش موجود");
    const docTitle = sys ? L(sys.label, sys.en) : (col ? L(col.name, col.nameEn) : title);

    $("#pageTitle").textContent = title;
    $("#crumbName").textContent = title;
    $("#pageSub").textContent = missing
      ? ""
      : (isAll ? "كل القطع المتاحة في 4th" : collectionId === "men" ? "قطع الرجالي في 4th" : collectionId === "women" ? "قطع الحريمي في 4th" : sec ? "قطع القسم ده" : "قطع الكوليكشن ده");
    document.title = `${docTitle} | 4th`;

    const list = missing ? [] : visibleProducts();
    const cnt = $("#cpCount");
    if (cnt) cnt.textContent = missing ? "" : String(list.length);
    const grid = $("#productGrid");
    const empty = $("#emptyMsg");

    if (list.length) {
      empty.hidden = true;
      // بنعيد الرسم بس لو الكروت اتغيرت فعلًا (مثلًا مخزون قطعة تانية اتحدّث مش بيعمل وميض)
      if (setHtml(grid, list.map((p, i) => cardHtml(p, i)).join(""))) observeReveal(document);
    } else {
      setHtml(grid, "");
      empty.hidden = false;
      empty.textContent = missing ? "الكوليكشن ده مش موجود" : (onlySale ? "مفيش قطع عليها خصم دلوقتي." : "مفيش قطع في الكوليكشن ده دلوقتي.");
    }
  }

  subscribeProducts(list => {
    products = list;
    productsReady = true;
    renderPage();
  });

  subscribeSettings(s => {
    sections = sectionsOf(s);
    settingsReady = true;
    renderPage();
  });

  subscribeCollections(list => {
    collections = list;
    collectionsReady = true;
    renderPage();
  });

  watchLoad(() => productsReady && collectionsReady && settingsReady, () => {
    const grid = $("#productGrid");
    if (grid) setHtml(grid, loadErrorHtml());
  });

  /* ---------- تنقل بين الكوليكشنات من غير reload ---------- */
  function go(id, { push }) {
    collectionId = id || "all";
    onlySale = false;
    if (tools) {
      tools.querySelectorAll("[data-filter]").forEach(x => x.classList.toggle("on", x.dataset.filter === "all"));
    }
    if (push) {
      history.pushState({ c: collectionId }, "", `collection.html?c=${encodeURIComponent(collectionId)}`);
    }
    refreshNav();
    renderPage();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
    if (!a || a.target === "_blank") return;

    let u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.origin !== location.origin || !u.pathname.endsWith("/collection.html")) return;
    if (u.searchParams.get("p")) return;

    e.preventDefault();
    closePanel("sidebar");
    const id = u.searchParams.get("c") || "all";
    if (id === collectionId) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    go(id, { push: true });
  });

  window.addEventListener("popstate", () => {
    go(new URLSearchParams(location.search).get("c") || "all", { push: false });
  });
}
