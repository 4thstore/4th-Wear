// js/theme.js
// ألوان الموقع. اللون الإضافي (accent) بيتحدد من لوحة التحكم، وهنا بنحسب منه باقي الألوان:
//  --accent       لون الأزرار والخلفيات
//  --accent-text  نفس اللون لكن بيتفتّح تلقائي لو غامق، عشان الكلام يفضل مقروء على البني الغامق
//  --accent-ink   نفس اللون لكن بيتغمّق تلقائي لو فاتح (زي البيبي بلو)، عشان الكلام يفضل مقروء على الكريمي
//  --on-accent    لون الكلام فوق الأزرار (أسود أو أبيض، حسب أوضح تباين)
const CACHE_KEY = "4th_theme_v1";
const LEGACY_ACCENTS = ["#c1272d", "#8ec5ff", "#9ec5fe"]; // ألوان قديمة: بتتحوّل تلقائي للأزرق الجديد

export const DEFAULT_ACCENT = "#93c5fd";

export const PRESETS = [
  { name: "سكاي بلو (الأساسي)", color: "#93c5fd" },
  { name: "كريمي", color: "#f5efe6" },
  { name: "بني", color: "#6b4a38" },
  { name: "ذهبي", color: "#d6b36a" },
  { name: "أزرق ملكي", color: "#4f7cff" },
  { name: "نحاسي", color: "#c8774a" },
  { name: "زيتي", color: "#8a9a4b" },
  { name: "أحمر داكن", color: "#a8323a" }
];

// الأسطح: البني الغامق (للنص على الهيدر والهيرو والفوتر) والكريمي (للنص على باقي الصفحة).
// التباين المطلوب 4.5 زي معيار WCAG للنص العادي.
const DARK_SURFACE = [54, 36, 25];
const PAPER_SURFACE = [245, 239, 230];
const MIN_CONTRAST = 4.5;

export function isHex(v) {
  return /^#[0-9a-fA-F]{6}$/.test(String(v || "").trim());
}

function hexToRgb(h) {
  const m = String(h).trim().replace("#", "");
  return [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16));
}

function toHex(rgb) {
  return "#" + rgb.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0")).join("");
}

function luminance([r, g, b]) {
  const f = c => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb([h, s, l]) {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = t => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [hue(h + 1 / 3) * 255, hue(h) * 255, hue(h - 1 / 3) * 255];
}

// hex -> object of CSS variables
export function themeVars(hex) {
  let accent = isHex(hex) ? String(hex).trim().toLowerCase() : DEFAULT_ACCENT;
  if (LEGACY_ACCENTS.includes(accent)) accent = DEFAULT_ACCENT;
  const rgb = hexToRgb(accent);

  // نسخة للنص على الغامق: بنفتّح اللون شوية شوية لحد ما التباين يبقى كويس
  const hsl = rgbToHsl(rgb);
  let text = rgb;
  let guard = 0;
  while (contrast(text, DARK_SURFACE) < MIN_CONTRAST && hsl[2] < 0.94 && guard++ < 60) {
    hsl[2] += 0.015;
    text = hslToRgb(hsl);
  }

  // نسخة للنص على الكريمي: بنغمّق اللون لحد ما يبقى مقروء
  const hslInk = rgbToHsl(rgb);
  let ink = rgb;
  guard = 0;
  while (contrast(ink, PAPER_SURFACE) < MIN_CONTRAST && hslInk[2] > 0.06 && guard++ < 80) {
    hslInk[2] -= 0.015;
    ink = hslToRgb(hslInk);
  }

  // أبيض فوق الألوان الغامقة، وبني غامق فوق الفاتحة زي البيبي بلو والكريمي والدهبي
  const onAccent = contrast(rgb, [255, 255, 255]) >= 4 ? "#ffffff" : "#14212b";

  return {
    "--accent": accent,
    "--accent-rgb": rgb.join(","),
    "--accent-soft": `rgba(${rgb.join(",")},.14)`,
    "--accent-text": toHex(text),
    "--accent-ink": toHex(ink),
    "--on-accent": onAccent
  };
}

// بتطبّق المتغيرات على الصفحة، وبتحفظها في الكاش عشان الصفحة الجاية تفتح بنفس اللون من غير وميض.
export function applyTheme(vars, { cache = true, el = document.documentElement } = {}) {
  for (const k in vars) el.style.setProperty(k, vars[k]);
  if (cache) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(vars)); } catch (e) {}
  }
}
