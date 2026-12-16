// js/shell.js
import { INTRO_VIDEO, introVideoSrc } from "./intro.js";
import {
  listen, listenSettings, saveSettings, loginWithGoogle, logout, onUser, preloadAuth,
  checkIsAdmin, calcTotals, createOrder, GOVERNORATES, DEFAULT_SETTINGS
} from "./firebase.js";
import * as FB from "./firebase.js";

// الكوبونات بتتحمل من firebase.js. لو عندك نسخة قديمة منه، الموقع بيكمل شغل والكوبونات بس هي اللي بتقف.
const fetchCoupon = (code) => (FB.fetchCoupon ? FB.fetchCoupon(code) : Promise.resolve(null));
const checkCoupon = (coupon, subtotal) => (FB.checkCoupon ? FB.checkCoupon(coupon, subtotal) : { ok: false, reason: "inactive" });
import {
  $, $$, esc, money, byOrder, firstImage, toast, normPhone, waNum, PHONE_RE, PHONE_ERR, WHATSAPP_NUMBER,
  openPanel, closePanel, openModal, closeModal, closeAll
} from "./utils.js";
import { initCart, getCart, clearCart, setCartSettings, syncCart } from "./cart.js";
import { buildNavItems, realCollections, registerPairs, sectionsOf } from "./catalog.js";

/* ---------- Icons ---------- */
const SVG = {
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`,
  bag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`,
  box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  up: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`
};

/* Social app icons (monochrome, to keep the black and gold palette) */
const SOCIAL_ICONS = {
  instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r=".9" fill="currentColor" stroke="none"/></svg>`,
  facebook: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z"/></svg>`,
  tiktok: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 3c.3 2.4 1.7 3.9 4.1 4.1v3a7 7 0 0 1-4-1.3v6.2a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.5 2.5 0 1 0 1.6 2.3V3h3z"/></svg>`,
  whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M3.5 20.5l1.2-4.1A8.5 8.5 0 1 1 8 19.3l-4.5 1.2z"/><path d="M9 8.8c0 3.3 2.9 6.2 6.2 6.2l.8-1.1-1.9-.9-.8.8c-.9-.4-2-1.5-2.4-2.4l.8-.8-.9-1.9z" fill="currentColor" stroke="none"/></svg>`
};

/* Default social links. Saved values in settings.socials override these. */
const SOCIAL_DEFAULTS = [
  { key: "instagram", label: "انستجرام", url: "https://www.instagram.com/4th.store0", active: true },
  { key: "facebook", label: "فيسبوك", url: "https://www.facebook.com/share/1ADDvwtxg2/", active: true },
  { key: "tiktok", label: "تيك توك", url: "https://www.tiktok.com/@makanak056", active: true },
  { key: "whatsapp", label: "جروب واتساب", url: "", active: true }
];

const panelClose = id => `<button class="close-x" type="button" data-close="${id}" aria-label="اقفل">${SVG.close}</button>`;
const modalClose = id => `<button class="close-x" type="button" data-close-modal="${id}" aria-label="اقفل" style="left:12px;right:auto">${SVG.close}</button>`;

const GOV_OPTIONS = GOVERNORATES.map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join("");

/* ---------- Extra styles (shipping, socials, edit bar) ---------- */
const EXTRA_STYLE = `
<style>
.ship-list{display:grid;gap:8px;max-height:50vh;overflow-y:auto;padding:2px}
.ship-row{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:8px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface-2);
}
.ship-row span{font-size:14px;font-weight:600}
.ship-input{
  width:120px;padding:9px 10px;border-radius:10px;
  background:var(--surface);border:1px solid var(--line);outline:none;
  text-align:center;font-family:"Inter",sans-serif;font-weight:700;
  transition:border-color .25s,box-shadow .25s;
}
.ship-input::placeholder{color:var(--muted);font-weight:500}
.ship-input.set{border-color:rgba(var(--accent-rgb),.6);color:var(--accent)}
.ship-input:focus{border-color:var(--accent);box-shadow:0 0 0 4px var(--accent-soft)}
.ship-input.bad{border-color:var(--danger)}

.soc-list{display:grid;gap:10px;max-height:55vh;overflow-y:auto;padding:2px}
.soc-row{
  display:grid;gap:8px;padding:12px;border:1px solid var(--line);
  border-radius:12px;background:var(--surface-2);
}
.soc-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.soc-head span{font-size:14px;font-weight:700}
.soc-toggle{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--muted);cursor:pointer}
.soc-toggle input{accent-color:var(--accent);width:16px;height:16px}
.soc-input{
  width:100%;padding:10px 12px;border-radius:10px;direction:ltr;text-align:left;
  background:var(--surface);border:1px solid var(--line);outline:none;font-size:13px;
  transition:border-color .25s,box-shadow .25s;
}
.soc-input:focus{border-color:var(--accent);box-shadow:0 0 0 4px var(--accent-soft)}
.soc-input.bad{border-color:var(--danger)}

.social-row{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin-top:4px}
.social-btn{
  display:grid;justify-items:center;gap:6px;width:82px;
  font-size:12px;color:var(--muted);
  transition:color .25s,transform .3s var(--ease);
  animation:rise .8s var(--ease) both;
}
.social-btn:hover{color:var(--accent);transform:translateY(-3px)}
.social-ico{
  width:56px;height:56px;border-radius:16px;display:grid;place-items:center;
  background:var(--surface-2);
  border:1px solid var(--line);color:var(--text);
  box-shadow:none;
  transition:border-color .3s,box-shadow .3s;
}
.social-btn:hover .social-ico{
  border-color:var(--accent);
  box-shadow:0 0 0 4px var(--accent-soft),0 10px 24px rgba(0,0,0,.5);
}
.social-ico svg{width:26px;height:26px}

.edit-bar{
  white-space:normal;flex-wrap:wrap;justify-content:center;
  border-radius:22px;max-width:92vw;text-align:center;
}
</style>`;

/* ---------- Injected markup ---------- */
// مقدمة الصفحة الرئيسية (Split-Curtain): بتشتغل مرة واحدة في الجلسة، وبس على الرئيسية
const INTRO_SRC = introVideoSrc();
const introVideo = INTRO_SRC
  ? `<video muted loop playsinline autoplay preload="auto"${INTRO_VIDEO.poster ? ` poster="${INTRO_VIDEO.poster}"` : ""} src="${INTRO_SRC}" tabindex="-1"></video>`
  : "";
const LOADER_HTML = `<div id="loader" class="intro" aria-hidden="true">
  <div class="intro-half left">${introVideo}<i class="intro-shade"></i></div>
  <div class="intro-half right">${introVideo}<i class="intro-shade"></i></div>
  <div class="intro-center" dir="ltr">
    <div class="intro-count"><span id="introNum">1</span></div>
    <div class="intro-logo" aria-hidden="true"><span class="il-4">4</span><span class="il-th">th</span></div>
    <i class="intro-line"></i>
    <div class="intro-tag"><span>WEAR YOUR FORCE</span></div>
  </div>
</div>`;
const INTRO_KEY = "4th_intro_played";
const isHome = () => /(^|\/)(index\.html)?$/.test(location.pathname);
const reducedMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function shouldPlayIntro() {
  if (!isHome() || reducedMotion()) return false;
  try { return sessionStorage.getItem(INTRO_KEY) !== "true"; } catch (e) { return false; }
}

