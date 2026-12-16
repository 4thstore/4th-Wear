// js/i18n.js
// ترجمة الموقع: عربي (افتراضي) / English
// الملف مستقل، ومش بيعتمد على أي ملف تاني.
// بيترجم النصوص الثابتة، والنصوص اللي بتتحقن بعد التحميل (زي السلة والمنتجات والرسايل).

const STORE_KEY = "4th_lang";
const DEFAULT_LANG = "en";   // الإنجليزي هو الافتراضي

// [عربي, English]
const PAIRS = [
  // ===== التصميم الجديد =====
  ["كل المنتجات", "All products"],
  ["الكل", "All"],
  ["عليها خصم", "On sale"],
  ["الترتيب", "Sort"],
  ["المميزة", "Featured"],
  ["السعر: من الأقل", "Price: low to high"],
  ["السعر: من الأعلى", "Price: high to low"],
  ["قطعة", "pieces"],
  ["مفيش قطع عليها خصم دلوقتي.", "No pieces on sale right now."],
  ["إضافة سريعة", "Quick add"],
  ["عرض الكل", "View all"],
  ["رجالي", "Mens"],
  ["حريمي", "Women"],
  ["قطع الرجالي في 4th", "Men's pieces at 4th"],
  ["قطع الحريمي في 4th", "Women's pieces at 4th"],
  ["عرض كل الرجالي", "View all Mens"],
  ["عرض كل الحريمي", "View all Women"],
  ["قسم الرجالي", "Men's Section"],
  ["قسم الحريمي", "Women's Section"],
  ["منتجات أخرى", "More Pieces"],
  ["قطع مختارة", "Selected Pieces"],
  ["استفسر عبر واتساب", "Ask on WhatsApp"],
  ["المقاس:", "Size:"],
  // ===== عام =====
  ["4th | ملابس وأحذية", "4th | Apparel & Footwear"],
  ["الرئيسية", "Home"],
  ["من نحن", "About us"],
  ["الكوليكشنات", "Collections"],
  ["الكوليكشنات هتظهر هنا قريب", "Collections will appear here soon"],
  ["كل المنتجات", "All products"],
  ["تسوق الآن", "Shop Now"],
  ["استكشف الكوليكشن", "Explore Collection"],
  ["ملابس وأحذية بتجمع بين الراحة والأناقة", "4th — Contemporary Apparel & Footwear for Everyone"],
  ["اشتري أي قطعتين والشحن مجاني", "Buy any 2 pieces and get free shipping"],
  ["4th براند ملابس وأحذية للجميع، بنختار كل قطعة بعناية عشان تقدّم أناقة عملية تناسب يومك.", "4th is an apparel & footwear brand for everyone. We choose every piece with care to bring you practical elegance for your day."],
  ["© 4th. كل الحقوق محفوظة.", "© 4th. All rights reserved."],
  ["عرض", "Offer"],
  ["قريبًا", "Coming soon"],
  ["اسأل عن القطعة على واتساب", "Ask about this piece on WhatsApp"],
  ["اسأل عن القطعة واتساب", "Ask about this piece on WhatsApp"],
  ["التفاصيل", "Details"],
  ["قطع تانية ممكن تعجبك", "You may also like"],
  ["متوفر", "In stock"],
  ["آخر قطع", "Last pieces"],
  ["نفدت الكمية", "Sold out"],
  ["خلص", "Out of stock"],
  ["اللون:", "Color:"],
  ["المقاس:", "Size:"],
  ["اختار المقاس", "Choose a size"],
  ["اتضافت للسلة", "Added to cart"],
  ["الخامة", "Material"],
  ["الشحن والدفع", "Shipping & payment"],
  ["مشاركة", "Share"],
  ["مشاركة القطعة", "Share this piece"],
  ["نسخ الرابط", "Copy link"],
  ["اتنسخ الرابط", "Link copied"],
  ["تيليجرام", "Telegram"],
  ["تكبير", "Zoom"],
  ["السابق", "Previous"],
  ["التالي", "Next"],
  ["اقفل", "Close"],
  ["وفّر", "You save"],
  ["★ الأكثر مبيعًا", "★ Best seller"],
  ["متبقي قطعة واحدة بس", "Only 1 left"],
  ["ممكن تكون اتشالت أو اللينك مش صحيح.", "It may have been removed, or the link isn't correct."],
  ["تسوق كل المنتجات", "Shop all products"],
  ["نسخ الرقم", "Copy number"],
  ["اتنسخ الرقم", "Number copied"],
  ["احتفظ برقم الطلب. الدفع عند الاستلام. الطلب اتحفظ على جهازك وتقدر تتابعه في أي وقت.", "Keep your order number. Cash on delivery. Your order is saved on this device, so you can track it any time."],
  ["طلباتك على الجهاز ده", "Your orders on this device"],
  ["تم الطلب:", "Ordered:"],
  ["الطلب لسه بيتراجع وهنأكده قريب", "Your order is being reviewed and we'll confirm it soon"],
  ["قطع مختارة بعناية", "Carefully selected pieces"],
  ["الأكثر مبيعًا", "Best sellers"],
  ["وصل حديثًا", "New arrivals"],
  ["دليل المقاسات", "Size guide"],
  ["المقاس", "Size"],
  ["العرض (سم)", "Width (cm)"],
  ["الطول (سم)", "Length (cm)"],
  ["واتساب", "WhatsApp"],
  ["آراء العملاء", "Customer reviews"],
  ["كود الخصم (اختياري)", "Discount code (optional)"],
  ["كود الخصم", "Discount code"],
  ["عدد القطع", "Items"],
  ["المجموع", "Subtotal"],
  ["العنوان بالتفصيل", "Full address"],
  ["ملاحظات (اختياري)", "Notes (optional)"],
  ["تطبيق", "Apply"],
  ["خصم الكوبون", "Coupon discount"],
  ["اكتب كود الخصم", "Enter a discount code"],
  ["الكود ده مش صحيح", "This code isn't valid"],
  ["الكود ده منتهي أو مش متاح", "This code is expired or unavailable"],
  ["الكود ده مش متاح", "This code isn't available"],
  ["تم تطبيق الكود ✓", "Code applied ✓"],
  ["حصل خطأ، جرب تاني", "Something went wrong, please try again"],
  ["طلباتك", "Your orders"],
  ["تتبع طلبك", "Track your order"],
  ["تتبع طلبك من هنا", "Track your order here"],
  ["اكتب رقم الطلب ورقم الموبايل اللي عملت بيه الطلب", "Enter your order number and the phone number you used"],
  ["تتبع", "Track"],
  ["اكتب رقم الطلب", "Enter your order number"],
  ["لسه مفيش تحديثات للطلب ده", "No updates for this order yet"],
  ["لو لسه عامل الطلب دلوقتي، فطلبك وصلنا وهنأكده قريب. لو من فترة، اتأكد من رقم الطلب ورقم الموبايل.", "If you just placed it, we've received your order and will confirm it soon. If it was a while ago, double-check the order number and phone."],
  ["آخر تحديث:", "Last update:"],
  ["تم استلام طلبك", "Order received"],
  ["تم تأكيد الطلب", "Order confirmed"],
  ["جاري الشحن", "Out for delivery"],
  ["تم التسليم", "Delivered"],
  ["تم إلغاء الطلب", "Order cancelled"],
  ["شحن لكل المحافظات", "Shipping to all governorates"],
  ["الشحن مجاني عند قطعتين", "Free shipping on 2 pieces"],
  ["تابعنا وانضم لينا", "Follow us & join us"],
  ["جروب واتساب", "WhatsApp group"],
  ["انستجرام", "Instagram"],
  ["تيك توك", "TikTok"],
  ["فيسبوك", "Facebook"],
  ["افتح الرابط ↗", "Open link ↗"],
  ["QR جروب واتساب", "WhatsApp group QR"],
  ["QR انستجرام", "Instagram QR"],
  ["QR تيك توك", "TikTok QR"],
  ["QR فيسبوك", "Facebook QR"],

  // ===== الكوليكشنات =====
  ["هودي", "Hoodies"],
  ["جاكيت", "Jackets"],
  ["شاكيت", "Shackets"],
  ["أطقم", "Suits"],
  ["تيشرت", "T-Shirts"],
  ["بدون كوليكشن", "No collection"],

  // ===== الهيدر والسايدبار وشريط التعديل =====
  ["تسجيل دخول", "Sign in"],
  ["تسجيل خروج", "Sign out"],
  ["وضع التعديل", "Edit mode"],
  ["وضع التعديل شغال · اضغط على أي نص عشان تعدّله", "Edit mode is on · Click any text to edit it"],
  ["لوحة التحكم", "Dashboard"],
  ["السلة", "Cart"],
  ["الشحن", "Shipping"],
  ["التواصل", "Contact"],
  ["خروج", "Exit"],
  ["حفظ", "Save"],
  ["حفظ الوصف", "Save description"],
  ["إلغاء", "Cancel"],
  ["إغلاق", "Dismiss"],
  ["جاري التحميل...", "Loading..."],
  ["جاري التحميل", "Loading"],

  // ===== رسايل التعديل والإعدادات =====
  ["اتحفظ التعديل", "Saved"],
  ["اتحفظ الوصف", "Description saved"],
  ["اتحفظت الروابط", "Links saved"],
  ["اتحفظت أسعار الشحن", "Shipping prices saved"],
  ["اتحفظت الإعدادات", "Settings saved"],
  ["النص مينفعش يكون فاضي", "Text can't be empty"],
  ["مفيش صلاحية للحفظ، اتأكد إنك داخل بحساب الأدمن", "No permission to save. Make sure you're signed in as an admin"],
  ["حصل خطأ في الحفظ، جرب تاني", "Save failed, please try again"],
  ["اكتب لينكات كاملة تبدأ بـ https://", "Please enter full links starting with https://"],
  ["اكتب أسعار الشحن أرقام صحيحة", "Enter shipping prices as whole numbers"],

  // ===== تسجيل الدخول =====
  ["اتقفل نافذة تسجيل الدخول", "The sign-in window was closed"],
  ["اسمح بالـ Popup وجرب تاني", "Allow pop-ups and try again"],
  ["افتح الموقع على localhost", "Open the site on localhost"],
  ["حصل خطأ في تسجيل الدخول", "Sign-in failed"],
  ["أهلاً بيك", "Welcome!"],
  ["اتسجل خروجك", "You have signed out"],
  ["الحساب ده مش أدمن", "This account is not an admin"],

  // ===== السلة =====
  ["المقاس ده خلص", "This size is sold out"],
  ["الشحن مجاني ✓", "Free shipping ✓"],
  ["أضف قطعة كمان والشحن يبقى مجاني", "Add 1 more item for free shipping"],
  ["المجموع الفرعي", "Sub-total"],
  ["الإجمالي", "Total"],

  // ===== الدفع والطلب =====
  ["تمام", "Done"],
  ["السلة فاضية", "Your cart is empty"],
  ["السلة فاضية دلوقتي", "Your cart is empty"],
  ["الاسم طويل (80 حرف بحد أقصى)", "Name is too long (80 characters max)"],
  ["العنوان طويل (300 حرف بحد أقصى)", "Address is too long (300 characters max)"],
  ["الملاحظات طويلة (300 حرف بحد أقصى)", "Notes are too long (300 characters max)"],
  ["راجع الاسم (من 1 لـ 80 حرف)", "Please check your name (1–80 characters)"],
  ["راجع العنوان (من 1 لـ 300 حرف)", "Please check your address (1–300 characters)"],
  ["الطلب كبير. قسّمه على طلبين (30 صنف أو 200 قطعة بحد أقصى)", "This order is too large. Please split it into two orders (30 lines or 200 pieces max)"],
  ["اكتب اسمك", "Please enter your name"],
  ["اكتب رقم موبايل مصري صحيح", "Please enter a valid Egyptian mobile number (11 digits, e.g. 01012345678)"],
  ["الطلب اترفض من السيرفر. راجع بياناتك وجرب تاني", "The server rejected the order. Please check your details and try again"],
  ["إجمالي الطلب", "Order total"],
  ["القطع", "Items"],
  ["الخصم", "Discount"],
  ["اللون", "Color"],
  ["الكمية", "Qty"],
  ["اختار المحافظة", "Please choose your governorate"],
  ["اكتب العنوان", "Please enter your address"],
  ["الطلب اترفض من السيرفر. اتأكد إن قواعد Firestore منشورة", "The order was rejected by the server. Make sure the Firestore rules are published"],
  ["تأكيد الطلب", "Confirm order"],
  ["جاري الإرسال...", "Sending..."],
  ["رقم الطلب", "Order number"],
  ["الاسم", "Name"],
  ["رقم الموبايل", "Phone number"],
  ["المحافظة", "Governorate"],
  ["العنوان", "Address"],
  ["ملاحظات", "Notes"],
  ["الدفع عند الاستلام", "Cash on delivery"],
  ["الدفع عند الاستلام فقط", "Cash on delivery only"],

  // ===== نافذة القطعة وصفحة الكوليكشن =====
  ["أضف للسلة", "Add to cart"],
  ["كود:", "Code:"],
  ["الخامة:", "Material:"],
  ["القطعة دي مش متاحة دلوقتي", "This item is not available right now"],
  ["القطعة دي مفيهاش ألوان لسه", "This item has no colors yet"],
  ["اختار المقاس الأول", "Please choose a size first"],
  ["اكتب وصف القطعة هنا", "Write the product description here"],
  ["مفيش قطع في الكوليكشن ده دلوقتي.", "No items in this collection right now."],
  ["الكوليكشن ده مش موجود", "This collection doesn't exist"],
  ["كل القطع المتاحة في 4th", "All available pieces at 4th"],
  ["قطع الكوليكشن ده", "Pieces in this collection"],

  // ===== المحافظات =====
  ["القاهرة", "Cairo"],
  ["الجيزة", "Giza"],
  ["الإسكندرية", "Alexandria"],
  ["الدقهلية", "Dakahlia"],
  ["الشرقية", "Sharqia"],
  ["القليوبية", "Qalyubia"],
  ["كفر الشيخ", "Kafr El Sheikh"],
  ["الغربية", "Gharbia"],
  ["المنوفية", "Monufia"],
  ["البحيرة", "Beheira"],
  ["الإسماعيلية", "Ismailia"],
  ["بورسعيد", "Port Said"],
  ["السويس", "Suez"],
  ["شمال سيناء", "North Sinai"],
  ["جنوب سيناء", "South Sinai"],
  ["دمياط", "Damietta"],
  ["الفيوم", "Fayoum"],
  ["بني سويف", "Beni Suef"],
  ["المنيا", "Minya"],
  ["أسيوط", "Asyut"],
  ["سوهاج", "Sohag"],
  ["قنا", "Qena"],
  ["الأقصر", "Luxor"],
  ["أسوان", "Aswan"],
  ["البحر الأحمر", "Red Sea"],
  ["الوادي الجديد", "New Valley"],
  ["مطروح", "Matrouh"],
  ["عندك كود خصم؟ (اختياري)", "Have a discount code? (optional)"],
  ["احفظ لينك التتبع على واتساب", "Save the tracking link on WhatsApp"],
  ["سياسة الخصوصية", "Privacy policy"],
  ["الاستبدال والاسترجاع", "Exchange & returns"],
  ["مقدرناش نحمّل البيانات. اتأكد من النت وجرب تاني.", "We couldn't load the data. Check your connection and try again."],
  ["إعادة المحاولة", "Try again"],
  ["الكود ده اتستخدم قبل كده بنفس الرقم", "This code was already used with this number"],
  ["فيه قطع في السلة خلصت أو الكمية اتغيرت. راجع السلة وجرب تاني", "Some items sold out or their quantity changed. Review your cart and try again"],
  ["سعر قطعة أو أكتر اتغير. راجع الإجمالي وأكّد الطلب تاني", "A price has changed. Review the total and confirm your order again"],
  ["النت ضعيف والطلب لسه ما اتأكدش. جرب تاني، ولو الطلب وصل مش هيتكرر", "Weak connection and the order isn't confirmed yet. Try again; if it already arrived it won't be duplicated"],
  ["تم إرجاع الطلب", "Order returned"],
  ["مرتجع", "Returned"],
];

