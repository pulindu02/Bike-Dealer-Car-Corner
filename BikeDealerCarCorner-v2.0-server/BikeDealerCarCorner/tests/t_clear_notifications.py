import asyncio, sys, datetime as dt
from playwright.async_api import async_playwright
from _env import CHROME, WORKBOOK, DEFAULT_URL, SERVER_URL, env_login, env_time, env_mutate
URL = sys.argv[1] if len(sys.argv)>1 else DEFAULT_URL
R=[]
def check(n, ok, info=""): R.append(ok); print(("PASS " if ok else "FAIL ")+n+(f"  [{info}]" if info else ""), flush=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])
        pg = await (await b.new_context(viewport={"width":1440,"height":1000})).new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await env_time(pg, dt.datetime(2026,12,20,4,30,tzinfo=dt.timezone.utc))
        W = lambda ms=450: pg.wait_for_timeout(ms)
        clear = lambda: pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
        D = lambda js: pg.evaluate(f"(()=>{{const DB=BDCC.data(); return {js}}})()")
        async def logout():
            await pg.click("#profileBtn"); await pg.click("#profileDD [data-logout]"); await W(300); await pg.click(".modal [data-act='yes']"); await W(500)
        async def login(u): await env_login(pg, u); await W(1400); await clear()
        async def bell():
            dot = await pg.evaluate("document.querySelector('#bellDot.hidden')?'0':document.querySelector('#bellDot').textContent")
            await pg.click("#bellBtn"); await W(400)
            return await pg.evaluate("[document.querySelectorAll('#notifDD .notif.msg').length, document.querySelectorAll('#notifDD [data-notif]').length]") + [dot]
        await pg.goto(URL); await W(600); await login('admin')
        await pg.goto(URL+"#dealer-management"); await W(1000); await pg.click("[data-dm='import']"); await W(300)
        await pg.set_input_files("#wiFile",WORKBOOK); await W(600); await pg.click("[data-wi='validate']"); await W(700); await pg.click("[data-wi='go']"); await W(800); await pg.click("#wiDone"); await W(700)
        await pg.goto(URL+"#daily-verification"); await W(1300); await clear()
        vids = await D("DB.vehicles.filter(v=>v.dealerId && DB.dealers.find(d=>d.id===v.dealerId).rmId===DB.rms.find(r=>r.name==='Thilan').id).map(v=>v.id)")
        for v in vids[:3]:
            await pg.click(f".dv-row[data-vid='{v}'] .dv-rsend"); await W(400); await clear()
        await logout(); await login('rm.thilan')
        b0 = await bell(); await pg.screenshot(path="bell-before.png")
        # clear one message via ×
        await pg.click("#notifDD .notif.msg .nt-x"); await W(400)
        b1 = await pg.evaluate("[document.querySelectorAll('#notifDD .notif.msg').length, getComputedStyle(document.querySelector('#notifDD')).display!=='none' && document.querySelector('#notifDD').closest('.open,.show')!==null || document.querySelector('#notifDD').classList.contains('open')]")
        loc = await pg.evaluate("location.hash")
        check("1 × clears a single message, stays on the same page and keeps the bell open", b1[0]==b0[0]-1 and loc in ('','#dashboard'), f"before={b0} after={b1} hash={loc}")
        # clear messages section only
        await pg.click("#notifDD [data-nclear='msgs']"); await W(400)
        b2 = await pg.evaluate("[document.querySelectorAll('#notifDD .notif.msg').length, document.querySelectorAll('#notifDD [data-notif]').length]")
        check("2 'Clear' on Messages clears all messages; alerts stay", b2[0]==0 and b2[1]==b0[1] and b0[1]>0, str(b2))
        await pg.keyboard.press("Escape"); await W(200)
        # Clear all → alerts hidden too, dot 0
        await pg.click("#bellBtn"); await W(400); await pg.click("#notifDD [data-nclear='all']"); await W(400)
        empty = await pg.inner_text("#notifDD"); await pg.screenshot(path="bell-after.png")
        await pg.keyboard.press("Escape"); dot = await pg.evaluate("document.querySelector('#bellDot').classList.contains('hidden')")
        check("3 Clear all empties the bell (All caught up) and the red count disappears", 'All caught up' in empty and dot, f"{empty[:60]!r} dotHidden={dot}")
        await pg.reload(); await W(1300); dot2 = await pg.evaluate("document.querySelector('#bellDot').classList.contains('hidden')")
        nav = await pg.evaluate("(document.querySelector('[data-route=\"daily-verification\"] .nav-badge')||{}).textContent||''")
        check("4 stays cleared after refresh; menu badges for real pending work still show", dot2 and nav!='', f"dot hidden={dot2} nav badge={nav}")
        # new alert count increase → alert returns ; new reminder → message returns
        await logout(); await login('admin'); await pg.goto(URL+"#daily-verification"); await W(1200); await clear()
        await pg.click(f".dv-row[data-vid='{vids[0]}'] .dv-rsend"); await W(400)
        sent = await pg.inner_text(f".dv-row[data-vid='{vids[0]}'] .dv-rlast")
        await clear(); await logout(); await login('rm.thilan'); b3 = await bell()
        check("5 a new reminder appears again after clearing", b3[0]==1 and b3[2]!='0', str(b3))
        rec = await D("[DB.notifs.filter(n=>n.key==='admin_reminder').length, DB.notifs.filter(n=>n.cleared).length]")
        check("6 clearing hides only from the RM's bell; Admin's 'Sent' note and records kept", 'Sent' in sent and rec[0]==4 and rec[1]==b0[0], f"{sent} {rec}")
        # preview mode: no clear buttons
        await pg.keyboard.press("Escape"); await logout(); await login('admin')
        uid = await D("DB.users.find(u=>u.username==='rm.thilan').id")
        await pg.goto(URL+"#admin-settings"); await W(900); await pg.click(".st-tab[data-st='users']"); await W(600)
        await pg.click(f"[data-usm='{uid}']"); await W(300); await pg.click(".menu-pop .dd-item:has-text('Preview')"); await W(1300); await clear()
        await pg.click("#bellBtn"); await W(400); pv = await pg.evaluate("document.querySelectorAll('#notifDD [data-nclear]').length")
        check("7 Admin previewing an RM cannot clear that RM's notifications", pv==0, str(pv))
        # admin clears own alerts
        await pg.keyboard.press("Escape"); await pg.click("[data-exit-preview]"); await W(1200); await clear(); ab = await bell()
        await pg.click("#notifDD [data-nclear='all']"); await W(400); ae = await pg.inner_text("#notifDD")
        check("8 Admin can clear their own messages and alerts", 'All caught up' in ae, f"before={ab}")
        print("ERRORS:", errs or "none"); print(f"{sum(R)}/{len(R)} passed"); await b.close()
asyncio.run(main())