const SHELL_TOP = `
${LOADER_HTML}

<div class="announce" id="announce"><span id="announceText"></span></div>

<header class="topbar" id="topbar">
  <div class="hdr-row">
    <button class="burger" id="menuBtn" type="button" aria-label="القائمة"><span></span><span></span><span></span></button>
    <a class="logo-link" href="index.html" aria-label="الرئيسية"><img src="images/logo.png" alt="4th"></a>
    <div class="hdr-actions">
      <button class="icon-btn" id="searchBtn" type="button" aria-label="بحث">${SVG.search}</button>
      <button class="icon-btn" id="cartBtn" type="button" aria-label="السلة">${SVG.bag}<span class="badge is-zero" data-cart-count>0</span></button>
    </div>
  </div>
  <nav class="cat-bar"><div class="cat-list" id="catList"></div></nav>
</header>

<div class="overlay" id="overlay"></div>

<aside class="panel sidebar" id="sidebar" aria-label="القائمة">
  <div class="side-head">
    <img src="images/logo.png" alt="4th">
    ${panelClose("sidebar")}
  </div>
  <nav class="side-nav" id="sideNav"></nav>
  <div class="side-foot">
    <button class="btn btn-neon btn-block" id="loginBtn" type="button">تسجيل دخول</button>
    <div class="user-box" id="userBox" hidden><span id="userEmail"></span></div>
    <button class="btn btn-ghost btn-block" id="editModeBtn" type="button" hidden>وضع التعديل</button>
    <a class="btn btn-ghost btn-block" id="adminBtn" href="admin.html" hidden>لوحة التحكم</a>
    <button class="btn btn-ghost btn-block" id="logoutBtn" type="button" hidden>تسجيل خروج</button>
  </div>
</aside>

<aside class="panel drawer" id="cartDrawer" aria-label="السلة">
  <div class="side-head">
    <strong style="font-size:17px">سلة المشتريات</strong>
    ${panelClose("cartDrawer")}
  </div>
  <div class="cart-items" id="cartItems"></div>
  <div class="cart-foot">
    <div class="ship-note" id="shipNote"></div>
    <div class="sum-row total"><span>المجموع</span><span id="cartTotal">0 ج.م</span></div>
    <button class="btn btn-neon btn-block" id="checkoutBtn" type="button">إتمام الطلب</button>
  </div>
</aside>

<div class="modal" id="searchModal">
  <div class="modal-box">
    ${modalClose("searchModal")}
    <div class="modal-title">ابحث عن قطعة</div>
    <input class="search-input" id="searchInput" type="search" placeholder="اسم القطعة أو الكود" autocomplete="off">
    <div class="search-results" id="searchResults"></div>
  </div>
</div>

<div class="modal" id="productModal">
  <div class="modal-box">
    ${modalClose("productModal")}
    <div id="productBody"></div>
  </div>
</div>

<div class="modal" id="checkoutModal">
  <div class="modal-box">
    ${modalClose("checkoutModal")}
    <div class="modal-title">إتمام الطلب</div>
    <form id="checkoutForm" class="co-box" novalidate>
      <label class="field" id="fName"><span>الاسم</span>
        <input id="coName" type="text" autocomplete="name" maxlength="80">
      </label>
      <label class="field" id="fPhone"><span>رقم الموبايل</span>
        <input id="coPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx" maxlength="24">
      </label>
      <label class="field" id="fGov"><span>المحافظة</span>
        <select id="coGov">
          <option value="">اختار المحافظة</option>
          ${GOV_OPTIONS}
        </select>
      </label>
      <label class="field" id="fAddr"><span>العنوان بالتفصيل</span>
        <textarea id="coAddr" maxlength="300"></textarea>
      </label>
      <label class="field"><span>ملاحظات (اختياري)</span>
        <textarea id="coNotes" maxlength="300"></textarea>
      </label>
      <details class="co-coupon" id="coCouponBox">
        <summary>عندك كود خصم؟ (اختياري)</summary>
        <div class="field">
          <div class="coupon-row">
            <input id="coCoupon" type="text" dir="ltr" maxlength="30" autocomplete="off" autocapitalize="characters" placeholder="كود الخصم">
            <button class="btn btn-ghost btn-sm" id="coCouponBtn" type="button">تطبيق</button>
          </div>
          <div class="coupon-msg" id="coCouponMsg" hidden></div>
        </div>
      </details>
      <div class="co-sum">
        <div class="sum-row"><span>عدد القطع</span><span id="coCount">0</span></div>
        <div class="sum-row"><span>المجموع</span><span id="coSubtotal">0 ج.م</span></div>
        <div class="sum-row" id="coDiscRow" hidden><span>خصم الكوبون</span><span id="coDiscount">0 ج.م</span></div>
        <div class="sum-row"><span>الشحن</span><span id="coShipping">—</span></div>
        <div class="sum-row total"><span>الإجمالي</span><span id="coTotal">0 ج.م</span></div>
      </div>
      <div class="pm-note">الدفع عند الاستلام فقط</div>
      <button class="btn btn-neon btn-block" id="coSubmit" type="submit">تأكيد الطلب</button>
    </form>
  </div>
</div>

<div class="modal" id="shipModal">
  <div class="modal-box">
    ${modalClose("shipModal")}
    <div class="modal-title">أسعار الشحن</div>
    <form id="shipForm" class="co-box" novalidate>
      <div class="ship-row">
        <span>الشحن الافتراضي</span>
        <input class="ship-input set" id="shipDefault" type="number" min="0" step="1" inputmode="numeric">
      </div>
      <p class="pm-note" style="margin:0">سيب خانة المحافظة فاضية عشان تاخد السعر الافتراضي. لو العميل طلب قطعتين أو أكتر الشحن مجاني تلقائي.</p>
      <div class="ship-list" id="shipList"></div>
      <button class="btn btn-neon btn-block" id="shipSubmit" type="submit">حفظ الأسعار</button>
    </form>
  </div>
</div>

<div class="modal" id="socialModal">
  <div class="modal-box">
    ${modalClose("socialModal")}
    <div class="modal-title">روابط التواصل</div>
    <form id="socialForm" class="co-box" novalidate>
      <div class="soc-list" id="socialRows"></div>
      <p class="pm-note" style="margin:0">لو سيبت الخانة فاضية، أو قفلت "ظاهر"، الأيقونة مش هتظهر للعملاء. اكتب اللينك كامل ويبدأ بـ https://</p>
      <button class="btn btn-neon btn-block" id="socialSubmit" type="submit">حفظ الروابط</button>
    </form>
  </div>
</div>

<div class="modal" id="orderDoneModal">
  <div class="modal-box">
    ${modalClose("orderDoneModal")}
    <div class="done-box">
      <div class="done-mark">✓</div>
      <div class="modal-title" style="padding:0">تم استلام طلبك</div>
      <p>رقم الطلب</p>
      <div class="order-no" id="orderNo"></div>
      <button class="btn btn-ghost btn-sm" id="orderCopyBtn" type="button">نسخ الرقم</button>
      <p class="pm-note">احتفظ برقم الطلب. الدفع عند الاستلام. الطلب اتحفظ على جهازك وتقدر تتابعه في أي وقت.</p>
      <a class="btn btn-neon btn-block" id="orderTrackBtn" href="track.html">تتبع طلبك</a>
      <a class="btn btn-ghost btn-block" id="orderWaBtn" href="#" target="_blank" rel="noopener">احفظ لينك التتبع على واتساب</a>
      <button class="btn btn-ghost" type="button" data-close-modal="orderDoneModal">تمام</button>
    </div>
  </div>
</div>

<div class="edit-bar" id="editBar">
  <span>وضع التعديل شغال · اضغط على أي نص عشان تعدّله</span>
  <button class="btn btn-ghost btn-sm" id="shipEditBtn" type="button">الشحن</button>
  <button class="btn btn-ghost btn-sm" id="socialEditBtn" type="button">التواصل</button>
  <button class="btn btn-ghost btn-sm" id="editExit" type="button">خروج</button>
</div>

<button class="to-top" id="toTop" type="button" aria-label="للأعلى">${SVG.up}</button>
`;