// نصوص فيها أرقام (ديناميكية)
const PATTERNS = [
  {
    ar: /^متبقي (\d+) قطع بس$/,
    en: /^Only (\d+) left$/,
    toEn: (m) => `Only ${m[1]} left`,
    toAr: (m) => `متبقي ${m[1]} قطع بس`,
  },
  {
    ar: /^متبقي (\d+)$/,
    en: /^(\d+) left$/,
    toEn: (m) => `${m[1]} left`,
    toAr: (m) => `متبقي ${m[1]}`,
  },
  {
    ar: /^الدفع عند الاستلام فقط\. الشحن لكل المحافظات وبيبدأ من (\d+) ج\.م، ومجاني لما تطلب (\d+) قطع أو أكتر\.$/,
    en: /^Cash on delivery only\. Shipping to all governorates starting from (\d+) EGP, free when you order (\d+) or more pieces\.$/,
    toEn: (m) => `Cash on delivery only. Shipping to all governorates starting from ${m[1]} EGP, free when you order ${m[2]} or more pieces.`,
    toAr: (m) => `الدفع عند الاستلام فقط. الشحن لكل المحافظات وبيبدأ من ${m[1]} ج.م، ومجاني لما تطلب ${m[2]} قطع أو أكتر.`,
  },
  {
    ar: /^الكود ده بيشتغل على طلبات من (\d+) ج\.م فأكتر$/,
    en: /^This code works on orders of (\d+) EGP or more$/,
    toEn: (m) => `This code works on orders of ${m[1]} EGP or more`,
    toAr: (m) => `الكود ده بيشتغل على طلبات من ${m[1]} ج.م فأكتر`,
  },
  {
    ar: /^(\d+) قطعة$/,
    en: /^(\d+) pieces$/,
    toEn: (m) => `${m[1]} pieces`,
    toAr: (m) => `${m[1]} قطعة`,
  },
  {
    ar: /^المتاح (\d+) قطعة بس من المقاس ده$/,
    en: /^Only (\d+) left in this size$/,
    toEn: (m) => `Only ${m[1]} left in this size`,
    toAr: (m) => `المتاح ${m[1]} قطعة بس من المقاس ده`,
  },
  {
    ar: /^اتشال (\d+) صنف من السلة لأنه مبقاش متاح$/,
    en: /^(\d+) item\(s\) removed from cart because they're no longer available$/,
    toEn: (m) => `${m[1]} item(s) removed from cart because they're no longer available`,
    toAr: (m) => `اتشال ${m[1]} صنف من السلة لأنه مبقاش متاح`,
  },
  {
    ar: /^أضف (\d+) قطعة كمان والشحن يبقى مجاني$/,
    en: /^Add (\d+) more item\(s\) for free shipping$/,
    toEn: (m) => `Add ${m[1]} more item(s) for free shipping`,
    toAr: (m) => `أضف ${m[1]} قطعة كمان والشحن يبقى مجاني`,
  },
];

