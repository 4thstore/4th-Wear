// tracking-on-order: الطلب بيتحفظ مع التتبع في نفس العملية
// js/firebase.js
import { normPhone, PHONE_RE, isNoSize, ONE_SIZE, normStock } from "./utils.js";
import { notifyTelegram } from "./telegram.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  initializeFirestore, getFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, getDoc, getDocFromServer, onSnapshot, setDoc, query, where,
  writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyC5TVOHEjdh589c98kElnuXWamFaMM-_lA",
  authDomain: "th-7eb14.firebaseapp.com",
  projectId: "th-7eb14",
  storageBucket: "th-7eb14.firebasestorage.app",
  messagingSenderId: "802184891721",
  appId: "1:802184891721:web:b2ed41232997c258915e98"
};

const app = initializeApp(firebaseConfig);

// كاش محلي (IndexedDB): الصفحات اللي بتتفتح بعد كده بتطلع فورًا، والقراءات المحسوبة عليك بتقل.
// لو المتصفح مش بيدعمه (بعض المتصفحات الداخلية)، بنرجع للوضع العادي.
export const db = (() => {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    });
  } catch (err) {
    console.warn("persistent cache unavailable", err);
    return getFirestore(app);
  }
})();

// مقاسات الهدوم (الافتراضي) ومقاسات الأحذية. كل قطعة ليها sizeType: "apparel" (افتراضي) أو "shoes".
// المخزون بيتخزّن جوه كل لون: colors[].stock = { "M": 3, "42": 5, ... } بنفس المفاتيح.
// "XXL" هو نفسه 2XL (المفتاح القديم اتساب زي ما هو عشان المخزون والطلبات القديمة)، وبيظهر للعميل "2XL".
// المقاسات الأساسية بتظهر دايمًا. XS و3XL و4XL و5XL بتظهر بس لو في لون ليهم مخزون، عشان القطع القديمة ماتتغيرش.
// القطع اللي من غير مقاسات (ساعات / عطور / إكسسوارات) ليها مقاس واحد "ONE" وبتتحدد بـ isNoSize().
export const BASE_SIZES = ["S", "M", "L", "XL", "XXL"];
export const EXTRA_SIZES = ["XS", "3XL", "4XL", "5XL"];
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"];
export const SHOE_SIZES = ["39", "40", "41", "42", "43", "44", "45"];
export const sizesFor = p => {
  if (isNoSize(p)) return [ONE_SIZE];
  if (p && p.sizeType === "shoes") return SHOE_SIZES;
  const cols = (p && p.colors) || [];
  const has = s => cols.some(c => Number(c && c.stock && c.stock[s]) > 0);
  return SIZES.filter(s => BASE_SIZES.includes(s) || has(s));
};

// الأقسام: كل كوليكشن وقطعة ليها gender = "men" | "women" | "unisex" (لو مش متحدد = men)
// وكل كوليكشن ليه hidden = true لو متخبي عن الموقع.
export const GENDERS = ["men", "women", "unisex"];
export const genderOf = x => (x && GENDERS.includes(x.gender) ? x.gender : "men");

export const GOVERNORATES = [
  "القاهرة", "الجيزة", "الإسكندرية", "الدقهلية", "البحر الأحمر", "البحيرة",
  "الفيوم", "الغربية", "الإسماعيلية", "المنوفية", "المنيا", "القليوبية",
  "الوادي الجديد", "السويس", "أسوان", "أسيوط", "بني سويف", "بورسعيد",
  "دمياط", "الشرقية", "جنوب سيناء", "كفر الشيخ", "مطروح", "الأقصر",
  "قنا", "شمال سيناء", "سوهاج"
];

export const DEFAULT_SETTINGS = {
  heroSub: "ملابس وأحذية بتجمع بين الراحة والأناقة",
  permanentOffer: "اشتري أي قطعتين والشحن مجاني",
  aboutText: "4th براند ملابس وأحذية للجميع، بنختار كل قطعة بعناية عشان تقدّم أناقة عملية تناسب يومك.",
  footerText: "© 4th. كل الحقوق محفوظة.",
  freeMinItems: 2,
  defaultShipping: 60,
  shippingFees: {}
};

