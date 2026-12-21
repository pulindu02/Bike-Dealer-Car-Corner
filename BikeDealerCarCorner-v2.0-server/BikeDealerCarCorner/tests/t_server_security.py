"""Hosted-server security checks (run with: python tests/run_all.py --server t_server_security.py).
Talks to the server's API directly — the way a tampered browser could — and checks that the
server, not the web page, enforces roles, reporting rules, sign-in protection and data scope."""
import asyncio, sys, os, json, glob, sqlite3, datetime as dt, urllib.request, urllib.error, http.cookiejar
from playwright.async_api import async_playwright
from _env import CHROME, WORKBOOK, DEFAULT_URL, SERVER_URL, env_login, env_time, TEST_PASSWORD
URL = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_URL
assert SERVER_URL, "run with --server"
SEP = "\u001f"
R = []
def check(n, ok, info=""): ok = bool(ok); R.append(ok); print(("PASS " if ok else "FAIL ") + n + (f"  [{info}]" if info else ""), flush=True)
def fnv(s):
    h = 0x811c9dc5
    for ch in s.encode('utf-16-le').decode('utf-16-le'):
        for unit in ([ord(ch)] if ord(ch) < 0x10000 else [0xD800 + ((ord(ch) - 0x10000) >> 10), 0xDC00 + ((ord(ch) - 0x10000) & 0x3FF)]):
            h ^= unit; h = (h * 0x01000193) & 0xFFFFFFFF
    n = h; digits = "0123456789abcdefghijklmnopqrstuvwxyz"; out = ""
    while True:
        out = digits[n % 36] + out; n //= 36
        if not n: break
    return out
jdump = lambda v: json.dumps(v, separators=(",", ":"), ensure_ascii=False)
class Client:
    def __init__(self):
        self.jar = http.cookiejar.CookieJar(); self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
    def call(self, method, path, body=None, headers=None):
        h = {"X-BDCC": "1", "Content-Type": "application/json"} if headers is None else headers
        req = urllib.request.Request(URL.rstrip("/") + path, data=None if body is None else json.dumps(body).encode(), method=method, headers=h)
        def parse(raw):
            try: return json.loads(raw or b"{}")
            except ValueError: return {"_text": raw.decode("utf-8", "replace")}
        try:
            r = self.op.open(req); return r.status, parse(r.read()), dict(r.headers)
        except urllib.error.HTTPError as e:
            return e.code, parse(e.read()), dict(e.headers)
    def login(self, u, pw=TEST_PASSWORD): return self.call("POST", "/api/login", {"username": u, "password": pw})
    def sync(self, ops): return self.call("POST", "/api/sync", {"rev": 0, "ops": ops})
def setpw(u, pw=TEST_PASSWORD, must=False):
    urllib.request.urlopen(urllib.request.Request(URL.rstrip("/") + "/__test/password", data=json.dumps({"username": u, "password": pw, "mustChange": must}).encode(), headers={"Content-Type": "application/json"}))
def server_doc(): return json.loads(urllib.request.urlopen(urllib.request.Request(URL.rstrip("/") + "/__test/doc", data=b"{}", headers={"Content-Type": "application/json"})).read())
def T(day, hh, mm=0): return dt.datetime(2026, 12, day, hh, mm, tzinfo=dt.timezone(dt.timedelta(hours=5, minutes=30)))

