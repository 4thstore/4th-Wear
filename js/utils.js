// js/utils.js
const CLOUD_NAME = "khcjksrs";

// رقم واتساب الاحتياطي (بصيغة دولية بدون +). لو رقم واتساب اتحدد من لوحة التحكم، هو اللي بيتستخدم.
export const WHATSAPP_NUMBER = "201XXXXXXXXX";

/* ---------- DOM helpers ---------- */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// بتغيّر محتوى العنصر بس لو الـHTML اتغير فعلًا، عشان الصفحة ما تفلكرش ولا الصور تتحمّل تاني من غير سبب.
export function setHtml(el, html) {
  if (!el || el.__html === html) return false;
  el.__html = html;
  el.innerHTML = html;
  return true;
}

/* ---------- Text helpers ---------- */
export function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

export function money(n) {
  return `${Number(n) || 0} ج.م`;
}

export function byOrder(a, b) {
  return (Number(a.order) || 0) - (Number(b.order) || 0);
}

/* ---------- Sizes (مقاسات) ---------- */
// مفتاح المقاس للقطع من غير مقاسات (ساعات / عطور / إكسسوارات): colors[].stock = { ONE: 5 }
export const ONE_SIZE = "ONE";

// الاسم اللي بيظهر للعميل. المفتاح المخزّن "XXL" (قطع قديمة وطلبات قديمة) بيظهر "2XL".
export function sizeLabel(s) {
  if (s === ONE_SIZE) return "One Size";
  if (s === "XXL") return "2XL";
  return String(s ?? "");
}

// قطعة من غير مقاسات؟ بتتحدد بأي واحدة من: sizeType = "none" | noSize / sizeExempt / oneSize = true
// | الفئة/النوع/التاجات فيها ساعة/عطر/إكسسوار (category / type / tags).
const NOSIZE_RE = /watch|perfume|fragrance|cologne|accessor|wallet|belt|sunglass|ساع[ةات]|عطر|عطور|اكسسوار|إكسسوار|أكسسوار/i;
// الاسم بنفحصه بكلمات أضيق (عطر / perfume / ساعة...) عشان مانغلطش في قطع هدوم
const NOSIZE_NAME_RE = /perfume|fragrance|cologne|\bwatch(?!\s*cap)\b|عطر|عطور|ساع[ةات]/i;
export function isNoSize(p) {
  if (!p) return false;
  if (p.noSize === false) return false;               // اتحددت صراحة (من الأدمن) إنها بمقاسات
  if (p.noSize === true || p.sizeExempt === true || p.oneSize === true) return true;
  const t = String(p.sizeType || "").toLowerCase();
  if (t === "none" || t === "nosize" || t === "onesize" || t === "one") return true;
  if (t === "shoes") return false;
  // قطع قديمة محفوظة كـ "apparel" بالافتراضي: بنتعرف عليها من الفئة/النوع/التاجات/الاسم
  const hay = [p.category, p.type, p.productType, ...(Array.isArray(p.tags) ? p.tags : [p.tags])]
    .filter(Boolean).join(" ");
  return NOSIZE_RE.test(hay) || NOSIZE_NAME_RE.test(String(p.name || ""));
}

// قطعة من غير مقاسات مخزونها القديم متسجل تحت S/M/L...: بنجمعه تحت المفتاح ONE (في الذاكرة بس) عشان تظهر متاحة.
export function normStock(p) {
  if (!p || !isNoSize(p) || !Array.isArray(p.colors)) return p;
  return {
    ...p,
    colors: p.colors.map(c => {
      const st = (c && c.stock) || {};
      if (st.ONE !== undefined) return c;
      const sum = Object.values(st).reduce((a, v) => a + (Number(v) || 0), 0);
      return { ...c, stock: { ...st, ONE: sum } };
    }),
  };
}

/* ---------- Colors (قطع من غير ألوان: إكسسوارات...) ---------- */
// القطعة من غير ألوان ليها لون واحد داخلي اسمه "STD" (بيخزّن الصور والمخزون) ومابيظهرش للعميل.
export const NO_COLOR = "STD";
export const isNoColorName = n => n === NO_COLOR;
export function isNoColor(p) {
  if (!p) return false;
  if (p.noColor === true || p.colorExempt === true || p.oneColor === true) return true;
  const cols = p.colors || [];
  return cols.length === 1 && cols[0] && cols[0].name === NO_COLOR;
}

/* ---------- Phone numbers ---------- */
// الرقم دايمًا string (مش Number/parseInt عشان الصفر اللي في الأول ما يتشالش).
export const PHONE_RE = /^01[0125]\d{8}$/;