/* ---------- Live data ---------- */
function reportError(name, err) {
  console.error("listen " + name, err);
  try { window.dispatchEvent(new CustomEvent("data:error", { detail: { name, err } })); } catch (e) {}
}

// opts.where: [[field, op, value], ...]. الـcallback بياخد (list, { fromCache }).
export function listen(name, cb, opts = {}) {
  const base = collection(db, name);
  const ref = opts.where && opts.where.length
    ? query(base, ...opts.where.map(w => where(...w)))
    : base;
  return onSnapshot(
    ref,
    snap => cb(snap.docs.map(d => normStock({ id: d.id, ...d.data() })), { fromCache: snap.metadata.fromCache }),
    err => reportError(name, err)
  );
}

export function listenSettings(cb) {
  return onSnapshot(
    doc(db, "settings", "site"),
    snap => cb({ ...DEFAULT_SETTINGS, ...(snap.exists() ? snap.data() : {}) }),
    err => reportError("settings", err)
  );
}

export function saveSettings(data) {
  return setDoc(doc(db, "settings", "site"), data, { merge: true });
}

/* ---------- Auth (بيتحمّل لما يتطلب بس، عشان الزائر العادي مايحمّلش مكتبة الدخول) ---------- */
const AUTH_URL = "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
const ADMIN_HINT = "4th_adm";
let authP = null;
let authWatching = false;
const userSubs = new Set();

const hasHint = () => { try { return localStorage.getItem(ADMIN_HINT) === "1"; } catch (e) { return false; } };
const setHint = on => {
  try { on ? localStorage.setItem(ADMIN_HINT, "1") : localStorage.removeItem(ADMIN_HINT); } catch (e) {}
};

export function preloadAuth() {
  if (!authP) authP = import(AUTH_URL).then(m => ({ m, auth: m.getAuth(app) }));
  return authP;
}

function watchAuth() {
  if (authWatching) return;
  authWatching = true;
  preloadAuth()
    .then(({ m, auth }) => {
      m.onAuthStateChanged(auth, user => {
        if (!user) setHint(false);
        userSubs.forEach(fn => fn(user));
      });
    })
    .catch(err => {
      authWatching = false;
      console.warn("auth load", err);
    });
}

export async function loginWithGoogle() {
  const { m, auth } = await preloadAuth();
  const provider = new m.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await m.signInWithPopup(auth, provider);
  setHint(true);
  watchAuth();
  return cred;
}

export async function logout() {
  const { m, auth } = await preloadAuth();
  await m.signOut(auth);
  setHint(false);
}

export function onUser(cb) {
  userSubs.add(cb);
  if (hasHint()) watchAuth();
  else cb(null);
  return () => userSubs.delete(cb);
}

export async function checkIsAdmin(user) {
  if (!user || !user.email || !user.emailVerified) return false;
  try {
    const snap = await getDoc(doc(db, "admins", user.email.toLowerCase()));
    return snap.exists();
  } catch (err) {
    console.error("checkIsAdmin", err);
    return false;
  }
}

/* ---------- Totals ---------- */
// items: [{ price, qty }]
// Returns shipping = null when a governorate is still needed.
export function calcTotals(items, governorate, settings, discount = 0) {
  const s = { ...DEFAULT_SETTINGS, ...(settings || {}) };

  const count = items.reduce((n, i) => n + Number(i.qty || 0), 0);
  const subtotal = items.reduce((n, i) => n + Number(i.price || 0) * Number(i.qty || 0), 0);

  let shipping;
  if (count === 0 || count >= Number(s.freeMinItems)) {
    shipping = 0;
  } else if (!governorate) {
    shipping = null;
  } else {
    const fee = s.shippingFees ? s.shippingFees[governorate] : undefined;
    shipping = (fee === null || fee === undefined || fee === "")
      ? Number(s.defaultShipping)
      : Number(fee);
  }

  const off = Math.max(0, Number(discount) || 0);
  const total = Math.max(0, subtotal - off) + (shipping || 0);
  return { count, subtotal, discount: off, shipping, total };
}

