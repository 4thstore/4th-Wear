// js/track.js
// صفحة تتبع الطلب.
// - العميل يكتب رقم الطلب والموبايل، أو يفتح اللينك اللي فيه الاتنين (track.html?o=...&p=...).
// - الطلبات اللي عملها من الجهاز ده بتفضل محفوظة وبتظهر هنا لوحدها، حتى لو قفل الموقع ورجع.
// - لو الطلب لسه ما اتأكدش، بنعرضه "تم استلام طلبك" من بيانات الجهاز بدل ما نقوله "مفيش حاجة".
import { $, esc, money, toast, normPhone, PHONE_RE, sizeLabel, ONE_SIZE, NO_COLOR } from "./utils.js";
import { db } from "./firebase.js";
import { initShell, getMyOrders } from "./shell.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

initShell();

const STEPS = [
  ["new", "تم استلام طلبك"],
  ["confirmed", "تم تأكيد الطلب"],
  ["shipping", "جاري الشحن"],
  ["delivered", "تم التسليم"]
];
const LABEL = Object.fromEntries(STEPS);
LABEL.cancelled = "تم إلغاء الطلب";
LABEL.returned = "تم إرجاع الطلب";

const box = $("#trResult");
function show(html) {
  box.hidden = false;
  box.innerHTML = html;
}

function dateText(ts, ms) {
  const d = ts && typeof ts.toDate === "function" ? ts.toDate() : ms ? new Date(ms) : null;
  if (!d || isNaN(d)) return "";
  const en = document.documentElement.lang === "en";
  return d.toLocaleString(en ? "en-GB" : "ar-EG", { dateStyle: "medium", timeStyle: "short" });
}

const mineOf = (orderNo, phone) =>
  getMyOrders().find(o => o.orderNo === orderNo && o.phone === phone) || null;

async function readStatus(orderNo, phone) {
  const snap = await getDoc(doc(db, "tracking", `${orderNo}_${phone}`));
  return snap.exists() ? snap.data() : null;
}

// ملخص الطلب (القطع والإجمالي) من مستند التتبع. الطلبات القديمة اللي من غير ملخص بتظهر بالحالة بس.
function summaryHtml(data) {
  const items = Array.isArray(data.items) ? data.items : [];
  if (!items.length && data.total == null) return "";
  const rows = items.map(i => `
      <li class="tr-item">
        <b>${esc(i.name)}</b>
        <span>${[i.colorName === NO_COLOR ? "" : esc(i.colorName), i.size === ONE_SIZE ? "" : esc(sizeLabel(i.size))].filter(Boolean).join(" · ")}${i.colorName === NO_COLOR && i.size === ONE_SIZE ? "" : " "}× ${Number(i.qty) || 1}</span>
        <em>${money((Number(i.price) || 0) * (Number(i.qty) || 1))}</em>
      </li>`).join("");
  const line = (label, val) => `<div class="tr-line"><span>${label}</span><b>${val}</b></div>`;
  return `
    <div class="tr-summary" style="margin-top:20px">
      ${rows ? `<ul class="tr-items" style="list-style:none;padding:0;margin:0 0 12px;display:grid;gap:8px">${rows}</ul>` : ""}
      ${data.discount ? line("الخصم", `- ${money(data.discount)}`) : ""}
      ${data.shipping != null ? line("الشحن", Number(data.shipping) === 0 ? "مجاني" : money(data.shipping)) : ""}
      ${data.total != null ? line("إجمالي الطلب", money(data.total)) : ""}
    </div>`;
}

function renderFound(orderNo, data, mine, fromDevice) {
  const when = dateText(data.updatedAt);
  const placed = mine ? dateText(null, mine.at) : "";
  const meta = when
    ? `آخر تحديث: <span>${esc(when)}</span>`
    : placed ? `تم الطلب: <span>${esc(placed)}</span>` : "";
  const head = `<h2 dir="ltr">${esc(orderNo)}</h2><p class="tr-meta">${meta}</p>`;

  if (data.status === "cancelled" || data.status === "returned") {
    show(head + `<p class="tr-bad">${LABEL[data.status]}</p>` + summaryHtml(data));
    return;
  }

  const idx = Math.max(0, STEPS.findIndex(([k]) => k === data.status));
  show(head + `
    <ol class="tr-steps">
      ${STEPS.map(([, label], i) =>
        `<li class="${i < idx ? "done" : i === idx ? "done current" : ""}">${label}</li>`
      ).join("")}
    </ol>
    ${summaryHtml(data)}
    ${fromDevice ? `<p class="tr-meta" style="margin:16px 0 0">الطلب لسه بيتراجع وهنأكده قريب</p>` : ""}`);
}

