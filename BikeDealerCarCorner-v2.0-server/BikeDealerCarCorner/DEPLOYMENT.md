# Deployment guide — BIKE DEALER CAR CORNER v2.0

For the IT team. Allow about 30–60 minutes for a first installation.

## 1. Requirements
| Item | Requirement |
|---|---|
| Server | Any Windows Server 2016+, Windows 10/11, or Linux machine (1 CPU, 1 GB RAM and 2 GB disk are plenty for this campaign) |
| Software | **Node.js 22 LTS (22.13 or newer) or Node.js 24 LTS** from nodejs.org. Nothing else: the database (SQLite) is built into Node.js, and there are **no npm packages to install**. |
| Network | An internal DNS name, e.g. `bdcc.yourcompany.lk`, and an **HTTPS certificate** for it (from your internal CA or a public CA) |
| Browsers | Current Chrome, Edge, Firefox or Safari, on desktop or phone |
| Internet | Not required. If the server or users have no internet access, set `GOOGLE_FONTS=false` (system fonts are used instead). |

## 2. Install (all platforms)
1. Copy the **`server`** folder to the machine, e.g. `D:\Apps\bdcc` (Windows) or `/opt/bdcc` (Linux).
2. Copy `config.env.example` to **`config.env`** in the same folder and set:
   - `PUBLIC_URL=https://bdcc.yourcompany.lk`
   - When a reverse proxy (IIS / nginx) is in front: `HOST=127.0.0.1`, `TRUST_PROXY=true`, `COOKIE_SECURE=true`.
   - Optional: `INITIAL_ADMIN_PASSWORD=` to choose the first one-time password yourself.
3. Test it in a terminal in that folder: `node server.js`.
   - The window shows `listening on http://…:8080`.
   - On the first start it shows a **FIRST START — Admin sign-in** box with the username `admin` and a one-time password. The same details are saved in `data/INITIAL-ADMIN-PASSWORD.txt`.
   - Check that `http://localhost:8080/api/health` returns `{"ok":true,…}`. Stop it with Ctrl+C.
4. Make it start automatically and put HTTPS in front of it (sections 3–5).
5. Open `https://bdcc.yourcompany.lk`, sign in as `admin` with the one-time password and choose a new one. The password file then deletes itself. Hand over to the business Admin (README → *Day-to-day administration*).

> **Keep `data/` private.** It holds the database and backups. Give it read/write access only for the account that runs the server, and include it in your normal server backups.

## 3. Windows Server
**Run automatically.** In PowerShell **as Administrator**, from the server folder:
```powershell
powershell -ExecutionPolicy Bypass -File deploy\windows\install-startup-task.ps1
```
This creates a Scheduled Task that starts the server at boot (as SYSTEM) and restarts it within a minute if it stops.
- To use a dedicated domain service account, add `-ServiceUser "DOMAIN\svc-bdcc" -ServicePassword "…"` and give that account Modify rights on the `data` folder.
- To remove the task: `deploy\windows\uninstall-startup-task.ps1`.
- *Alternative:* if your team uses **NSSM**, run `nssm install BDCC "C:\Program Files\nodejs\node.exe" server.js` and then set the startup directory to the server folder with `nssm set BDCC AppDirectory D:\Apps\bdcc`.

**HTTPS with IIS** (recommended):
1. Install the IIS modules **URL Rewrite** and **Application Request Routing**. In IIS Manager → server → *Application Request Routing Cache* → *Server Proxy Settings*, tick **Enable proxy**.
2. In *URL Rewrite* → *View Server Variables*, add `HTTP_X_FORWARDED_PROTO` and `HTTP_X_FORWARDED_HOST`.
3. Create a site (e.g. `BDCC`) with an empty folder containing `deploy\windows\web.config`. Bind it to `https://bdcc.yourcompany.lk` with your certificate, and to http on port 80 for the redirect.
4. In `config.env`: `HOST=127.0.0.1`, `TRUST_PROXY=true`, `COOKIE_SECURE=true`, `PUBLIC_URL=https://bdcc.yourcompany.lk`. Restart the task.
5. Windows Firewall: allow 443 (and 80) inbound. Port 8080 does **not** need to be open, because only IIS on the same machine talks to it.

*Without IIS:* set `TLS_CERT_FILE` and `TLS_KEY_FILE` (PEM files) and `PORT=443` in `config.env`. Node then serves HTTPS directly.