const AR_EN = new Map();
const EN_AR = new Map();
for (const [ar, en] of PAIRS) {
  if (!AR_EN.has(ar)) AR_EN.set(ar, en);
  if (!EN_AR.has(en)) EN_AR.set(en, ar);
}

// ترجمات ديناميكية (أسماء الكوليكشنات الإنجليزي من لوحة التحكم) بتوصل من catalog.js عبر window.__4thPairs
function absorbPairs() {
  const q = window.__4thPairs || [];
  let added = false;
  for (const [ar, en] of q) {
    if (!AR_EN.has(ar)) { AR_EN.set(ar, en); added = true; }
    if (!EN_AR.has(en)) { EN_AR.set(en, ar); added = true; }
  }
  window.__4thPairs = [];
  return added;
}
window.addEventListener("i18n:pairs", () => { if (absorbPairs()) walk(document.documentElement); });

const ATTRS = ["placeholder", "title", "aria-label", "alt"];

let current = DEFAULT_LANG;
try {
  // الاختيار اليدوي للعميل بس هو اللي بيغيّر اللغة. إعداد "اللغة الافتراضية" القديم اتلغى.
  const saved = localStorage.getItem(STORE_KEY);
  if (saved === "ar") current = "ar";
  localStorage.removeItem("4th_deflang");
} catch (e) {}