const FOOTER_HTML = `
<footer class="footer">
  <img class="foot-logo" src="images/logo.png" alt="4th">
  <div class="social-row" id="socialRow"></div>
  <nav class="foot-links" aria-label="روابط مهمة">
    <a href="track.html">تتبع طلبك</a>
    <a href="returns.html">الاستبدال والاسترجاع</a>
    <a href="privacy.html">سياسة الخصوصية</a>
  </nav>
  <p data-edit="footerText">${esc(DEFAULT_SETTINGS.footerText)}</p>
</footer>
`;

/* ---------- State ---------- */
let products = [];          // القطع الظاهرة (من غير اللي في كوليكشن مخفي)
let rawProducts = [];
let collections = [];       // الكوليكشنات الظاهرة بس
let hiddenColIds = new Set();
let settings = { ...DEFAULT_SETTINGS };
let productsReady = false;
let collectionsReady = false;
let settingsReady = false;
let isAdmin = false;
let editOn = false;
let started = false;

const productSubs = new Set();
const collectionSubs = new Set();
const settingsSubs = new Set();

const FIELD_IDS = ["fName", "fPhone", "fGov", "fAddr"];

/* ---------- Public API ---------- */
export function getProducts() { return products; }
export function getCollections() { return collections; }
export function getSettings() { return settings; }

export function subscribeProducts(fn) {
  productSubs.add(fn);
  if (productsReady) fn(products);
  return () => productSubs.delete(fn);
}

export function subscribeCollections(fn) {
  collectionSubs.add(fn);
  if (collectionsReady) fn(collections);
  return () => collectionSubs.delete(fn);
}

export function subscribeSettings(fn) {
  settingsSubs.add(fn);
  if (settingsReady) fn(settings);
  return () => settingsSubs.delete(fn);
}

function emit(set, value) {
  set.forEach(fn => {
    try { fn(value); } catch (err) { console.error("subscriber", err); }
  });
}

export function initShell() {
  if (started) return;
  started = true;

  document.head.insertAdjacentHTML("beforeend", EXTRA_STYLE);
  // لوجو التحميل بيظهر مرة واحدة بس في الزيارة. بعد كده التنقل بين الصفحات من غير ما يغطي الشاشة.
  document.body.insertAdjacentHTML("afterbegin", shouldPlayIntro() ? SHELL_TOP : SHELL_TOP.replace(LOADER_HTML, ""));
  document.body.insertAdjacentHTML("beforeend", FOOTER_HTML);

  bindUI();
  renderAnnounce();
  initMagnetic();
  startLoader();
  initCart();
  renderNav();
  renderMyOrdersBtn();
  renderCats();
  applyTexts();
  renderSocials();
  startListeners();
}

/* ---------- Loader ---------- */
function startLoader() {
  const loader = $("#loader");
  const root = document.documentElement;
  if (!loader) { root.classList.remove("intro-on"); return; }

  try { sessionStorage.setItem(INTRO_KEY, "true"); } catch (e) {}
  root.style.overflow = "hidden";           // قفل السكرول أثناء المقدمة
  root.classList.add("intro-scale");        // الموقع واقف تحت المقدمة مصغّر شوية

  const num = $("#introNum");
  const at = (ms, fn) => setTimeout(fn, ms);
  const tick = n => { num.textContent = n; num.classList.remove("lock"); void num.offsetWidth; num.classList.add("lock"); };
  tick("1");
  at(650, () => tick("2"));
  at(1300, () => tick("3"));
  at(1950, () => { loader.classList.add("four"); });      // "4" بيستقر
  at(2450, () => { loader.classList.add("th"); });        // "th" بتتحرك جنبه فتتكوّن "4th"
  at(3000, () => { loader.classList.add("play"); });      // الخط + WEAR YOUR FORCE
  at(4100, () => {                                        // الستارة تتفتح والموقع يكبر من تحتها
    loader.classList.add("open");
    root.classList.add("intro-open");
    at(300, () => root.classList.remove("intro-on"));      // حركة الهيرو تبدأ مع فتح الستارة
  });
  at(5300, () => {                                        // تنضيف كامل: مفيش مقدمة ولا فيديو
    loader.querySelectorAll("video").forEach(v => { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} });
    loader.remove();
    root.classList.remove("intro-on", "intro-open", "intro-scale");
    root.style.overflow = "";
  });

  // فيديو المقدمة: النصين بيشتغلوا مع بعض (كل نص بيعرض نصه من الفيديو الكامل)
  const vids = $$("#loader video");
  vids.forEach(v => {
    v.muted = true;
    v.addEventListener("playing", () => v.classList.add("ready"), { once: true });
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  });
  if (vids.length === 2) {
    vids[0].addEventListener("playing", () => {
      try { vids[1].currentTime = vids[0].currentTime; } catch (e) {}
    }, { once: true });
  }
}

/* ---------- Live data ---------- */
// الكوليكشنات اللي ليها قطع بس هي اللي بتظهر في القايمة وشريط الكوليكشنات (مفيش كوليكشن فاضي)
const navCollections = () => realCollections(productsReady
  ? collections.filter(c => products.some(p => p.active !== false && p.collectionId === c.id))
  : collections, sectionsOf(settings));

// عناصر الشريط العلوي: Mens / Women / All products + أي كوليكشن ثبّتّه من لوحة التحكم (settings/site.navBar)
const navItems = () => buildNavItems(settings, collections);

// ترجمة أسماء الكوليكشنات الإنجليزي (حقل nameEn) لـ i18n.js
function registerCollectionNames() {
  registerPairs([
    ...collections.map(c => [String(c.name || "").trim(), String(c.nameEn || "").trim()]),
    ...sectionsOf(settings).filter(x => !x.builtin).map(x => [x.name, x.nameEn])
  ]);
}

const byCollectionOrder = (a, b) =>
  (Number(a.order) || 0) - (Number(b.order) || 0) ||
  String(a.name || "").localeCompare(String(b.name || ""), "ar");

function startListeners() {
  // القطع المفعّلة بس: المخفية مش بتتحمّل ولا بتتحسب قراءات.
  // بيانات الكاش ممكن تكون قديمة، فالسلة مابتتنضّفش غير لما السيرفر يأكد.
  listen("products", (list, meta) => {
    rawProducts = list.sort(byOrder);
    products = rawProducts.filter(p => !hiddenColIds.has(p.collectionId));
    productsReady = true;
    syncCart(products, { prune: !(meta && meta.fromCache) });
    if (collectionsReady) { renderNav(); renderCats(); }
    if ($("#searchModal").classList.contains("open")) renderSearch();
    emit(productSubs, products);
  }, { where: [["active", "==", true]] });

  listen("collections", list => {
    const all = list.sort(byCollectionOrder);
    hiddenColIds = new Set(all.filter(c => c.hidden === true).map(c => c.id));
    collections = all.filter(c => !c.hidden);
    const before = products.length;
    products = rawProducts.filter(p => !hiddenColIds.has(p.collectionId));
    collectionsReady = true;
    registerCollectionNames();
    if (productsReady && products.length !== before) emit(productSubs, products);
    renderNav();
    renderCats();
    emit(collectionSubs, collections);
  });

  listenSettings(s => {
    settings = s;
    settingsReady = true;
    registerCollectionNames();
    renderNav();
    renderCats();
    applyTexts();
    renderSocials();
    renderExtras();
    setCartSettings(settings);
    emit(settingsSubs, settings);
  });

  onUser(handleUser);
}

/* ---------- Texts (data-edit) ---------- */
function applyTexts() {
  $$("[data-edit]").forEach(el => {
    if (el === document.activeElement) return;
    const val = settings[el.dataset.edit];
    if (typeof val === "string" && el.textContent !== val) el.textContent = val;
  });
}

