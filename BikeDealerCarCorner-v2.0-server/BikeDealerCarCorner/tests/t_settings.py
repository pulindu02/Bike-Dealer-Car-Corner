import asyncio, sys, re, openpyxl, datetime as dt
from playwright.async_api import async_playwright
from _env import CHROME, WORKBOOK, DEFAULT_URL, SERVER_URL, env_login, env_time, env_mutate
URL = sys.argv[1] if len(sys.argv)>1 else DEFAULT_URL
R=[]
def check(n, ok, info=""): R.append((n,ok)); print(("PASS " if ok else "FAIL ")+n+(f"  [{info}]" if info else ""), flush=True)
T10 = dt.datetime(2026,12,20,4,30, tzinfo=dt.timezone.utc)   # 10:00 Colombo
T13 = dt.datetime(2026,12,20,7,30, tzinfo=dt.timezone.utc)   # 13:00
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])
        ctx = await b.new_context(viewport={"width":1440,"height":1000}, accept_downloads=True); pg = await ctx.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append("PAGEERROR "+str(e)))
        pg.on("console", lambda m: errs.append("console: "+m.text) if m.type=="error" and "net::" not in m.text else None)
        await env_time(pg, T10)
        W = lambda ms=450: pg.wait_for_timeout(ms)
        clear = lambda: pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
        D = lambda js: pg.evaluate(f"(()=>{{const DB=BDCC.data(); return {js}}})()")
        async def logout():
            await pg.click("#profileBtn"); await pg.click("#profileDD [data-logout]"); await W(300); await pg.click(".modal [data-act='yes']"); await W(500)
        async def login(u): await env_login(pg, u); await W(1400); await clear()
        async def tab(k): await pg.goto(URL+"#admin-settings"); await W(1000); await pg.click(f".st-tab[data-st='{k}']"); await W(600); await clear()
        await pg.goto(URL); await W(600); await login('admin')
        await pg.goto(URL+"#dealer-management"); await W(1000); await pg.click("[data-dm='import']"); await W(300)
        await pg.set_input_files("#wiFile",WORKBOOK); await W(600); await pg.click("[data-wi='validate']"); await W(700); await pg.click("[data-wi='go']"); await W(800); await pg.click("#wiDone"); await W(700)
        # 1 access
        await tab('reporting'); tabs = await pg.evaluate("[...document.querySelectorAll('.st-tab')].map(t=>t.innerText.trim())"); head = await pg.inner_text(".rm-head h2")
        await pg.screenshot(path="s-reporting.png", full_page=True)
        check("01 Admin opens Settings & Administration with 7 tabs", head=='Settings & Administration' and len(tabs)==7 and 'Password Requests' in tabs[5], str(tabs))
        # 3 edit cut-off
        await pg.fill("#rp_leadCutoff", "12:00"); await pg.dispatch_event("#rp_leadCutoff", "input"); await W(200)
        await pg.click("#rpSave"); await W(700); await clear()
        hist = await D("[DB.settings.reporting.length, DB.settings.reporting.find(x=>x.from==='2026-12-20').leadCutoff, DB.activity.filter(a=>a.action==='Cut-off time changed').length]")
        check("03 cut-off edited (12:00) as a new version from today; logged", hist[0]==2 and hist[1]=='12:00' and hist[2]>=1, str(hist))
        # validation
        await pg.fill("#rp_remind1", "19:00"); await pg.dispatch_event("#rp_remind1","input"); await pg.click("#rpSave"); await W(300)
        verr = await pg.evaluate("(document.querySelector('[data-field=remind1] .field-err')||{}).textContent")
        await pg.click("#rpReset"); await W(500)
        check("03b invalid reminder (after cut-off) is rejected; Reset Unsaved Changes restores", 'before the cut-off' in verr and await pg.input_value("#rp_remind1")=='16:00', verr)
        # timing: RM Thilan submits at 10:00 (on time) for dealer A
        await logout(); await login('rm.thilan'); await pg.goto(URL+"#lead-management"); await W(1100); await clear()
        rows = await pg.evaluate("[...document.querySelectorAll('#lmEntry .lm-row[data-did]')].map(r=>r.dataset.did)")
        A,B,C,Dd = rows
        cut = await pg.inner_text(".cut-info")
        await pg.fill(f".lm-row[data-did='{A}'] .lm-in","4"); await pg.click(f".lm-row[data-did='{A}'] [data-lm='save']"); await W(600)
        await env_time(pg, T13); await pg.reload(); await W(1300); await clear()
        await pg.fill(f".lm-row[data-did='{B}'] .lm-in","2"); await pg.click(f".lm-row[data-did='{B}'] [data-lm='save']"); await W(600); await clear()
        tm = await D(f"[DB.leads['{A}']['2026-12-20'].timing, DB.leads['{B}']['2026-12-20'].timing]")
        rowtm = await pg.evaluate(f"document.querySelector(\".lm-row[data-did='{C}'] .tm-badge\").innerText")
        cut2 = await pg.inner_text(".cut-info")
        check("04 timing: 10:00 submission On Time, 13:00 Late, missing after cut-off Overdue; countdown shown", tm==['ontime','late'] and 'Overdue' in rowtm and '12:00 PM' in cut and 'left' in cut and 'passed' in cut2, f"{tm} {rowtm} | {cut} | {cut2}")
        # admin moves cut-off later: old classifications must not change
        await logout(); await login('admin'); await tab('reporting')
        await pg.fill("#rp_leadCutoff","14:00"); await pg.dispatch_event("#rp_leadCutoff","input"); await pg.click("#rpSave"); await W(600)
        tm2 = await D(f"[DB.leads['{B}']['2026-12-20'].timing, DB.settings.reporting.filter(x=>x.from==='2026-12-20').length]")
        check("04b changing the cut-off later does not re-label the Late submission", tm2==['late',1], str(tm2))
        # strict policy + extension
        await pg.fill("#rp_leadCutoff","12:00"); await pg.dispatch_event("#rp_leadCutoff","input"); await pg.check("input[name=rp_leadPolicy][value=strict]"); await pg.click("#rpSave"); await W(600)
        await logout(); await login('rm.thilan'); await pg.goto(URL+"#lead-management"); await W(1100); await clear()
        banner = await pg.evaluate("(document.querySelector('.cut-block')||{}).innerText||''")
        await pg.fill(f".lm-row[data-did='{C}'] .lm-in","1"); await pg.click(f".lm-row[data-did='{C}'] [data-lm='save']"); await W(600)
        blocked = await D(f"!!(DB.leads['{C}']||{{}})['2026-12-20']")
        toastt = await pg.evaluate("[...document.querySelectorAll('.toast')].map(t=>t.innerText).join(' ')")
        await logout(); await login('admin'); await tab('reporting')
        thilan = await D("DB.rms.find(r=>r.name==='Thilan').id")
        await pg.select_option("#exRm", thilan); await pg.select_option("#exKind","lead"); await pg.fill("#exUntil","15:00"); await pg.fill("#exWhy","Network outage in Kegalle"); await pg.click("#exGo"); await W(600)
        await logout(); await login('rm.thilan'); await pg.goto(URL+"#lead-management"); await W(1100); await clear()
        await pg.fill(f".lm-row[data-did='{C}'] .lm-in","1"); await pg.click(f".lm-row[data-did='{C}'] [data-lm='save']"); await W(600)
        after = await D(f"(DB.leads['{C}']||{{}})['2026-12-20']")
        check("04c strict cut-off blocks the RM after 12:00 (banner + message); Admin extension lets them submit (marked Late)", 'closed' in banner and not blocked and 'cut-off has passed' in toastt and after and after['timing']=='late', f"{banner[:60]} | {toastt[:80]} | {after and after['timing']}")
        # RM cannot access settings
        nav = await pg.evaluate("[...document.querySelectorAll('.nav-item')].map(a=>a.textContent.trim())")
        await pg.goto(URL+"#admin-settings"); await W(1000); restricted = await pg.evaluate("!!document.querySelector('.restricted')")
        check("02 RM has no Settings menu item; direct link shows Access restricted", not any('Settings' in n for n in nav) and restricted, str(nav))
        # 9 password request from sign-in page (real + unknown -> same message)
        await logout()
        msgs=[]
        for ident in ['rm.thilan','nobody@x.com']:
            await pg.click("#forgotBtn"); await W(300); await pg.fill("#fpId", ident); await pg.click("#fpGo"); await W(300); msgs.append(await pg.inner_text("#fpMsg")); await pg.click(".modal [data-close]"); await W(300)
        check("15a Forgot Password gives the same generic message for known and unknown accounts", msgs[0]==msgs[1] and 'If an active account matches' in msgs[0], msgs[0][:80])
        await login('admin')
        badge = await pg.evaluate("(document.querySelector('[data-route=\"admin-settings\"] .nav-badge')||{}).textContent||''")
        await tab('passwords'); prow = await pg.evaluate("[...document.querySelectorAll('#pwTable tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' '))")
        if SERVER_URL:
            await pg.screenshot(path="s-passwords.png", full_page=True)
            await pg.click("[data-pwtmp]"); await W(400); await pg.click(".modal [data-act='yes']"); await W(1200)
            temp = await pg.inner_text("#tpVal"); tmsg = await pg.inner_text(".modal"); await pg.click(".modal [data-close]"); await W(800); await clear()
            await pg.goto(URL+"#dashboard"); await W(600); await tab('passwords'); st = await D("DB.settings.pwRequests.map(r=>r.status)")
            import urllib.request, json as _j
            rq = urllib.request.Request(URL+"api/login", data=_j.dumps({"username":"rm.thilan","password":temp}).encode(), headers={"Content-Type":"application/json","X-BDCC":"1"})
            lg = _j.loads(urllib.request.urlopen(rq).read())
            check("15b request reviewed: Settings badge; Admin issues a one-time password (shown once, never by email/SMS); request Completed; it works and forces a change", badge=='1' and len(prow)==1 and 'Thilan' in prow[0] and len(temp)==19 and 'Shown only once' in tmsg and st==['Completed'] and lg.get('mustChange') is True and 'state' not in lg, f"badge={badge} {st} must={lg.get('mustChange')}")
        else:
            await pg.click("[data-pwok]"); await W(600); await clear()
            st = await D("DB.settings.pwRequests.map(r=>r.status)")
            dis = await pg.evaluate("[...document.querySelectorAll('#pwTable button')].filter(b=>b.innerText.includes('Send Secure Reset Link')).map(b=>b.disabled)")
            await pg.screenshot(path="s-passwords.png", full_page=True)
            check("15b request reviewed: Settings badge, Pending → Approved, reset link not faked (button disabled)", badge=='1' and len(prow)==1 and 'Thilan' in prow[0] and st==['Approved'] and dis==[True], f"badge={badge} {st} {dis}")
        # 5 notification template edit + preview + test
        await tab('notifications'); await pg.click("[data-nted='lead_reminder']"); await W(500)
        await pg.fill("#ntTitle", "Leads due today — please update"); await pg.click("[data-pv='sms']"); await W(200)
        sms = await pg.inner_text("#ntPrev"); await pg.screenshot(path="s-template.png")
        await pg.click("[data-var='dealer_name']"); await W(100)
        await pg.click("#ntTest"); await W(400); await pg.click("#ntSave"); await W(600); await clear()
        tpl = await D("[DB.settings.templates.find(t=>t.key==='lead_reminder').title, DB.settings.templates.find(t=>t.key==='lead_reminder').body.includes('{{dealer_name}}'), DB.notifs.filter(n=>n.test).length]")
        bell = await pg.inner_text("#bellDot")
        await pg.click("#bellBtn"); await W(400); bellt = await pg.inner_text("#notifDD"); await pg.keyboard.press("Escape")
        check("05 template edited, variable inserted, SMS preview with example values, test delivered to the bell", tpl[0]=='Leads due today — please update' and tpl[1] and tpl[2]==1 and 'Nimal Perera' in sms and 'SMS part' in sms and 'Leads due today' in bellt, f"{tpl} bell={bell}")
        # 6/7 vehicle master
        await tab('vehicles'); k0 = await pg.evaluate("[...document.querySelectorAll('#stBody .kpi')].map(k=>k.innerText.replace(/\\s+/g,' '))")
        await pg.click("#vmAdd"); await W(500)
        await pg.fill("#vmChassis", "luyjb2yj0ta 099001"); await pg.click("#vmColour"); await W(200); await pg.click(".menu-pop .dd-item >> nth=1"); await W(200)
        await pg.fill("#vmReg", "cab-1234"); await pg.click("#vmSave"); await W(700); await clear()
        nv = await D("DB.vehicles.find(v=>v.chassis==='LUYJB2YJ0TA099001')")
        await pg.click("#vmAdd"); await W(500); await pg.fill("#vmChassis", "LUYJB2YJ0TA099001"); await pg.click("#vmColour"); await W(200); await pg.click(".menu-pop .dd-item >> nth=0"); await W(200); await pg.click("#vmSave"); await W(400)
        dup = await pg.evaluate("document.querySelector('[data-field=chassis] .field-err').textContent")
        await pg.fill("#vmChassis", "LUYJB2YJ0TA0990OI"); await pg.click("#vmSave"); await W(300); bad = await pg.evaluate("document.querySelector('[data-field=chassis] .field-err').textContent")
        await pg.click(".drawer [data-dclose]"); await W(400)
        if await pg.query_selector(".modal [data-act='yes']"): await pg.click(".modal [data-act='yes']"); await W(300)
        k1 = await pg.evaluate("[...document.querySelectorAll('#stBody .kpi')].map(k=>k.innerText.replace(/\\s+/g,' '))")
        check("06 new vehicle registered (VEH-0009, upper-cased, spaces removed, not allocated)", nv and nv['vno']=='VEH-0009' and nv['dealerId'] is None and nv['regNo']=='CAB-1234' and any('Available for Allocation 1' in k for k in k1), f"{nv and (nv['vno'],nv['chassis'])} {k1[2] if len(k1)>2 else k1}")
        check("07 duplicate chassis and wrong format are rejected", 'already registered' in dup and 'Chassis format' in bad, f"{dup} | {bad}")
        await pg.screenshot(path="s-vehicles.png", full_page=True)
        # 8 model + colour
        await tab('models'); await pg.fill("#brName","byd"); await pg.click("#brAdd"); await W(600); await clear()
        await pg.click("#mdAdd"); await W(500); bydId = await D("DB.brands.find(b=>b.name==='BYD').id")
        await pg.select_option("#mfBrand", bydId); await pg.fill("#mfModel","Dolphin"); await pg.fill("#mfComm","EV"); await pg.fill("#mfCode","DOL"); await pg.select_option("#mfCat","Hatchback"); await pg.click("#mfSave"); await W(600); await clear()
        await pg.click("#clAdd"); await W(500); await pg.fill("#cfName","Midnight Blue"); await pg.fill("#cfHex","#1E3A8A"); await pg.dispatch_event("#cfHex","input"); await pg.select_option("#cfFin","Pearl"); await pg.click("#cfSave"); await W(600); await clear()
        mc = await D("[DB.models.find(m=>m.model==='Dolphin') && DB.models.find(m=>m.model==='Dolphin').name, DB.colours.find(c=>c.name==='Midnight Blue') && DB.colours.find(c=>c.name==='Midnight Blue').finish]")
        await pg.screenshot(path="s-models.png", full_page=True)
        check("08 brand BYD, model Dolphin and colour Midnight Blue (Pearl) added", mc==['BYD Dolphin (EV)','Pearl'], str(mc))
        # 9 colour change propagates
        white = await D("DB.colours.find(c=>c.name==='White').id")
        await pg.click(f"[data-cled='{white}']"); await W(500); await pg.fill("#cfHex","#FFF7ED"); await pg.dispatch_event("#cfHex","input"); await pg.click("#cfSave"); await W(600); await clear()
        await pg.goto(URL+"#vehicle-allocation"); await W(1300)
        sw = await pg.evaluate("[...document.querySelectorAll('.vehicle-color')].find(x=>x.innerText.trim()==='White').querySelector('.color-swatch').style.background")
        check("09 editing a colour updates swatches across the app", 'rgb(255, 250, 244)' in sw or 'FFFAF4' in sw.upper() or '255, 250' in sw, sw)
        # 10-13 create RM user with dealers (one already assigned)
        await tab('users'); await pg.click("#usNew"); await W(600)
        await pg.fill("#cuName","Kasun Jayawardena"); await pg.fill("#cuEmail","kasun.j@company.lk"); await pg.click("#cuNext"); await W(400)
        un = await pg.input_value("#cuUser"); await pg.click("#cuNext"); await W(600)
        elite = await D("DB.dealers.find(d=>d.name==='Elite Motors').id")
        await pg.check(f".dp-scroll input[value='{elite}']"); await W(300)
        warn = await pg.evaluate("(document.querySelector('.dp-conf')||{}).innerText||''")
        await pg.screenshot(path="s-wizard-dealers.png")
        await pg.click("#cuNext"); await W(300); e3 = await pg.evaluate("[...document.querySelectorAll('.field-err')].map(e=>e.textContent).filter(Boolean)")
        await pg.fill("#cuWhy","Territory realignment"); await pg.check("#cuConf"); await pg.click("#cuNext"); await W(500)
        rev = await pg.inner_text(".wz-review")
        await pg.click("#cuNext"); await W(800); await clear()
        if SERVER_URL: await pg.wait_for_selector(".modal [data-act='no']", timeout=8000); await pg.click(".modal [data-act='no']"); await W(400)  # "Set up sign-in now?" → Later
        nr = await D(f"(()=>{{const r=DB.rms.find(x=>x.name==='Kasun Jayawardena'); return [r&&r.id, DB.dealers.find(d=>d.id==='{elite}').rmId===(r&&r.id), DB.assignments.filter(a=>a.dealerId==='{elite}').length, DB.users.some(u=>u.rmId===(r&&r.id)&&u.username==='{un}')]}})()")
        check("10/11/12 RM user created with step-by-step form; selecting an assigned dealer shows the reassignment warning and needs date, reason and confirmation", 'Dealer Already Assigned' in warn and 'Sumila' in warn and len(e3)>=1 and 'Selected' not in rev and 'Assigned Dealers' in rev and nr[0] and nr[1] and nr[2]==2 and nr[3], f"{nr} e3={e3[:2]} un={un}")
        await logout(); await login(un)
        md = await pg.evaluate("[...document.querySelectorAll('#dashBody .kpi')].map(k=>k.innerText.replace(/\\s+/g,' ')).filter(t=>t.includes('Assigned Dealers'))")
        sm = None
        await logout(); await login('rm.sumila'); sm = await pg.evaluate("[...document.querySelectorAll('#dashBody .kpi')].map(k=>k.innerText.replace(/\\s+/g,' ')).filter(t=>t.includes('Assigned Dealers'))")
        check("13 dashboards updated: new RM sees 1 dealer; previous RM now has 1 instead of 2", md and ' 1 ' in md[0]+' ' and sm and ' 1 ' in sm[0]+' ', f"{md} | {sm}")
        await logout(); await login('admin')
        # 14 admin user
        await tab('users'); await pg.click("#usNew"); await W(600)
        await pg.fill("#cuName","Dilini Fernando"); await pg.fill("#cuEmail","dilini@company.lk"); await pg.click("#cuNext"); await W(300)
        await pg.check("input[name=cuRole][value=admin]"); await W(200); await pg.fill("#cuUser",""); await pg.fill("#cuUser","admin.dilini"); await pg.click("#cuNext"); await W(500)
        await pg.click("#cuNext"); await W(300); need = await pg.evaluate("(document.querySelector('[data-field=adminconf] + .field-err, [data-field=adminconf] .field-err')||{}).textContent||''")
        await pg.check("#cuAdm"); await pg.click("#cuNext"); await W(400); await pg.click("#cuNext"); await W(800); await clear()
        if SERVER_URL:  # "Set up sign-in now?" → create the one-time password, which is shown once
            await pg.wait_for_selector(".modal [data-act='yes']", timeout=8000); await pg.click(".modal [data-act='yes']"); await pg.wait_for_selector("#tpVal", timeout=8000)
            adm_tmp = await pg.inner_text("#tpVal"); await pg.click(".modal [data-close]"); await W(500); await clear()
            check("14b new Admin gets a one-time password straight after creation", len(adm_tmp) == 19, adm_tmp[:4] + '…')
        adm = await D("DB.users.find(u=>u.username==='admin.dilini')")
        # last-admin guard
        await pg.click(f"[data-usm='{adm['id']}']"); await W(300); await pg.click(".menu-pop .dd-item:has-text('Deactivate account')"); await W(400); await pg.click(".modal [data-act='yes']"); await W(600); await clear()
        await pg.click("[data-usm='U-ADMIN']"); await W(300); await pg.click(".menu-pop .dd-item:has-text('Deactivate account')"); await W(400); await pg.click(".modal [data-act='yes']"); await W(600)
        guard = await pg.evaluate("[...document.querySelectorAll('.toast')].map(t=>t.innerText).join(' ')")
        mainst = await D("DB.users.find(u=>u.id==='U-ADMIN').status")
        check("14 Admin account created only after extra confirmation; last active Admin cannot be deactivated", 'confirm' in need.lower() and adm and adm['type']=='admin' and 'last active Admin' in guard and mainst=='active', f"{need} | {guard[:80]}")
        await clear(); await pg.screenshot(path="s-users.png", full_page=True)
        # 15c change password
        await pg.goto(URL+"#profile"); await W(1000)
        await pg.fill("#cpCur","wrong"); await pg.fill("#cpNew","short"); await pg.fill("#cpCon","shorx"); await pg.click("#cpGo"); await W(300)
        cperr = await pg.evaluate("[...document.querySelectorAll('#cpForm .field-err')].map(e=>e.textContent)")
        if SERVER_URL:
            from _env import TEST_PASSWORD
            await pg.fill("#cpCur","not-my-password"); await pg.fill("#cpNew","blue tractor sings at dawn 42"); await pg.fill("#cpCon","blue tractor sings at dawn 42"); await pg.click("#cpGo"); await W(700)
            wrong = await pg.evaluate("[...document.querySelectorAll('#cpForm .field-err')].map(e=>e.textContent).join(' ')")
            await pg.fill("#cpCur",TEST_PASSWORD); await pg.fill("#cpNew","blue tractor sings at dawn 42"); await pg.fill("#cpCon","blue tractor sings at dawn 42"); await W(100)
            lbl = await pg.inner_text("#cpLbl"); await pg.click("#cpGo"); await W(900); cpm = await pg.inner_text(".modal")
            await pg.click(".modal [data-close]"); await W(300)
            stored = await pg.evaluate("JSON.stringify(localStorage).includes('blue tractor')")
            import urllib.request, urllib.error, json as _j
            def trylogin(pw):
                try: urllib.request.urlopen(urllib.request.Request(URL+"api/login", data=_j.dumps({"username":"admin","password":pw}).encode(), headers={"Content-Type":"application/json","X-BDCC":"1"})); return 200
                except urllib.error.HTTPError as e: return e.code
            newok, oldok = trylogin("blue tractor sings at dawn 42"), trylogin(TEST_PASSWORD)
            check("15c Change Password: validation, wrong current password refused, strength meter, change takes effect (new works, old refused), nothing stored in the browser", cperr[0] == '' and '12' in cperr[1] and 'not match' in cperr[2] and 'not correct' in wrong and (lbl.startswith('Strong') or lbl.startswith('Good')) and 'Password changed' in cpm and not stored and newok == 200 and oldok == 401, f"{cperr} | {wrong} | {lbl} | new={newok} old={oldok} stored={stored}")
        else:
            await pg.fill("#cpCur","Demo@2026"); await pg.fill("#cpNew","blue tractor sings at dawn 42"); await pg.fill("#cpCon","blue tractor sings at dawn 42"); await W(100)
            lbl = await pg.inner_text("#cpLbl"); await pg.click("#cpGo"); await W(500); cpm = await pg.inner_text(".modal")
            await pg.click(".modal [data-close]"); await W(300)
            stored = await pg.evaluate("JSON.stringify(localStorage).includes('blue tractor')")
            check("15c Change Password: validation, strength meter, success message, password never stored", 'not correct' in cperr[0] and '12' in cperr[1] and 'not match' in cperr[2] and lbl.startswith('Strong') or lbl.startswith('Good') and 'recorded' in cpm and not stored, f"{cperr} {lbl} stored={stored}")
        # 17 activity log
        await tab('activity'); cats = await pg.evaluate("[...document.querySelectorAll('#alCat option')].map(o=>o.value)")
        acts = await D("DB.activity.map(a=>a.action)")
        need_acts = ['Cut-off time changed','Reporting policy changed','Cut-off extension granted','Notification template edited','Vehicle registered','Vehicle model created','Vehicle colour changed','Vehicle brand added','User account created','RM reassigned','Account deactivated','Password reset requested','Password reset approved','Password change requested']
        if SERVER_URL: need_acts = [{'Password reset approved': 'Temporary password issued', 'Password change requested': 'Password changed'}.get(x, x) for x in need_acts]
        missing=[a for a in need_acts if a not in acts]
        await pg.select_option("#alCat","Password Requests"); await W(400); pr = await pg.evaluate("document.querySelectorAll('#alTable tbody tr').length")
        async with pg.expect_download() as dl: await pg.click("#alExp")
        f = await dl.value; await f.save_as("activity.xlsx"); ws = openpyxl.load_workbook("activity.xlsx").active
        check("17 all administrative changes in the read-only Activity Log; category filter; Excel export", not missing and pr==(3 if SERVER_URL else 2) and ws.max_row==(4 if SERVER_URL else 3) and 'Reporting Settings' in cats, f"missing={missing} pr={pr} rows={ws.max_row}")
        pwleak = await pg.evaluate("JSON.stringify(localStorage).includes('Demo@2026')")
        check("security: no password text stored in the browser", not pwleak, str(pwleak))
        # 16 historical records unchanged / 18 persistence
        await pg.reload(); await W(1500)
        per = await D(f"[DB.settings.reporting.length, DB.settings.templates.find(t=>t.key==='lead_reminder').title, DB.vehicles.length, DB.leads['{A}']['2026-12-20'].c, DB.leads['{A}']['2026-12-20'].timing, DB.colours.length]")
        check("16/18 settings and records persist after refresh; earlier lead record unchanged", per==[2,'Leads due today — please update',9,4,'ontime',5], str(per))
        # 19 light/dark
        await tab('notifications'); await pg.evaluate("document.documentElement.setAttribute('data-theme','light')"); await W(300); await pg.screenshot(path="s-notif-light.png", full_page=True)
        await tab('models'); await pg.screenshot(path="s-models-light.png", full_page=True)
        # mobile tab selector
        m = await b.new_context(viewport={"width":390,"height":844}, is_mobile=True); mp = await m.new_page(); await env_time(mp, T13)
        st = await pg.evaluate("JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])))")
        await mp.goto(URL); await mp.evaluate(f"(s=>{{Object.entries(JSON.parse(s)).forEach(([k,v])=>localStorage.setItem(k,v))}})({st!r})"); await mp.reload(); await mp.wait_for_timeout(900)
        if True: await env_login(mp, 'admin'); await mp.wait_for_timeout(1300)
        await mp.goto(URL+"#admin-settings"); await mp.wait_for_timeout(1200); await mp.select_option("#stSel","users"); await mp.wait_for_timeout(600)
        mv = await mp.evaluate("[document.documentElement.scrollWidth, getComputedStyle(document.querySelector('.st-tabs')).display, getComputedStyle(document.querySelector('.st-tabsel')).display, !!document.querySelector('#usTable')]")
        await mp.screenshot(path="s-mobile.png")
        check("19 light mode renders; mobile uses a tab selector with no sideways scrolling", mv[0]<=390 and mv[1]=='none' and mv[2]=='block' and mv[3], str(mv))
        await m.close()
        print("ERRORS:", errs or "none"); print(f"{sum(1 for _,o in R if o)}/{len(R)} passed")
        await b.close()
asyncio.run(main())
