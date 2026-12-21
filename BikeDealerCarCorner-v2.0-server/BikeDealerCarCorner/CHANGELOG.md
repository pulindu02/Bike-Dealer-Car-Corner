# Change history — BIKE DEALER CAR CORNER

## v2.0: hosted multi-user edition (after board approval of the UAT)
- **New `server/`.** One Node.js server serves the app and keeps every user's data in one central SQLite database. It needs no npm packages and no separate database server.
- **Real sign-in:**
  - personal passwords, stored as scrypt hashes;
  - HttpOnly, SameSite=Strict sessions (Secure over HTTPS);
  - 8-hour idle timeout, or 7 days with *Remember me*;
  - 5-attempt lock-out and slowing of repeated failures from one device;
  - no quick-sign-in buttons and no shared password any more.
- **First start:** creates the `admin` account with a random one-time password (printed, and saved to `data/INITIAL-ADMIN-PASSWORD.txt`). The Admin must choose a new password at the first sign-in.
- **Change Password** (My Profile) now really changes the password, and signs out your other devices.
- **Forgot password?** creates a request for the Admin. The Admin issues a **temporary password**, shown once, which the user must change at sign-in. Passwords are never emailed or texted.
- **User Management:**
  - a *Password* status column (Not set up / Temporary / Set / Locked);
  - *Set up sign-in*, *Issue temporary password* and *Unlock account* actions;
  - creating a user offers to issue the temporary password straight away.
- **The server checks every change against the user's role.**
  - RMs only receive and can only change their own dealers' records, within the reporting rules.
  - Submission times, On Time/Late and authors are stamped from the server's clock.
  - Admin-only functions refuse RMs.
  - Concurrent edits are detected, not overwritten.
- **The server does the daily housekeeping:** locking the previous day's vehicle checks at midnight, clearing old remark drafts and expiring week-old password requests.
- **Live updates:**
  - other users' changes appear automatically when you're not typing; otherwise an *Update now* bar appears;
  - a *Connection lost* notice shows while offline, and changes are saved automatically when the connection returns.
- **Settings → Server & backups:**
  - server version and database size;
  - last backup and **Back up now**;
  - **Security log**.
  
  Backups also run automatically every night and before large changes.
- **IT tools:** `tools/reset-password.js` (emergency Admin reset) and `tools/backup.js`.
- **Deployment files:** Windows Server startup task + IIS reverse proxy, Linux systemd + nginx, Docker. See DEPLOYMENT.md.
- **Security headers:** strict Content-Security-Policy (no inline scripts), no framing, no MIME sniffing, HSTS over HTTPS; cross-site requests refused.
- **Clear all data** (hosted): keeps Admin accounts, removes RM sign-in accounts with their profiles, and takes a backup first.
- **Tests:**
  - every UAT suite now also runs against a real temporary server;
  - new suites for server security (21 checks) and several users working at once (4 checks).
- **Unchanged:** the single-file UAT versions are kept in `standalone/` and behave as before.

## v1.4: Vehicle Availability report (Admin only)
A fourth tab in **Reports & History**, marked *Admin only*. RMs don't see it, and a saved tab can't open it for them.

**Rows:** one row per vehicle per date while the vehicle is at a dealer. Each row shows how things stood **on that date**. Choose **Date Range → Today** for a snapshot of every vehicle at a dealer now, or any other range for history.

**Columns, in your order:** Reporting Date, Chassis Number, Model, Colour, Shipment Date, Delivered Date to Dealer, Dealer Name, RM Name, Current Status, Ageing from Shipment (days), Ageing from Delivery (days), Last Verified Date, Last Verified Time.
- *Current Status* is that day's check: Available, Not Available, Pending Verification (today) or Not Verified.
- Both ageing columns show the number of days on that date, with the same age-bracket badges used elsewhere (< 30 days, 30–60 days …).
- *Last Verified* is the most recent YES/NO check on or before that date, with its result shown underneath. A vehicle that has never been checked shows *Never verified*.
- *Delivered Date to Dealer* is the date the vehicle arrived at that dealer. A removed vehicle's rows stop the day before its removal.

**Summary cards:** Vehicles in View, Available, Not Available, Not Verified, and average ageing from shipment (with the average since delivery underneath). The averages use each vehicle's latest date in view.

**Filters, exports and print** work as in the other reports. The Excel file keeps chassis numbers as text, ageing as numbers and dates as dates, with status colours and frozen headers.

**Tests:** `tests/t_availability.py` passed 15/15, and all earlier suites still pass. The reports test now expects four Admin tabs.

## What's new in v1.3: Reports & History
**Reports & History** is now a working module for both roles. The Admin menu shows it under Analytics, replacing *Reports & Exports*; old links to that page open the new one. The RM menu shows it under Reports.

**Page header:** today's date, the selected period, the time the data was last refreshed (with a **Refresh** button), and **Export Excel**, **Export CSV** and **Print Report**.

**Tabs:**
- **Daily Leads Report**: opens by default.
- **Daily Verification Report**.
- **On-Time Reporting Performance**: Admin only, marked *Admin only*. RMs see only the first two tabs.

**Filters** (the same bar on every tab, and kept when you switch tabs):
- **Date**: picking a date switches the range to that single date.
- **Date Range**: Today, Yesterday, Last 7 / 14 / 30 Days (default: Last 30 Days, including today), This Month, Previous Month, All Time and Custom.
- **Dealer**, **Regional Manager** and **City**: each lets you pick one or several. The lists come from the master data.
- **Search**: dealer name, city, RM or any part of a chassis number.
- **Apply Filters** and **Reset Filters**. The bar also shows the active filters (remove one by clicking its ×) and the number of matching records.
- For an RM, the Regional Manager box is read-only and shows their own name. The other lists only offer their own dealers.

**Layout:**
- Every report has one reporting date per row, with a Date column. Sorting defaults to newest date first, then dealer A–Z, and any column can be sorted by clicking its header.
- The header row and the Date and Dealer columns stay fixed while you scroll. Rows are shaded alternately.
- You can choose which columns to show, how many rows per page (25 / 50 / 100 / 250 / All), and switch to full screen (Esc exits).
- All reports are read-only; nothing can be edited from this page.

### Daily Leads Report
- One row per dealer per day, starting from the day its first vehicle was delivered.
- Columns: Reporting Date, Dealer, City, RM, No. of Leads, **Campaign Cumulative Leads**, Reporting Status, Submitted Date and Time, Remarks.
- **Cumulative leads** are counted per dealer from its first day in the campaign:
  - in date order, whatever the sort or date filter;
  - they don't reset when the dealer moves to another RM;
  - corrections recalculate every later day.
- Statuses: *Submitted* (green), *Zero Confirmed* (blue, shown as **0**), *Pending* (today, amber) and *Not Reported* (earlier day, grey, shown as **—**).
- Submitted Date and Time are those of the **first** submission.
- Lead Management has no remarks field, so the Remarks column shows only system notes, e.g. *Entered later, on …* or *Corrected … by … (first submission time kept)*. Nothing is invented.
- Summary cards: Total Leads for the period (cumulative values are never added together), Average Daily Leads, Dealers Reported, Zero Lead Submissions and Pending Submissions (pending today + not reported).

### Daily Verification Report
- One row per vehicle allocation per day, starting from the vehicle's **arrival date** at that dealer. A dealer with several vehicles gets one row per vehicle.
- Columns: date, dealer, city, RM, model, colour swatch, chassis number (monospaced, with a copy button), arrival date, availability, verification date and time, verified by, and RM remarks.
- Statuses: *Available* (green), *Not Available* (red), *Pending Verification* (today) and *Not Verified* (earlier day, grey).
- History stays with the dealer, RM and chassis that applied on each date:
  - a removed vehicle stops on the day before its removal;
  - a vehicle moved to another dealer keeps its old rows under the old dealer.