/* ---------- Social links ---------- */
// Accepts only full http(s) links. Returns "" for anything else.
function safeUrl(u) {
  const s = String(u || "").trim();
  if (!s) return "";
  try {
    const url = new URL(s);
    return (url.protocol === "https:" || url.protocol === "http:") ? url.href : "";
  } catch {
    return "";
  }
}

// Full list in a fixed order, using saved values when they exist
function getSocials() {
  const saved = Array.isArray(settings.socials) ? settings.socials : null;
  if (!saved) return SOCIAL_DEFAULTS.map(d => ({ ...d }));
  return SOCIAL_DEFAULTS.map(d => {
    const s = saved.find(x => x && x.key === d.key);
    return s ? { ...d, ...s } : { ...d };
  });
}

function renderSocials() {
  const box = $("#socialRow");
  if (!box) return;

  const list = getSocials().filter(s => s.active !== false && safeUrl(s.url));

  box.innerHTML = list.map((s, i) => `
    <a class="social-btn" href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer"
      aria-label="${esc(s.label)}" title="${esc(s.label)}" style="animation-delay:${i * 90}ms">
      <span class="social-ico">${SOCIAL_ICONS[s.key] || ""}</span>
      <span>${esc(s.label)}</span>
    </a>`).join("");
}

function openSocialModal() {
  if (!isAdmin) return;

  $("#socialRows").innerHTML = getSocials().map(s => `
    <div class="soc-row" data-soc="${esc(s.key)}">
      <div class="soc-head">
        <span>${esc(s.label)}</span>
        <label class="soc-toggle"><input type="checkbox" data-field="active" ${s.active !== false ? "checked" : ""}> ظاهر</label>
      </div>
      <input class="soc-input" type="url" dir="ltr" data-field="url" value="${esc(s.url || "")}" placeholder="https://">
    </div>`).join("");

  openModal("socialModal");
}

async function saveSocials(e) {
  e.preventDefault();

  const btn = $("#socialSubmit");
  const list = [];
  let bad = false;

  $$("#socialRows [data-soc]").forEach(row => {
    const key = row.dataset.soc;
    const base = SOCIAL_DEFAULTS.find(d => d.key === key);
    const input = row.querySelector('[data-field="url"]');
    const active = row.querySelector('[data-field="active"]').checked;
    const raw = input.value.trim();
    const clean = safeUrl(raw);
    const ok = !raw || !!clean;

    input.classList.toggle("bad", !ok);
    if (!ok) bad = true;

    list.push({
      key,
      label: base ? base.label : key,
      url: clean,
      active
    });
  });

  if (bad) {
    toast("اكتب لينكات كاملة تبدأ بـ https://", "err");
    return;
  }

  btn.disabled = true;
  btn.textContent = "جاري الحفظ...";

  try {
    await saveSettings({ socials: list });
    closeModal("socialModal");
    toast("اتحفظت الروابط", "ok");
  } catch (err) {
    console.error("saveSocials", err);
    toast(
      err && err.code === "permission-denied"
        ? "مفيش صلاحية للحفظ، اتأكد إنك داخل بحساب الأدمن"
        : "حصل خطأ في الحفظ، جرب تاني",
      "err"
    );
  } finally {
    btn.disabled = false;
    btn.textContent = "حفظ الروابط";
  }
}

/* ---------- Navigation (sidebar + collections bar) ---------- */
function pageInfo() {
  const file = location.pathname.split("/").pop() || "index.html";
  const c = new URLSearchParams(location.search).get("c") || "all";
  return { file, c, isCollection: file === "collection.html", isHome: file === "index.html" || file === "" };
}

function renderNav() {
  const nav = $("#sideNav");
  if (!nav) return;
  const info = pageInfo();
  const link = (href, active, label) =>
    `<a href="${href}" class="${active ? "active" : ""}"><span>${esc(label)}</span><span>←</span></a>`;

  let html = link("index.html", info.isHome, "الرئيسية");

  // نفس عناصر الشريط العلوي (Mens / Women / All products + المثبّت)
  const items = navItems();
  html += items.map(it => link(it.href, info.isCollection && info.c === it.id, it.label)).join("");

  // باقي الكوليكشنات (اللي مش مثبّتة في الشريط) تفضل ظاهرة في القائمة الجانبية
  const pinned = new Set(items.map(it => it.id));
  const rest = navCollections().filter(c => !pinned.has(c.id));
  if (rest.length) {
    html += `<div class="side-label">الكوليكشنات</div>`;
    html += rest.map(c => link(`collection.html?c=${encodeURIComponent(c.id)}`, info.isCollection && info.c === c.id, c.name)).join("");
  }

  html += `<div class="side-label">طلباتك</div>
    <a href="track.html" class="${info.file === "track.html" ? "active" : ""}"><span>تتبع طلبك${getMyOrders().length ? ` <b class="side-badge">${getMyOrders().length}</b>` : ""}</span><span>←</span></a>`;

  nav.innerHTML = html;
}

function renderCats() {
  const list = $("#catList");
  if (!list) return;
  const info = pageInfo();
  list.innerHTML = navItems().map(it =>
    `<a class="cat-chip${info.isCollection && info.c === it.id ? " active" : ""}" href="${it.href}">${esc(it.label)}</a>`
  ).join("");
  revealActiveChip();
}

// بيحرّك شريط الكوليكشنات بس عشان الكوليكشن الحالي يبان، من غير ما يحرّك الصفحة
function revealActiveChip() {
  requestAnimationFrame(() => {
    const a = $("#catList .cat-chip.active");
    if (a) a.scrollIntoView({ inline: "center", block: "nearest" });
  });
}

// بتتنادى لما الصفحة تغيّر الكوليكشن من غير ما تعمل reload (collection.js)
export function refreshNav() {
  renderNav();
  const info = pageInfo();
  $$("#catList .cat-chip").forEach(a => {
    let c = "all";
    try { c = new URL(a.href, location.href).searchParams.get("c") || "all"; } catch (e) {}
    a.classList.toggle("active", info.isCollection && info.c === c);
  });
  revealActiveChip();
}

/* ---------- Extras: WhatsApp button + size guide (controlled from admin > إضافات الموقع) ---------- */
let sgObserver = null;

// لون الموقع واللغة الافتراضية: من لوحة التحكم > إضافات الموقع
// theme.js اختياري: لو الملف مش موجود، الموقع بيكمل شغل بالألوان الافتراضية بدل ما يقع كله
let themeLib = null;
import("./theme.js")
  .then(m => { themeLib = m; applySiteTheme(); })
  .catch(err => console.warn("theme.js مش موجود في فولدر js، الموقع شغال بالألوان الافتراضية", err));

function applySiteTheme() {
  if (themeLib) {
    const th = settings.theme || {};
    themeLib.applyTheme(themeLib.themeVars(th.accent || themeLib.DEFAULT_ACCENT));
  }
}

// شريط الإعلانات فوق الهيدر: بياخد نص العرض الدايم من إعدادات الموقع
function renderAnnounce() {
  const text = String((settings && settings.permanentOffer) || "").trim();
  const t = $("#announceText");
  if (t && t.textContent !== text) t.textContent = text;
  document.body.classList.toggle("no-announce", !text);
}

// تأثير مغناطيسي خفيف للأزرار الأساسية (على الأجهزة اللي فيها ماوس بس)
function initMagnetic() {
  if (!window.matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  document.addEventListener("pointermove", e => {
    const b = e.target instanceof Element ? e.target.closest(".btn-neon") : null;
    if (!b || b.disabled) return;
    const r = b.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) / r.width;
    const y = (e.clientY - (r.top + r.height / 2)) / r.height;
    b.style.setProperty("--mx", (x * 8).toFixed(1) + "px");
    b.style.setProperty("--my", (y * 6).toFixed(1) + "px");
  });
  document.addEventListener("pointerout", e => {
    const b = e.target instanceof Element ? e.target.closest(".btn-neon") : null;
    if (!b) return;
    b.style.removeProperty("--mx");
    b.style.removeProperty("--my");
  });
}

