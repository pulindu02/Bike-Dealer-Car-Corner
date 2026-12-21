"""Hosted server: two people working at the same time (run with: python tests/run_all.py --server t_multiuser.py)."""
import asyncio, sys, json, urllib.request
from playwright.async_api import async_playwright
from _env import CHROME, WORKBOOK, DEFAULT_URL, SERVER_URL, env_login
URL = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_URL
assert SERVER_URL, "run with --server"
R = []
def check(n, ok, info=""): ok = bool(ok); R.append(ok); print(("PASS " if ok else "FAIL ") + n + (f"  [{info}]" if info else ""), flush=True)
def post(path, body): return json.loads(urllib.request.urlopen(urllib.request.Request(URL.rstrip("/") + path, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})).read())
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        A = await (await b.new_context(viewport={"width": 1440, "height": 1000})).new_page()
        B = await (await b.new_context(viewport={"width": 1280, "height": 900})).new_page()
        errs = []
        for pg in (A, B): pg.on("pageerror", lambda e: errs.append(str(e)))
        await A.goto(URL); await A.wait_for_timeout(800); await env_login(A, "admin"); await A.wait_for_timeout(1200)
        await A.goto(URL + "#dealer-management"); await A.wait_for_timeout(1000); await A.click("[data-dm='import']"); await A.wait_for_timeout(300)
        await A.set_input_files("#wiFile", WORKBOOK); await A.wait_for_timeout(600); await A.click("[data-wi='validate']"); await A.wait_for_timeout(700); await A.click("[data-wi='go']"); await A.wait_for_timeout(900); await A.click("#wiDone"); await A.wait_for_timeout(1500)
        await A.goto(URL + "#lead-management"); await A.wait_for_timeout(1200)
        await B.goto(URL); await B.wait_for_timeout(800); await env_login(B, "rm.thilan"); await B.wait_for_timeout(1200)
        await B.goto(URL + "#lead-management"); await B.wait_for_timeout(1200)
        did = await B.evaluate("document.querySelector('#lmEntry .lm-row[data-did]').dataset.did")
        await B.fill(f".lm-row[data-did='{did}'] .lm-in", "6"); await B.click(f".lm-row[data-did='{did}'] [data-lm='save']"); await B.wait_for_timeout(1500)
        # Admin is idle: their screen should pick the change up by itself (checks every 20 s, applies when idle)
        got = None
        for _ in range(30):
            await A.wait_for_timeout(2000)
            got = await A.evaluate(f"((BDCC.data().leads['{did}']||{{}})[Object.keys(BDCC.data().leads['{did}']||{{}})[0]]||{{}}).c")
            if got == 6: break
        shown = await A.evaluate(f"document.querySelector(\".lm-row[data-did='{did}']\") ? document.querySelector(\".lm-row[data-did='{did}']\").innerText : ''")
        check("01 Admin's open page shows the RM's new lead count without reloading", got == 6 and "6" in shown, f"got={got}")
        # Admin is typing: a bar offers the update instead of refreshing under their hands
        await A.goto(URL + "#reports-history"); await A.wait_for_timeout(1500); await A.click("#rpQ"); await A.keyboard.type("Nex")
        did2 = await B.evaluate("[...document.querySelectorAll('#lmEntry .lm-row[data-did]')].map(r=>r.dataset.did).find(x=>document.querySelector(`.lm-row[data-did='${x}'] .lm-in`))")
        await B.fill(f".lm-row[data-did='{did2}'] .lm-in", "9"); await B.click(f".lm-row[data-did='{did2}'] [data-lm='save']"); await B.wait_for_timeout(1200)
        bar = ""
        for _ in range(15):
            await A.wait_for_timeout(2000); bar = await A.evaluate("(document.querySelector('#syncBar')||{}).innerText||''")
            if bar: break
        typed = await A.input_value("#rpQ")
        await A.click("#syncBar [data-sync='apply']"); await A.wait_for_timeout(1500)
        c9 = await A.evaluate(f"((BDCC.data().leads['{did2}']||{{}})[Object.keys(BDCC.data().leads['{did2}']||{{}})[0]]||{{}}).c")
        check("02 while the Admin is typing, an 'Update now' bar appears (nothing jumps); pressing it loads the new data", "Other users have made changes" in bar and typed == "Nex" and c9 == 9, f"bar={bar[:40]!r} typed={typed!r} c={c9}")
        # Connection drop: the RM's change is kept and saved automatically when the server is back
        post("/__test/outage", {"on": True})
        await B.goto(URL + "#daily-verification"); await B.wait_for_timeout(1200)
        vid = await B.evaluate("document.querySelector('.dv-row[data-vid]').dataset.vid")
        await B.click(f".dv-row[data-vid='{vid}'] [data-dv='yes']"); await B.wait_for_timeout(2500)
        off = await B.evaluate("(document.querySelector('#syncBar')||{}).innerText||''")
        post("/__test/outage", {"on": False})
        saved = None
        for _ in range(20):
            await B.wait_for_timeout(1500)
            doc = post("/__test/doc", {}); saved = any(vid in day for day in (doc.get("verifications") or {}).values())
            if saved: break
        gone = await B.evaluate("!document.querySelector('#syncBar')")
        check("03 during a connection drop the RM sees a notice; the check is saved automatically when the server is back", "Connection lost" in off and saved and gone, f"bar={off[:40]!r} saved={saved}")
        check("no page errors", not errs, str(errs[:2]))
        print(f"{sum(R)}/{len(R)} passed"); await b.close()
asyncio.run(main())