- Summary cards: Total Obligations, Available, Not Available, Not Verified and Completion %.

### On-Time Reporting Performance (Admin only)
- One row per dealer per day, with grouped headers for **Lead Reporting** (leads, cut-off, submission time, status) and **Daily Verification** (cut-off, time, vehicles verified, status), followed by **Overall Reporting Status** and Remarks.
- Each submission is compared with the cut-off from **Settings that applied on that date**. A later cut-off change never re-labels older dates. Same-day extensions are noted in Remarks.
- Statuses: *On Time*, *Late*, *Pending* (deadline not yet reached), *Overdue* and *Not Applicable*.
  - Punctuality uses the first submission time.
  - A report entered on a later date is Late.
- **Dealers with several vehicles** show e.g. *1/2 vehicles*. The dealer counts as on time only if every vehicle was verified on time, judged by the last verification. Click the vehicles button to see each vehicle's timestamp.
- **Overall status:**
  - *Fully On Time*: both reports on time.
  - *Late*: everything submitted, at least one late.
  - *Incomplete*: something is overdue.
  - *Pending*: something is not yet due today.
  - *Not Applicable* parts are ignored.
- Summary cards: Lead On-Time %, Verification On-Time %, Late Lead Submissions, Late Verifications, Missing Lead Submissions, Missing Verifications and Overall On-Time Compliance %. They use colour-coded bars.
- **Percentages count only obligations whose deadline has passed:**
  - late and overdue reports count against the percentage;
  - confirmed zero leads and *Not Available* vehicles count as completed;
  - verification is counted per vehicle;
  - *Not Applicable* is shown when there is nothing to count.
- An **RM Performance Summary** sits above the table. Click an RM to filter the detailed report to that RM.

