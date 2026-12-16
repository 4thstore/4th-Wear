// js/catalog.js
// منطق موحّد للأقسام والكوليكشنات والشريط العلوي. بيستخدمه: shell.js / home.js / collection.js / product.js / admin.html
//
// القاعدة (صارمة، من غير تداخل):
//  • القسم (Section) = رجالي (men) / حريمي (women) / أي قسم جديد بتضيفه (id زي s1abc).
//  • كل كوليكشن ليه قسم واحد بس (الحقل gender في الكوليكشن). القطعة اللي جوه كوليكشن بتتبع قسم الكوليكشن بتاعها وبس.
//  • القطعة من غير كوليكشن: قسمها من homeSection لو متحدد، وإلا من gender.
//  • "كل المنتجات" (all) بيعرض كل حاجة.
//  • الأقسام الجديدة بتتخزن في settings/site.sections = [{id,name,nameEn}] (رجالي وحريمي ثابتين ومش محتاجين تخزين).
//  • الشريط العلوي: settings/site.navBar = ["men","women","all","sec:<id>","col:<id>"]  (الافتراضي: men / women / all)

export const BUILTIN = [
  { id: "men", name: "رجالي", nameEn: "Mens", builtin: true },
  { id: "women", name: "حريمي", nameEn: "Women", builtin: true }
];
export const DEFAULT_NAV = ["men", "women", "all"];

