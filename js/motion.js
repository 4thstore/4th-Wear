// js/motion.js
// شريط "WEAR YOUR FORCE" المربوط بالسكرول: نزول = حركة لليسار، طلوع = حركة لليمين، بلف متصل.
// بيستخدم requestAnimationFrame ومش بيشتغل غير لما الشريط ظاهر في الشاشة.
const strip = document.querySelector("#fmStrip");
const track = document.querySelector("#fmTrack");

if (strip && track) {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const unit = '<span class="fm-word">WEAR YOUR FORCE</span><i class="fm-dot" aria-hidden="true"></i>';
  track.innerHTML = '<div class="fm-set">' + unit.repeat(3) + "</div>";
  const set = track.firstElementChild;

  let setW = 0;
  const measure = () => {
    setW = set.getBoundingClientRect().width;
    const need = Math.ceil((window.innerWidth * 2) / Math.max(setW, 1)) + 1;
    while (track.children.length < need) track.appendChild(set.cloneNode(true));
  };

  let x = 0, vel = 0, dir = -1, lastY = window.scrollY, running = false, raf = 0;

  const frame = () => {
    const y = window.scrollY;
    const d = y - lastY;
    lastY = y;
    if (d) dir = d > 0 ? -1 : 1;                 // نزول → شمال، طلوع → يمين
    vel = Math.max(-40, Math.min(40, vel * 0.9 + d * 0.3));   // عطالة بسيطة (بحد أقصى عشان الحركة تفضل ناعمة)
    x += -vel + dir * 0.35;                      // + حركة هادية مستمرة في آخر اتجاه
    if (setW) x = ((x % setW) - setW) % setW;    // لف متصل من غير ما النص يخلص
    track.style.transform = `translate3d(${x}px,0,0)`;
    if (running) raf = requestAnimationFrame(frame);
  };

  const start = () => { if (!running && !reduce) { running = true; lastY = window.scrollY; raf = requestAnimationFrame(frame); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };

  measure();
  window.addEventListener("resize", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? start() : stop())), { rootMargin: "100px" }).observe(strip);
  } else {
    start();
  }
}
