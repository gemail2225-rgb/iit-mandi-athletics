# IIT Mandi Athletics — Content Update & Maintenance Guide

This website showcases **IIT Mandi Athletics** across four clean sections — **Home**, **Inter IIT**, **Achievements** (featuring dedicated **Inter-College** and **Intra-College** competition archives plus **Institute Records**), and **Our Team** (with the full-screen Photo Gallery).

Future team coordinators can update every section either through the **Coordinator Portal** (`/#admin`) or directly in the structured static files under `src/data/`.

---

## 1. Updating Live Content via the Coordinator Portal (`/#admin`)

1. Click **Coordinator Portal** in the website footer and sign in with an authorized Google account.
2. **Inter & Intra Achievements** (Sports Fests & Meets):
   - Select **Inter-College** (e.g., Rann-Neeti, external college sports fests) or **Intra-College** (e.g., Annual Meet, Freshers' Meet).
   - Enter the competition name, year, date, venue/host college, and overview.
   - Enter **Gold, Silver, and Bronze** medals won.
   - Choose or paste a **Cover Image** URL and add up to **15 competition photographs** using the live photo gallery manager.
   - Add event-wise results (Event, Athlete, Rank, Timing/Distance, Medal) and participating athletes.
   - Visitors can click any event card on the **Achievements** page to inspect all medals, event-wise results, participants, and full-screen lightbox photos.
3. **Inter IIT**: Manage year-wise Inter IIT editions, host campus, medals, individual winners, performances, and contingent photos. Overall medal totals calculate automatically.
4. **Institute Records**: Publish verified institute records across Track, Field, Relay, and Combined disciplines.
5. **Team & Gallery**: Update captains, vice-captains, coaches, athletes, and curated track & field photography.
6. **Coordinators & Guide**: Add future captains/media coordinators by their Firebase Auth UID.

---

## 2. Updating Static Fallback Files (`src/data/`)

If Firestore collections are empty or you are deploying statically without a database, edit these structured TypeScript files:

- `src/data/siteConfig.ts` — Team name, tagline, contact email, social links, and image paths.
- `src/data/events.ts` — Inter-College sports fests and Intra-College competitions (cover photos, medal counts, results, photo galleries).
- `src/data/interIit.ts` — Inter IIT Sports Meet year-wise archive.
- `src/data/records.ts` — Institute athletics records.
- `src/data/team.ts` — Captains, coaches, and squad roster.
- `src/data/gallery.ts` — Photo gallery entries.
- `src/components/TeamLogo.tsx` — Replaceable vector logo component.

---

## 3. Hosting & Firebase Free Tier Costs

- **Frontend Hosting**: Builds into static files (`npm run build`) deployable free on Firebase Hosting, Netlify, Vercel, or GitHub Pages.
- **Firebase Auth & Firestore**: Google Sign-In and Firestore Enterprise free-tier daily quotas cover typical university team traffic at ₹0/month. Charges only apply if you voluntarily upgrade to a paid Blaze plan and exceed free quotas.
- **Photos**: Host images as compressed JPEGs inside `/src/assets/images/` or link public image URLs rather than storing raw binary blobs inside Firestore documents.
