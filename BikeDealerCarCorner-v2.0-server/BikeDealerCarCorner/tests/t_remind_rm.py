import asyncio, sys, datetime as dt
from playwright.async_api import async_playwright
from _env import CHROME, WORKBOOK, DEFAULT_URL, SERVER_URL, env_login, env_time, env_mutate
URL = sys.argv[1] if len(sys.argv)>1 else DEFAULT_URL
R=[]
def check(n, ok, info=""): R.append(ok); print(("PASS " if ok else "FAIL ")+n+(f"  [{info}]" if info else ""), flush=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])
        ctx = await b.new_context(viewport={"width":1440,"height":1000}); pg = await ctx.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await env_time(pg, dt.datetime(2026,12,20,4,30,tzinfo=dt.timezone.utc))
        W = lambda ms=450: pg.wait_for_timeout(ms)
        clear = lambda: pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
        D = lambda js: pg.evaluate(f"(()=>{{const DB=BDCC.data(); return {js}}})()")
        async def logout():
            await pg.click("#profileBtn"); await pg.click("#profileDD [data-logout]"); await W(300); await pg.click(".modal [data-act='yes']"); await W(500)
        async def login(u): await env_login(pg, u); await W(1400); await clear()
        await pg.goto(URL); await W(600); await login('admin')
        await pg.goto(URL+"#dealer-management"); await W(1000); await pg.click("[data-dm='import']"); await W(300)
        await pg.set_input_files("#wiFile",WORKBOOK); await W(600); await pg.click("[data-wi='validate']"); await W(700); await pg.click("[data-wi='go']"); await W(800); await pg.click("#wiDone"); await W(700)
        # Thilan enters leads for AK Exotics first
        ak = await D("DB.dealers.find(d=>d.name.startsWith('AK Exotics')).id")
        await logout(); await login('rm.thilan'); await pg.goto(URL+"#lead-management"); await W(1100); await clear()
        await pg.fill(f".lm-row[data-did='{ak}'] .lm-in","3"); await pg.click(f".lm-row[data-did='{ak}'] [data-lm='save']"); await W(600)
        rmbox = await pg.evaluate("document.querySelectorAll('.dv-remind').length")
        await pg.goto(URL+"#daily-verification"); await W(1100); rmbox += await pg.evaluate("document.querySelectorAll('.dv-remind').length")
        await logout(); await login('admin'); await pg.goto(URL+"#daily-verification"); await W(1300); await clear()
        n = await pg.evaluate("[document.querySelectorAll('.dv-row[data-vid]').length, document.querySelectorAll('.dv-remind').length]")
        vid = await D(f"DB.vehicles.find(v=>v.dealerId==='{ak}').id")
        R0 = f".dv-row[data-vid='{vid}']"
        st = await pg.evaluate(f"[...document.querySelectorAll(\"{R0} .dv-rk\")].map(l=>[l.innerText.replace(/\\s+/g,' ').trim(), l.querySelector('input').checked])")
        await pg.locator(R0).scroll_into_view_if_needed(); await pg.screenshot(path="row-admin.png", clip=await pg.locator(R0).bounding_box())
        check("1 Admin sees Remind <RM> on every row; RM never sees it", n[0]==n[1] and n[0]>0 and rmbox==0, f"{n} rm={rmbox}")
        check("2 ticks preset to what's outstanding (leads done → unticked; stock pending → ticked)", st==[['Leads done',False],['Stock verification pending',True]], str(st))
        # untick both -> button disabled
        await pg.uncheck(f"{R0} [data-rk='verif']"); dis = await pg.evaluate(f"document.querySelector(\"{R0} .dv-rsend\").disabled")
        # tick only verification -> send
        await pg.check(f"{R0} [data-rk='verif']"); await pg.click(f"{R0} .dv-rsend"); await W(500)
        t1 = await pg.evaluate("[...document.querySelectorAll('.toast')].map(t=>t.innerText).join(' ')"); await clear()
        last = await pg.inner_text(f"{R0} .dv-rlast")
        # both
        await pg.check(f"{R0} [data-rk='leads']"); await pg.check(f"{R0} [data-rk='verif']"); await pg.click(f"{R0} .dv-rsend"); await W(500); await clear()
        # only leads on another row (other RM)
        other = await D(f"DB.vehicles.find(v=>v.dealerId && v.dealerId!=='{ak}' && DB.dealers.find(d=>d.id===v.dealerId).rmId!==DB.dealers.find(d=>d.id==='{ak}').rmId).id")
        R1 = f".dv-row[data-vid='{other}']"
        await pg.uncheck(f"{R1} [data-rk='verif']"); await pg.check(f"{R1} [data-rk='leads']"); await pg.click(f"{R1} .dv-rsend"); await W(500); await clear()
        ns = await D("DB.notifs.filter(n=>n.key==='admin_reminder').map(n=>[n.items.join('+'), n.title.split(' · ')[0], n.route])")
        check("3 send disabled with nothing ticked; one / other / both can be sent", dis and 'Reminder sent' in t1 and 'Stock verification' in t1 and 'Sent' in last and sorted(x[0] for x in ns)==sorted(['Stock verification','Leads+Stock verification','Leads']), f"dis={dis} {ns} last={last}")
        logs = await D("DB.activity.filter(a=>a.action==='RM reminder sent').length")
        other_rm_got = await D(f"DB.notifs.filter(n=>n.key==='admin_reminder' && n.vid==='{other}').map(n=>(DB.users.find(u=>u.id===n.to)||{{}}).username)")  # checked as the Admin, who can see every RM's messages
        check("4 each reminder logged in the Activity Log", logs==3, str(logs))
        await pg.screenshot(path="dv-admin.png", full_page=False)
        # RM receives
        await logout(); await login('rm.thilan')
        dot = await pg.inner_text("#bellDot"); await pg.click("#bellBtn"); await W(400)
        msgs = await pg.evaluate("[...document.querySelectorAll('#notifDD .notif.msg')].map(m=>m.innerText.replace(/\\s+/g,' '))")
        await pg.screenshot(path="rm-bell.png")
        await pg.click("#notifDD [data-msgroute='daily-verification']"); await W(1000)
        route = await pg.evaluate("location.hash")
        check("5 the RM gets both reminders in the bell with dealer, chassis and due time; click opens Daily Verification", len([m for m in msgs if 'Reminder' in m])==2 and any('chassis' in m and 'due by 6:00 PM' in m and 'from System Administrator' in m for m in msgs) and route=='#daily-verification', f"dot={dot} {msgs[0][:150] if msgs else msgs} {route}")
        check("6 reminder goes only to the dealer's own RM", 'rm.thilan' not in other_rm_got and len(other_rm_got)==1, str(other_rm_got))
        # phone layout
        await logout(); await login('admin')
        await pg.set_viewport_size({"width":390,"height":844}); await pg.goto(URL+"#daily-verification"); await W(1200)
        sw = await pg.evaluate("document.documentElement.scrollWidth"); await pg.locator(R0).scroll_into_view_if_needed(); await pg.screenshot(path="mobile.png")
        check("7 phone layout fits with the reminder box", sw<=390, str(sw))
        await pg.reload(); await W(1200)
        check("8 reminders persist after refresh", await D("DB.notifs.filter(n=>n.key==='admin_reminder').length")==3)
        print("ERRORS:", errs or "none"); print(f"{sum(R)}/{len(R)} passed"); await b.close()
asyncio.run(main())
