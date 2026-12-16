// js/telegram.js
// إشعار تيليجرام فوري لكل طلب جديد (Telegram Bot API).
// ============================================================
//  الإعدادات: غيّر القيمتين دول بس لو غيّرت البوت أو الشات
// ============================================================
const TELEGRAM_BOT_TOKEN = "9067546447:AAF3RAgLDuCSctlsx1BXmeO9AxRRwLnokec"; // توكن البوت من @BotFather
const TELEGRAM_CHAT_ID = "5952867235";                                         // رقم الشات اللي هيوصله الإشعار
// ============================================================

const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const sizeTxt = s => (s === "ONE" ? "One Size" : s === "XXL" ? "XXL (2XL)" : s);
const egp = n => `${Number(n || 0).toLocaleString("en-US")} ج.م`;

function buildMessage(o) {
  const c = o.customer;
  const lines = [
    `🛍 <b>4th — New Order</b>`,
    `🆔 <b>Order ID:</b> <code>${esc(o.orderNo)}</code>`,
    ``,
    `👤 <b>الاسم:</b> ${esc(c.name)}`,
    `📞 <b>الموبايل:</b> ${esc(String(c.phone))}`,          // نص دايمًا، الصفر الأول محفوظ
    `📍 <b>المحافظة:</b> ${esc(c.governorate)}`,
    `🏠 <b>العنوان:</b> ${esc(c.address)}`
  ];
  if (c.notes) lines.push(`📝 <b>ملاحظات:</b> ${esc(c.notes)}`);
  lines.push(``, `📦 <b>الطلبات:</b>`);
  o.items.forEach((i, n) => {
    const color = i.colorName && i.colorName !== "STD" ? ` | ${esc(i.colorName)}` : "";
    lines.push(`${n + 1}. ${esc(i.name)}${color} | مقاس ${esc(sizeTxt(i.size))} | ×${i.qty} | ${egp(i.price)}`);
  });
  lines.push(``, `💵 <b>المجموع:</b> ${egp(o.subtotal)}`);
  if (o.coupon && o.discount) lines.push(`🏷 <b>الخصم (${esc(o.coupon)}):</b> -${egp(o.discount)}`);
  lines.push(
    `🚚 <b>الشحن:</b> ${o.shipping ? egp(o.shipping) : "مجاني"}`,
    `✅ <b>الإجمالي:</b> ${egp(o.total)}`,
    ``,
    `🕒 ${new Date().toLocaleString("ar-EG", { timeZone: "Africa/Cairo", dateStyle: "medium", timeStyle: "short" })}`
  );
  return lines.join("\n").slice(0, 4000);   // حد تيليجرام 4096 حرف
}

// بتتنادى بعد ما الطلب يتحفظ في Firestore بس. أي فشل هنا مايأثرش على العميل.
export async function notifyTelegram(order) {
  try {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return false;
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), 8000) : 0;
    try {
      const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: buildMessage(order),
          parse_mode: "HTML",
          disable_web_page_preview: true
        }),
        keepalive: true,
        signal: ctl ? ctl.signal : undefined
      });
      return res.ok;
    } finally {
      if (timer) clearTimeout(timer);
    }
  } catch (e) {
    console.warn("telegram notify failed", e);
    return false;
  }
}
