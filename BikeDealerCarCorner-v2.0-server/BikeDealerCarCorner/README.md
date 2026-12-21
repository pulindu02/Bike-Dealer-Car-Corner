# BIKE DEALER CAR CORNER — v2.0 (hosted multi-user edition)

Vehicle Deployment & Lead Monitoring System for Hayleys Mobility.

This is the approved UAT application turned into a **shared system** that runs on a company server and is opened in the browser at an internal address such as `https://bdcc.yourcompany.lk`.
- Everyone works on **one central database**.
- Every user signs in with their **own password**.
- The **server** decides what each person can see and change.

The screens are the ones the board approved.

---

## What's in this folder

| Folder / file | What it is | Who needs it |
|---|---|---|
| **`server/`** | **The application to deploy.** Contains: <br>• `server.js` — the web server and API <br>• `public/` — the web app <br>• `lib/` — sign-in, storage and access rules <br>• `tools/` — password reset and backup <br>• `deploy/` — ready-made setup for Windows Server / IIS, Linux / nginx and Docker | IT |
| **`DEPLOYMENT.md`** | Step-by-step installation, HTTPS, backups, restore, updates, troubleshooting | IT |
| `source/` | Source code (`app.js`, `styles.css`), libraries and `build.py`, which rebuilds `server/public` and the standalone files | Developers |
| `standalone/` | The single-file UAT versions (no server; data stays in one browser) — kept for reference and demos | — |
| `tests/` | Automated browser tests: about 220 checks, in single-file and hosted modes | Developers / QA |
| `CHANGELOG.md` | Full version history from Phase 01 to v2.0 | Everyone |

**Not included:** your campaign workbook, or any company data. The Admin imports the workbook after installation.

---

## Quick start (IT)

1. Install **Node.js 22 LTS (22.13 or newer) or 24 LTS** on the server. Nothing else is needed: no database server and no `npm install`.
2. Copy the `server` folder to the server, e.g. `D:\Apps\bdcc` or `/opt/bdcc`. Copy `config.env.example` to `config.env` and set at least `PUBLIC_URL`.
3. Start it with `node server.js`. Then make it start automatically and put HTTPS in front of it: see **DEPLOYMENT.md**. A script is included for Windows Server, and configurations for IIS, nginx and Docker.

### The Admin password
There is deliberately **no fixed or default password** in this package. A password written in a file or an email could be read by anyone who sees it.

- On the **first start**, the server creates the Admin account (username **`admin`**) with a **random one-time password**. It prints it in the server window and saves it to `server/data/INITIAL-ADMIN-PASSWORD.txt`.
- If you prefer, set your own one-time password before the first start with `INITIAL_ADMIN_PASSWORD=` in `config.env`.
- At the first sign-in the Admin **must choose a new password**: at least 12 characters, not a common password. The text file then deletes itself.
- If the Admin password is ever lost, IT can run `node tools/reset-password.js admin` on the server to get a new one-time password.

---

## Day-to-day administration (Admin)

### First steps after installation
1. Sign in as `admin` with the one-time password and choose your own password.
2. **Dealer Management → Import Dealers**: import the campaign workbook. This creates the dealers, vehicles, colours, Regional Managers and assignments.
3. **Settings → User Management**: give each Regional Manager sign-in access. Open the user's **⋯ menu → Set up sign-in (temporary password)**.
4. Give each person their temporary password **in person or by phone**. They choose their own password at first sign-in.

### Creating users
**Settings → User Management → Create New User** opens the approved step-by-step form: Personal Information → Account Information & role → Assign Dealers (RM) or confirm Admin access → Review → Create Account.
- **Regional Manager:** creates the RM profile, which also appears in RM Management. You can assign dealers in the same step. Reassigning a dealer that belongs to another RM needs a date, a reason and confirmation; history stays with the earlier RM.
- **Admin:** full access, so it needs an extra confirmation.
- After **Create Account**, the system offers to create the user's **temporary password** straight away. It is shown **once**. Copy it and give it to the user in person or by phone.