async function showOrder(orderNo, phone) {
  const mine = mineOf(orderNo, phone);
  let data = null;

  try {
    data = await readStatus(orderNo, phone);
  } catch (err) {
    console.error("track", err);
    if (!mine) {
      toast("حصل خطأ، جرب تاني", "err");
      return;
    }
  }

  if (data) renderFound(orderNo, data, mine, false);
  else if (mine) renderFound(orderNo, { status: "new" }, mine, true);
  else show(`
    <h2>لسه مفيش تحديثات للطلب ده</h2>
    <p class="tr-meta">لو لسه عامل الطلب دلوقتي، فطلبك وصلنا وهنأكده قريب. لو من فترة، اتأكد من رقم الطلب ورقم الموبايل.</p>`);
}

/* ---------- طلبات الجهاز ---------- */
function renderMine() {
  const sec = $("#myOrders");
  const list = getMyOrders();
  if (!sec) return;
  if (!list.length) {
    sec.hidden = true;
    return;
  }

  sec.hidden = false;
  sec.innerHTML = `
    <h2>طلباتك على الجهاز ده</h2>
    <div class="mo-list">
      ${list.map(o => `
        <button type="button" class="mo-card" data-o="${esc(o.orderNo)}" data-p="${esc(o.phone)}">
          <span class="mo-no">${esc(o.orderNo)}</span>
          <span class="mo-meta">${esc(dateText(null, o.at))}${o.total ? ` · ${money(o.total)}` : ""}</span>
          <span class="mo-status st-new">${LABEL.new}</span>
        </button>`).join("")}
    </div>`;

  // الحالة الحالية لكل طلب
  const cards = sec.querySelectorAll(".mo-card");
  list.forEach(async (o, i) => {
    try {
      const d = await readStatus(o.orderNo, o.phone);
      const st = d && LABEL[d.status] ? d.status : "new";
      const el = cards[i].querySelector(".mo-status");
      el.textContent = LABEL[st];
      el.className = "mo-status st-" + st;
    } catch (e) {}
  });
}

function pick(orderNo, phone) {
  $("#trNo").value = orderNo;
  $("#trPhone").value = phone;
  document.querySelectorAll(".mo-card").forEach(c => c.classList.toggle("on", c.dataset.o === orderNo));
  return showOrder(orderNo, phone);
}

$("#myOrders").addEventListener("click", e => {
  const card = e.target.closest(".mo-card");
  if (!card) return;
  pick(card.dataset.o, card.dataset.p).then(() => box.scrollIntoView({ behavior: "smooth", block: "nearest" }));
});

$("#trackForm").addEventListener("submit", async e => {
  e.preventDefault();

  const orderNo = $("#trNo").value.trim().toUpperCase();
  const phone = normPhone($("#trPhone").value);

  if (!orderNo) {
    toast("اكتب رقم الطلب", "err");
    return;
  }
  if (!PHONE_RE.test(phone)) {
    toast("اكتب رقم موبايل مصري صحيح", "err");
    return;
  }

  const btn = $("#trBtn");
  btn.disabled = true;
  try {
    await showOrder(orderNo, phone);
  } finally {
    btn.disabled = false;
  }
});

/* ---------- تشغيل أول ما الصفحة تفتح ---------- */
renderMine();

const params = new URLSearchParams(location.search);
const qOrder = (params.get("o") || "").trim().toUpperCase();
const qPhone = normPhone(params.get("p") || "");

if (qOrder && PHONE_RE.test(qPhone)) {
  pick(qOrder, qPhone);
} else if (qOrder) {
  $("#trNo").value = qOrder;
} else {
  const last = getMyOrders()[0];
  if (last) pick(last.orderNo, last.phone);
}

// لو الأدمن غيّر الحالة والعميل فاتح الصفحة، نحدّثها لما يرجع لها
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  const o = $("#trNo").value.trim().toUpperCase();
  const p = normPhone($("#trPhone").value);
  if (o && PHONE_RE.test(p) && !box.hidden) showOrder(o, p);
  renderMine();
});