async def main():
    # ---- set up the campaign through the real web app ----
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await (await b.new_context(viewport={"width": 1440, "height": 1000})).new_page()
        W = lambda ms=500: pg.wait_for_timeout(ms)
        await env_time(pg, T(21, 10)); await pg.goto(URL); await W(800); await env_login(pg, 'admin'); await W(1200)
        await pg.goto(URL + "#dealer-management"); await W(1000); await pg.click("[data-dm='import']"); await W(300)
        await pg.set_input_files("#wiFile", WORKBOOK); await W(600); await pg.click("[data-wi='validate']"); await W(700); await pg.click("[data-wi='go']"); await W(900); await pg.click("#wiDone"); await W(1500)
        await b.close()
    doc = server_doc()
    rm = {r["name"]: r["id"] for r in doc["rms"]}
    th, ma = rm["Thilan"], rm["Manoj"]
    th_d = [d["id"] for d in doc["dealers"] if d["rmId"] == th]; ma_d = [d["id"] for d in doc["dealers"] if d["rmId"] == ma]
    veh_of = {a["dealerId"]: a["vehicleId"] for a in doc["allocations"]}
    today = "2026-12-21"

    # ---- 1. no data without signing in; changes need the site's own header ----
    anon = Client()
    s1, _, _ = anon.call("GET", "/api/state"); s2, _, _ = anon.call("POST", "/api/sync", {"ops": []})
    check("01 nothing is readable or writable without signing in", s1 == 401 and s2 == 401, f"{s1} {s2}")
    admin = Client(); st, body, hdr = admin.login("admin")
    cookie = hdr.get("Set-Cookie", "")
    check("02 session cookie is HttpOnly and SameSite=Strict; the response carries no password data", st == 200 and "HttpOnly" in cookie and "SameSite=Strict" in cookie and TEST_PASSWORD not in json.dumps(body) and "scrypt$" not in json.dumps(body), cookie.split(";", 1)[1].strip())
    c1, _, _ = admin.call("POST", "/api/sync", {"ops": []}, headers={"Content-Type": "application/json"})
    c2, _, _ = admin.call("POST", "/api/sync", {"ops": []}, headers={"Content-Type": "application/json", "X-BDCC": "1", "Origin": "https://evil.example"})
    check("03 cross-site requests are refused (missing header, foreign origin)", c1 == 403 and c2 == 403, f"{c1} {c2}")
    st, _, h = anon.call("GET", "/")
    check("04 security headers: CSP without inline scripts, no framing, no sniffing", "script-src 'self'" in h.get("Content-Security-Policy", "") and h.get("X-Frame-Options") == "DENY" and h.get("X-Content-Type-Options") == "nosniff", h.get("Content-Security-Policy", "")[:60])
    leaks = []
    for path in ["/../server.js", "/%2e%2e/server.js", "/..%2fserver.js", "/assets/..%2f..%2fserver.js", "/../data/bdcc.db"]:
        c, b, _ = anon.call("GET", path, headers={})
        leaks.append((path, c, "createApp" in json.dumps(b)))
    check("05 files outside the public folder cannot be downloaded", all(c in (400, 403, 404) and not leak for _, c, leak in leaks), str([(p, c) for p, c, _ in leaks]))

    # ---- 2. RM scope ----
    setpw("rm.thilan"); setpw("rm.manoj")
    thc = Client(); st, b1, _ = thc.login("rm.thilan"); state = b1.get("state") or {}
    ds = [d["id"] for d in state.get("dealers", [])]
    other_rm_fields = [r for r in state.get("rms", []) if r["id"] != th and any(k in r for k in ("mobile", "email", "empNo"))]
    others_users = [u for u in state.get("users", []) if u["id"] != b1["user"]["id"] and "username" in u]
    check("06 RM receives only their own dealers; no other RM contact details, usernames or password requests", sorted(ds) == sorted(th_d) and not other_rm_fields and not others_users and not (state.get("settings", {}).get("pwRequests")), f"dealers={len(ds)} of {len(doc['dealers'])}")
    s_adm, _, _ = thc.call("GET", "/api/admin/credentials"); s_tmp, _, _ = thc.call("POST", f"/api/admin/users/U-ADMIN/temp-password", {})
    check("07 Admin-only functions refuse an RM (credentials list, temporary passwords)", s_adm == 403 and s_tmp == 403, f"{s_adm} {s_tmp}")

    # ---- 3. RM write attempts ----
    lead = lambda d, day, c, extra=None: {"op": "put", "path": SEP.join(["leads", d, day]), "value": {"id": "LD-999999", "dealerId": d, "day": day, "c": c, "z": c == 0, "at": "2026-12-01T00:00:00.000Z", "timing": "ontime", "by": "RM-999", "byName": "Someone else", **(extra or {})}, "base": None}
    _, r_other, _ = thc.sync([lead(ma_d[0], today, 7)])
    _, r_future, _ = thc.sync([lead(th_d[0], "2026-12-25", 7)])
    check("08 RM cannot record leads for another RM's dealer or a future date", len(r_other["rejected"]) == 1 and "not assigned" in r_other["rejected"][0]["message"] and len(r_future["rejected"]) == 1 and ma_d[0] not in server_doc().get("leads", {}), f"{r_other['rejected']} | {r_future['rejected']}")
    urllib.request.urlopen(urllib.request.Request(URL.rstrip("/") + "/__test/clock", data=json.dumps({"iso": T(21, 19).isoformat()}).encode(), headers={"Content-Type": "application/json"}))
    _, r_own, _ = thc.sync([lead(th_d[0], today, 5)])
    rec = server_doc()["leads"][th_d[0]][today]
    check("09 server stamps its own time, author and timing: a 7 PM entry claiming 'on time' is stored as Late by Thilan", rec["timing"] == "late" and rec["at"].startswith("2026-12-21T13:") and rec["byName"] == "Thilan" and rec["by"] == th and rec["id"] != "LD-999999" and not r_own["rejected"], f"{rec['timing']} {rec['at']} {rec['byName']}")
    vop = lambda day, vid, d: {"op": "put", "path": SEP.join(["verifications", day, vid]), "value": {"available": True, "note": "x", "dealerId": d, "at": "2026-12-01T00:00:00.000Z"}, "base": None}
    _, r_v1, _ = thc.sync([vop(today, veh_of[ma_d[0]], ma_d[0])])
    _, r_v2, _ = thc.sync([vop("2026-12-20", veh_of[th_d[0]], th_d[0])])
    check("10 RM cannot verify another RM's vehicle or a past date", len(r_v1["rejected"]) == 1 and len(r_v2["rejected"]) == 1, f"{r_v1['rejected'][0]['message']} | {r_v2['rejected'][0]['message']}")
    d0 = next(d for d in doc["dealers"] if d["id"] == ma_d[0]); hijack = {**d0, "rmId": th}
    u_self = next(u for u in doc["users"] if u.get("rmId") == th); promote = {**u_self, "type": "admin"}
    _, r_h, _ = thc.sync([{"op": "put", "path": SEP.join(["dealers", d0["id"]]), "value": hijack, "base": fnv(jdump(d0))},
                          {"op": "put", "path": SEP.join(["users", u_self["id"]]), "value": promote, "base": fnv(jdump(u_self))},
                          {"op": "put", "path": SEP.join(["users", "U-EVIL"]), "value": {"id": "U-EVIL", "type": "admin", "username": "evil", "loginEnabled": True}, "base": None},
                          {"op": "del", "path": SEP.join(["dealers", th_d[0]]), "base": "x"}])
    sd = server_doc()
    check("11 RM cannot take over a dealer, promote themselves, create users or delete records", next(d for d in sd["dealers"] if d["id"] == ma_d[0])["rmId"] == ma and next(u for u in sd["users"] if u["id"] == u_self["id"])["type"] == "rm" and not any(u["id"] == "U-EVIL" for u in sd["users"]) and any(d["id"] == th_d[0] for d in sd["dealers"]), f"ignored={r_h.get('ignored')}")
    _, r_a, _ = thc.sync([{"op": "put", "path": SEP.join(["activity", "ACT-777777"]), "front": True, "value": {"id": "ACT-777777", "action": "Fake approval", "by": "System Administrator", "byId": "U-ADMIN", "ts": "2020-01-01T00:00:00Z"}, "base": None}])
    fa = next(a for a in server_doc()["activity"] if a["action"] == "Fake approval")
    check("12 activity entries always carry the real author and server time", fa["byId"] == u_self["id"] and fa["by"] == "Thilan" and fa["ts"].startswith("2026-12-21"), f"{fa['by']} {fa['ts']}")

    # ---- 4. strict cut-off enforced by the server ----
    adm_doc = server_doc(); rules = adm_doc["settings"]["reporting"]
    strict = {**rules[-1], "from": today, "leadPolicy": "strict", "leadCutoff": "18:00"}
    _, r_s, _ = admin.sync([{"op": "put", "path": SEP.join(["settings", "reporting", today]), "value": strict, "base": None}])
    _, r_late, _ = thc.sync([lead(th_d[1], today, 3)])
    check("13 strict cut-off is enforced by the server even if the page is bypassed", len(r_late["rejected"]) == 1 and "cut-off" in r_late["rejected"][0]["message"].lower(), str(r_late["rejected"]))

    # ---- 5. concurrent Admin edits ----
    a2 = Client(); a2.login("admin")
    dd = next(d for d in server_doc()["dealers"] if d["id"] == th_d[1]); h0 = fnv(jdump(dd))
    _, rA, _ = admin.sync([{"op": "put", "path": SEP.join(["dealers", dd["id"]]), "value": {**dd, "phone": "+94 77 111 1111"}, "base": h0}])
    _, rB, _ = a2.sync([{"op": "put", "path": SEP.join(["dealers", dd["id"]]), "value": {**dd, "phone": "+94 77 222 2222"}, "base": h0}])
    final = next(d for d in server_doc()["dealers"] if d["id"] == dd["id"])["phone"]
    check("14 two Admins editing the same dealer: the second is told and gets the latest version; nothing is silently overwritten", not rA["rejected"] and rB["rejected"] and rB["rejected"][0]["conflict"] and final == "+94 77 111 1111", f"{final} {rB['rejected'][:1]}")

    # ---- 6. sign-in protection ----
    bad = Client(); msgs = set(); codes = []
    for i in range(5):
        c, bb, _ = bad.login("rm.manoj", "wrong-password-%d" % i); codes.append(c); msgs.add(bb.get("error"))
    c6, b6, _ = bad.login("rm.manoj")  # right password, but locked now
    cu, bu, _ = bad.login("no.such.user", "whatever-123456")
    check("15 five wrong passwords lock the account (even the right password is refused); unknown users get the same message as wrong passwords", codes[:4] == [401] * 4 and codes[4] == 423 and c6 == 423 and bu.get("error") in msgs, f"{codes} {c6}")
    sc, _, _ = admin.call("POST", f"/api/admin/users/{next(u['id'] for u in doc['users'] if u.get('rmId') == ma)}/unlock", {})
    c7, _, _ = bad.login("rm.manoj")
    check("16 the Admin can unlock the account and the user can sign in again", sc == 200 and c7 == 200, f"{sc} {c7}")

    # ---- 7. deactivation ends sessions immediately ----
    rmrec = next(r for r in server_doc()["rms"] if r["id"] == th)
    admin.sync([{"op": "put", "path": SEP.join(["rms", th]), "value": {**rmrec, "status": "inactive"}, "base": fnv(jdump(rmrec))}])
    c8, b8, _ = thc.call("GET", "/api/state"); c9, b9, _ = Client().login("rm.thilan")
    check("17 deactivating an RM signs them out at once and blocks new sign-ins", c8 == 401 and c9 == 403 and "deactivated" in b9.get("error", ""), f"{c8} {c9}")

    # ---- 8. last Admin protection ----
    me = next(u for u in server_doc()["users"] if u["id"] == "U-ADMIN")
    _, r9, _ = admin.sync([{"op": "put", "path": SEP.join(["users", "U-ADMIN"]), "value": {**me, "status": "inactive"}, "base": fnv(jdump(me))}])
    check("18 the server refuses to deactivate the last active Admin", r9["rejected"] and "Admin" in r9["rejected"][0]["message"] and server_doc()["users"][0].get("status") != "inactive", str(r9["rejected"][:1]))

    # ---- 9. passwords are never stored readably ----
    ddir = json.loads(urllib.request.urlopen(urllib.request.Request(URL.rstrip("/") + "/__test/datadir", data=b"{}", headers={"Content-Type": "application/json"})).read())["dir"]
    dbfile = [os.path.join(ddir, "bdcc.db")]
    found = False; hashes_ok = False
    for f in dbfile:
        try:
            con = sqlite3.connect(f); rows = con.execute("SELECT hash FROM credentials").fetchall(); con.close()
            if rows: hashes_ok = all(r[0].startswith("scrypt$") for r in rows)
            raw = open(f, "rb").read() + (open(f + "-wal", "rb").read() if os.path.exists(f + "-wal") else b"")
            if TEST_PASSWORD.encode() in raw: found = True
        except Exception: pass
    check("19 passwords are stored only as scrypt hashes — the test password does not appear in the database files", hashes_ok and not found and dbfile, f"files={len(dbfile)}")
    st, sec, _ = admin.call("GET", "/api/admin/security-log")
    ev = {e["event"] for e in sec["events"]}
    check("20 security log records sign-ins, failures, lock-outs, refused changes and Admin actions", {"login", "login_failed", "account_locked", "change_refused", "account_unlocked", "admin_api_refused"} <= ev, sorted(ev))
    st, bk, _ = admin.call("POST", "/api/admin/backup", {})
    check("21 Admin can take a backup on demand", st == 200 and bk["lastBackup"]["file"].endswith(".db"), str(bk.get("lastBackup")))
    print(f"{sum(R)}/{len(R)} passed")
asyncio.run(main())
