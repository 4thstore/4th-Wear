// js/intro.js
// فيديو المقدمة (مؤقت، الرئيسية بس): videos/hero-entrance.mp4
// لو الفيديو مش موجود أو الاتصال ضعيف، المقدمة بتشتغل على خلفية الإسبريسو بالتدريج.
export const INTRO_VIDEO = {
  src: "videos/hero-entrance.mp4",
  poster: ""            // ممكن تحط هنا صورة بوستر (مثلاً images/hero-poster.jpg)
};

export function introVideoSrc() {
  const conn = navigator.connection || {};
  if (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "")) return "";
  return INTRO_VIDEO.src;
}
