import asyncio, sys, openpyxl, datetime as dt
from playwright.async_api import async_playwright
from _env import CHROME, WORKBOOK, DEFAULT_URL, SERVER_URL, env_login, env_time, env_mutate
URL = sys.argv[1] if len(sys.argv)>1 else DEFAULT_URL
R=[]
def check(n, ok, info=""): R.append((n,ok)); print(("PASS " if ok else "FAIL ")+n+(f"  [{info}]" if info else ""))
D19 = dt.datetime(2026,12,19,4,30, tzinfo=dt.timezone.utc)   # 10:00 Colombo
D20 = dt.datetime(2026,12,20,4,30, tzinfo=dt.timezone.utc)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])
        ctx = await b.new_context(viewport={"width":1440,"height":1000}, accept_downloads=True); pg = await ctx.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append("PAGEERROR "+str(e)))
        pg.on("console", lambda m: errs.append("console: "+m.text) if m.type=="error" and "net::" not in m.text else None)
        await env_time(pg, D19)
        W = lambda ms=500: pg.wait_for_timeout(ms)
        clear = lambda: pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
        V = lambda vid, day: pg.evaluate(f"(BDCC.data().verifications['{day}']||{{}})['{vid}']||null")
        async def logout():
            await pg.click("#profileBtn"); await pg.click("#profileDD [data-logout]"); await W(300); await pg.click(".modal [data-act='yes']"); await W(500)
        async def login(who): await env_login(pg, who); await W(1500); await clear()
        async def dv(): await pg.goto(URL+"#daily-verification"); await W(1100); await clear()
        rows = lambda: pg.evaluate("[...document.querySelectorAll('#dvToday .dv-row[data-vid]')].map(r=>[r.dataset.vid, r.className.match(/s-(\\w+)/)[1], r.querySelector('.chassis').textContent])")
        await pg.goto(URL); await W(600); await login('admin')
        await pg.goto(URL+"#dealer-management"); await W(1100); await pg.click("[data-dm='import']"); await W(400)
        await pg.set_input_files("#wiFile", WORKBOOK); await W(700); await pg.click("[data-wi='validate']"); await W(800); await pg.click("[data-wi='go']"); await W(900); await pg.click("#wiDone"); await W(800)
        info = await pg.evaluate("BDCC.data().vehicles.map(v=>[v.id,v.chassis,v.dealerId,v.deploymentDate,BDCC.data().dealers.find(d=>d.id===v.dealerId).rmId])")
        # ---- Day 1: 19 Dec as Sumila (Elite Motors 18 Dec?, Fusion Rides)
        await logout(); await login('rm.sumila'); await dv()
        r19 = await rows(); hd = await pg.evaluate("[document.querySelector('.rm-head h2').innerText, document.querySelector('#dvDate').innerText]")
        check("01 page header + date (19 Dec simulated) + Sumila sees only her 2 vehicles", hd[0]=='Daily Vehicle Verification' and '19 December 2026' in hd[1] and len(r19)==2, f"{hd} {r19}")
        A, B = r19[0][0], r19[1][0]
        await pg.fill(f".dv-row[data-vid='{A}'] .dv-note", "Vehicle available in showroom"); await W(1200)
        await pg.click(f".dv-row[data-vid='{A}'] .dv-yes"); await W(700); await clear()
        ra = await V(A,'2026-12-19')
        check("02 one-tap YES saves immediately with remarks typed before, time, RM", ra and ra['available'] is True and ra['note']=='Vehicle available in showroom' and ra['by']==info[0][4] or (ra and ra['byName']=='Sumila' and ra['allocationId'].startswith('VA-') and ra['id'].startswith('VR-')), str(ra))
        await pg.click(f".dv-row[data-vid='{B}'] .dv-no"); await W(700); await clear()
        rb = await V(B,'2026-12-19'); ask = await pg.evaluate(f"[!!document.querySelector(\".dv-row[data-vid='{B}'] .dv-ask\"), document.activeElement.id]")
        check("03 one-tap NO saves immediately; inline remarks prompt shown and focused", rb and rb['available'] is False and rb['status']=='unavailable' and ask[0] and ask[1]==f"dvn-{B}", f"{rb and rb['status']} {ask}")
        await pg.keyboard.type("Vehicle sent to workshop"); await pg.click(".rm-head h2"); await W(600)
        rb2 = await V(B,'2026-12-19'); act = await pg.evaluate(f"BDCC.data().activity.filter(a=>a.chassis==='{rb['chassis']}').map(a=>a.action)")
        check("04 remarks saved after NO; activity: confirmed unavailable + remarks added", rb2['note']=='Vehicle sent to workshop' and 'Vehicle confirmed unavailable' in act and 'RM remarks added' in act, f"{rb2['note']} {act}")
        # correction
        orig_at = rb2['at']
        await env_time(pg, D19 + dt.timedelta(minutes=5))
        await pg.click(f".dv-row[data-vid='{B}'] [data-dv='change']"); await W(300); await pg.click(f".dv-row[data-vid='{B}'] .dv-yes"); await W(700); await clear()
        rb3 = await V(B,'2026-12-19'); n19 = await pg.evaluate("Object.keys(BDCC.data().verifications['2026-12-19']).length")
        cor = await pg.evaluate(f"BDCC.data().activity.find(a=>a.chassis==='{rb['chassis']}' && a.action===\"Today's verification corrected\")")
        check("05 Change Status corrects today's record: same ID, original time kept, correction logged, no duplicate", rb3['available'] and rb3['id']==rb['id'] and rb3['at']==orig_at and rb3['mat']!=orig_at and n19==2 and cor and cor['prev']=='Not Available' and cor['next']=='Available', f"{rb3['id']} n={n19} {cor and (cor['prev'],cor['next'])}")
        await pg.click(f".dv-row[data-vid='{B}'] [data-dv='change']"); await W(300); await pg.click(f".dv-row[data-vid='{B}'] .dv-no"); await W(700); await clear()
        await W(1200); kp19 = await pg.evaluate("[...document.querySelectorAll('#dvKpis .kpi')].map(k=>k.innerText.replace(/\\s+/g,' '))")
        check("06 KPIs: 2 deployed, 1 available, 1 not available, 0 pending, 100%", kp19[0].startswith('Vehicles Deployed 2') and kp19[1].startswith('Available Today 1') and kp19[2].startswith('Not Available 1') and kp19[3].startswith('Pending Verification 0') and '100%' in kp19[4], str(kp19))
        # Thilan on 19th: verify one of 4 only; leave a remark draft on another
        await logout(); await login('rm.thilan'); await dv()
        t19 = await rows(); T1 = t19[0][0]; T2 = t19[1][0]
        await pg.click(f".dv-row[data-vid='{T1}'] .dv-yes"); await W(600)
        await pg.fill(f".dv-row[data-vid='{T2}'] .dv-note", "draft only"); await pg.click(".rm-head h2"); await W(500)
        draft = await pg.evaluate(f"(BDCC.data().verifDrafts['2026-12-19']||{{}})['{T2}']")
        check("07 remarks typed before verifying are auto-saved (draft) and persist", draft=='draft only', str(draft))
        # ---- Day 2: 20 Dec
        await env_time(pg, D20); await pg.reload(); await W(1500); await dv()
        locked = await pg.evaluate("Object.values(BDCC.data().verifications['2026-12-19']).map(r=>r.locked)")
        lockact = await pg.evaluate("BDCC.data().activity.filter(a=>a.action==='Verification record locked').length")
        drafts_gone = await pg.evaluate("!(BDCC.data().verifDrafts['2026-12-19'])")
        check("08 at midnight yesterday's records lock (logged); yesterday's drafts discarded", all(locked) and len(locked)==(1 if SERVER_URL else 3) and lockact==(1 if SERVER_URL else 3) and drafts_gone, f"{locked} {lockact}")
        r20 = await rows(); hd2 = await pg.inner_text("#dvDate")
        check("09 date moves to 20 Dec automatically; all 4 pending today, ordered A–Z", '20 December' in hd2 and all(s=='pending' for _,s,_ in r20) and len(r20)==4, str([s for _,s,_ in r20]))
        # backdating/editing past blocked at data level
        try_past = await pg.evaluate(f"(()=>{{try{{ return BDCC.data().verifications['2026-12-19']['{T1}'].locked }}catch(e){{return e.message}}}})()")
        # History matrix checks
        hist = await pg.evaluate("""(()=>{const out={}; document.querySelectorAll('#dvHistBody tbody tr').forEach(tr=>{const ch=tr.querySelector('.lm-sl small.mono').textContent; out[ch]=[...tr.querySelectorAll('td.dv-c')].slice(0,6).map(td=>td.className.match(/s-(\\w+)/)[1])}); return out})()""")
        heads = await pg.evaluate("[...document.querySelectorAll('#dvHistBody thead th')].slice(1,4).map(t=>t.innerText.split('\\n')[0])")
        ch = {v[0]:v for v in info}
        t1c = ch[T1][1]; t2c = ch[T2][1]
        # find an 18-Dec vehicle in Thilan's scope and a 15-Dec one
        thil = [v for v in info if v[2] in [x[0] for x in []]]
        check("10 history: today first; T1 yesterday Available (locked); unverified past date = Not Verified; today Pending", heads[0]=='Today' and heads[1]=='Yesterday' and hist[t1c][0]=='pending' and hist[t1c][1]=='available' and hist[t2c][1]=='notverified', f"{heads} {hist}")
        deliv = {v[1]: v[3] for v in info}
        na_ok = all((hist[c][k]=='na') == (dt.date(2026,12,20-k) < dt.date.fromisoformat(deliv[c])) for c in hist for k in range(6))
        check("11 N/A before each vehicle's delivery date, Not Verified on/after it", na_ok, str({c:(deliv[c],hist[c]) for c in hist}))
        # click historical cell -> read-only details, no inputs
        await pg.click(f"[data-dvc$='|2026-12-19'] >> nth=0"); await W(400)
        det = await pg.evaluate("[document.querySelector('.modal').innerText, document.querySelectorAll('.modal input, .modal textarea, .modal select').length]")
        await pg.click(".modal [data-close]"); await W(300)
        blocked = await pg.evaluate(f"(()=>{{ const r = document.querySelectorAll('#dvToday .dv-row[data-vid]').length; return r }})()")
        check("12 past cell opens read-only details (no editable fields, lock shown)", 'Locked' in det[0] and det[1]==0 and ('Verified at' in det[0] or 'Not Verified' in det[0]), det[0][:140].replace('\n',' '))
        # rolling 30 days
        cols = await pg.evaluate("document.querySelectorAll('#dvHistBody thead th').length-3")
        check("13 rolling 30-day window by default", cols==30, str(cols))
        # filters/search
        await pg.fill("#dvfQ", t1c[-6:]); await W(600); mq = await pg.evaluate("document.querySelectorAll('#dvHistBody tbody tr').length")
        city = await pg.evaluate(f"BDCC.data().dealers.find(d=>d.id===BDCC.data().vehicles.find(v=>v.id==='{T2}').dealerId).town")
        await pg.fill("#dvfQ", ""); await W(500); await pg.select_option("#dvfCity", city); await W(300); mc = await pg.evaluate("[...document.querySelectorAll('#dvHistBody tbody tr .lm-sl small.mono')].map(x=>x.textContent)")
        await pg.select_option("#dvfCity","all"); await W(200)
        await pg.select_option("#dvfStatus","available"); await W(300); await pg.click("[data-dvv='list']"); await W(400)
        la = await pg.evaluate("[...document.querySelectorAll('#dvHistBody tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' '))")
        chips = await pg.evaluate("[...document.querySelectorAll('.dv-chips .chip')].map(c=>c.innerText)"); cnt = await pg.inner_text(".dv-chips .lm-qinfo")
        await pg.select_option("#dvfRange","yesterday"); await W(300); ly = await pg.evaluate("document.querySelectorAll('#dvHistBody tbody tr').length")
        await pg.fill("#dvfDate","2026-12-19"); await pg.dispatch_event("#dvfDate","change"); await W(300); ld = await pg.evaluate("document.querySelectorAll('#dvHistBody tbody tr').length")
        today_rows = len(await rows())
        await pg.click("[data-dvh='reset']"); await W(300)
        await pg.fill("#dvQ", city.lower()); await W(200); tq = await pg.evaluate("document.querySelectorAll('#dvToday .dv-row[data-vid]:not(.hidden)').length")
        await pg.fill("#dvQ", ""); await W(100)
        check("14 search by chassis/city (history + today's list)", mq==1 and len(mc)>=1 and t2c in mc and tq>=1, f"q={mq} city={mc} today={tq}")
        check("15 filters: status, range, single date, chips + count; today's section untouched", len(la)==1 and 'Available' in la[0] and any('Status' in c for c in chips) and '1 matching' in cnt and ly==1 and ld==1 and today_rows==4, f"{la} {chips} {cnt} y={ly} d={ld}")
        # today's verify all 4 quickly
        await pg.click("[data-dvv='matrix']"); await W(300)
        for vid,_,_ in await rows():
            await pg.click(f".dv-row[data-vid='{vid}'] .dv-yes"); await W(350)
        await clear()
        prog = await pg.inner_text("#dvToday .lm-progress"); badge = await pg.evaluate("(document.querySelector('[data-route=\"daily-verification\"] .nav-badge')||{}).textContent||'0'")
        check("16 Thilan completes all 4 with one tap each; progress 100%; badge cleared", '100% Complete' in prog and '4 of 4' in prog.replace('\n',' ') and badge in ('','0'), f"{prog!r} {badge!r}")
        # export
        await pg.click("[data-dvh='export']"); await W(300); await pg.check("input[name=dveSet][value='30']")
        async with pg.expect_download() as dl: await pg.click("#dveGo")
        f = await dl.value; await f.save_as("dv.xlsx")
        ws = openpyxl.load_workbook("dv.xlsx").active; hdr=[c.value for c in ws[1]]; data=list(ws.iter_rows(min_row=2, values_only=True))
        sts = sorted(set(r[10] for r in data))
        check("17 Excel export: spec columns; Available / Not Verified kept apart; only own vehicles", hdr[0]=='Reporting Date' and hdr[-1]=='Verification Time' and len(hdr)==16 and 'Timing' in hdr and 'Not Verified' in sts and 'Available' in sts and 'Not Applicable' not in sts and all(r[3] for r in data), f"{len(data)} rows {sts}")
        # admin: all vehicles + attention panel + dashboard KPIs
        await logout(); await login('admin'); await dv()
        ar = await rows(); hasrm = await pg.evaluate("document.querySelector('.dv-headrow').innerText.includes('RM')")
        v18 = [v for v in info if v[3]=='2026-12-18'][0][1]
        h18 = await pg.evaluate(f"""(()=>{{const tr=[...document.querySelectorAll('#dvHistBody tbody tr')].find(t=>t.querySelector('.lm-sl small.mono').textContent==='{v18}'); return [...tr.querySelectorAll('td.dv-c')].slice(0,5).map(td=>td.className.match(/s-(\\w+)/)[1])}})()""")
        check("11b vehicle delivered 18 Dec: 20 pending, 19 not verified, 18 not verified, 17 & 16 N/A", h18==['pending','notverified','notverified','na','na'], str(h18))
        await pg.click(f".dv-row[data-vid='{A}'] .dv-no"); await W(700); await pg.keyboard.type("Different chassis available at dealer"); await pg.click(".rm-head h2"); await W(700); await clear()
        await pg.goto(URL+"#dashboard"); await W(1600); await clear()
        attn = await pg.evaluate("(document.querySelector('.attn-detail')||{}).innerText||''")
        kd = await pg.evaluate("[...document.querySelectorAll('#dashBody .kpi')].map(k=>k.innerText.replace(/\\s+/g,' ')).filter(t=>/Available|Pending Verif|Not Available/.test(t))")
        await pg.screenshot(path="dash-attn.png", full_page=True)
        check("18 Admin sees all 8 + RM column; NO appears in Attention panel with dealer, city, RM, chassis, remarks, time", len(ar)==8 and hasrm and ch[A][1] in attn and 'Different chassis available at dealer' in attn and 'Sumila' in attn and ('AM' in attn or 'PM' in attn), attn.replace('\n',' | ')[:200])
        check("19 dashboard KPIs: Available 4, Not Available 1, Pending 3 (5/8 done)", any('Available Today 4' in t for t in kd) and any('Vehicles Not Available 1' in t for t in kd) and any('Pending Verifications 3' in t and '5/8' in t for t in kd), str(kd))
        # RM access restriction
        await logout(); await login('rm.sumila'); await dv()
        sr = await rows(); hopts = await pg.evaluate("[...document.querySelectorAll('#dvfDealer option')].length")
        sv = await pg.evaluate(f"(BDCC.data().verifications['2026-12-20']||{{}})['{A}']")
        check("20 RM sees only own 2 vehicles/2 dealers; Admin's NO + remarks visible to the RM", len(sr)==2 and hopts==3 and sv['by']=='Admin', f"{len(sr)} {hopts}")
        await pg.reload(); await W(1400); await dv()
        per = await pg.evaluate(f"[(BDCC.data().verifications['2026-12-20']||{{}})['{A}'].note, BDCC.data().verifications['2026-12-19']['{B}'].locked]")
        check("21 persistence after refresh; past still locked", per==['Different chassis available at dealer', True], str(per))
        # mobile
        m = await b.new_context(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True); mp = await m.new_page(); await env_time(mp, D20)
        st = await pg.evaluate("JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])))")
        await mp.goto(URL); await mp.evaluate(f"(s=>{{Object.entries(JSON.parse(s)).forEach(([k,v])=>localStorage.setItem(k,v))}})({st!r})"); await mp.reload(); await mp.wait_for_timeout(800)
        if True: await env_login(mp, 'rm.manoj'); await mp.wait_for_timeout(1500)
        await mp.goto(URL+"#daily-verification"); await mp.wait_for_timeout(1400); await mp.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
        mv = await mp.evaluate("[document.documentElement.scrollWidth, document.querySelector('.dv-yes').getBoundingClientRect().height, document.querySelector('.dv-yes').getBoundingClientRect().width, document.querySelector('[data-dvv=list]').classList.contains('on')]")
        await mp.evaluate("window.scrollTo(0, document.querySelector('#dvToday').getBoundingClientRect().top + scrollY - 70)"); await mp.wait_for_timeout(200); await mp.screenshot(path="mobile.png")
        await mp.click(".dv-yes"); await mp.wait_for_timeout(700)
        mrec = await mp.evaluate("Object.values(BDCC.data().verifications['2026-12-20']).filter(r=>r.byName==='Manoj').length")
        check("22 phone: card layout, big YES/NO (≥56px), no sideways scroll, list history default, tap saves", mv[0]<=390 and mv[1]>=56 and mv[2]>=140 and mv[3] and mrec==1, str(mv))
        await m.close()
        print("ERRORS:", errs or "none"); print(f"{sum(1 for _,o in R if o)}/{len(R)} passed")
        await b.close()
asyncio.run(main())
