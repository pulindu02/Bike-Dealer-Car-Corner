import asyncio, sys, re
from playwright.async_api import async_playwright
from _env import CHROME, WORKBOOK, DEFAULT_URL, SERVER_URL, env_login, env_time, env_mutate
URL=sys.argv[1] if len(sys.argv)>1 else DEFAULT_URL; BAD=re.compile(r'(?i)\bdemo|demonstration|prototype|Demo@2026|this browser|localstorage|not secure|sample data')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])
        pg = await (await b.new_context(viewport={"width":1440,"height":900})).new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        W=lambda ms=400: pg.wait_for_timeout(ms); hits=[]; n=[0]
        async def scan(where):
            n[0]+=1
            t = await pg.evaluate("document.title+' '+document.body.innerText+' '+[...document.querySelectorAll('[title],[aria-label],[placeholder]')].map(e=>(e.getAttribute('title')||'')+' '+(e.getAttribute('aria-label')||'')+' '+(e.getAttribute('placeholder')||'')).join(' ')")
            for m in BAD.finditer(t): hits.append((where, t[max(0,m.start()-40):m.end()+30].replace('\n',' ')))
        await pg.goto(URL); await W(900); await scan('login')
        await pg.click("#forgotBtn"); await W(300); await scan('forgot password'); await pg.keyboard.press("Escape"); await W(300)
        await env_login(pg, 'admin'); await W(1200)
        await pg.goto(URL+"#dealer-management"); await W(900); await pg.click("[data-dm='import']"); await W(300); await scan('import dialog')
        await pg.set_input_files("#wiFile",WORKBOOK); await W(600); await pg.click("[data-wi='validate']"); await W(600); await pg.click("[data-wi='go']"); await W(800); await scan('import result'); await pg.click("#wiDone"); await W(500)
        for r in await pg.evaluate("[...document.querySelectorAll('.nav-item[data-route]')].map(a=>a.dataset.route)") + ['profile']:
            await pg.goto(URL+"#"+r); await W(1000); await scan('admin '+r)
        await pg.goto(URL+"#rm-management"); await W(900)
        row = await pg.query_selector("#rmTable tbody tr")
        if row:
            await row.click(); await W(900); await scan('rm profile')
            for t in await pg.evaluate("[...document.querySelectorAll('[role=tab]')].map(x=>x.id)"): await pg.click('#'+t); await W(350); await scan('rm profile '+t)
        await pg.click("#profileBtn"); await pg.click("#profileDD [data-logout]"); await W(300); await scan('logout confirm'); await pg.click(".modal [data-act='yes']"); await W(500); await scan('after logout')
        await env_login(pg, 'rm.thilan'); await W(1200)
        for r in await pg.evaluate("[...document.querySelectorAll('.nav-item[data-route]')].map(a=>a.dataset.route)") + ['profile']:
            await pg.goto(URL+"#"+r); await W(1000); await scan('rm '+r)
        print("PASS" if not hits else "FAIL", f"{n[0]} screens scanned"); [print('   ', h) for h in hits[:12]]; print("ERRORS", errs or "none")
        await b.close()
asyncio.run(main())