// بتقبل: 01012070513 | 010 1207 0513 | 010-1207-0513 | +201012070513 | 00201012070513
// | 201012070513 | 1012070513 | +20 (0) 10... | أرقام عربي (٠١٠...) وهندي (۰۱۰...)
// وبتشيل أي حروف مخفية بتيجي مع النسخ من واتساب/جهات الاتصال (LRM / RLM / NBSP ...).
// بترجّع دايمًا الشكل المحلي 01xxxxxxxxx (أو النص بعد التنضيف لو مش رقم صالح).
export function normPhone(raw) {
  let d = String(raw == null ? "" : raw)
    .replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, c => String(c.charCodeAt(0) - 0x06F0))
    .replace(/[^\d+]/g, "");                 // نسيب الأرقام و+ بس (بيشيل المسافات والشرطات والأقواس والحروف المخفية)
  d = d.replace(/(?!^)\+/g, "");               // أي + في النص غير أول حرف نشيله

  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);  // 0020...

  if (/^200(1[0125]\d{8})$/.test(d)) d = d.slice(2);      // 20 + 0 + 1x... (كتبوا الصفر بعد كود الدولة)
  else if (/^20(1[0125]\d{8})$/.test(d)) d = "0" + d.slice(2);
  else if (/^1[0125]\d{8}$/.test(d)) d = "0" + d;
  return d;
}

export const isValidPhone = raw => PHONE_RE.test(normPhone(raw));

// رسالة الخطأ (عربي + إنجليزي). الصفحة بتترجم العربي تلقائيًا، فنرجّع العربي بس.
export const PHONE_ERR = "اكتب رقم موبايل مصري صحيح";

// رقم واتساب بالشكل الدولي (بدون +): 2010xxxxxxxx
export function waNum(raw) {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (/^01[0125]\d{8}$/.test(d)) d = "2" + d;
  return d;
}

/* ---------- Async helpers ---------- */
export function withTimeout(promise, ms, tag = "timeout") {
  let t;
  const timer = new Promise((_, rej) => { t = setTimeout(() => rej(new Error(tag)), ms); });
  return Promise.race([promise, timer]).finally(() => clearTimeout(t));
}

/* ---------- Load errors ---------- */
// لو البيانات ما جتش (نت أو صلاحيات)، نعرض رسالة وزرار إعادة بدل شاشة تحميل للأبد.
export function loadErrorHtml() {
  return `<div class="load-error"><p>مقدرناش نحمّل البيانات. اتأكد من النت وجرب تاني.</p><button class="btn btn-ghost btn-sm" type="button" data-reload>إعادة المحاولة</button></div>`;
}

export function watchLoad(isReady, onFail, ms = 12000) {
  let done = false;
  const fail = () => {
    if (done || isReady()) return;
    done = true;
    onFail();
  };
  window.addEventListener("data:error", fail, { once: true });
  setTimeout(fail, ms);
}

document.addEventListener("click", e => {
  if (e.target instanceof Element && e.target.closest("[data-reload]")) location.reload();
});

/* ---------- Images (Cloudinary) ---------- */
// img can be a string URL or { publicId, url }
export function imgUrl(img, w = 800) {
  if (!img) return "";
  let url = typeof img === "string" ? img : img.url;
  if (!url && img.publicId) {
    url = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${img.publicId}`;
  }
  if (!url) return "";
  if (!url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${w},c_limit/`);
}

export function colorImage(color, w = 800) {
  const list = (color && color.images) || [];
  return list.length ? imgUrl(list[0], w) : "";
}

export function firstImage(product, w = 800) {
  for (const c of (product && product.colors) || []) {
    const u = colorImage(c, w);
    if (u) return u;
  }
  return "";
}

// الصورة التانية للقطعة (للـhover على الكارت): تاني صورة في أول لون، أو أول صورة في لون تاني
export function secondImage(product, w = 800) {
  const cols = (product && product.colors) || [];
  const first = cols.find(c => c && c.images && c.images.length);
  if (!first) return "";
  if (first.images.length > 1) return imgUrl(first.images[1], w);
  for (const c of cols) {
    if (c !== first && c.images && c.images.length) return imgUrl(c.images[0], w);
  }
  return "";
}

// First image found among a list of products (used for collection covers)
export function coverOf(list, w = 800) {
  for (const p of list || []) {
    const u = firstImage(p, w);
    if (u) return u;
  }
  return "";
}

/* ---------- Toasts ---------- */
export function toast(msg, type = "ok") {
  let wrap = $(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    document.body.appendChild(wrap);
  }
  const el = document.createElement("div");
  el.className = `toast ${type === "err" ? "err" : "ok"}`;
  el.textContent = msg;
  wrap.appendChild(el);

  setTimeout(() => {
    el.classList.add("out");
    setTimeout(() => el.remove(), 320);
  }, 3200);

  return el;
}