/* ---------- Coupons ---------- */
// الكوبونات بتتضاف من لوحة التحكم > الكوبونات. العميل يقدر يقرا كوبون واحد لو عارف الكود، مش القايمة كلها.
export function normCode(c) {
  return String(c || "").trim().toUpperCase().replace(/\s+/g, "");
}

export async function fetchCoupon(code) {
  const c = normCode(code);
  if (!/^[A-Z0-9_-]{2,30}$/.test(c)) return null;
  const snap = await getDoc(doc(db, "coupons", c));
  return snap.exists() ? { code: c, ...snap.data() } : null;
}

function millisOf(t) {
  if (!t) return null;
  if (typeof t.toMillis === "function") return t.toMillis();
  return typeof t === "number" ? t : null;
}

// Returns { ok: true, discount } or { ok: false, reason: "inactive" | "expired" | "min", min? }
export function checkCoupon(coupon, subtotal) {
  if (!coupon || coupon.active !== true) return { ok: false, reason: "inactive" };

  const exp = millisOf(coupon.expiresAt);
  if (exp !== null && exp <= Date.now()) return { ok: false, reason: "expired" };

  const min = Number(coupon.minSubtotal) || 0;
  if (subtotal < min) return { ok: false, reason: "min", min };

  const value = Number(coupon.value) || 0;
  let discount = coupon.type === "percent" ? Math.floor(subtotal * value / 100) : value;
  discount = Math.max(0, Math.min(discount, subtotal));
  if (!(discount > 0)) return { ok: false, reason: "inactive" };

  return { ok: true, discount };
}

/* ---------- Orders ---------- */
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const PENDING_KEY = "4th_pending_order";

function makeOrderNo() {
  const d = new Date();
  const ymd =
    d.getFullYear() +
    String(d.getMonth() + 1).padStart(2, "0") +
    String(d.getDate()).padStart(2, "0");
  let rnd = "";
  for (let i = 0; i < 4; i++) {
    rnd += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return `4TH-${ymd}-${rnd}`;
}

function withTimeout(promise, ms) {
  let t;
  const timer = new Promise((_, rej) => { t = setTimeout(() => rej(new Error("timeout")), ms); });
  return Promise.race([promise, timer]).finally(() => clearTimeout(t));
}

// نفس السلة + نفس الموبايل = نفس رقم الطلب. فلو العميل ضغط تاني بسبب النت، مايتكررش الطلب.
function pendingOrderNo(sig) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PENDING_KEY) || "null");
    if (saved && saved.sig === sig && saved.orderNo) return saved.orderNo;
  } catch (e) {}
  const orderNo = makeOrderNo();
  try { sessionStorage.setItem(PENDING_KEY, JSON.stringify({ sig, orderNo })); } catch (e) {}
  return orderNo;
}

function clearPending() {
  try { sessionStorage.removeItem(PENDING_KEY); } catch (e) {}
}

const trackingRef = (orderNo, phone) => doc(db, "tracking", `${orderNo}_${phone}`);

async function trackingExists(orderNo, phone) {
  try {
    return (await getDocFromServer(trackingRef(orderNo, phone))).exists();
  } catch (e) {
    return false;
  }
}

// بتقرا القطع من السيرفر (مش من الكاش). القطعة المخفية/المحذوفة مش بترجع.
// لو النت واقع أو بطيء بنرجّع null ونكمل بدون الفحص ده.
async function readFresh(ids) {
  const out = new Map();
  try {
    await withTimeout(Promise.all(ids.map(async id => {
      try {
        const s = await getDocFromServer(doc(db, "products", id));
        if (s.exists()) out.set(id, normStock({ id, ...s.data() }));
      } catch (e) {
        if (e && e.code === "permission-denied") return;
        throw e;
      }
    })), 8000);
  } catch (e) {
    return null;
  }
  return out;
}