function renderExtras() {
  applySiteTheme();
  renderAnnounce();
  renderWhatsApp();
  renderSizeGuide();
  initPixels();
}

// الرابط بيتبني من الصفحة الحالية وقت الضغط، عشان لو العميل فتح قطعة بعد تحميل الصفحة، لينكها يتبعت مع الرسالة
function waHref() {
  const w = settings.whatsapp || {};
  const num = waNum(w.number) || waNum(WHATSAPP_NUMBER);
  let msg = String(w.message || "").trim();
  if (new URLSearchParams(location.search).get("p")) {
    const c = window.__4thProduct || {};   // product.js بيحدّثه: الاسم والمقاس والسعر والصورة
    msg = (msg ? msg + "\n" : "") +
      (c.name ? c.name + "\n" : "") +
      (c.size ? "المقاس: " + c.size + "\n" : "") +
      (c.price ? "السعر: " + c.price + "\n" : "") +
      location.href +
      (c.image ? "\n" + c.image : "");
  }
  return "https://wa.me/" + num + (msg ? "?text=" + encodeURIComponent(msg) : "");
}

function renderWhatsApp() {
  const w = settings.whatsapp || {};
  const num = waNum(w.number) || waNum(WHATSAPP_NUMBER);
  let a = $("#waFloat");
  const on = w.number ? w.enabled : true;   // من غير رقم في لوحة التحكم، بيشتغل بالرقم الاحتياطي

  if (!on || num.length < 10 || num.length > 15) {
    if (a) a.remove();
    return;
  }

  if (!a) {
    a = document.createElement("a");
    a.id = "waFloat";
    a.className = "wa-float";
    a.target = "_blank";
    a.rel = "noopener";
    a.setAttribute("aria-label", "واتساب");
    a.innerHTML = SOCIAL_ICONS.whatsapp;
    const refresh = () => { a.href = waHref(); };
    a.addEventListener("pointerdown", refresh);
    a.addEventListener("click", refresh);
    document.body.appendChild(a);
  }

  a.href = waHref();
}

function ensureSizeGuideLink() {
  const body = $("#productBody");
  if (!body || !body.children.length || $(".sg-link", body)) return;

  const link = document.createElement("button");
  link.type = "button";
  link.className = "sg-link";
  link.setAttribute("data-size-guide", "");
  link.textContent = "دليل المقاسات";

  const sizes = body.querySelector(".sizes");
  if (sizes) sizes.after(link);
  else body.appendChild(link);
}

