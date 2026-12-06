# Gaming Zone — Daily Log

Simple web app to replace your Google Sheet for daily gaming cafe entries.

Works on **phone and PC**. Add customers in a few taps. Totals calculate automatically.

## What it does

- Daily session log (name, type, console, time, price, drinks/chips/food)
- Auto **Total**
- Payment mode + status (Paid / Pending / Credit)
- Day totals: Total · Cash · UPI · Pending · Credit
- Edit / delete any entry
- Settings: shop name, console list, optional PIN
- **Cloud sync** with Firebase (optional but recommended)

## Quick start (this computer)

```bash
nvm use 20   # or any Node 20+
npm install
npm run dev
```

Open the local URL shown in the terminal. You can use the app immediately in **local mode**.

## Make data live on phone + PC (Firebase)

1. Create a free project at [Firebase Console](https://console.firebase.google.com/)
2. Enable **Firestore Database** (start in test mode, then paste rules from `firestore.rules`)
3. Project settings → Your apps → **Web app** → copy config
4. Copy `.env.example` to `.env` and fill values:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

5. Restart `npm run dev`
6. Header should show **Live sync on**

If Firestore asks for an index (`date` + `createdAt`), open the link in the error and create it.

## Deploy (free)

### Vercel

```bash
npm run build
npx vercel
```

Add the same `VITE_FIREBASE_*` values in Vercel project env settings.

### Netlify / Firebase Hosting

Same idea: build with `npm run build`, host the `dist` folder, set env vars before build.

## Daily use

1. Open the site on phone or PC
2. Tap **+** → enter name, console, prices → Save
3. Totals update at the top
4. Change day with arrows / date picker
5. Settings → manage console list

## Notes

- Without Firebase, data stays in that browser only (use Settings → Backup)
- With Firebase, the same data appears on every device
- Later you can add login, subscriptions, and bookings — this version keeps only the daily work simple
