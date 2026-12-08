# First Bites (web app version)

A version of First Bites that runs on an iPhone without Xcode or a Mac. It's a plain web app (HTML, CSS, JavaScript) that you host on GitHub Pages and add to her Home Screen, where it opens full screen like an app and works offline.

**Her log never leaves her phone.** GitHub only hosts the app's code and the food list. Each entry is saved on the phone (IndexedDB, with a localStorage copy). Backups are plain files she saves to the Files app or iCloud Drive.

Not medical advice. The food and safety text comes from CDC, NIH and NHS pages, credited in the app (Backup tab > About). Every food is marked unreviewed until your pediatrician looks it over.

## What's in this folder

| File | What it is |
|---|---|
| `index.html` | The app page |
| `app.js`, `app.css` | The app |
| `data/foods.json`, `data/sources.json` | 42 starter foods and the 7 sources |
| `manifest.webmanifest`, `icons/` | Home Screen name and icon |
| `sw.js` | Lets it open offline |

## 1. Where it lives

The app is published from the public GitHub repository `stonicher/firstBites` (branch `main`, root folder) with GitHub Pages, at:

`https://stonicher.github.io/firstBites/`

Only the code is public; no log data is ever uploaded. If Pages ever needs turning on again: repo **Settings > Pages**, source **Deploy from a branch**, branch **main**, folder **/ (root)**, **Save**.

Keep the repo name and address the same from now on. A different address is a different app to the phone, and it would start empty.

## 2. Add it to her iPhone

1. On her iPhone, open the address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**. Leave **Open as Web App** on if it's shown. Tap **Add**.
3. Open First Bites from the new icon (not from Safari), and tap **I understand**.
4. Optional: in **Backup**, add the baby's name and birth date so each food shows the right prep tips first.
5. Save a first backup (below) so you know it works.

Always open it from the Home Screen icon. In a Safari tab it gets separate storage, so entries made there don't appear in the icon version.

## 3. Backups (the flat files)

- **Save:** Backup tab > **Save backup (.json)** > **Save to Files** > pick a folder such as iCloud Drive > First Bites. The file is named `first-bites-backup-YYYY-MM-DD.json` and holds the full history.
- **Spreadsheet copy:** **Export log (.csv)** opens in Numbers or Excel, or can go to the pediatrician.
- **Restore:** Backup tab > **Restore from backup** > pick a backup file. Entries are merged by ID, so restoring twice doesn't create duplicates.
- The app shows a reminder on the Log tab when the last backup is more than 7 days old.

## What could still lose her history (without a backup)

- **Deleting the Home Screen icon.** On recent iOS versions this removes that web app's data (I believe so; I couldn't confirm it in Apple's documentation).
- **iPhone storage running very low.** WebKit can clear website data under storage pressure unless the site is marked persistent. The app asks to be marked persistent each time it opens, and WebKit says it's more likely to agree for Home Screen web apps. The Backup tab shows whether it has.
- **A new or restored phone.** I couldn't confirm that web app data moves across with an iCloud backup. Restore from a backup file to be sure.
- **Changing the address** (a new repo name or account): the phone treats it as a different app.

A recent backup file covers all of these.

## Updating the app later

Upload changed files to the repo (they replace the old ones), and change `VERSION` in `sw.js` (for example to `first-bites-v2`) so phones fetch the new copy. Her data isn't touched by updates.

## Sources for the storage notes

- WebKit, "Updates to Storage Policy": Home Screen web apps get the same quota as Safari; `navigator.storage.persist()` exempts a site from eviction and is granted by heuristics, including whether it runs as a Home Screen web app.
- GitHub Docs, "Creating a GitHub Pages site": free accounts need a public repository, and a Pages site is public even when the repo is private.