function renderSizeGuide() {
  const g = settings.sizeGuide || {};
  const rows = (Array.isArray(g.rows) ? g.rows : []).filter(r => r && String(r.size || "").trim());
  const on = !!g.enabled && rows.length > 0;
  let m = $("#sizeGuideModal");

  if (!on) {
    if (m) m.remove();
    $$(".sg-link").forEach(x => x.remove());
    return;
  }

  if (!m) {
    m = document.createElement("div");
    m.className = "modal";
    m.id = "sizeGuideModal";
    document.body.appendChild(m);
  }

  const note = String(g.note || "").trim();
  m.innerHTML = `
    <div class="modal-box">
      ${modalClose("sizeGuideModal")}
      <div class="modal-title">دليل المقاسات</div>
      <div class="sg-wrap">
        <table class="sg-table">
          <thead><tr><th>المقاس</th><th>العرض (سم)</th><th>الطول (سم)</th></tr></thead>
          <tbody>
            ${rows.map(r => `<tr><td>${esc(r.size)}</td><td>${esc(r.chest || "-")}</td><td>${esc(r.length || "-")}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
      ${note ? `<p class="pm-note">${esc(note)}</p>` : ""}
    </div>`;

  ensureSizeGuideLink();

  // نافذة القطعة بتتعاد رسمها كل ما العميل يفتح قطعة، فنضيف اللينك تاني
  const body = $("#productBody");
  if (body && !sgObserver) {
    sgObserver = new MutationObserver(() => {
      if ($("#sizeGuideModal")) ensureSizeGuideLink();
    });
    sgObserver.observe(body, { childList: true });
  }
}

/* ---------- Ad pixels: Meta (Facebook/Instagram) + TikTok ---------- */
// الـ IDs بتتحط من لوحة التحكم > إضافات الموقع. لو فاضية، مفيش أي سكريبت خارجي بيتحمل.
let metaLoaded = false;
let ttLoaded = false;

function initPixels() {
  const px = settings.pixels || {};
  const meta = String(px.metaId || "").trim();
  const tt = String(px.tiktokId || "").trim();

  if (!metaLoaded && /^\d{8,20}$/.test(meta)) {
    metaLoaded = true;
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = true; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", meta);
    window.fbq("track", "PageView");
  }

  if (!ttLoaded && /^[A-Za-z0-9]{10,30}$/.test(tt)) {
    ttLoaded = true;
    (function (w, d, t) {
      w.TiktokAnalyticsObject = t;
      var ttq = w[t] = w[t] || [];
      ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"];
      ttq.setAndDefer = function (o, m) {
        o[m] = function () { o.push([m].concat(Array.prototype.slice.call(arguments, 0))); };
      };
      for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.instance = function (id) {
        var inst = ttq._i[id] || [];
        for (var n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(inst, ttq.methods[n]);
        return inst;
      };
      ttq.load = function (id, opts) {
        var src = "https://analytics.tiktok.com/i18n/pixel/events.js";
        ttq._i = ttq._i || {}; ttq._i[id] = []; ttq._i[id]._u = src;
        ttq._t = ttq._t || {}; ttq._t[id] = +new Date();
        ttq._o = ttq._o || {}; ttq._o[id] = opts || {};
        var el = d.createElement("script");
        el.type = "text/javascript"; el.async = true; el.src = src + "?sdkid=" + id + "&lib=" + t;
        var first = d.getElementsByTagName("script")[0];
        first.parentNode.insertBefore(el, first);
      };
      ttq.load(tt);
      ttq.page();
    })(window, document, "ttq");
  }
}

function track(metaEvent, metaData, ttEvent, ttData) {
  try { if (metaLoaded && window.fbq) window.fbq("track", metaEvent, metaData); } catch (e) {}
  try { if (ttLoaded && window.ttq) window.ttq.track(ttEvent, ttData); } catch (e) {}
}

window.addEventListener("product:view", e => {
  const d = e.detail || {};
  track(
    "ViewContent",
    { content_ids: [d.id], content_name: d.name, content_type: "product", value: d.price, currency: "EGP" },
    "ViewContent",
    { contents: [{ content_id: d.id, content_name: d.name, content_type: "product", price: d.price }], value: d.price, currency: "EGP" }
  );
});

window.addEventListener("cart:add", e => {
  const d = e.detail || {};
  const value = (Number(d.price) || 0) * (Number(d.qty) || 1);
  track(
    "AddToCart",
    { content_ids: [d.id], content_name: d.name, content_type: "product", value, currency: "EGP" },
    "AddToCart",
    { contents: [{ content_id: d.id, content_name: d.name, content_type: "product", quantity: d.qty, price: d.price }], value, currency: "EGP" }
  );
});

/* ---------- طلبات العميل على جهازه: كود التتبع يفضل محفوظ حتى لو قفل الموقع ورجع ---------- */
const MY_ORDERS_KEY = "4th_my_orders_v1";

export function getMyOrders() {
  try {
    const list = JSON.parse(localStorage.getItem(MY_ORDERS_KEY) || "[]");
    return Array.isArray(list) ? list.filter(o => o && o.orderNo && o.phone) : [];
  } catch (e) {
    return [];
  }
}

function saveMyOrder(o) {
  try {
    const list = getMyOrders().filter(x => x.orderNo !== o.orderNo);
    list.unshift(o);
    localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(list.slice(0, 10)));
  } catch (e) {}
}

// أيقونة "طلباتي" في الهيدر، بتظهر بس لو العميل عنده طلب محفوظ
function renderMyOrdersBtn() {
  const actions = $(".hdr-actions");
  if (!actions) return;
  const n = getMyOrders().length;
  let a = $("#myOrdersBtn");

  if (!n) {
    if (a) a.remove();
    return;
  }

  if (!a) {
    a = document.createElement("a");
    a.id = "myOrdersBtn";
    a.className = "icon-btn";
    a.href = "track.html";
    a.setAttribute("aria-label", "تتبع طلبك");
    a.setAttribute("title", "تتبع طلبك");
    a.innerHTML = `${SVG.box}<span class="badge" data-my-orders-count></span>`;
    actions.insertBefore(a, $("#cartBtn"));
  }
  a.querySelector("[data-my-orders-count]").textContent = n;
}

async function copyOrderNo() {
  const text = $("#orderNo").textContent.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const range = document.createRange();
    range.selectNodeContents($("#orderNo"));
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    try { document.execCommand("copy"); } catch (e2) {}
  }
  toast("اتنسخ الرقم", "ok");
}

/* ---------- Auth ---------- */
async function handleUser(user) {
  let admin = false;
  if (user) admin = await checkIsAdmin(user);
  isAdmin = admin;
  renderAuth(user, admin);
}

function renderAuth(user, admin) {
  const show = !!(user && admin);

  $("#loginBtn").hidden = show;
  $("#userBox").hidden = !show;
  $("#userEmail").textContent = show ? user.email : "";
  $("#logoutBtn").hidden = !show;
  $("#editModeBtn").hidden = !show;
  $("#adminBtn").hidden = !show;

  if (!show) setEditMode(false);
}

function authMessage(err) {
  switch (err && err.code) {
    case "auth/popup-closed-by-user": return "اتقفل نافذة تسجيل الدخول";
    case "auth/cancelled-popup-request": return "";
    case "auth/popup-blocked": return "اسمح بالـ Popup وجرب تاني";
    case "auth/unauthorized-domain": return "افتح الموقع على localhost";
    default: return "حصل خطأ في تسجيل الدخول";
  }
}

async function onLogin() {
  try {
    const cred = await loginWithGoogle();
    const ok = await checkIsAdmin(cred.user);
    if (!ok) {
      toast("الحساب ده مش أدمن", "err");
      await logout();
      return;
    }
    closePanel("sidebar");
    toast("أهلاً بيك", "ok");
  } catch (err) {
    console.error("login", err);
    const msg = authMessage(err);
    if (msg) toast(msg, "err");
  }
}

async function onLogout() {
  try {
    await logout();
    toast("اتسجل خروجك", "ok");
  } catch (err) {
    console.error("logout", err);
    toast("حصل خطأ، جرب تاني", "err");
  }
}

/* ---------- Edit mode ---------- */
function setEditMode(on) {
  editOn = !!on && isAdmin;
  if (editOn) closeAll();

  document.body.classList.toggle("edit-mode", editOn);
  $("#editBar").classList.toggle("show", editOn);
  $$("[data-edit]").forEach(el => {
    el.contentEditable = editOn ? "true" : "false";
  });

  if (!editOn && document.activeElement && document.activeElement.hasAttribute("data-edit")) {
    document.activeElement.blur();
  }
}

function editableFrom(e) {
  const t = e.target;
  return t instanceof Element ? t.closest("[data-edit]") : null;
}

function bindEdit() {
  document.addEventListener("focusin", e => {
    const el = editableFrom(e);
    if (!el || !editOn) return;
    el.dataset.orig = el.textContent.trim();
  });

  document.addEventListener("keydown", e => {
    if (!editOn || e.key !== "Enter" || e.shiftKey) return;
    const el = editableFrom(e);
    if (!el) return;
    e.preventDefault();
    el.blur();
  });

  document.addEventListener("paste", e => {
    const el = editableFrom(e);
    if (!el || !editOn) return;
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData("text/plain");
    document.execCommand("insertText", false, text.replace(/\s+/g, " "));
  });

  document.addEventListener("focusout", e => {
    const el = editableFrom(e);
    if (!el || !editOn) return;
    saveEdit(el);
  });
}

async function saveEdit(el) {
  const key = el.dataset.edit;
  const orig = el.dataset.orig ?? "";
  const text = el.textContent.replace(/\s+/g, " ").trim();

  if (!text) {
    toast("النص مينفعش يكون فاضي", "err");
    el.textContent = orig;
    return;
  }
  if (text === orig) {
    el.textContent = text;
    return;
  }

  el.textContent = text;
  try {
    await saveSettings({ [key]: text });
    toast("اتحفظ التعديل", "ok");
  } catch (err) {
    console.error("saveEdit", err);
    el.textContent = orig;
    toast(
      err && err.code === "permission-denied"
        ? "مفيش صلاحية للحفظ، اتأكد إنك داخل بحساب الأدمن"
        : "حصل خطأ في الحفظ، جرب تاني",
      "err"
    );
  }
}

/* ---------- Shipping editor (admin, edit mode) ---------- */
function feeValue(v) {
  return v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
}

function openShipModal() {
  if (!isAdmin) return;

  const def = Number(settings.defaultShipping) || 0;
  const fees = settings.shippingFees || {};

  $("#shipDefault").value = def;
  $("#shipDefault").classList.remove("bad");

  $("#shipList").innerHTML = GOVERNORATES.map(g => {
    const has = feeValue(fees[g]);
    return `
      <div class="ship-row">
        <span>${esc(g)}</span>
        <input class="ship-input${has ? " set" : ""}" type="number" min="0" step="1" inputmode="numeric"
          data-gov="${esc(g)}" value="${has ? esc(Number(fees[g])) : ""}" placeholder="${def}">
      </div>`;
  }).join("");

  openModal("shipModal");
}

function updateShipPlaceholders() {
  const def = $("#shipDefault").value;
  $$("#shipList input[data-gov]").forEach(inp => {
    inp.placeholder = def === "" ? "0" : def;
  });
}

function markShipInput(inp) {
  inp.classList.toggle("set", inp.value.trim() !== "");
  inp.classList.remove("bad");
}

async function saveShipping(e) {
  e.preventDefault();

  const btn = $("#shipSubmit");
  const defEl = $("#shipDefault");
  const defRaw = defEl.value.trim();
  const defNum = Number(defRaw);

  let bad = false;

  if (defRaw === "" || !Number.isFinite(defNum) || defNum < 0) {
    defEl.classList.add("bad");
    bad = true;
  } else {
    defEl.classList.remove("bad");
  }

  const fees = {};
  $$("#shipList input[data-gov]").forEach(inp => {
    const raw = inp.value.trim();
    const gov = inp.dataset.gov;

    if (raw === "") {
      fees[gov] = null;
      inp.classList.remove("bad");
      return;
    }

    const n = Number(raw);
    if (Number.isFinite(n) && n >= 0) {
      fees[gov] = Math.round(n);
      inp.classList.remove("bad");
    } else {
      inp.classList.add("bad");
      bad = true;
    }
  });

  if (bad) {
    toast("اكتب أسعار الشحن أرقام صحيحة", "err");
    return;
  }

  btn.disabled = true;
  btn.textContent = "جاري الحفظ...";

  try {
    await saveSettings({
      defaultShipping: Math.round(defNum),
      shippingFees: fees
    });
    closeModal("shipModal");
    toast("اتحفظت أسعار الشحن", "ok");
  } catch (err) {
    console.error("saveShipping", err);
    toast(
      err && err.code === "permission-denied"
        ? "مفيش صلاحية للحفظ، اتأكد إنك داخل بحساب الأدمن"
        : "حصل خطأ في الحفظ، جرب تاني",
      "err"
    );
  } finally {
    btn.disabled = false;
    btn.textContent = "حفظ الأسعار";
  }
}

/* ---------- Search ---------- */
const norm = s => String(s ?? "").toLowerCase().trim();

function openSearch() {
  const input = $("#searchInput");
  input.value = "";
  renderSearch();
  openModal("searchModal");
  setTimeout(() => input.focus(), 150);
}

function renderSearch() {
  const box = $("#searchResults");
  const q = norm($("#searchInput").value);

  if (!q) {
    box.innerHTML = `<div class="sr-empty">اكتب اسم القطعة أو الكود</div>`;
    return;
  }

  const list = products
    .filter(p => p.active !== false && (norm(p.name).includes(q) || norm(p.code).includes(q)))
    .slice(0, 20);

  if (!list.length) {
    box.innerHTML = `<div class="sr-empty">مفيش نتايج لـ "${esc(q)}"</div>`;
    return;
  }

  box.innerHTML = list.map(p => {
    const url = firstImage(p, 200);
    const thumb = url
      ? `<img src="${esc(url)}" alt="${esc(p.name)}">`
      : `<div class="ph" style="width:56px;height:68px;border-radius:10px;font-size:14px">4th</div>`;
    const href = `product.html?p=${encodeURIComponent(p.id)}`;
    return `
      <a class="sr-item" href="${href}">
        ${thumb}
        <div>
          <div class="sr-name">${esc(p.name)}</div>
          <div class="sr-meta">${esc(p.code || "")}</div>
        </div>
        <div class="sr-price">${money(p.price)}</div>
      </a>`;
  }).join("");
}

/* ---------- Checkout ---------- */
function openCheckout() {
  if (!getCart().length) {
    toast("السلة فاضية", "err");
    return;
  }
  closePanel("cartDrawer");
  renderSummary();
  openModal("checkoutModal");

  const t = calcTotals(getCart(), "", settings);
  track(
    "InitiateCheckout",
    { value: t.subtotal, currency: "EGP", num_items: t.count },
    "InitiateCheckout",
    { value: t.subtotal, currency: "EGP", quantity: t.count }
  );
}

let appliedCoupon = null;

function couponMsg(text, ok) {
  const el = $("#coCouponMsg");
  if (!el) return;
  el.hidden = !text;
  el.textContent = text || "";
  el.classList.toggle("ok", !!ok);
}

function resetCoupon(clearInput = false) {
  appliedCoupon = null;
  couponMsg("");
  if (clearInput) {
    $("#coCoupon").value = "";
    const box = $("#coCouponBox");
    if (box) box.open = false;
  }
}

function couponReasonText(chk) {
  if (chk.reason === "min") return `الكود ده بيشتغل على طلبات من ${chk.min} ج.م فأكتر`;
  return "الكود ده منتهي أو مش متاح";
}

async function applyCoupon() {
  const raw = $("#coCoupon").value;
  if (!raw.trim()) {
    couponMsg("اكتب كود الخصم", false);
    return;
  }

  const btn = $("#coCouponBtn");
  btn.disabled = true;
  try {
    const c = await fetchCoupon(raw);
    if (!c) {
      appliedCoupon = null;
      couponMsg("الكود ده مش صحيح", false);
    } else {
      const subtotal = calcTotals(getCart(), $("#coGov").value, settings).subtotal;
      const chk = checkCoupon(c, subtotal);
      if (chk.ok) {
        appliedCoupon = c;
        couponMsg("تم تطبيق الكود ✓", true);
      } else {
        appliedCoupon = null;
        couponMsg(couponReasonText(chk), false);
      }
    }
    renderSummary();
  } catch (err) {
    console.error("coupon", err);
    couponMsg("حصل خطأ، جرب تاني", false);
  } finally {
    btn.disabled = false;
  }
}

function renderSummary() {
  const items = getCart();
  const gov = $("#coGov").value;

  let discount = 0;
  if (appliedCoupon) {
    const chk = checkCoupon(appliedCoupon, calcTotals(items, gov, settings).subtotal);
    if (chk.ok) {
      discount = chk.discount;
    } else {
      appliedCoupon = null;
      couponMsg(couponReasonText(chk), false);
    }
  }

  const t = calcTotals(items, gov, settings, discount);

  $("#coCount").textContent = t.count;
  $("#coSubtotal").textContent = money(t.subtotal);
  $("#coDiscRow").hidden = !discount;
  $("#coDiscount").textContent = `- ${money(discount)}`;

  if (t.shipping === null) {
    $("#coShipping").textContent = "اختار المحافظة";
    $("#coTotal").textContent = `${money(t.subtotal - discount)} + الشحن`;
  } else {
    $("#coShipping").textContent = t.shipping === 0 ? "مجاني" : money(t.shipping);
    $("#coTotal").textContent = money(t.total);
  }
}

function readForm() {
  return {
    name: $("#coName").value.trim(),
    phone: normPhone($("#coPhone").value),
    governorate: $("#coGov").value,
    address: $("#coAddr").value.trim(),
    notes: $("#coNotes").value.trim()
  };
}

function validate(f) {
  const errs = {};
  if (!f.name) errs.fName = "اكتب اسمك";
  else if (f.name.length > 80) errs.fName = "الاسم طويل (80 حرف بحد أقصى)";
  if (!PHONE_RE.test(f.phone)) errs.fPhone = PHONE_ERR;
  if (!f.governorate) errs.fGov = "اختار المحافظة";
  if (!f.address) errs.fAddr = "اكتب العنوان";
  else if (f.address.length > 300) errs.fAddr = "العنوان طويل (300 حرف بحد أقصى)";
  return errs;
}

function showErrors(errs) {
  FIELD_IDS.forEach(id => $("#" + id)?.classList.toggle("err", !!errs[id]));
  const first = FIELD_IDS.find(id => errs[id]);
  if (first) toast(errs[first], "err");
  return !first;
}

function clearFieldError(e) {
  if (e.target instanceof Element) e.target.closest(".field")?.classList.remove("err");
}

async function onSubmit(e) {
  e.preventDefault();

  const form = readForm();
  if (!showErrors(validate(form))) return;

  const items = getCart();
  if (!items.length) {
    toast("السلة فاضية", "err");
    return;
  }

  const btn = $("#coSubmit");
  btn.disabled = true;
  btn.textContent = "جاري الإرسال...";

  try {
    // الكوبون بيتراجع من السيرفر تاني قبل الإرسال (ممكن يكون اتوقف أو انتهى)
    let coupon = null;
    let discount = 0;
    const subtotal = calcTotals(items, form.governorate, settings).subtotal;
    if (appliedCoupon) {
      coupon = await fetchCoupon(appliedCoupon.code);
      const chk = coupon ? checkCoupon(coupon, subtotal) : { ok: false, reason: "inactive" };
      if (!chk.ok) {
        resetCoupon();
        renderSummary();
        toast(couponReasonText(chk), "err");
        return;
      }
      discount = chk.discount;
    }
    const paid = calcTotals(items, form.governorate, settings, discount).total;

    const res = await createOrder({ customer: form, items, settings, coupon });
    if (!res.duplicate) track(
      "Purchase",
      { value: paid, currency: "EGP", content_type: "product", content_ids: items.map(i => i.productId), num_items: items.length },
      "CompletePayment",
      { value: paid, currency: "EGP", contents: items.map(i => ({ content_id: i.productId, content_name: i.name, quantity: i.qty, price: i.price })) }
    );
    clearCart();
    resetCoupon(true);
    $("#checkoutForm").reset();
    closeModal("checkoutModal");
    saveMyOrder({ orderNo: res.orderNo, phone: form.phone, total: res.total ?? paid, at: Date.now() });
    const trackPath = `track.html?o=${encodeURIComponent(res.orderNo)}&p=${encodeURIComponent(form.phone)}`;
    $("#orderNo").textContent = res.orderNo;
    $("#orderTrackBtn").href = trackPath;
    const waBtn = $("#orderWaBtn");
    if (waBtn) {
      const link = new URL(trackPath, location.href).href;
      waBtn.href = "https://wa.me/?text=" + encodeURIComponent(`طلبي من 4th\nرقم الطلب: ${res.orderNo}\nتتبع الطلب: ${link}`);
    }
    renderMyOrdersBtn();
    renderNav();
    openModal("orderDoneModal");
  } catch (err) {
    const expected = err && ["governorate-missing", "coupon-invalid", "coupon-used", "stock-changed", "price-changed", "timeout", "phone-invalid", "name-invalid", "address-invalid", "notes-invalid", "cart-empty", "cart-too-big"].includes(err.message);
    if (!expected) console.error("order", err);
    if (err && err.message === "governorate-missing") {
      toast("اختار المحافظة", "err");
    } else if (err && err.message === "coupon-invalid") {
      toast("الكود ده مش متاح", "err");
    } else if (err && err.message === "coupon-used") {
      couponMsg("الكود ده اتستخدم قبل كده بنفس الرقم", false);
      toast("الكود ده اتستخدم قبل كده بنفس الرقم", "err");
    } else if (err && (err.message === "stock-changed" || err.message === "price-changed")) {
      // نحدّث السلة بالبيانات الجديدة من السيرفر (القطعة اللي خلصت بتتشال)
      const asked = new Set(items.map(i => i.productId));
      syncCart([...products.filter(p => !asked.has(p.id)), ...(err.fresh || [])]);
      if (err.message === "stock-changed") {
        closeModal("checkoutModal");
        openPanel("cartDrawer");
        toast("فيه قطع في السلة خلصت أو الكمية اتغيرت. راجع السلة وجرب تاني", "err");
      } else {
        renderSummary();
        toast("سعر قطعة أو أكتر اتغير. راجع الإجمالي وأكّد الطلب تاني", "err");
      }
    } else if (err && err.message === "phone-invalid") {
      $("#fPhone")?.classList.add("err");
      toast(PHONE_ERR, "err");
    } else if (err && (err.message === "name-invalid" || err.message === "address-invalid" || err.message === "notes-invalid")) {
      const id = err.message === "name-invalid" ? "fName" : err.message === "address-invalid" ? "fAddr" : "fNotes";
      $("#" + id)?.classList.add("err");
      toast(err.message === "notes-invalid" ? "الملاحظات طويلة (300 حرف بحد أقصى)" : err.message === "name-invalid" ? "راجع الاسم (من 1 لـ 80 حرف)" : "راجع العنوان (من 1 لـ 300 حرف)", "err");
    } else if (err && err.message === "cart-empty") {
      toast("السلة فاضية", "err");
    } else if (err && err.message === "cart-too-big") {
      toast("الطلب كبير. قسّمه على طلبين (30 صنف أو 200 قطعة بحد أقصى)", "err");
    } else if (err && err.message === "timeout") {
      toast("النت ضعيف والطلب لسه ما اتأكدش. جرب تاني، ولو الطلب وصل مش هيتكرر", "err");
    } else if (err && err.code === "permission-denied") {
      toast("الطلب اترفض من السيرفر. راجع بياناتك وجرب تاني", "err");
    } else {
      toast("حصل خطأ، جرب تاني", "err");
    }
  } finally {
    btn.disabled = false;
    btn.textContent = "تأكيد الطلب";
  }
}

/* ---------- Header scroll ---------- */
let scrollTicking = false;
function onScroll() {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => {
    scrollTicking = false;
    const y = window.scrollY || document.documentElement.scrollTop;
    $("#topbar").classList.toggle("scrolled", y > 50);
    $("#toTop").classList.toggle("show", y > 700);
  });
}

/* ---------- UI bindings ---------- */
function bindUI() {
  $("#menuBtn").addEventListener("click", () => {
    openPanel("sidebar");
    preloadAuth().catch(() => {});
  });
  $("#cartBtn").addEventListener("click", () => openPanel("cartDrawer"));
  $("#searchBtn").addEventListener("click", openSearch);
  $("#checkoutBtn").addEventListener("click", openCheckout);
  $("#loginBtn").addEventListener("click", onLogin);
  $("#logoutBtn").addEventListener("click", onLogout);
  $("#editModeBtn").addEventListener("click", () => setEditMode(!editOn));
  $("#editExit").addEventListener("click", () => setEditMode(false));
  $("#shipEditBtn").addEventListener("click", openShipModal);
  $("#socialEditBtn").addEventListener("click", openSocialModal);
  $("#overlay").addEventListener("click", closeAll);
  $("#searchInput").addEventListener("input", () => renderSearch());

  const form = $("#checkoutForm");
  form.addEventListener("submit", onSubmit);
  form.addEventListener("input", clearFieldError);
  $("#coPhone").addEventListener("blur", e => {
    const v = normPhone(e.target.value);
    if (v) e.target.value = v;
  });

  $("#coCouponBtn").addEventListener("click", applyCoupon);
  $("#orderCopyBtn").addEventListener("click", copyOrderNo);
  $("#coCoupon").addEventListener("input", () => {
    if (appliedCoupon) {
      resetCoupon();
      renderSummary();
    } else {
      couponMsg("");
    }
  });
  $("#coCoupon").addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      applyCoupon();
    }
  });
  form.addEventListener("change", e => {
    clearFieldError(e);
    if (e.target.id === "coGov") renderSummary();
  });

  const shipForm = $("#shipForm");
  shipForm.addEventListener("submit", saveShipping);
  $("#shipDefault").addEventListener("input", e => {
    e.target.classList.remove("bad");
    updateShipPlaceholders();
  });
  $("#shipList").addEventListener("input", e => {
    if (e.target instanceof HTMLInputElement && e.target.dataset.gov) markShipInput(e.target);
  });

  $("#socialForm").addEventListener("submit", saveSocials);
  $("#socialRows").addEventListener("input", e => {
    if (e.target instanceof HTMLInputElement && e.target.dataset.field === "url") {
      e.target.classList.remove("bad");
    }
  });

  document.addEventListener("click", e => {
    if (!(e.target instanceof Element)) return;

    if (e.target.closest("[data-size-guide]")) {
      openModal("sizeGuideModal");
      return;
    }

    const mc = e.target.closest("[data-close-modal]");
    if (mc) {
      closeModal(mc.dataset.closeModal);
      return;
    }

    const pc = e.target.closest("[data-close]");
    if (pc) {
      closePanel(pc.dataset.close);
      return;
    }

    if (e.target.classList.contains("modal")) closeModal(e.target);
  });

  window.addEventListener("cart:change", () => {
    if ($("#checkoutModal").classList.contains("open")) renderSummary();
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  $("#toTop").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  bindEdit();
  bindPrefetch();
}

// أول ما العميل يقف بالماوس أو يلمس لينك لصفحة تانية، بنسخّن الصفحة دي في الكاش
const prefetched = new Set();
function bindPrefetch() {
  const warm = e => {
    const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
    if (!a || a.target === "_blank" || prefetched.size >= 24) return;
    let u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.origin !== location.origin || !/\.html$/.test(u.pathname)) return;
    if (/\/admin\.html$/.test(u.pathname)) return;
    if (u.pathname === location.pathname && u.search === location.search) return;
    const key = u.pathname + u.search;
    if (prefetched.has(key)) return;
    prefetched.add(key);
    const l = document.createElement("link");
    l.rel = "prefetch";
    l.href = u.href;
    document.head.appendChild(l);
  };
  document.addEventListener("pointerover", warm, { passive: true });
  document.addEventListener("touchstart", warm, { passive: true });
}