### Passwords
| Situation | What to do |
|---|---|
| New user | Created with the account (or later: user ⋯ menu → **Set up sign-in**) |
| User forgot their password | They press **Forgot password?** on the sign-in page. The request appears under **Settings → Password Requests** (with a badge). Check it is genuine, then press **Issue temporary password**. |
| Account locked (5 wrong passwords) | It unlocks by itself after 15 minutes, or open the user ⋯ menu → **Unlock account** |
| Someone left the company | User ⋯ menu → **Disable login** or **Deactivate account**. They are signed out immediately; history is kept. |
| The only Admin is locked out | IT runs `node tools/reset-password.js admin` on the server |

Passwords are never shown again after the one-time display, never stored readably, and never sent by email, SMS or WhatsApp. The **Users** table shows each account's password status:
- *Not set up* — no password yet;
- *Temporary* — a one-time password still has to be changed;
- *Set* — the user has chosen their own;
- *Locked* — locked after failed sign-ins.

### Working with several people at once
- Every change is saved to the server within a second.
- Other users' changes appear on your screen automatically when you're not typing (checked every 20 seconds). If you are busy, a small bar offers **Update now** instead of refreshing the page under your hands.
- If two Admins change the same record at the same moment, the second person is told and shown the latest version; nothing is silently overwritten.
- If the connection drops, a notice appears and your changes are saved automatically when it returns.

### Backups and the security log
**Settings → Reporting & Cut-off Times → Server & backups** shows:
- the last backup;
- **Back up now**;
- the **Security log**: sign-ins, failed attempts, lock-outs, refused changes and password actions.

The server also backs up automatically every night (01:00 by default, kept 30 days) and before any large change such as a workbook import or **Clear all data**.

---

## What the server enforces

Rules are no longer enforced only in the web page:

- **Regional Managers:**
  - receive only their currently assigned dealers and those dealers' vehicles, leads and checks;
  - see no other RM's contact details and no password requests;
  - can record leads and vehicle checks only for their own dealers, within the reporting rules (no future dates; the edit window; today only for vehicle checks; strict cut-off when set);
  - cannot change dealers, users, settings or master data.
- **Server time stamps:** submission times, On Time / Late status and the author of each record come from the **server's clock** and the signed-in account. A wrong PC clock or a tampered page cannot make a report look on time.
- **Admin functions** (user passwords, credentials, backups, security log) refuse anyone who is not an Admin.
- **Accounts:**
  - the last active Admin cannot be deactivated;
  - deactivating a user or disabling their login signs them out at once.
- **Sign-in protection:**
  - passwords are stored as salted scrypt hashes;
  - session cookies are HttpOnly and SameSite=Strict, and Secure over HTTPS;
  - 5 wrong passwords lock the account for 15 minutes;
  - repeated failures from one device are slowed down;
  - "unknown user" and "wrong password" give the same message.
- **Web security:**
  - a strict Content-Security-Policy;
  - no framing;
  - cross-site requests are refused;
  - only the `public` folder is served.

---

## Tests (last full run)

| Suite | Single file | Hosted server |
|---|---|---|
| Clean start | 9/9 | — (replaced by the security suite) |
| Lead Management | 20/20 | 20/20 |
| Lead dealer search | 8/8 | 8/8 |
| Daily Verification | 23/23 | 23/23 |
| Settings & Administration | 22/22 | 23/23 |
| Remind RM | 8/8 | 8/8 |
| Clearing notifications | 8/8 | 8/8 |
| Reports & History | 34/34 | 34/34 |
| Vehicle Availability report | 15/15 | 15/15 |
| Wording check | clean | clean |
| **Server security** | — | **21/21** |
| **Several users at once** | — | **4/4** |

The hosted-server column is from v2.0. The single-file column is from v1.4. The first three single-file suites were re-run on v2.0 and pass; the rest of the single-file code is unchanged. How to run them is described at the top of `tests/run_all.py`. In hosted mode each test file starts its own temporary server, with a test-only launcher (`tests/test-server.js`) that can move the clock. That launcher is not part of the `server` folder.

## Not included yet (possible next steps)
- **Email / SMS / WhatsApp delivery.** Notifications are in-app (the bell); the templates are ready for a messaging service to be connected.
- **Company single sign-on** (Microsoft Entra ID / Active Directory). Accounts are local to this system for now.
- **Data from the UAT browsers.** It is not moved across: start the live system by importing the current workbook.
