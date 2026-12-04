# MRIDANG 2026-27 website
Static site (no build). Pages: `index.html` (home), `events.html`, `event-detail.html`, `register.html` (name, username/CC code, mobile, college, ID card photo, events, payment screenshot, entry pass; no login), `admin.html` (QR entry desk).

## Host (free)
Netlify: app.netlify.com/drop and drag this folder in.

## Backend: Google Sheets + Drive (free)
Where the data goes:
- **One separate Google Sheet file per event** (27 files, Drive folder `Mridang Event Sheets`, e.g. "Mridang 2026-27 - Melody of Style"). Each row = one participant: name, CC code, mobile, college, **that event's fee**, ID card link, payment link. A participant who joins Dance and Fashion Show gets one row in the Dance file (Dance fee) and one row in the Fashion Show file (Fashion Show fee). Share an event file with that event's head so they only see their own event.
- **This main Sheet**: `Summary` tab (every event, registration count, fee collected, link to its file) and `All Registrations` tab (one row per participant with all events, total fee, links, check-in time).
- **Photos** in Drive: `Mridang Registrations` > `ID Cards` and `Payment Screenshots` (private; only you can open them).

Setup (about 5 minutes):
1. Create a new Google Sheet. Open Extensions > Apps Script.
2. Delete the default code, paste all of `apps-script/Code.gs`, click Save.
3. In the function dropdown pick **setup** and click Run. Allow the permissions (Advanced > Go to project > Allow). It creates the 27 event files, the Summary tab and the Drive folders (can take 1-2 minutes; if it stops with a time-out just Run it again, it continues).
4. Deploy > New deployment > type **Web app** > Execute as **Me** > Who has access **Anyone** > Deploy. Copy the Web app URL.
5. Paste that URL in `config.js` as `SCRIPT_URL` and re-upload the site.
6. Test: do one registration on the site, then check the event file(s), `All Registrations`, `Summary` and Drive.

Updating `Code.gs` later: paste, Save, run **setup** once if it asks for new permissions, then Deploy > Manage deployments > pencil > Version: New version > Deploy. The URL stays the same.

Without `SCRIPT_URL` the site runs in demo mode (saves only on that phone).

## Edit
`config.js` (`ADMIN_PASS` - change it!, `WHATSAPP`), `images/qr-code.jpg` (your payment QR), `events-data.js` (events/fees/photos), `images/mridang.mp4` (video).
If you add or rename an event in `events-data.js`, also add it to the `EVENTS` list at the top of `Code.gs` and run **setup** again (a new event file is also created automatically on its first registration).

## v2 update (fast registration + new email)
Registration and delete now only do the fast part while the user waits; event sheets, Summary and the pass email run in a background worker (every minute).
After pasting the new `Code.gs`: Save > run **setup** once (allow the NEW permissions: triggers + external request) > Deploy > Manage deployments > pencil > Version: New version > Deploy.
The email shows name + username + events + fee + dates. It never contains the college name. Free Gmail can send about 100 emails/day.
