# 4th — v11 deploy checklist (order flow)

## 0) Telegram order alerts (new)
- `js/telegram.js` ← NEW file (token + chat id at the top)
- `js/firebase.js`  ← calls `notifyTelegram` after the order is saved

## 1) Files to update in the GitHub repo (replace the existing ones)
- `firestore.rules`      ← rate limit removed (also paste it in the Firebase Console, step 2)
- `js/firebase.js`       ← no more orderLimits / MAX_PER_MINUTE; input checks; one automatic retry if the random order number collides
- `js/shell.js`          ← checkout validation (name/address length), cleaner error toasts, removed "rate-limited" branch
- `js/i18n.js`           ← removed the 2 "wait a minute" messages, added EN translations for the new messages
- `admin.html`           ← deleting an order now restores stock + releases the coupon (one transaction)
- `diagnose.html`        ← removed the rate-limit checks (it imported MAX_PER_MINUTE, which no longer exists)
- `css/style.css`        ← toast layering fix

## 2) Firebase Console → Firestore Database → Rules
1. Open `firestore.rules` from this folder, copy everything.
2. Paste over the existing rules → **Publish**.
3. Order of operations: publish the rules and push the site files within the same few minutes.

### Rollout note (GitHub Pages cache, up to ~10 min)
Browsers that still hold the OLD `firebase.js` will keep writing `orderLimits/{phone}`; with the new rules that
write is denied, so their order fails until their cache refreshes (hard refresh = immediately).
If you can't tolerate that window, add this block inside `match /databases/{database}/documents { ... }` for a day,
then delete it:

    match /orderLimits/{phone} {
      allow create, update: if phone.matches('01[0125][0-9]{8}')
        && request.resource.data.keys().hasOnly(['start', 'n', 'last']);
      allow read: if false;
      allow delete: if isAdmin();
    }

(It only accepts the old counter document and does NOT block anything.) For the old client the order batch also
had to satisfy the old `orders` rule, which the new rules no longer require, so nothing else is needed.

## 3) Verify after publishing
1. Open `/diagnose.html`, sign in, press the test-order button → expect "saved" + tracking + visible to admin.
2. Place two orders in a row from the same phone → both go through, no wait message.
3. In Firebase Console → Firestore → data: `orderLimits` documents are no longer created (you can delete the old collection).
4. `admin.html` → Orders: the new order shows at the top; change status to "confirmed" → stock is deducted once.

## Collection names
The discount-code collection in this project is `coupons` (+ `couponUse`), not `promoCodes`. Rules for both are already in the file.