function translateText(str, lang) {
  const t = str.trim();
  if (!t) return null;

  let out = null;
  if (lang === "en") {
    out = AR_EN.get(t) ?? null;
    if (out == null) {
      for (const p of PATTERNS) {
        const m = t.match(p.ar);
        if (m) { out = p.toEn(m); break; }
      }
    }
  } else {
    out = EN_AR.get(t) ?? null;
    if (out == null) {
      for (const p of PATTERNS) {
        const m = t.match(p.en);
        if (m) { out = p.toAr(m); break; }
      }
    }
  }

  if (out == null) return null;

  const lead = str.match(/^\s*/)[0];
  const trail = str.match(/\s*$/)[0];
  return lead + out + trail;
}

function translateTextNode(node) {
  const parent = node.parentElement;
  if (parent && parent.hasAttribute("data-i18n-skip")) return;
  const cur = node.nodeValue;
  if (!cur || !cur.trim()) return;
  const next = translateText(cur, current);
  if (next !== null && next !== cur) node.nodeValue = next;
}

function translateAttrs(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v == null) continue;
    const next = translateText(v, current);
    if (next !== null && next !== v) el.setAttribute(a, next);
  }
}

function walk(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    translateTextNode(node);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const tag = node.tagName;
  if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return;
  if (node.hasAttribute("data-i18n-skip")) return;

  translateAttrs(node);
  if (tag === "TEXTAREA") return;

  for (const child of Array.from(node.childNodes)) walk(child);
}