## 4. Linux (systemd + nginx)
```bash
sudo useradd --system --home /opt/bdcc bdcc && sudo cp -r server /opt/bdcc && sudo chown -R bdcc:bdcc /opt/bdcc
sudo cp /opt/bdcc/deploy/linux/bdcc.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now bdcc
sudo cat /opt/bdcc/data/INITIAL-ADMIN-PASSWORD.txt      # first start only
sudo cp /opt/bdcc/deploy/linux/nginx-bdcc.conf /etc/nginx/sites-available/bdcc   # edit certificate paths and the server name
sudo ln -s /etc/nginx/sites-available/bdcc /etc/nginx/sites-enabled/ && sudo nginx -t && sudo systemctl reload nginx
```
Then set `HOST=127.0.0.1`, `TRUST_PROXY=true` and `COOKIE_SECURE=true` in `/opt/bdcc/config.env` and run `sudo systemctl restart bdcc`.

## 5. Docker
From the server folder: `docker compose -f deploy/docker/docker-compose.yml up -d --build`.
- The database lives in the `bdcc-data` volume.
- The first-start password appears in `docker compose -f deploy/docker/docker-compose.yml logs bdcc`.
- Put your HTTPS reverse proxy in front of port 8080.

## 6. Backups and restore
- **Automatic:** every night after `BACKUP_HOUR` (default 01:00 Sri Lanka time), and before any large change (workbook import, *Clear all data*). Backups are saved to `data/backups/` and kept for `BACKUP_KEEP_DAYS` (default 30).
- **On demand:** the Admin can use *Settings → Server & backups → Back up now*, or IT can run `node tools/backup.js` (safe while running).
- **Off-site:** include `data/backups/` (or the whole `data/` folder) in your normal server backup.
- **Restore:**
  1. Stop the server (Scheduled Task, service or container).
  2. Copy the chosen `data/backups/bdcc-….db` over `data/bdcc.db`.
  3. Delete `data/bdcc.db-wal` and `data/bdcc.db-shm` if they exist.
  4. Start the server.

  Users may need to sign in again.

## 7. Updating to a new version
Stop the server, then replace everything in the server folder **except `data/` and `config.env`**, and start it again. The database is upgraded in place automatically, and browsers pick up the new web app on their next page load.

## 8. Monitoring and logs
- **Health check:** `GET /api/health` returns `{"ok":true,"version":"2.0.0"}`. Use it in your monitoring tool.
- **Server log:** goes to the console (task / journal / container logs). It records startup, nightly backups and errors.
- **Security log:** sign-ins, failures, lock-outs, refused changes and password actions. It's in the app (*Settings → Server & backups → Security log*) and in the `audit` table of `data/bdcc.db`.

## 9. Troubleshooting
| Symptom | Fix |
|---|---|
| "Node.js 22.13 or newer is required" | Install the current Node.js LTS |
| Page loads but sign-in says "This request was blocked" | `PUBLIC_URL` doesn't match the address users type, or the proxy doesn't send `X-Forwarded-Host`. Set `PUBLIC_URL` and `TRUST_PROXY=true`. |
| Users are signed out straight after signing in (HTTPS) | Set `TRUST_PROXY=true` behind IIS/nginx so the server knows the connection is HTTPS |
| Workbook import fails with "too large" | Raise `MAX_UPLOAD_MB` in `config.env`, and IIS `maxAllowedContentLength` / nginx `client_max_body_size` |
| The only Admin forgot the password | On the server: `node tools/reset-password.js admin` (prints a one-time password and unlocks the account) |
| "Too many sign-in attempts from this device" | Wait 15 minutes; the limit is `IP_MAX_FAILED_ATTEMPTS` |
| Fonts look different | The server or users have no internet access, so `GOOGLE_FONTS=false` is in effect and system fonts are used |

## 10. Security checklist before go-live
- [ ] HTTPS only, with a certificate trusted by company devices; `COOKIE_SECURE=true`
- [ ] Port 8080 is not reachable from the network (`HOST=127.0.0.1` behind the proxy)
- [ ] `data/` is readable only by the server's account and included in server backups
- [ ] First Admin password changed, and `INITIAL_ADMIN_PASSWORD` removed from `config.env` if it was used
- [ ] At least two Admin accounts, so one person's absence doesn't lock the business out
- [ ] Nightly backups confirmed in *Settings → Server & backups*
- [ ] The site is reachable only from the company network or VPN, as for other internal systems