/* ---------- تطبيع النصوص ---------- */
const norm = v => String(v ?? "")
  .toLowerCase()
  .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
  .replace(/[أإآ]/g, "ا")
  .replace(/ى/g, "ي")
  .replace(/[’'`´]/g, "")
  .trim();

const ALIASES = {
  women: ["women", "woman", "womens", "womans", "female", "females", "lady", "ladies", "girl", "girls",
    "حريمي", "حريم", "للحريم", "نسائي", "نسايي", "نساء", "بناتي", "بنات", "ستاتي"],
  men: ["men", "man", "mens", "mans", "male", "males", "boy", "boys",
    "رجالي", "رجال", "للرجال", "شبابي", "ولادي"],
  unisex: ["unisex", "للجنسين", "جنسين", "الجنسين", "both"]
};
const NOISE = new Set(["قسم", "section", "for", "collection", "category", "كوليكشن", "the"]);
const ALIAS_MAP = new Map();
for (const g in ALIASES) ALIASES[g].forEach(a => ALIAS_MAP.set(norm(a), g));
const tokensOf = v => norm(v).split(/[\s,/|_\-+&]+/).filter(t => t && !NOISE.has(t));

// "men" | "women" | "unisex" | "" (للأقسام الثابتة بس)
export function genderOfValue(v) {
  const s = norm(v);
  if (!s) return "";
  if (ALIAS_MAP.has(s)) return ALIAS_MAP.get(s);
  const found = new Set();
  for (const t of tokensOf(v)) {
    const g = ALIAS_MAP.get(t) || ALIAS_MAP.get(t.startsWith("ال") ? t.slice(2) : t);
    if (g) found.add(g);
  }
  if (found.has("unisex") || (found.has("men") && found.has("women"))) return "unisex";
  return found.size ? [...found][0] : "";
}

/* ---------- الأقسام ---------- */
export function sectionsOf(settings) {
  const out = BUILTIN.map(b => ({ ...b }));
  const raw = settings && Array.isArray(settings.sections) ? settings.sections : [];
  for (const s of raw) {
    if (!s || !s.id || !s.name) continue;
    const id = String(s.id);
    if (out.some(x => x.id === id)) continue;
    out.push({ id, name: String(s.name), nameEn: String(s.nameEn || "") });
  }
  return out;
}

export const sectionName = (id, sections) => (sections.find(s => s.id === id) || {}).name || id;

// أي قيمة (id / اسم / اسم إنجليزي / مرادف) ← id القسم، أو "unisex"، أو ""
export function sectionOfValue(v, sections = BUILTIN) {
  const s = norm(v);
  if (!s) return "";
  const direct = sections.find(x => norm(x.id) === s || norm(x.name) === s || (x.nameEn && norm(x.nameEn) === s));
  if (direct) return direct.id;
  const g = genderOfValue(v);
  if (g) return g;
  const toks = tokensOf(v);
  const custom = sections.find(x => !x.builtin && (toks.includes(norm(x.name)) || (x.nameEn && toks.includes(norm(x.nameEn)))));
  return custom ? custom.id : "";
}

// قسم الكوليكشن: واحد بس. لو الحقل ناقص أو "للجنسين" القديم → رجالي (والأدمن بيحذّرك تحدده)
export function sectionOfCollection(c, sections = BUILTIN) {
  const g = sectionOfValue(c && c.gender, sections);
  return g && g !== "unisex" ? g : "men";
}
export function collectionNeedsSection(c, sections = BUILTIN) {
  const g = sectionOfValue(c && c.gender, sections);
  return !g || g === "unisex";
}

// الكوليكشن اللي اسمه نفسه اسم قسم ("حريمي" / "Women" / اسم قسم جديد) بيتعامل كأنه القسم، فمايتعرضش كبلوك فرعي
export function isSectionCollection(c, sections = BUILTIN) {
  if (!c) return false;
  const g = sectionOfValue(c.name, sections);
  return !!g && g !== "unisex" && tokensOf(c.name).length <= 2;
}
export const isGenderCollection = isSectionCollection;

const asList = v => (Array.isArray(v) ? v : v == null || v === "" ? [] : [v]);

export function findCollection(collections, ref) {
  if (!ref) return null;
  return collections.find(c => c.id === ref)
    || collections.find(c => c.slug && c.slug === ref)
    || collections.find(c => norm(c.name) === norm(ref))
    || null;
}

// هل القطعة داخل الكوليكشن ده؟ (collectionId أو الحقول القديمة collection / collections)
export function inCollection(p, col) {
  if (!p || !col) return false;
  const ids = new Set([col.id, col.slug, norm(col.name)].filter(Boolean).map(String));
  return [p.collectionId, p.collection, ...asList(p.collections), ...asList(p.collectionIds)]
    .filter(Boolean).map(x => (ids.has(String(x)) ? String(x) : norm(x))).some(r => ids.has(r));
}

/* ---------- قطعة ← قسم ---------- */
// ترجّع Set فيها قسم واحد غالبًا (قسمين بس لو القطعة من غير كوليكشن واختارت "الاتنين" / "للجنسين" صراحة)
export function sectionsOfProduct(p, collections = [], sections = BUILTIN) {
  const out = new Set();
  if (!p) return out;

  // 1) جوه كوليكشن: قسم الكوليكشن بس (gender القطعة مابيتحسبش، عشان مايحصلش تداخل)
  const refs = [p.collectionId, p.collection, ...asList(p.collections), ...asList(p.collectionIds)].filter(Boolean);
  for (const r of refs) {
    const c = findCollection(collections, r);
    if (c) { out.add(sectionOfCollection(c, sections)); return out; }
  }

  // 2) من غير كوليكشن: اختيار صاحب الموقع (homeSection) هو الأقوى، وإلا gender / category / section
  const hs = p.homeSection;
  if (hs === "both") { sections.filter(s => s.builtin).forEach(s => out.add(s.id)); return out; }
  const h = sectionOfValue(hs, sections);
  if (h && h !== "unisex") { out.add(h); return out; }

  for (const v of [p.gender, p.section, p.category, ...asList(p.categories), ...asList(p.sections)]) {
    const g = sectionOfValue(v, sections);
    if (g === "unisex") { sections.filter(s => s.builtin).forEach(s => out.add(s.id)); return out; }
    if (g) { out.add(g); return out; }
  }
  out.add("men");     // القطع القديمة من غير أي إشارة = رجالي (زي السلوك القديم)
  return out;
}
export const gendersOf = sectionsOfProduct;

// key: "all" | id قسم | id كوليكشن
export function matchesKey(p, key, collections = [], sections = BUILTIN) {
  if (!p) return false;
  if (!key || key === "all") return true;
  if (sections.some(s => s.id === key)) return sectionsOfProduct(p, collections, sections).has(key);
  const col = findCollection(collections, key);
  return col ? inCollection(p, col) : false;
}

// القسم الأساسي للقطعة (للـ breadcrumb): "" لو أكتر من قسم
export function primaryGender(p, collections = [], sections = BUILTIN) {
  const g = sectionsOfProduct(p, collections, sections);
  return g.size === 1 ? [...g][0] : "";
}

/* ---------- الشريط العلوي ---------- */
export const SYSTEM = {
  men: { key: "men", label: "رجالي", en: "Mens", href: "collection.html?c=men", system: true },
  women: { key: "women", label: "حريمي", en: "Women", href: "collection.html?c=women", system: true },
  all: { key: "all", label: "كل المنتجات", en: "All products", href: "collection.html?c=all", system: true }
};

export function navKeysOf(settings) {
  const raw = settings && settings.navBar;
  const list = Array.isArray(raw) ? raw : raw && Array.isArray(raw.items) ? raw.items : null;
  if (!list) return [...DEFAULT_NAV];
  const keys = list.map(x => (typeof x === "string" ? x : x && x.key)).filter(Boolean);
  return keys.length ? [...new Set(keys)] : [...DEFAULT_NAV];
}

// الناتج: [{ key, id, label, en, href }]. العناصر المحذوفة أو المخفية بتتجاهل بهدوء.
export function buildNavItems(settings, collections = []) {
  const sections = sectionsOf(settings);
  const items = [];
  for (const key of navKeysOf(settings)) {
    if (SYSTEM[key]) {
      items.push({ ...SYSTEM[key], id: key });
    } else if (key.startsWith("sec:")) {
      const s = sections.find(x => x.id === key.slice(4));
      if (s) items.push({ key, id: s.id, label: s.name, en: s.nameEn || "", href: `collection.html?c=${encodeURIComponent(s.id)}` });
    } else if (key.startsWith("col:")) {
      const c = collections.find(x => x.id === key.slice(4));
      if (!c || c.hidden === true) continue;
      items.push({ key, id: c.id, label: c.name, en: c.nameEn || "", href: `collection.html?c=${encodeURIComponent(c.id)}` });
    }
  }
  return items.length ? items : DEFAULT_NAV.map(k => ({ ...SYSTEM[k], id: k }));
}

export const realCollections = (collections, sections = BUILTIN) => collections.filter(c => !isSectionCollection(c, sections));

/* ---------- لغة ---------- */
export const isEn = () => document.documentElement.lang === "en";
export const L = (ar, en) => (isEn() && en ? en : ar);

export function registerPairs(pairs) {
  const list = pairs.filter(p => p && p[0] && p[1] && p[0] !== p[1]);
  if (!list.length) return;
  (window.__4thPairs = window.__4thPairs || []).push(...list);
  try { window.dispatchEvent(new CustomEvent("i18n:pairs")); } catch (e) {}
}