function onMutations(records) {
  for (const r of records) {
    if (r.type === "characterData") {
      translateTextNode(r.target);
    } else if (r.type === "childList") {
      for (const n of r.addedNodes) walk(n);
    }
  }
}

function applyDocument() {
  const en = current === "en";
  document.documentElement.lang = en ? "en" : "ar";
  document.documentElement.dir = en ? "ltr" : "rtl";
}

function updateButton() {
  const b = document.getElementById("langToggle");
  if (!b) return;
  const en = current === "en";
  b.textContent = en ? "عربي" : "EN";
  b.setAttribute("aria-label", en ? "تغيير اللغة للعربي" : "Switch to English");
}

export function setLang(lang) {
  if (lang !== "ar" && lang !== "en") return;
  current = lang;
  try { localStorage.setItem(STORE_KEY, lang); } catch (e) {}
  applyDocument();
  walk(document.documentElement);
  updateButton();
}

function injectUI() {
  const style = document.createElement("style");
  style.textContent = `
    html[lang="en"] body,
    html[lang="en"] button,
    html[lang="en"] input,
    html[lang="en"] select,
    html[lang="en"] textarea {
      font-family: "Inter", "Cairo", system-ui, sans-serif !important;
    }
    html[dir="ltr"] body { text-align: left; }

    #langToggle:not(.lang-btn) {
      position: fixed;
      left: 16px;
      bottom: 16px;
      z-index: 950;
      padding: 9px 16px;
      border-radius: 999px;
      border: 1px solid rgba(var(--accent-rgb), .55);
      background: rgba(10, 10, 14, .88);
      color: var(--accent-text);
      font: 700 13px "Inter", "Cairo", sans-serif;
      letter-spacing: .04em;
      cursor: pointer;
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, .4);
      transition: background .3s, color .3s, transform .3s;
    }
    #langToggle:not(.lang-btn):hover {
      background: var(--accent);
      color: var(--on-accent);
      transform: translateY(-2px);
    }
    #langToggle:focus-visible {
      outline: 2px solid var(--accent-text);
      outline-offset: 3px;
    }
  `;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.id = "langToggle";
  btn.type = "button";
  btn.setAttribute("data-i18n-skip", "");
  btn.addEventListener("click", () => setLang(current === "en" ? "ar" : "en"));

  // جوه الهيدر جنب البحث والسلة. لو الهيدر مش موجود، بيفضل زرار عايم.
  const actions = document.querySelector(".hdr-actions");
  if (actions) {
    btn.className = "lang-btn";
    actions.insertBefore(btn, actions.firstChild);
  } else {
    document.body.appendChild(btn);
  }
}

function init() {
  absorbPairs();
  applyDocument();
  injectUI();
  updateButton();
  walk(document.documentElement);
  document.documentElement.classList.remove("lang-pending");

  new MutationObserver(onMutations).observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  // مرة تانية بعد تحميل الصفحة كلها، عشان أي حاجة اتحقنت متأخر
  window.addEventListener("load", () => walk(document.documentElement));
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}