### Exports and printing
- **Export Excel** saves *every* matching record (not just the page you're viewing), with all columns. The file includes:
  - a title, the reporting period, the filters used and when and by whom it was generated;
  - green column headers;
  - real Excel dates and times;
  - chassis numbers kept as text;
  - 0 kept separate from blank;
  - frozen header rows and Date/Dealer columns, plus AutoFilter;
  - status colours as conditional formatting;
  - a SUBTOTAL lead total;
  - a **Summary** sheet with the card figures and how each is calculated.
  
  The on-time export also has the RM summary and a **Vehicle Detail** sheet.
  
  SheetJS can't write formatting, so these files come from a small built-in Excel writer. The file was also checked by opening it in LibreOffice.
- **Export CSV**: the same records, with ISO dates (yyyy-mm-dd); zeros stay 0 and missing values are empty.
- **Print Report**: every matching record in the columns you have visible, on landscape A4, with a header block and status colours. If the browser view blocks printing (e.g. inside the shared link's frame), a message suggests Excel or opening the file directly.
- An RM's exports contain only their own dealers. Every export is recorded in the Activity Log.

**Access:** an RM sees only the dealers currently assigned to them, including those dealers' history from before they were reassigned to them. Saved filters are re-checked when the page opens, so a filter naming another RM's dealer, or the On-Time tab, is ignored. These rules mirror what the backend will need to enforce.

**Data:** every row is worked out on the fly from the existing dealer, RM assignment history, vehicle allocation history, lead, verification and reporting-settings records. No copies are stored, so corrections show up immediately. From now on, deactivating a dealer records the date, so its earlier history stays in the reports.

**Tests:** `tests/t_reports.py` passed 34/34 using your workbook, with the clock moved through 18–21 December. It covered:
- on-time and late entries;
- a zero confirmation;
- a dealer reassigned from Sumila to Thilan;
- a vehicle removed from the system;
- a vehicle transferred to a dealer that already had one (written straight into the data, since the app has no transfer screen);
- a cut-off change to 8:00 AM;
- a late historical entry and a correction of 3 → 6.

All earlier suites still pass, and the wording check is still clean.

## v1.2.1
- The RM form's email box had the example text *name@hayleysmobility.demo*. It now shows *name@company.lk*, so the word "demo" no longer appears anywhere in the app.

## Before going live (for IT)
Data and sign-in are still kept in each browser (LocalStorage), and are not shared between devices or users. The shared sign-in password for typed sign-in is `Demo@2026`; the sign-in page doesn't show it. Connect a backend database, real authentication and role checks on the server, plus email/SMS/WhatsApp services, before rolling this out.

---

## v1.2: clearing notifications
- In the bell, each message (Admin reminders and other in-app messages) has an **×** that clears just that one. The bell stays open, and you stay on the same page.
- **Messages → Clear** clears every message. **Today's alerts → Clear** hides today's alerts.
- **Clear all**, at the top of the bell, clears both. The bell then shows *All caught up* and the red count disappears.
- Alerts are worked out live from the data, so clearing one hides it for the rest of today. It comes back if its count goes up (for example, a new pending vehicle) and on the next day.
- Clearing affects only your own bell, and it stays cleared after a refresh. The record itself is kept: the Admin still sees *Sent 10:00 AM …* on the Daily Verification row, and the Activity Log is unchanged. Menu badges for real pending work (e.g. Daily Verification 4) still show.
- New reminders still arrive after you clear.
- An Admin using *Preview as RM* cannot clear that RM's notifications.
- **Tests:** 8/8 passed on both builds. The Remind RM test (8/8) and the clean-start test (9/9) still pass.

## v1.1.1: footer text removed
- The sign-in page no longer shows the *© 2026 … · Powered by … | Internal Operations Platform* line. The *Welcome back* card is now centred on its own.
- The footer at the bottom of every page no longer shows *Powered by … | Internal Operations Platform*. It now shows only the version number and the *Campaign dataset* tag.
- **Tests:** clean start 9/9, and no page errors. The sign-in card has room above and below it from 1280×720 to 1920×1080, and nothing scrolls sideways. The old sign-in test measured the removed footer, so it no longer applies.

## v1.1: Remind RM (Admin, Daily Verification)
- Each vehicle row in **Daily Verification → Today's Vehicle Verification** has a **Remind <RM name>** box under *Verified Time*, for the Admin only. RMs never see it.
- The box has two tick boxes, **Leads** and **Stock verification**. Tick either one or both, then press **Send reminder**. The button is disabled when nothing is ticked.
- The ticks start on whatever is still outstanding for that row today. Each tick box is tagged *pending* or *done*: Leads is done once today's lead count is entered for that dealer, and Stock verification once that vehicle has been checked.
- The reminder goes only to that dealer's own RM, as an **in-app notification**. The message names the dealer and city, and for stock it also gives the model, colour and chassis number. It shows the cut-off time it is due by, and who sent it.
- Clicking the reminder in the RM's bell opens Daily Verification, or Lead Management for a leads-only reminder.
- The row then shows *Sent 10:32 AM · Leads + Stock verification*. Each reminder is recorded in the Activity Log as *RM reminder sent*, under the Notifications category.
- If the RM has no sign-in account, the box says so and nothing is sent. Email, SMS and WhatsApp are still not connected, so reminders are in-app only.

**v1.1 tests (headless Chrome, your workbook): 8/8 passed** on both builds. They cover:
- Admin-only visibility
- the starting ticks
- the Send button disabled when nothing is ticked
- sending leads only, stock only, and both
- delivery to the right RM only, and opening the right page from the bell
- the Activity Log
- phone layout
- saving across a page refresh

Daily Verification (23/23) and Settings (22/22) still pass.

---

## v1.0: Settings & Administration (Admin only)
Open **Administration → Settings**. It has seven tabs; on phones the tabs become a drop-down. RMs have no Settings menu, and a direct link shows *Access restricted*.

**1. Reporting & Cut-off Times**
- Start time, cut-off and late policy can be set separately for Lead Management and Daily Verification.
- **Allow late submissions** (the default) accepts reports after the cut-off and marks them *Late*. **Strict cut-off** blocks RMs after the cut-off unless the Admin grants a **same-day extension** for that RM and report, with a reason.
- Also set here: two reminder times, the overdue time and the lead-editing window (default 30 days). Past verifications stay locked.
- Every report gets a status: *On Time / Late / Pending / Overdue / Not Applicable*. On Time or Late is fixed when the report is submitted.
- Settings are **effective-dated**. A change applies from today; earlier days keep the rules that applied then, so nothing is re-labelled later.
- The tab also has a status summary for today, a settings history, *Save / Reset Unsaved Changes / Restore Default Settings*, and the campaign import and *Clear all data* buttons (moved here from the old Settings page).
- Lead Management and Daily Verification show the cut-off with a countdown, a Timing badge on each row, and a Timing column in history and Excel exports.

**2. Notification Templates**
- There are 12 templates: reminders, final reminder, overdue, vehicle unavailable, zero leads, allocation, reassignment, movement, password request, new user and daily summary.
- Each template has an editor:
  - clickable `{{variables}}`
  - recipient, trigger and channels
  - an Active switch
  - a preview for **In-app, SMS (with character and part count), WhatsApp and Email**, filled with highlighted example values
  - *Test In-App*, *Restore Default* and *Save*
- **Only in-app messages (the bell) are delivered.** Email, SMS and WhatsApp show *Not connected*, and nothing is sent on them or reported as sent.
- In-app messages fire on these events:
  - reminders, the final reminder and the overdue notice at the configured times
  - a vehicle marked NO
  - a zero-lead entry
  - an allocation, a reassignment or a vehicle removal
  - a password request
  - a new user
  - the daily summary
- Each message is sent once per person per day, and the bell shows them.

**3. Vehicle Master**
- Every vehicle gets an ID (**VEH-0001…**). The tab has six summary cards, filters, search, a column chooser, and Excel import (with a template) and export.
- **Register Vehicle** adds a vehicle to stock *without allocating it*; allocation stays in Vehicle Allocation.
- Chassis numbers are upper-cased and have spaces removed. Duplicates are refused, and the format is checked by model (17-character VIN for the KAIYI E04).
- A chassis number is locked once the vehicle has allocation or verification history.
- Vehicles are deactivated, never deleted. An inactive vehicle cannot be allocated.

**4. Vehicle Model Master**
- The hierarchy is Brand → Model → Variant → Colours. **KAIYI E04 (E-Vibe), code E04, Electric, Active** is kept with its image.
- The colour master has a HEX picker with a live swatch, a finish (Solid / Metallic / Pearl / Matte) and the models each colour applies to. A colour change updates every swatch in the app.
- Models and colours that are used by vehicles can be deactivated but not deleted. Inactive ones disappear from pick lists for new records but still show on old ones.

**5. User Management**
- The tab has summary cards and a user table. Each user's menu covers view, edit, manage dealers, preview as RM, reset password, enable/disable login and activate/deactivate.
- **Create New User** follows your flow:
  1. Personal Information
  2. Account Information and role
  3. *Admin* — a confirmation of full access; *RM* — **Assign Dealers**, with search, filters, *unassigned only* and a running summary
  4. Review Details
  5. Create Account
- In step 3, if a selected dealer already belongs to another RM, a **Dealer Already Assigned** warning appears. The reassignment needs an effective date, a reason and a confirmation tick. History, leads, verifications and vehicles stay where they are.
- RM users are the same records as **RM Management**; there is no second list. A new RM sees their dealers on their dashboard immediately, and the previous RM's count drops.
- The **last active Admin** cannot be deactivated or have its sign-in disabled. Employee numbers, phone numbers and emails are never invented. Fields left blank show *Not set*.

**6. Password Requests**
- **Forgot password?** on the sign-in page always gives the same message, whether or not the account exists, so it cannot be used to find usernames.
- Requests appear here, and the Settings menu item shows a count badge. The Admin can approve or reject each one with remarks. Requests still pending after 7 days expire.
- Passwords are never shown or stored. *Send Secure Reset Link* is shown but disabled, with an honest note that the sign-in service is not connected yet. The app never claims a link was sent.
- **My Profile → Change Password** checks the current password and needs at least 12 characters. It shows a strength meter and records *Password change requested* in the Activity Log, but stores nothing. The screen says the new password takes effect once secure sign-in is connected.

**7. Activity Log**
- A read-only list of every administrative change: settings, templates, vehicles, models, colours, users, assignments, password requests and sign-ins.
- Filters cover date, user, category and search, and the list exports to Excel.
- Passwords and tokens are never logged.

**Updated test files:** the Lead Management and Daily Verification exports have a new *Timing* column, so those export checks were updated.

### v1.0 test results (headless Chrome, your workbook, clock set to 10:00 and 13:00 Sri Lanka time)
**Settings & Administration suite: 22/22 passed** on both the full build and the shared (neutral) build, with no page errors.

| # | Check | Result |
|---|---|---|
| 1 | Admin opens *Settings & Administration* with 7 tabs | Pass |
| 2 | RM has no Settings menu item; direct link shows *Access restricted* | Pass |
| 3 | Lead cut-off changed to 12:00 as a new version from today; logged. Invalid reminder time rejected; Reset Unsaved Changes works | Pass |
| 4 | 10:00 submission *On Time*, 13:00 *Late*, missing after cut-off *Overdue*; countdown shown | Pass |
| 4b | Moving the cut-off later does not re-label the Late report | Pass |
| 4c | Strict policy blocks the RM after the cut-off; an Admin extension lets them submit (marked Late) | Pass |
| 5 | Template edited; variable inserted; SMS preview with example values; test delivered to the bell | Pass |
| 6 | Vehicle registered as VEH-0009, not allocated; KPIs update | Pass |
| 7 | Duplicate chassis and wrong format refused | Pass |
| 8 | Brand BYD, model Dolphin and colour *Midnight Blue (Pearl)* added | Pass |
| 9 | Editing the White colour updates swatches in Vehicle Allocation | Pass |
| 10–12 | RM created with the wizard; assigned dealer triggers *Dealer Already Assigned*; date, reason and confirmation required | Pass |
| 13 | New RM's dashboard shows 1 dealer; previous RM's drops from 2 to 1 | Pass |
| 14 | Admin account needs the extra confirmation; last active Admin cannot be deactivated | Pass |
| 15 | Forgot Password gives the same message for real and unknown accounts; request approved; no fake reset link; Change Password validates and stores nothing | Pass |
| 16/18 | Settings and records persist after refresh; earlier lead record unchanged | Pass |
| 17 | All 14 kinds of admin change appear in the Activity Log; filter and Excel export work | Pass |
| — | No password text anywhere in browser storage | Pass |
| 19 | Light mode renders; phone layout uses a tab drop-down with no sideways scrolling | Pass |

**20. Earlier modules still work:** clean start 9/9 (both builds), Lead Management 20/20, dealer search 8/8, Daily Verification 23/23, sign-in layout at 4 sizes all OK, and a wording scan of 32 screens with no "demo", "prototype" or "browser only" text.

---

> **v0.9 presentation-ready wording:**
> - The app no longer shows the words "demo", "test" or "prototype". It also no longer shows the password line, "Secure access", "stored in this browser only" notes or "sample" labels.
> - The sign-in page keeps the quick sign-in buttons. The Admin profile shows *Email: Not set* rather than a placeholder address.
> - **For your IT team (not shown in the app):** data is still kept in each browser's storage. It is not shared between devices, and sign-in is not yet secure. Connect the backend database and authentication before rolling this out to users. The shared sign-in password is still `Demo@2026` for typed sign-in.

> **v0.8.4 My Vehicles removed from the RM view.** The RM menu is now Dashboard, My Dealers, Daily Verification, Lead Management, Reports & History and My Profile. An old link to My Vehicles opens the dashboard. Where it used to lead:
> - The *My Allocated Vehicles* dashboard card opens **Daily Verification**.
> - Clicking an age bracket on the RM dashboard opens a small list of those vehicles; clicking one opens the dealer profile.
> - A dealer profile's allocation button shows its **Allocated Vehicles** tab.
> - Admin views are unchanged.

> **v0.8.3:** the word "demo" has been removed from the app, the exports and the page title. Notices about browser-only storage and demo sign-in remain, reworded (e.g. *shared password*, *Browser storage*, *DEMO* badge).

> **v0.8.2 clickable dealer cards:**
> - In **My Dealers** (RM view), clicking anywhere on a dealer card opens that dealer's profile, the same as *Open profile*. With the keyboard, Tab to a card and press Enter.
> - The telephone link and the chassis copy button keep their own actions.
> - Cards highlight on hover.

> **v0.8.1 Performance Analytics is now Admin-only:**
> - RMs no longer see it in the menu or the top search, and the RM menu group is now called *Reports* (containing *Reports & History*).
> - An RM who opens an old link to the page sees the *Access restricted* screen.
> - Admin access is unchanged.

> **v0.8 wordmark:**
> - All logo images have been removed.
> - The name **BIKE DEALER CAR CORNER** now appears as a white text wordmark in a retro display serif: on the sign-in page, on the phone sign-in, and in the sidebar (shortened to *BD / CC* when the sidebar is collapsed). The small phone-header logo is gone.
> - **Font:** the style you sent is *Transcity* (Dharmas Studio), a commercial font that isn't included. The closest free match, **Fraunces** (Google Fonts, SIL Open Font License), is used at weight 900 with its *soft* and *wonky* settings. If you license Transcity, replace `'Fraunces'` in the `.wordmark` rule with the licensed font.
> - The KAIYI E04 vehicle image is unchanged.

> **v0.7.2 Vehicle Movements removed:** the *Vehicle Movements* menu item and its placeholder page are gone; an old `#vehicle-movements` link opens the dashboard. The Admin dashboard's *Transfer Vehicle* shortcut is now *Enter Today's Leads*, and the vehicle details window links to *Vehicle Allocation*. Each dealer profile still shows its movement history (allocations and removals), since that is the dealer's own record.

> **v0.7.1 spacing:** Lead Management and Daily Verification now have even gaps between the summary cards, today's section and the history card, more room above the filters, and all filters on one row on wide screens.

> **v0.6.3 sign-in card placement:** the *Welcome back* card is centred when it fits and starts at the top, scrollable, when the window is shorter, so its top is never cut off. On shorter desktop windows (or with browser zoom) the card and hero are more compact and fit on one screen. Checked from 2560×1300 down to 1280×720, plus tablet and phone.

> **v0.6.2 sign-in screen fix:** the copyright footer no longer overlaps the sign-in card when many RM accounts are listed, and the background now runs to the bottom of the page (no dark band when scrolling). Checked at 1918×880, 1920×1080, 1440×800, 1280×720, 1024×768 and 390×844.
**Vehicle Deployment & Lead Monitoring System** · Hayleys Mobility
Powered by Hayleys Mobility | Internal Operations Platform

A single-file frontend (`index.html`). The CSS, JavaScript, both corporate logos, and the Kaiyi E04 (E-Vibe) image are all embedded in that one file. It includes everything from Phase 01 and Phase 02, plus the Phase 03 **Dealer Management**, **RM Allocation** and **Vehicle Allocation** modules.

> **The app now contains no test data.** It opens empty, with only the `admin` sign-in, until you import the campaign workbook. Any old test data and demo sign-ins left in a browser are cleared automatically. **Settings → Clear all data** returns the app to empty.
>
> **Your campaign workbook is not inside this file.** As your Phase 03 brief requires (section 22), real dealer contacts, chassis numbers and RM names are never embedded in the HTML. Load them locally: sign in as Admin, open **Dealer Management → Import Dealers**, and choose `12-18_KAIYI eVibe.xlsx` (the new layout with **Shipment Date** in column N, or the earlier layout without it). The records stay in that browser only.

---

## 1. Run locally
1. Save `index.html` anywhere on your computer and double-click it. You don't need a server or an install.
2. Sign in with a **test account**. Click any account card on the login screen.

## What's new in v0.7: Daily Vehicle Verification
Open **Daily Verification** from the menu (Admin and RM). The aim is that an RM can verify all of their vehicles in under a minute.

**1. Today first.** The page shows the date in Sri Lanka time with a *Today's Verification* badge. The date is set automatically and can't be changed. Below it are five cards:
- **Vehicles Deployed**
- **Available Today**
- **Not Available**
- **Pending Verification**
- **Verification Completion %** (*Not Applicable* when no vehicle is due)

**Today's Vehicle Verification** comes next, with a progress bar (e.g. *2 of 4 vehicles verified · 50% Complete*). The history is further down.

**2. One-tap YES / NO.**
- Each vehicle shows its dealer, city, model, colour swatch and full chassis number, all read-only. It also shows Days at Dealer and Vehicle Ageing with their brackets.
- Each vehicle asks *"Is the allocated vehicle shown here physically available at this dealer today?"*
- **✓ YES** (green) or **✕ NO** (red) saves straight away, with no extra Save button or confirmation. The date, time and your name are captured automatically.
- After **NO** with no remarks, the remarks box is highlighted and focused with a prompt such as *"Vehicle sent to workshop"*. The NO is already saved either way.
- If a different chassis is at the dealer, the RM taps NO and explains in the remarks.

**3. Remarks.**
- Each vehicle has a remarks box (*"Enter remarks, if any..."*, up to 500 characters) that saves automatically.
- Remarks typed before YES/NO are kept and stored with the verification.
- Remarks can be changed only on the same day.

**4. Change Status.** You can correct today's answer. The same record is updated, the original time is kept, and the correction time, the person and the previous status are logged.

**5. Locking.**
- At midnight Sri Lanka time every record from the previous day is locked and the lock is logged. Nobody, Admin included, can edit, backdate or delete it.
- Any eligible day with no YES/NO stays **Not Verified**. The app never assumes a vehicle was available.

**6. Verification starts on the delivery date.**
- A vehicle is due only from the day it reached the dealer, taken from the allocation history.
- Earlier dates show **N/A**. For example, a vehicle delivered on 18 Dec shows 17 and 16 Dec as N/A.
- Removed or transferred vehicles keep their history up to the end of that allocation.

**7. Verification History – Last 30 Days** (read-only).
- **Calendar view:**
  - Each status has its own icon: ✓ Available (green), ✕ Not Available (red), clock for Pending / Not Verified (amber) and – for Not Applicable (grey).
  - Today's column is highlighted, and the dealer column and date headers stay fixed while you scroll.
  - Each vehicle shows its **Availability %** (YES ÷ completed checks, with pending and N/A excluded; *Not Reported* when there are none) and a separate **Verified** count, e.g. 3/5.
  - Clicking a box opens its details read-only.
- **List view:** the default on phones.

**8. Search and filters.**
- Search by dealer name, city or chassis.
- Filter by Dealer, City, Availability status, a date range (Today … Custom) or a single date. Admin can also filter by Regional Manager (from RM Management).
- **Reset Filters**, removable filter chips and a count of matching records. Filters never affect today's section.

**9. Export Verification Report** (Excel/CSV): today, the last 7 or 30 days, the selected range, or the filtered records. Columns match the brief, and Available, Not Available, Not Verified, Pending and Not Applicable are kept separate.

**10. Dashboards.**
- The dashboard now shows *Available Today* with the availability % for the period, *Pending Verifications* with completion, and *Vehicles Not Available*. These also feed the RM performance figures, the dealer profile history and the menu badge.
- A vehicle marked **NO** appears straight away in the Admin **Attention** panel with the dealer, city, RM, chassis, remarks and time.
- Marking a vehicle unavailable never moves or re-allocates it. The Admin does that separately.

**11. Records and activity log.**
- Each record has an ID (VR-######), its Allocation ID, vehicle, chassis, dealer, the RM on that date, the reporting date, the status, remarks, verified by and time, last changed by and time, and a locked flag.
- There is one record per vehicle per day.
- **View History** lists confirmations, corrections, remark additions and changes, and locks.
- Verification is the RM's confirmation, not photo or GPS proof.
- **Browser storage:** records are kept in this browser's LocalStorage. In production, the server must enforce the time, the locks and role access.

**12. Changes elsewhere.** The *Quick Verification* and *Verify* buttons now open this page at the right vehicle. Status labels are now **Available** and **Not Available** (red), replacing "Verified" and "Unavailable".

## What's new in v0.6: Lead Management
Open **Operations → Lead Management** (Admin) or **Daily Operations → Lead Management** (RM). It is built so an RM can finish the day's reporting in under a minute.

**1. Today first.** The page shows the date in Sri Lanka time with a *Today's Reporting* badge, five summary cards, and then **Today's Lead Entry**. Past records are further down and never get in the way.

**2. Enter today's leads.**
- Each dealer has a large number box with − and + buttons. Phones show the number keypad.
- Press **Save** for one dealer, or fill in several dealers and press **Save All Entries**.
- Only whole numbers from 0 to 999 are accepted. Decimals, letters and negative numbers are rejected with a clear message.
- Empty boxes stay empty and are never saved as zero.

**Find a dealer.** A search box at the top of Today's Lead Entry filters the list as you type:
- RMs can search by dealer name, city or dealer ID (e.g. *BDC-006*). Several words work together, e.g. *nexgen rathna*. Admin can also search by RM name.
- Press **Enter** to jump to the matching dealer's number box. Type the number and press **Enter** again to save it.
- After saving, the cursor returns to the search box, ready for the next dealer.
- **Esc** or the ✕ clears the search.
- Numbers you typed before searching are kept, and **Save All Entries** still saves them.
- If nothing matches, a message appears with a **Clear search** button.

**3. Explicit zero.**
- Typing 0 or pressing **Confirm Zero Leads** asks: *"Please confirm that [dealer] generated no leads on [date]"*, with **Yes, Confirm Zero** or Cancel.
- A confirmed zero is saved as 0 and shown in blue as **Zero Confirmed**. It counts as reported.
- **Pending** (amber) means nothing has been received.

**4. Status colours and ordering.** Submitted is emerald green, Zero Confirmed is blue and Pending is amber. Dealers are listed pending first, then submitted, then zero, each group A–Z. A progress bar shows *"3 of 4 dealers reported · 75% Complete"*, or *Not Applicable* when no dealer is due.

**5. Save All summary.** After **Save All Entries**, a *Daily Update Successful* window shows dealers updated, total leads recorded, zeros confirmed and dealers remaining.

**6. Lead History – Last 30 Days.**
- **Calendar view:**
  - Dates run newest first, with today highlighted.
  - The dealer names stay fixed when you scroll sideways, and the date headers stay fixed when you scroll down.
  - Each dealer has a total, and there is a daily total at the bottom.
  - Click any box to enter or change a number.
  - Dates before a dealer's first vehicle delivery are shaded and locked.
- **List view:** the default on phones.

**7. Editing.** The popup shows the dealer, city, reporting date and previous count. The new number **replaces** the old one, so 5 changed to 8 is saved as 8. The original value is kept in the activity log.
- RMs can edit today and the previous 30 days for their own dealers.
- Admin can correct any date.
- Nobody can enter future dates or dates before the dealer joined the campaign.

**8. Filters.**
- Dealer, City (from the Bike Dealer Town field) and Status.
- Date range: Today, Yesterday, Last 7, Last 14 or Last 30 Days, This Month, Previous Month, or a custom range.
- A single-date picker.
- Admin only: Regional Manager, built from the RM master list.
- **Reset Filters** clears them all. Filters never hide Today's Lead Entry.

**9. Export** (Excel or CSV): Today, Last 7 Days, Last 30 Days, the selected range, or the filtered records. Columns match the brief. A confirmed zero exports as *0 · Zero Confirmed*; a missing report is left blank and marked *Pending*. RMs can export only their own dealers.

**10. View History.** Every *New lead submission, Zero leads confirmed, Historical lead entry, Lead count edited* and *Administrative correction* is recorded automatically, with the date and time, dealer, reporting date, previous and new count, and who made the change. RMs see only their own dealers.

**11. One source of lead data.** The dashboards now report **Today's Leads** (with yesterday's total underneath), month-to-date, trends, dealer and RM performance, zero-lead dealers, pending dealers, compliance, the dealer profile's lead history, alerts, RM tasks and the menu badge. All of them read the same records.

**12. Data rules.**
- There is one record per **Dealer ID + Reporting Date**, kept per dealer rather than per chassis. Each record has an ID (LD-######), dealer, RM on that date, date, count, status, zero flag, submitter and time, and last editor and time.
- Lead counts entered in earlier versions are upgraded automatically.
- When a dealer moves to another RM, the new RM gets access, but each past day stays credited to the RM who had the dealer that day.
- **Browser storage:** everything is saved in this browser's LocalStorage. It does not sync between devices and is not secure. The permission checks are written so they can be moved to the backend.

## What's new in v0.5: simpler daily verification
- **RMs no longer type a chassis number.** For each vehicle they choose **Yes (available)** or **No (not available)** and can add notes if they like. The chassis number is still shown for reference.
- **Both ageing figures appear in the verification dialog.** For the selected vehicle, the dialog shows Days at Dealer (since delivery, with the delivery date) and Vehicle Ageing (since shipment, with the shipment date), each with its bracket badge.
- **Date and time are captured automatically** when the RM submits, in Sri Lanka time. A live clock in the dialog shows exactly what will be recorded. If the RM submits again the same day, the earlier answer is replaced with the new time.
- **Admin sees:**
  - **Checked At** (date and time) and **RM Notes** columns in the monitoring table, the daily report export, dealer profiles and RM profiles. Dealer profiles also show **Checked by**.
  - A **Last RM Check-in** card on the dashboard showing the time, RM and dealer.
  - Every submission recorded in the activity log.
- **The chassis-mismatch check has been removed.** The Chassis Mismatch cards and alerts are replaced by **Vehicles Not Available**, and "Unavailable" now reads **Not Available**.

## What's new in v0.4: shipment date and vehicle ageing
- **New workbook layout (columns A–U).** Column N **Shipment Date** is read from either an Excel date or text. The added columns O–U (Date, Vehicle at showroom area or not, Vehicle Ageing, Dealer Holding Period, Lead Count, Prospect Lead Count, Conversion) are recognised. The app calculates the ageing figures itself, and the lead columns are still treated as *not yet reported* while blank. Workbooks in the earlier A–T layout still import.
- **Re-importing fills gaps.** If you already loaded the earlier workbook, import the new one in the default *Add* mode. Missing shipment dates are filled in (marked **fill blank** in the preview), and nothing is duplicated or overwritten.
- **Days at Dealer (since delivery):** days from the vehicle delivery date to today at the current dealer.
- **Vehicle Ageing (since shipment):** days from the shipment date to today. The count stops on the day the vehicle is removed from the system.
- **Brackets** for both figures: **< 30 days**, **30–60 days**, **61–90 days**, **91–120 days**, **> 120 days**. Each bracket has its own colour badge.
- **Where you see them:**
  - **Admin dashboard and Vehicle Allocation:** two bracket panels showing the count per bracket, the average, the oldest vehicle and any *not recorded*. Click a bracket to open the vehicle list filtered to it.
  - **RM dashboard and My Vehicles:** the same panels, limited to that RM's own dealers. Clicking a bracket filters My Vehicles.
  - **Tables:** the monitoring table, the vehicle register, the dealer table, dealer profiles and My Dealers all have *Days at Dealer* and *Vehicle Ageing* columns with bracket badges. Filters are available for both.
- **Remove from System** (Admin, the vehicle's ⋯ menu): record the removal date, a reason (sold, returned, recalled, campaign ended, other) and remarks. Ageing stops on that date and the dealer no longer counts the vehicle. The chassis keeps its full history and can't be allocated again.
- **Exports:**
  - Dealer and vehicle exports now include Shipment Date, both day counts and their brackets.
  - The new **Dealer Management → Export → Campaign workbook format (columns A–U)** option writes a file with the same headers as your workbook. It fills in today's date, today's showroom check (Yes/No), Vehicle Ageing and Dealer Holding Period. Lead Count is included only if it was reported.

| Role | Username | Password | Scope |
|---|---|---|---|
| Admin | `admin` | `Demo@2026` | Full network, all modules |
| RMs from the workbook | `rm.charith`, `rm.manoj`, `rm.sumila`, `rm.thilan` | `Demo@2026` | Created when the workbook is imported; each sees only their own dealers |

RMs you add in RM Management appear on the login screen automatically and use the same shared password. Accounts that are deactivated or have login access disabled appear greyed out and are refused at sign-in.

## 2. Host on Netlify
- **Drag and drop:** put `index.html` in a folder of its own and drag the folder onto https://app.netlify.com/drop.
- **From Git:** commit `index.html` to the root of a repository. In Netlify, choose *Add new site → Import an existing project*, leave the build command empty and set the publish directory to `/`.

The app uses hash routing (`#dashboard`, `#rm-management`), so you don't need redirect rules. Protect the site with Netlify's password protection, or keep the link internal, until real authentication is in place.

## 3. External CDN dependencies
| Dependency | Version | Purpose |
|---|---|---|
| Google Fonts | — | Plus Jakarta Sans, Inter, Manrope, JetBrains Mono, Fraunces (wordmark) |
| Chart.js | 4.6.3 (jsDelivr) | Interactive charts |
| Lucide | 1.94.0 (jsDelivr) | Icons |
| SheetJS (xlsx) | 0.18.5 (jsDelivr) | Excel import and export (RMs, dealers, campaign workbook) |

Without internet access, the app still runs:
- System fonts replace the custom ones.
- Icons are hidden.
- Charts show a notice instead.
- RM import and export fall back to CSV.

## 4. Phase 02 — RM Management (Admin only)
Open **Master Data → RM Management**.

- **Header and KPIs:** six KPIs (Total, Active and Inactive RMs, Assigned Dealers, Allocated Vehicles, Reporting Compliance). They update whenever the data changes. Click a KPI to filter the table.
- **+ Add New RM:** opens a slide-in form with three sections: Personal, Regional and Account.
  - RM IDs are generated automatically (`RM-005`, `RM-006`…). They are permanent and never reused.
  - The district picker covers all 25 districts in the 9 provinces. An RM can cover districts in more than one province.
  - An optional profile photo is resized to 160 px.
  - Buttons: **Save Regional Manager**, **Save & Add Another** and **Cancel** (which warns about unsaved changes).
- **Validation:** checks mandatory fields, email format and Sri Lankan mobile numbers (`077 123 4567` or `+94 77 123 4567`). It rejects duplicate employee numbers, usernames and email addresses, ignoring upper/lower case.
- **Master table:**
  - Search, sort, pagination, a sticky header, striped rows and an Actions column pinned to the right.
  - The **Columns** chooser is saved per browser.
  - Click a row to open the RM's profile.
- **Filters:** global search, RM name, RM ID, EPF number, province, district, region, account status, login access, number of assigned dealers and compliance band. Each active filter shows as a removable chip, alongside the number of matching records.
- **Action menu:** View Profile, Edit Information, View Assigned Dealers, View Allocated Vehicles, View Performance, Preview RM Dashboard, Enable/Disable Login Access and Activate/Deactivate Account.
  - The Dealer, Vehicle and Performance options open their placeholder modules filtered to that RM.
- **Deactivating an RM:**
  - The RM's demo login is blocked. All history and the RM ID are kept.
  - Dealers stay assigned and are flagged: in an alert on RM Management, on the profile, in the Admin dashboard's Attention panel and in the monitoring table. Nothing is moved or deleted.
  - Reactivating restores access to the dealers currently assigned to the RM.
  - Every status change asks for confirmation, with optional remarks for the activity log.
- **RM profile page:**
  - A banner with the photo or initials, ID, status, contacts and districts.
  - Nine KPIs.
  - Tabs: Overview, Assigned Dealers, Allocated Vehicles, Lead Performance, Verification History and Activity Log.
- **Performance comparison:**
  - RM-wise leads (30 days), dealer distribution, vehicle distribution and compliance progress bars.
  - A sortable leaderboard. It defaults to **average leads per active dealer per day**, so RMs with large networks aren't unfairly favoured.
- **Import RMs:**
  - Download the Excel or CSV template, then upload an .xlsx, .xls or .csv file.
  - Every row is previewed with its problems listed: missing fields, bad emails or mobile numbers, unknown provinces or districts, and duplicates against existing RMs or within the file.
  - Valid rows are imported with new IDs, and the screen shows how many succeeded and failed. You can download an **error report** of the rejected rows.
- **Export:** All, Active, Inactive, Filtered results, or the RM Performance Summary, as **Excel (.xlsx) or CSV**. Exports never include passwords or authentication secrets.
- **Preview RM Dashboard:**
  - Shows exactly what that RM sees: their dealers, vehicles, leads and verifications, and the RM menu. An **Admin Preview Mode** banner stays on screen.
  - Preview is read-only: submissions are blocked, no RM password is used and the Admin session is unchanged.
  - **Exit Preview – Return to Admin** takes you back to that RM's profile.
- **Activity log:** records RM created, information updated (one entry per changed field, with the previous and new values), activated, deactivated, login access enabled or disabled, test login, bulk import completed and data exported.
  - Each entry has an ID, date and time (Asia/Colombo), who performed it, the affected RM ID, the previous and updated values, and remarks.
  - It is labelled as a **demo record**, not a production audit log.
- **Vehicle image:** the Kaiyi E04 (E-Vibe) appears only on the login hero, the dashboard welcome banners and a few empty states, with soft green and orange lighting behind it. The image itself is unaltered.


## Phase 03 — Dealer network, RM allocation and vehicle deployment

### Loading the actual campaign data
1. Sign in as `admin` and open **Dealer Management → Import Dealers** (also available from the dataset banner or Settings).
2. Choose the workbook. The importer:
   - opens **Sheet1**
   - finds the header row and matches all 20 columns (A–T)
   - shows each match
3. Pick an import mode:
   - **Add New Records Only**
   - **Update Existing Records**
   - **Merge Records with Conflict Review**, which lets you choose field by field
4. Click **Validate & preview**. It checks Regional Managers, dealer fields, 17-character chassis numbers, known colours, delivery dates (`2026.12.18`, Excel serial dates, `18-Dec-2026`, `18/12/2026`), duplicates and existing allocations.
5. Click **Confirm import**. The result shows how many records were imported, updated, duplicate and rejected. Rejected rows can be downloaded as an **error report**.

The imported records are the only data in the app. They persist in that browser until you choose **Settings → Clear all data**.

With `12-18_KAIYI eVibe.xlsx`, the result is:
- **8 dealers**, BDC-001 to BDC-008
- **4 RMs**, created with permanent IDs: Charith (1 dealer), Manoj (1), Sumila (2), Thilan (4)
- **8 vehicles** with allocations VA-0001 to VA-0008. Colours: White 4, Aqua Frost 1, Silver Pink 1, Royal Silver 2
- **5 provinces** and **7 districts**: Gampaha, Ampara, Puttalam, Matale, Kegalle, Kandy and Ratnapura. Gampola is a town in Kandy District, which is why there are 7 rather than the 6 in the brief.

How the workbook data is handled:
- Telephone numbers are kept as text with their leading zero.
- "Rathnapura" is recorded as Ratnapura District; the town keeps its original spelling.
- Columns N–T are blank in the workbook and are treated as **not reported**. No lead counts, verifications or conversions are created.
- Workbook RMs are matched by name to RMs already registered. If you registered RMs in Phase 02, you can copy them in during the migration and they will be matched. Otherwise, each workbook RM gets a new RM record. EPF numbers, emails and mobile numbers are never invented: these profiles are marked **Profile incomplete** for the Admin to finish in RM Management.

### New and activated modules
- **Dealer Management** (Admin):
  - KPIs: registered, active, RMs, provinces, districts, with/without vehicles, vehicles deployed
  - Dealer master in **table or grid view**: column chooser, sticky header, sorting, pagination, copy-chassis buttons, click-to-call phone numbers
  - Interconnected filters: RM, sales exec, province, district, town, name, model, **colour (with swatches)**, chassis, delivery date range, holding period, allocation, dealer and verification status. Active-filter chips, a match count and **Excel/CSV export** (all, active or filtered)
  - **Add/Edit Dealer** drawer: auto **BDC-###** ID; province → district dropdowns covering all 9 provinces and 25 districts; RM dropdown listing active RMs only; sales executive; effective date; optional initial vehicle allocation
  - Distribution charts: RM-wise dealers and vehicles, colours, province, district, holding period and deployment timeline. A dealer location list grouped by province and district (no map coordinates are invented). An activity log
- **Dealer profile:**
  - Header with quick actions: Edit, Call, Google Maps (when a valid link exists), View RM, View Allocation, Reporting History
  - A **vehicle card** with the reference image, colour swatch, chassis, delivery date, days deployed, holding period, RM, verification status and allocation status
  - Tabs: Overview, Allocated Vehicles, Daily Verification, Lead Performance, RM Assignment History, Vehicle Movement History, Activity Log
- **RM Allocation** (Admin):
  - RM cards: dealers, vehicles, provinces, districts, pending verifications, last reported leads ("Not reported" until data exists) and compliance
  - **Reassignment:** select dealers → new active RM → effective date → reason → **preview** → confirm. The old assignment is closed and a new one opens, so history stays with the previous RM. Vehicles don't move.
- **Vehicle Allocation register** (Admin):
  - VA-#### IDs; the chassis number is the vehicle's permanent identity
  - One chassis can't be allocated to two dealers at once
  - Colour doughnut with a clickable legend that filters the table; deployment timeline; export
  - **Update vehicle information**: colour, model and delivery date, all logged
- **My Dealers / My Vehicles** (RM): only the RM's assigned dealers, showing addresses, click-to-call phone numbers, sales executive, colour swatches, chassis, delivery dates, holding periods and today's status. These views are read-only, and RMs can't open Admin pages.
- **Vehicle colour component:** a reusable CSS swatch (17 px circle, subtle border and shadow, metallic gradient, tooltip). It is used in tables, cards, the dealer profile, both dashboards, the verification dialog, movement history, colour dropdowns, search results and charts. The White swatch keeps a visible border on white. You can add new colours with HEX codes in **Settings → Vehicle colour master**; unknown colours from an import are flagged for review.
- **Day counts:** all are calculated live in Sri Lanka time and never go negative.
  - **Days at Dealer** (Dealer Holding Period) restarts when a vehicle moves to a new dealer.
  - **Vehicle Ageing** counts from the shipment date.
  - **Days Deployed** (hidden by default) counts from the original campaign delivery.
  - All three stop when the vehicle is removed from the system.
- **Dashboards with campaign data:**
  - KPIs show 4 RMs, 8 dealers, 8 vehicles, 5 provinces, 7 districts, 0 verified, 8 pending, 0 mismatches, **"Not Reported"** for leads, and **0% compliance**. Compliance counts only reports that are actually due.
  - Lead charts show **"Awaiting Daily Reporting Data"** instead of invented trends.
  - New cards show vehicle colour distribution and dealer network coverage.
- **Activity log:** records dealer created, edited, activated/deactivated; RM assigned and reassigned; vehicle registered; initial vehicle allocated; vehicle information updated; Excel import completed; master data exported. Each entry includes the dealer ID and chassis number where relevant.

### Data model (v5)
Separate stores, all linked by permanent IDs:
- users
- regional managers
- sales executives
- dealers
- RM assignment history (effective-dated)
- vehicle master (keyed by chassis)
- colour master
- vehicle allocation history (effective-dated)
- verifications
- leads
- movements
- activity

Phase 01 and Phase 02 browser data upgrades automatically: dealer IDs `D01` become `BDC-001`, and leads, verifications and registered RMs are kept. Nothing is regenerated on refresh, and the campaign dataset is never given simulated activity.

### Phase 03 test results (headless Chrome, using the actual workbook)
| # | Scenario | Result |
|---|---|---|
| 1 | Import the workbook (Sheet1, columns A–T detected) | Pass |
| 2 | Eight unique dealers, BDC-001…008 | Pass |
| 3 | Four RMs mapped: Charith 1, Manoj 1, Sumila 2, Thilan 4; no personal details invented | Pass |
| 4 | Eight unique 17-character chassis numbers | Pass |
| 5 | Colours: White 4, Aqua Frost 1, Silver Pink 1, Royal Silver 2 | Pass |
| 6 | Swatches render as CSS gradients in light and dark mode | Pass |
| 7 | Delivery dates 15 and 18 Dec 2026 parsed from `YYYY.MM.DD` | Pass |
| 8 | Days deployed and holding period calculated automatically | Pass |
| 9 | Duplicate chassis allocation blocked in the form and on re-import (8 duplicates, 0 imported) | Pass |
| 10 | Each RM sees only their own dealers; RMs can't open Admin pages | Pass |
| 11 | Reassigning Nexgen 360 from Thilan to Sumila updates both RMs, keeps history and doesn't move the vehicle | Pass |
| 12 | Missing leads show as "Not Reported" / "Not submitted", never as zero; no records invented | Pass |
| 13 | Dealer master exported to Excel | Pass |
| 14 | Imported records survive a refresh (Campaign dataset stays active) | Pass |
| 15 | All Phase 01 and Phase 02 tests still pass; Phase 02 data upgrades and the RM carry-over works | Pass |
| — | Update and merge modes with an edited workbook: conflicts shown, updates applied, new colour flagged, bad row rejected with a reason | Pass |

### v0.4 test results (headless Chrome, the new A–U workbook, 20 Dec 2026)
| # | Scenario | Result |
|---|---|---|
| 1 | New layout recognised; re-import over the earlier workbook fills 8 blank shipment dates (13 Nov 2026) with no duplicates | Pass |
| 2 | Admin dashboard: Days at Dealer is 2 days (18 Dec deliveries) and 5 days (15 Dec), all 8 in **< 30 days**. Vehicle Ageing is 37 days, all 8 in **30–60 days** | Pass |
| 3 | Monitoring table shows both columns with bracket badges | Pass |
| 4 | Clicking a bracket opens Vehicle Allocation filtered to it | Pass |
| 5 | RM (Thilan) sees only their own vehicles in the bracket panels; bracket filter on My Vehicles; ageing on My Dealers | Pass |
| 6 | Removing a vehicle on 19 Dec stops its ageing at 36 days, drops it from the dealer counts and blocks re-allocating the chassis | Pass |
| 7 | Campaign workbook format export (A–U headers, dates as dates) | Pass |
| 8 | Shipment dates and removals persist after a refresh | Pass |
| — | Earlier clean-start, import, role, preview, reassignment, export and clear-all checks (9/9) | Pass |

### v0.5 test results (Yes/No verification)
| # | Scenario | Result |
|---|---|---|
| 1 | Dialog has no chassis field; Yes/No choice; live date and time shown | Pass |
| 2 | Submitting without choosing Yes or No is blocked | Pass |
| 3 | "Yes" with a note is saved with the time and the RM | Pass |
| 4 | "No" without notes is saved as Not Available | Pass |
| 5 | Re-opening shows the earlier answer, note and time | Pass |
| 6 | RM dashboard shows Vehicles Not Available; no chassis-mismatch card | Pass |
| 7 | Admin sees the Last RM Check-in card and the Checked At and RM Notes columns | Pass |
| 8 | Submissions are recorded in the activity log | Pass |
| 9 | Dealer profile history shows the time, notes and RM | Pass |

### v0.6 Lead Management test results (headless Chrome, your workbook, 20 Dec 2026)
| # | Scenario | Result |
|---|---|---|
| 1 | Header, date, badge; five cards show *Not Reported* before any entry | Pass |
| 2 | Enter today's leads for one dealer | Pass |
| 3 | Decimals, letters and negatives rejected; a blank is never saved | Pass |
| 4 | − / + buttons | Pass |
| 5 | Save All Entries with a zero: confirmation required; summary shows 2 updated, 2 leads, 1 zero, 1 remaining | Pass |
| 6 | Cancelling a zero leaves the dealer Pending; order is pending → submitted → zero; progress shows 3 of 4 = 75% | Pass |
| 7 | Editing 5 → 8 saves 8 (not 13); original kept in the activity log | Pass |
| 8 | Missing past date entered from the calendar | Pass |
| 9 | No duplicate daily records | Pass |
| 10 | 30 date columns with today first; dates before the campaign locked | Pass |
| 11 | Dealer, city, range, single-date and status filters; Today's Lead Entry unaffected | Pass |
| 12 | Excel export with the brief's columns; zero vs pending kept apart; RM sees only own dealers | Pass |
| 13 | RM dashboard Today's Leads and compliance; menu badge | Pass |
| 14 | Records persist after refresh | Pass |
| 15 | Admin sees all 8 dealers, the RM column and the RM filter | Pass |
| 16 | Admin correction logged; original submitter kept | Pass |
| 17 | View History lists lead activity | Pass |
| 18 | Admin dashboard: Today's Leads, reported count, zero-lead dealers | Pass |
| 19 | Dealer profile lead history uses the same records | Pass |
| 20 | Phone (390 px): dealer cards, no sideways scrolling, list view by default, number keypad, saving works | Pass |
| — | **v0.7 Daily Verification (23 checks, with the browser clock set to 19 Dec and then 20 Dec)** | |
| V1 | Header and date; RM sees only own vehicles | Pass |
| V2 | One-tap YES saves with earlier remarks, time, RM, allocation and record IDs | Pass |
| V3–V4 | One-tap NO saves at once; remarks prompt; remarks saved and logged | Pass |
| V5 | Change Status: same record, original time kept, correction logged, no duplicate | Pass |
| V6 | KPI cards | Pass |
| V7 | Remarks typed before YES/NO are auto-saved | Pass |
| V8 | At midnight yesterday's records lock (logged) and leftover drafts are cleared | Pass |
| V9 | New date picked up automatically; today pending | Pass |
| V10–V11b | History: Not Verified for missed days; N/A before each delivery date (18-Dec vehicle shows 17 and 16 Dec as N/A) | Pass |
| V12 | Past cells open read-only details | Pass |
| V13 | Rolling 30 days | Pass |
| V14–V15 | Search by chassis and city; status, range and date filters; chips and count; today's section unaffected | Pass |
| V16 | All 4 of an RM's vehicles done with one tap each; progress 100% | Pass |
| V17 | Excel export columns and status labels | Pass |
| V18–V19 | Admin sees all vehicles and the RM column; a NO appears in the Attention panel with details; dashboard KPIs | Pass |
| V20 | RM access limited to own dealers | Pass |
| V21 | Persists after refresh; past records stay locked | Pass |
| V22 | Phone: cards, 60 px YES/NO buttons, no sideways scrolling | Pass |
| 21 | Dealer search: by city, ID, several words, RM name (Admin); Enter → type → Enter saves; typed numbers kept; Save All includes hidden rows; Esc clears; works on a phone | Pass |
| — | All earlier tests (clean start, ageing, verification) still pass | Pass |

## 5. Data model and persistence (Phase 02)
The data is held in separate stores linked by permanent IDs, ready to become database tables:
- users
- regional managers (`RM-###`)
- dealers
- RM-to-dealer **assignments with effective dates**
- vehicle master
- vehicle **allocations with effective dates**
- daily verifications
- daily leads
- vehicle movements
- activity log

How data is kept in this demo:
- Everything is saved in this browser's LocalStorage. Added RMs, edits, status changes and issued IDs survive refreshes.
- Sample data is **not** regenerated on refresh. On a new day, only the missing sample operations (leads and verifications) are filled in. RMs you entered and your submissions are never overwritten.
- Phase 01 data in the same browser is migrated automatically: RM IDs `RM01` become `RM-001`, and earlier submissions and sessions are kept.
- All data access goes through one `Data` service, so LocalStorage can later be replaced with Supabase, Firebase or another approved database without rewriting the screens.
- To start again, use *Settings → Reset test data*.

## 6. Security disclosure
- Role restrictions in this demo are **frontend test controls only**. They show the intended behaviour, but they are not security.
- LocalStorage is **test storage, not a secure or shared database**. Data stays in one browser.
- **No passwords are stored.** Every account uses one shared shared password that exists only in the code.
- Production needs:
  - backend authentication (e.g. Supabase Auth)
  - server-side role checks and row-level security, so each RM can only read their own dealers
  - real session revocation when an account is deactivated
  - a tamper-evident server-side audit log

## 7. Phase 02 test results
These scenarios were run in headless Chrome against the delivered build, with no console errors:

| # | Scenario | Result |
|---|---|---|
| 1 | Add a new RM (gets RM-005, mobile normalised, districts saved) | Pass |
| 2 | Edit an existing RM (ID unchanged, each change logged) | Pass |
| 3 | Register duplicate or invalid data (EPF, email, username, mobile rejected inline) | Pass |
| 4 | Deactivate an RM (dealers kept and flagged, login blocked) and reactivate (access restored); disabled login is refused | Pass |
| 5 | Search and filter (search, status, district, chips, count) | Pass |
| 6 | Excel import of 5 rows: 2 imported as RM-006 and RM-007, 3 rejected with reasons, error report downloaded | Pass |
| 7 | Export the master list (.xlsx) and the performance summary (.csv); no secrets in the files | Pass |
| 8 | Refresh: RMs, edits, statuses and the ID sequence persist; a new day keeps master data | Pass |
| 9 | Preview RM Dashboard (RM menu, scoped data, read-only, exit returns to Admin) | Pass |
| 10 | RM accounts can't open RM Management or RM profiles, even by URL | Pass |
| 11 | Admin dashboard KPIs, RM filter, attention panel and charts update | Pass |
| 12 | Phone layout (390 px): RM page, table, drawer, profile, preview | Pass |
| 13 | Light and dark mode | Pass |
| 14 | Phase 01 flows: admin filters, search, detail modal, RM verification and lead submission, logout | Pass |
| — | Phase 01 → Phase 02 data and session migration | Pass |