function stockProblem(items, fresh) {
  const stockIssues = [];
  const priceIssues = [];
  // نفس القطعة/اللون/المقاس لو اتكررت في أكتر من سطر، الكميات بتتجمع قبل مقارنتها بالمخزون
  const need = new Map();
  for (const it of items) {
    const k = `${it.productId}|${it.colorName}|${it.size}`;
    need.set(k, (need.get(k) || 0) + Number(it.qty || 0));
  }
  for (const it of items) {
    const p = fresh.get(it.productId);
    const color = p && p.active !== false ? (p.colors || []).find(c => c.name === it.colorName) : null;
    const stock = Number(color && color.stock && color.stock[it.size]) || 0;
    const wanted = need.get(`${it.productId}|${it.colorName}|${it.size}`) || Number(it.qty);
    if (!color || stock < wanted) {
      stockIssues.push({ name: it.name, colorName: it.colorName, size: it.size, left: color ? stock : 0 });
    } else if ((Number(p.price) || 0) !== Number(it.price)) {
      priceIssues.push({ name: it.name, from: Number(it.price), to: Number(p.price) || 0 });
    }
  }
  return { stockIssues, priceIssues };
}

export async function createOrder({ customer, items, settings, coupon }) {
  const cleanCustomer = {
    name: String(customer.name || "").trim(),
    phone: normPhone(customer.phone),          // string دايمًا، 01xxxxxxxxx
    governorate: String(customer.governorate || "").trim(),
    address: String(customer.address || "").trim(),
    notes: String(customer.notes || "").trim()
  };

  if (!PHONE_RE.test(cleanCustomer.phone)) throw new Error("phone-invalid");
  // نفس حدود firestore.rules، عشان الخطأ يبان للعميل بدل ما السيرفر يرفض الطلب من غير سبب واضح
  if (!cleanCustomer.name || cleanCustomer.name.length > 80) throw new Error("name-invalid");
  if (!cleanCustomer.address || cleanCustomer.address.length > 300) throw new Error("address-invalid");
  if (cleanCustomer.notes.length > 300) throw new Error("notes-invalid");
  if (!GOVERNORATES.includes(cleanCustomer.governorate)) throw new Error("governorate-missing");
  if (!Array.isArray(items) || !items.length) throw new Error("cart-empty");
  if (items.length > 30 || items.reduce((n, i) => n + Number(i.qty || 0), 0) > 200) throw new Error("cart-too-big");

  const sig = cleanCustomer.phone + "|" + cleanCustomer.governorate + "|" +
    items.map(i => `${i.productId}:${i.colorName}:${i.size}x${i.qty}`).join(",");
  const orderNo = pendingOrderNo(sig);

  // لو المحاولة اللي فاتت وصلت فعلًا (النت قطع قبل الرد)، مانبعتش تاني
  if (await trackingExists(orderNo, cleanCustomer.phone)) {
    clearPending();
    return { id: orderNo, orderNo, phone: cleanCustomer.phone, total: null, duplicate: true };
  }

  // فحص من السيرفر: المخزون والأسعار الحالية
  const fresh = await readFresh([...new Set(items.map(i => i.productId))]);
  if (fresh) {
    const { stockIssues, priceIssues } = stockProblem(items, fresh);
    if (stockIssues.length || priceIssues.length) {
      const err = new Error(stockIssues.length ? "stock-changed" : "price-changed");
      err.fresh = [...fresh.values()];
      err.stockIssues = stockIssues;
      err.priceIssues = priceIssues;
      clearPending();
      throw err;
    }
  }

  let discount = 0;
  let couponCode = "";
  if (coupon) {
    const base = calcTotals(items, cleanCustomer.governorate, settings);
    const chk = checkCoupon(coupon, base.subtotal);
    if (!chk.ok) throw new Error("coupon-invalid");
    discount = chk.discount;
    couponCode = coupon.code;

    // الكود لمرة واحدة لكل رقم موبايل
    try {
      const used = await getDoc(doc(db, "couponUse", `${couponCode}_${cleanCustomer.phone}`));
      if (used.exists()) throw new Error("coupon-used");
    } catch (e) {
      if (e && e.message === "coupon-used") throw e;
    }
  }

  const totals = calcTotals(items, cleanCustomer.governorate, settings, discount);
  if (totals.shipping === null) throw new Error("governorate-missing");

  const cleanItems = items.map(i => ({
    productId: i.productId,
    name: i.name,
    code: i.code || "",
    colorName: i.colorName,
    size: i.size,
    price: Number(i.price),
    qty: Number(i.qty)
  }));

  const orderDoc = {
    orderNo,
    status: "new",
    stockDeducted: false,
    customer: cleanCustomer,
    items: cleanItems,
    itemsCount: totals.count,
    subtotal: totals.subtotal,
    ...(couponCode ? { coupon: couponCode, discount } : {}),
    shipping: totals.shipping,
    total: totals.total,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  // ملخص للعميل في صفحة التتبع (نفس بيانات الطلب بدون الاسم والعنوان)
  const trackDoc = {
    orderNo,
    status: "new",
    items: cleanItems,
    itemsCount: totals.count,
    subtotal: totals.subtotal,
    shipping: totals.shipping,
    total: totals.total,
    ...(couponCode ? { discount } : {}),
    updatedAt: serverTimestamp()
  };

  // الطلب + التتبع (+ الكوبون) بيتحفظوا مع بعض أو مايتحفظش أي حاجة. مفيش أي حد للطلبات أو انتظار بين طلب وطلب.
  const commit = async no => {
    const batch = writeBatch(db);
    batch.set(doc(db, "orders", no), { ...orderDoc, orderNo: no });
    batch.set(trackingRef(no, cleanCustomer.phone), { ...trackDoc, orderNo: no });
    if (couponCode) {
      batch.set(doc(db, "couponUse", `${couponCode}_${cleanCustomer.phone}`), { orderNo: no, at: serverTimestamp() });
    }
    await withTimeout(batch.commit(), 20000);
  };
  const done = no => ({ id: no, orderNo: no, phone: cleanCustomer.phone, total: totals.total });
  // إشعار تيليجرام بعد نجاح حفظ الطلب بس. من غير await عشان العميل مايستناش، وأي فشل بيتبلع جوه notifyTelegram.
  const notify = no => {
    notifyTelegram({
      orderNo: no, customer: cleanCustomer, items: cleanItems,
      subtotal: totals.subtotal, coupon: couponCode, discount, shipping: totals.shipping, total: totals.total
    }).catch(() => {});
  };

  let finalNo = orderNo;
  try {
    await commit(finalNo);
  } catch (err) {
    // ممكن الطلب يكون وصل والرد هو اللي ضاع
    if (await trackingExists(finalNo, cleanCustomer.phone)) {
      clearPending();
      notify(finalNo);
      return done(finalNo);
    }
    if (!(err && err.code === "permission-denied")) throw err;

    // رقم الطلب العشوائي اتكرر (نادر جدًا): نجرب مرة واحدة برقم جديد
    finalNo = makeOrderNo();
    try { sessionStorage.setItem(PENDING_KEY, JSON.stringify({ sig, orderNo: finalNo })); } catch (e) {}
    try {
      await commit(finalNo);
    } catch (err2) {
      if (await trackingExists(finalNo, cleanCustomer.phone)) {
        clearPending();
        notify(finalNo);
        return done(finalNo);
      }
      throw err2;
    }
  }

  clearPending();
  notify(finalNo);
  return done(finalNo);
}