/* ---------- Panels, modals, overlay ---------- */
function resolve(target) {
  if (!target) return null;
  if (typeof target === "string") {
    return document.getElementById(target.replace(/^#/, ""));
  }
  return target;
}

function syncScrollLock() {
  const anyOpen = $$(".panel.open, .modal.open").length > 0 || !!$(".pp-lightbox.open");
  document.body.style.overflow = anyOpen ? "hidden" : "";
}

export function openPanel(target) {
  const el = resolve(target);
  if (!el) return;
  el.classList.add("open");
  const overlay = $("#overlay");
  if (overlay) overlay.classList.add("open");
  syncScrollLock();
}

export function closePanel(target) {
  const el = resolve(target);
  if (el) el.classList.remove("open");
  if (!$(".panel.open")) {
    const overlay = $("#overlay");
    if (overlay) overlay.classList.remove("open");
  }
  syncScrollLock();
}

export function openModal(target) {
  const el = resolve(target);
  if (!el) return;
  el.classList.add("open");
  syncScrollLock();
}

// Dispatches "modal:close" with detail.id. The event bubbles,
// so listeners on document or window both receive it.
export function closeModal(target) {
  const el = resolve(target);
  if (!el) return;
  el.classList.remove("open");
  syncScrollLock();
  el.dispatchEvent(new CustomEvent("modal:close", {
    bubbles: true,
    detail: { id: el.id }
  }));
}

export function closeAll() {
  $$(".modal.open").forEach(m => closeModal(m));
  $$(".panel.open").forEach(p => p.classList.remove("open"));
  const overlay = $("#overlay");
  if (overlay) overlay.classList.remove("open");
  syncScrollLock();
}

document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeAll();
});

/* ---------- Reveal on scroll (مرة واحدة بس، وبعدها ثابت للأبد) ---------- */
let revealIO = null;

// العناوين الكبيرة بتطلع من ورا خط وهمي (masked line reveal)
function maskHeadings(root) {
  return $$(".sec-title, .col-head h3", root)
    .filter(h => !h.dataset.m)
    .map(h => {
      h.dataset.m = "1";
      h.innerHTML = `<span class="mask"><span class="mask-in">${h.innerHTML}</span></span>`;
      return h.firstElementChild;
    });
}

// ثبّت العنصر ظاهر نهائيًا (من غير أي حركة تانية)
function lockVisible(el, instant) {
  if (instant) el.classList.add("in-now");
  el.classList.add("in");
}

// مفاتيح العناصر اللي ظهرت قبل كده: لو الرسم اتعاد (Firebase / ترجمة) الكارت يفضل ظاهر من غير وميض
const seenKeys = new Set();
const keyOf = el => el.dataset.id || el.getAttribute("href") || el.id || "";

export function observeReveal(root = document) {
  const items = [...$$(".reveal", root).filter(el => !el.dataset.revealBound), ...maskHeadings(root)];
  if (!items.length) return;

  const vh = window.innerHeight || document.documentElement.clientHeight || 800;

  if (!("IntersectionObserver" in window)) {
    items.forEach(el => lockVisible(el, true));
    return;
  }

  if (!revealIO) {
    revealIO = new IntersectionObserver(entries => {
      entries.forEach(en => {
        // اتعدّى عليه بسرعة (فوق الشاشة) برضه يتثبّت ظاهر، مش بس لو دخل الشاشة
        if (en.isIntersecting || en.boundingClientRect.top < 0) {
          lockVisible(en.target);
          const k = keyOf(en.target);
          if (k) seenKeys.add(k);
          revealIO.unobserve(en.target);
        }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -40px 0px" });
  }

  items.forEach(el => {
    el.dataset.revealBound = "1";
    const k = keyOf(el);
    const r = el.getBoundingClientRect();
    // ظاهر دلوقتي، أو فوق الشاشة، أو اتشاف قبل كده ← ظاهر فورًا ونهائيًا
    if ((k && seenKeys.has(k)) || r.top < vh - 40) {
      lockVisible(el, true);
      if (k) seenKeys.add(k);
      return;
    }
    revealIO.observe(el);
  });
}

// أمان: لو أي عنصر فضل مخفي (تحميل متأخر / قفزة سكرول) يتثبّت ظاهر بعد ثواني
window.addEventListener("load", () => {
  setTimeout(() => {
    document.querySelectorAll(".reveal:not(.in), .mask:not(.in)").forEach(el => {
      if (el.getBoundingClientRect().top < (window.innerHeight || 800)) lockVisible(el, true);
    });
  }, 1200);
});
