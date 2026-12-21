import asyncio, sys
from playwright.async_api import async_playwright
from _env import CHROME, WORKBOOK, DEFAULT_URL, SERVER_URL, env_login, env_time, env_mutate
URL = sys.argv[1] if len(sys.argv)>1 else DEFAULT_URL
WB=WORKBOOK; R=[]
def check(n, ok, info=""): R.append((n,ok)); print(("PASS " if ok else "FAIL ")+n+(f"  [{info}]" if info else ""))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])
        ctx = await b.new_context(viewport={"width":1440,"height":900}, accept_downloads=True); pg = await ctx.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append("PAGEERROR "+str(e)))
        pg.on("console", lambda m: errs.append("console: "+m.text) if m.type=="error" and "net::" not in m.text else None)
        W = lambda ms=500: pg.wait_for_timeout(ms)
        clear = lambda: pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
        async def logout():
            await pg.click("#profileBtn"); await pg.click("#profileDD [data-logout]"); await W(300); await pg.click(".modal [data-act='yes']"); await W(500)
        # legacy demo data + demo RM session present in this browser
        await pg.goto(URL); await W(300)
        await pg.evaluate("localStorage.setItem('bdcc.demoData', JSON.stringify({meta:{version:5,dataset:'demo'}})); localStorage.setItem('bdcc.session', JSON.stringify({userId:'U-RM-001'}))")
        await pg.reload(); await W(800)
        st = await pg.evaluate("[localStorage.getItem('bdcc.demoData'), localStorage.getItem('bdcc.session'), !!document.querySelector('#loginForm'), [...document.querySelectorAll('[data-demo]')].map(b=>b.dataset.demo), BDCC.data().dealers.length, BDCC.data().rms.length]")
        await pg.screenshot(path="c0-login.png")
        check("1 demo data cleared, demo session ended, empty start (admin only)", st[0] is None and st[1] is None and st[2] and st[3]==['admin'] and st[4]==0 and st[5]==0, str(st))
        await env_login(pg, 'admin'); await W(1800); await clear()
        onb = await pg.evaluate("!!document.querySelector('.onboard')"); await pg.screenshot(path="c1-onboard.png")
        for r in ["rm-management","dealer-management","vehicle-allocation","rm-allocation","admin-settings","daily-verification","performance-analytics"]:
            await pg.goto(URL+"#"+r); await W(900)
        check("2 empty app: onboarding card, every page loads with no data", onb and not errs, f"errors={errs[:2]}")
        await pg.goto(URL+"#dashboard"); await W(1200)
        await pg.click(".onboard [data-dm-import]"); await W(400)
        await pg.set_input_files("#wiFile", WB); await W(600); await pg.click("[data-wi='validate']"); await W(700)
        await pg.click("[data-wi='go']"); await W(800); await pg.click("#wiDone"); await W(1600)
        await pg.goto(URL+"#dashboard"); await W(1600); await clear()
        k = await pg.evaluate("Object.fromEntries([...document.querySelectorAll('#dashBody .kpi')].map(c=>[c.querySelector('.kpi-label').textContent.trim(), (c.querySelector('[data-count]')||{dataset:{}}).dataset.count || c.querySelector('.kpi-na').textContent]))")
        await pg.screenshot(path="c2-dash.png", full_page=True)
        ok = k.get('Regional Managers')=='4' and k.get('Total Dealers')=='8' and k.get('Vehicles Deployed')=='8' and k.get('Provinces Covered')=='5' and k.get("Today's Leads")=='Not Reported'
        check("3 only workbook data after import (4 RMs, 8 dealers, 8 vehicles)", ok, str({x:k[x] for x in list(k)[:6]}))
        txt = await pg.evaluate("document.body.innerText")
        check("4 no 'sample' / demonstration labels on screen", not any(w in txt for w in ['Sample data','sample data','Demonstration','DEMO ONLY']), "")
        await logout()
        cards = await pg.evaluate("[...document.querySelectorAll('[data-demo]')].map(b=>b.dataset.demo)")
        check("5 sign-in cards = admin + the 4 workbook RMs", cards==['admin','rm.charith','rm.manoj','rm.sumila','rm.thilan'], str(cards))
        # RM flow
        await env_login(pg, 'rm.thilan'); await W(1800)
        await pg.goto(URL+"#lead-management"); await W(1200); await pg.fill(".lm-row[data-did] .lm-in","3"); await pg.click(".lm-row[data-did] [data-lm='save']"); await W(600); await pg.goto(URL+"#dashboard"); await W(1200)
        await pg.click(".banner [data-act='verify']"); await W(1300); await pg.click(".dv-row[data-vid] .dv-yes"); await W(700); await pg.goto(URL+"#dashboard"); await W(1000)
        await pg.goto(URL+"#my-dealers"); await W(1000); n = await pg.evaluate("document.querySelectorAll('.md-card').length")
        await pg.goto(URL+"#rm-management"); await W(800); blocked = await pg.evaluate("!!document.querySelector('.restricted')")
        await logout()
        check("6 RM (Thilan): 4 dealers, lead + verification submit, admin pages blocked", n==4 and blocked, f"dealers={n}")
        # admin: complete RM profile, preview, reassign, colour, export, clear
        await env_login(pg, 'admin'); await W(1800)
        await pg.goto(URL+"#rm-management"); await W(1300)
        await pg.click("button[data-rm-menu='RM-001']"); await W(300); await pg.click(".menu-pop button:has-text('Edit Information')"); await W(500)
        await pg.fill("#fEmp","EPF-00001"); await pg.fill("#fMobile","0771234567"); await pg.fill("#fEmail","charith@hayleysmobility.demo"); await pg.click("#fSave"); await W(800)
        comp = await pg.evaluate("(r=>[r.empNo,r.mobile,r.email])(BDCC.data().rms.find(r=>r.id==='RM-001'))")
        await pg.click("button[data-rm-menu='RM-004']"); await W(300); await pg.click(".menu-pop button:has-text('Preview RM Dashboard')"); await W(1500)
        prev = await pg.evaluate("!!document.querySelector('.preview-bar')"); await pg.click("[data-exit-preview]"); await W(1200)
        await pg.goto(URL+"#rm-allocation"); await W(1200)
        nx = await pg.evaluate("BDCC.data().dealers.find(d=>d.name==='Nexgen 360').id")
        await pg.check(f"#raList input[value='{nx}']"); await pg.select_option("#raTo","RM-003"); await pg.fill("#raWhy","Test"); await W(200); await pg.click("#raPreview"); await W(400); await pg.click("#raGo"); await W(800)
        moved = await pg.evaluate(f"BDCC.data().dealers.find(d=>d.id==='{nx}').rmId")
        await pg.goto(URL+"#dealer-management"); await W(1200); await pg.click("[data-dm='export']"); await W(300)
        async with pg.expect_download() as dl: await pg.click("#dxGo")
        ex = await dl.value
        check("7 admin: complete RM profile, preview, reassign, export", comp==['EPF-00001','+94 77 123 4567','charith@hayleysmobility.demo'] and prev and moved=='RM-003' and ex.suggested_filename.endswith('.xlsx'), f"{comp} {moved} {ex.suggested_filename}")
        await pg.reload(); await W(1500)
        per = await pg.evaluate("[BDCC.data().dealers.length, BDCC.data().rms.length, BDCC.data().dealers.find(d=>d.name==='Nexgen 360').rmId, Object.values(BDCC.data().leads).reduce((a,o)=>a+Object.keys(o).length,0)]")
        check("8 persists after refresh (incl. the RM's submitted lead)", per[0]==8 and per[1]==4 and per[2]=='RM-003' and per[3]==1, str(per))
        await pg.goto(URL+"#admin-settings"); await W(1200); await clear(); await pg.screenshot(path="c3-settings.png", full_page=True)
        await pg.click("#delCamp"); await W(300); await pg.click(".modal [data-act='yes']"); await W(1500)
        e = await pg.evaluate("[BDCC.data().dealers.length, BDCC.data().rms.length, BDCC.data().users.length]")
        check("9 Clear all data returns to an empty app", e==[0,0,1], str(e))
        print("ERRORS:", errs or "none"); print(f"{sum(1 for _,o in R if o)}/{len(R)} passed")
        await b.close()
asyncio.run(main())
