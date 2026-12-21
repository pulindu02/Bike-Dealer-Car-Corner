import asyncio, sys, datetime as dt, csv, io, subprocess, os, openpyxl
from playwright.async_api import async_playwright
from _env import CHROME, WORKBOOK, DEFAULT_URL, SERVER_URL, env_login, env_time, env_mutate
URL = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_URL
WB = WORKBOOK
R = []
def check(n, ok, info=""): R.append(ok); print(("PASS " if ok else "FAIL ") + n + (f"  [{info}]" if info else ""), flush=True)
def T(day, hh, mm=0): return dt.datetime(2026, 12, day, hh, mm, tzinfo=dt.timezone(dt.timedelta(hours=5, minutes=30)))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])
        ctx = await b.new_context(viewport={"width": 1440, "height": 1000}, accept_downloads=True); pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        W = lambda ms=450: pg.wait_for_timeout(ms)
        clear = lambda: pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
        D = lambda js: pg.evaluate(f"(()=>{{const DB=BDCC.data(); return {js}}})()")
        async def at(t): await env_time(pg, t); await pg.reload(); await W(1300); await clear()
        async def logout():
            await pg.click("#profileBtn"); await pg.click("#profileDD [data-logout]"); await W(300); await pg.click(".modal [data-act='yes']"); await W(500)
        async def login(u): await env_login(pg, u); await W(1400); await clear()
        async def lead_today(did, n):
            await pg.goto(URL + "#lead-management"); await W(1100); await clear()
            if n == 0:
                await pg.click(f".lm-row[data-did='{did}'] [data-lm='zero']"); await W(400); await pg.click(".modal [data-act='yes']"); await W(600)
            else:
                await pg.fill(f".lm-row[data-did='{did}'] .lm-in", str(n)); await pg.click(f".lm-row[data-did='{did}'] [data-lm='save']"); await W(600)
            await clear()
        async def lead_past(did, day, n):
            await pg.goto(URL + "#lead-management"); await W(1100); await clear()
            if not await pg.query_selector(f"[data-cell='{did}|{day}']"):
                b2 = await pg.query_selector("[data-lv='matrix']")
                if b2: await b2.click(); await W(500)
            await pg.click(f"[data-cell='{did}|{day}']"); await W(500)
            await pg.fill("#leN", str(n)); await pg.click("#leSave"); await W(600)
            if await pg.query_selector(".modal [data-act='yes']"): await pg.click(".modal [data-act='yes']"); await W(600)
            await clear()
        async def verify(vid, yes, note=""):
            await pg.goto(URL + "#daily-verification"); await W(1200); await clear()
            if note: await pg.fill(f".dv-row[data-vid='{vid}'] .dv-note", note); await W(200)
            await pg.click(f".dv-row[data-vid='{vid}'] [data-dv='{'yes' if yes else 'no'}']"); await W(700); await clear()
        async def reports(tab=None):
            await pg.goto(URL + "#reports-history"); await W(1300); await clear()
            if tab: await pg.click(f"[data-rptab='{tab}']"); await W(700)
        async def msel(kind, labels):
            await pg.click(f"[data-msel='{kind}']"); await W(300)
            await pg.click("#rpPop [data-pa='none']")
            for l in labels: await pg.click(f"#rpPop .rp-opt:has-text('{l}') input")
            await pg.click("#rpPop [data-pa='done']"); await W(200)
        async def apply(): await pg.click("[data-rp='apply']"); await W(600)
        async def reset(): await pg.click("#rpFilters [data-rp='reset']"); await W(600)
        async def set_size_all(): await pg.select_option("#rpSize", "all"); await W(400)
        async def table():
            return await pg.evaluate("""(()=>{const t=document.querySelector('.rp-table:not(.rp-sumtable)'); if(!t) return {h:[],rows:[]};
              const r1=[...t.querySelectorAll('thead tr.rp-h1 > th')]; const r2=[...t.querySelectorAll('thead tr.rp-h2 > th')]; const h=[];
              r1.forEach(th=>{ if(th.classList.contains('rp-grp')){ for(let i=0;i<+th.colSpan;i++) h.push(r2.shift().textContent.trim()); } else h.push(th.textContent.trim()); });
              const rows=[...t.querySelectorAll('tbody > tr[data-key]')].map(tr=>[...tr.children].map(td=>td.innerText.replace(/\\s+/g,' ').trim()));
              return {h, rows};})()""")
        def col(tb, name):
            # map header name -> index in data row (header order = DOM order of non-group th, but two-head tables list row1 rowspans then row2)
            return tb['h'].index(name)
        # ---------- Day 1: 18 Dec 10:00 ----------
        await env_time(pg, T(18, 10)); await pg.goto(URL); await W(600); await login('admin')
        await pg.goto(URL + "#dealer-management"); await W(1000); await pg.click("[data-dm='import']"); await W(300)
        await pg.set_input_files("#wiFile", WB); await W(600); await pg.click("[data-wi='validate']"); await W(700); await pg.click("[data-wi='go']"); await W(800); await pg.click("#wiDone"); await W(700)
        ids = await D("""(()=>{const f=n=>DB.dealers.find(d=>d.name.startsWith(n)).id; const v=id=>DB.vehicles.find(x=>x.dealerId===id).id;
          const o={EM:f('Elite Motors'),FR:f('Fusion Rides'),NX:f('Nexgen'),AK:f('AK Exotics'),AS:f('Asiri')}; o.vEM=v(o.EM); o.vFR=v(o.FR); o.vNX=v(o.NX); o.vAK=v(o.AK);
          o.arrEM=DB.allocations.find(a=>a.vehicleId===o.vEM).from; o.arrFR=DB.allocations.find(a=>a.vehicleId===o.vFR).from; o.arrAK=DB.allocations.find(a=>a.vehicleId===o.vAK).from; o.arrNX=DB.allocations.find(a=>a.vehicleId===o.vNX).from;
          o.thilan=DB.rms.find(r=>r.name==='Thilan').id; o.sumila=DB.rms.find(r=>r.name==='Sumila').id; o.uThilan=DB.users.find(u=>u.username==='rm.thilan').id; return o;})()""")
        print("ids", ids)
        await logout(); await login('rm.sumila')
        await lead_today(ids['EM'], 5); await verify(ids['vEM'], True)
        # ---------- Day 2: 19 Dec 18:30 (after the 6 PM cut-off) ----------
        await at(T(19, 18, 30))
        await lead_today(ids['EM'], 3); await verify(ids['vEM'], False, "Vehicle at workshop for service")
        # ---------- Day 3: 20 Dec 10:00 ----------
        await at(T(20, 10)); await logout(); await login('admin')
        # reassign Elite Motors Sumila -> Thilan effective today
        await pg.goto(URL + "#admin-settings"); await W(900); await pg.click(".st-tab[data-st='users']"); await W(600)
        await pg.click(f"[data-usm='{ids['uThilan']}']"); await W(300); await pg.click(".menu-pop .dd-item:has-text('Manage assigned dealers')"); await W(600)
        await pg.check(f".dp-scroll input[value='{ids['EM']}']"); await W(300)
        await pg.fill("#mdWhy", "Territory realignment"); await pg.check("#mdConf"); await pg.click("#mdApply"); await W(700); await clear()
        # remove AK Exotics' vehicle from the system on 20 Dec
        await pg.goto(URL + "#vehicle-allocation"); await W(1300); await clear()
        await pg.click(f"[data-va-menu='{ids['vAK']}']"); await W(300); await pg.click(".menu-pop button:has-text('Remove from System')"); await W(400)
        await pg.fill("#rvDate", "2026-12-20"); await pg.select_option("#rvWhy", "Sold to customer"); await pg.click("#rvGo"); await W(900); await clear()
        # transfer Fusion Rides' vehicle to Nexgen 360 from 20 Dec (written straight into the stored data: the app has no transfer screen)
        await env_mutate(pg, f"""const a=doc.allocations.find(x=>x.vehicleId==='{ids['vFR']}' && !x.to); a.to='2026-12-20'; a.status='Transferred';
          doc.allocations.push({{id:'VA-9001', vehicleId:'{ids['vFR']}', chassis:a.chassis, dealerId:'{ids['NX']}', from:'2026-12-20', deliveryDate:'2026-12-20', to:null, status:'Active', remarks:'Transfer'}});
          doc.vehicles.find(v=>v.id==='{ids['vFR']}').dealerId='{ids['NX']}';""")
        await at(T(20, 12)); await logout(); await login('rm.thilan')
        await lead_today(ids['EM'], 0); await verify(ids['vNX'], True)
        # ---------- Day 4: 21 Dec 07:00 Admin moves the lead cut-off to 8:00 AM ----------
        await at(T(21, 7)); await logout(); await login('admin')
        await pg.goto(URL + "#admin-settings"); await W(1000); await pg.click(".st-tab[data-st='reporting']"); await W(600)
        await pg.fill("#rp_leadCutoff", "08:00"); await pg.dispatch_event("#rp_leadCutoff", "input")
        await pg.fill("#rp_remind1", "07:30"); await pg.dispatch_event("#rp_remind1", "input"); await pg.fill("#rp_remind2", "07:45"); await pg.dispatch_event("#rp_remind2", "input")
        await pg.click("#rpSave"); await W(700); await clear()
        cut = await D("DB.settings.reporting.map(x=>[x.from,x.leadCutoff])"); print("rules", cut)
        await at(T(21, 9)); await logout(); await login('rm.thilan')
        await lead_today(ids['EM'], 4); await lead_past(ids['EM'], '2026-12-19', 6); await verify(ids['vEM'], True)
        await logout(); await login('rm.sumila'); await lead_past(ids['FR'], '2026-12-19', 2)
        await logout(); await login('admin')
        # ================= CHECKS (21 Dec 09:00) =================
        await reports()
        tabs = await pg.evaluate("[...document.querySelectorAll('[data-rptab]')].map(b=>[b.dataset.rptab,b.classList.contains('on')])")
        nf = {}
        for t in ['leads', 'verif', 'avail', 'ontime']:
            await pg.click(f"[data-rptab='{t}']"); await W(700)
            nf[t] = await pg.evaluate("['#rpDate','#rpRange','[data-msel=dealers]','[data-msel=rms]','[data-msel=cities]','#rpQ','[data-rp=apply]','#rpFilters [data-rp=reset]','#rpChips','#rpCount'].every(s=>document.querySelector(s))")
        await pg.click("[data-rptab='leads']"); await W(700)
        check("01 Admin sees 4 report tabs, Daily Leads opens by default", [t for t, _ in tabs] == ['leads', 'verif', 'avail', 'ontime'] and tabs[0][1], str(tabs))
        check("03 every report has Date, Date Range, Dealer, RM, City, Search, Apply, Reset, active filters and record count", all(nf.values()), str(nf))
        # leads: Elite Motors
        await msel('dealers', ['Elite Motors']); await apply(); await set_size_all(); tb = await table()
        di, li, ci, si, ri, ti, mi = [col(tb, x) for x in ['Reporting Date', 'No. of Leads', 'Campaign Cumulative Leads', 'Reporting Status', 'Regional Manager', 'Submitted Time', 'Remarks']]
        em = {r[di].split(' ')[0]: r for r in tb['rows']}
        days = [r[di].split(' ')[0] for r in tb['rows']]
        g = lambda d: (em[d][li], em[d][ci], em[d][si], em[d][ri]) if d in em else None
        await pg.screenshot(path="leads-em.png", full_page=True)
        check("05 one row per reporting date (no duplicates), newest first, nothing before the first vehicle delivery", len(days) == len(set(days)) and days[0] == '21-Dec-2026' and days[-1] == await D(f"(()=>{{const d=new Date('{ids['arrEM']}T00:00:00Z'); return d.toLocaleDateString('en-GB',{{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}}).replace(/ /g,'-')}})()"), f"{days[0]}..{days[-1]} n={len(days)}")
        check("06/07 cumulative 5 → 11 → 11 → 15 after the 19-Dec correction (3 → 6); RM follows the reassignment; cumulative does not reset", g('18-Dec-2026') == ('5', '5', 'Submitted', 'Sumila') and g('19-Dec-2026') == ('6', '11', 'Submitted', 'Sumila') and g('20-Dec-2026') == ('0', '11', 'Zero Confirmed', 'Thilan') and g('21-Dec-2026') == ('4', '15', 'Submitted', 'Thilan'), f"{[g(x) for x in ['18-Dec-2026','19-Dec-2026','20-Dec-2026','21-Dec-2026']]}")
        before = [r for r in tb['rows'] if r[di].split(' ')[0] < '18-Dec-2026' and r[di].endswith('2026') and r[di].split(' ')[0][3:6] == 'Dec']
        check("08 zero leads show 0 / Zero Confirmed; missing days show — / Not Reported and do not add to the cumulative", em['20-Dec-2026'][li] == '0' and all(r[li] == '—' and r[si] == 'Not Reported' and r[ci] == '0' for r in tb['rows'] if r[di].split(' ')[0] not in ('18-Dec-2026','19-Dec-2026','20-Dec-2026','21-Dec-2026')), f"other rows: {[ (r[di][:11], r[li], r[si]) for r in tb['rows'][4:7]]}")
        check("07b correction keeps the first submission time (6:30 PM) and notes the correction", em['19-Dec-2026'][ti] == '06:30 PM' and 'Corrected 21-Dec-2026' in em['19-Dec-2026'][mi], f"{em['19-Dec-2026'][ti]} | {em['19-Dec-2026'][mi]}")
        k = await pg.evaluate("[...document.querySelectorAll('#rpKpis .kpi')].map(k=>[k.querySelector('.kpi-label').innerText, k.querySelector('[data-count]')?k.querySelector('[data-count]').dataset.count:k.querySelector('.kpi-na').innerText])")
        check("KPI: total 15 leads for the period (cumulatives never added), 1 zero, pending counted separately", k[0][1] == '15' and k[3][1] == '1', str(k))
        # date sync + single date keeps campaign cumulative
        await pg.fill("#rpDate", "2026-12-19"); await pg.dispatch_event("#rpDate", "change"); await W(300)
        rng = await pg.evaluate("document.querySelector('#rpRange').selectedOptions[0].textContent"); dirty = await pg.evaluate("!document.querySelector('#rpDirty').classList.contains('hidden')")
        await apply(); tb2 = await table(); meta = await pg.inner_text("#rpMeta")
        await pg.select_option("#rpRange", "7"); await W(300); dclr = await pg.input_value("#rpDate")
        check("04 choosing a Date switches the range to that single date (Apply needed); single date keeps campaign cumulative 11; choosing a range clears the Date", 'Single date' in rng and dirty and len(tb2['rows']) == 1 and tb2['rows'][0][ci] == '11' and '19-Dec-2026' in meta and dclr == '', f"{rng} rows={len(tb2['rows'])} {tb2['rows'][0][ci] if tb2['rows'] else ''} date={dclr!r}")
        await reset()
        # RM filter: Sumila sees Elite Motors only up to 19 Dec
        await msel('rms', ['Sumila']); await apply(); await set_size_all(); tb3 = await table()
        emS = [r[di].split(' ')[0] for r in tb3['rows'] if r[col(tb3, 'Dealer Business Name')].startswith('Elite Motors')]
        check("RM filter uses the RM on each date: Sumila's view has Elite Motors only up to 19-Dec", emS and emS[0] == '19-Dec-2026' and '20-Dec-2026' not in emS and all(r[col(tb3, 'Regional Manager')] == 'Sumila' for r in tb3['rows']), f"{emS[:3]}")
        await reset()
        # search by chassis
        chEM = await D(f"DB.vehicles.find(v=>v.id==='{ids['vEM']}').chassis")
        await pg.fill("#rpQ", chEM[-6:]); await pg.keyboard.press("Enter"); await W(700); tbq = await table()
        check("search by part of a chassis number finds that dealer's rows", tbq['rows'] and all(r[col(tbq, 'Dealer Business Name')].startswith('Elite Motors') for r in tbq['rows']), f"n={len(tbq['rows'])}")
        await reset()
        # ---------- verification ----------
        await pg.click("[data-rptab='verif']"); await W(700); await set_size_all(); tv = await table()
        vi = {x: col(tv, x) for x in ['Reporting Date', 'Dealer Business Name', 'Chassis Number', 'Vehicle Arrival Date', 'Availability', 'Verified By', 'RM Remarks', 'Regional Manager', 'Verification Time']}
        chFR = await D(f"DB.vehicles.find(v=>v.id==='{ids['vFR']}').chassis"); chAK = await D(f"DB.vehicles.find(v=>v.id==='{ids['vAK']}').chassis")
        fr = [(r[vi['Reporting Date']].split(' ')[0], r[vi['Dealer Business Name']].split(' BDC')[0], r[vi['Regional Manager']]) for r in tv['rows'] if chFR in r[vi['Chassis Number']]]
        ak = [r[vi['Reporting Date']].split(' ')[0] for r in tv['rows'] if chAK in r[vi['Chassis Number']]]
        nx20 = [r for r in tv['rows'] if r[vi['Reporting Date']].startswith('20-Dec-2026') and r[vi['Dealer Business Name']].startswith('Nexgen')]
        em19 = [r for r in tv['rows'] if r[vi['Reporting Date']].startswith('19-Dec-2026') and r[vi['Dealer Business Name']].startswith('Elite')][0]
        frd = {d: (n, rm) for d, n, rm in fr}
        firstAK = min(ak, key=lambda s: dt.datetime.strptime(s, '%d-%b-%Y'))
        check("09 verification rows start on the vehicle's arrival date at the dealer", dt.datetime.strptime(firstAK, '%d-%b-%Y').strftime('%Y-%m-%d') == ids['arrAK'], f"first={firstAK} arrival={ids['arrAK']}")
        check("10 movements: transferred vehicle shows Fusion Rides / Sumila up to 19-Dec and Nexgen 360 / Thilan from 20-Dec; removed vehicle stops on 19-Dec; Nexgen has 2 rows on 20-Dec", frd.get('19-Dec-2026') == ('Fusion Rides', 'Sumila') and frd.get('20-Dec-2026') == ('Nexgen 360', 'Thilan') and frd.get('21-Dec-2026') == ('Nexgen 360', 'Thilan') and '20-Dec-2026' not in ak and '19-Dec-2026' in ak and len(nx20) == 2, f"FR19={frd.get('19-Dec-2026')} FR20={frd.get('20-Dec-2026')} AKlast={max(ak, key=lambda s: dt.datetime.strptime(s, '%d-%b-%Y'))} NX20={len(nx20)}")
        check("verification row shows Not Available, verifier, time and RM remarks from Daily Verification", 'Not Available' in em19[vi['Availability']] and em19[vi['Verified By']] == 'Sumila' and em19[vi['Verification Time']] == '06:30 PM' and 'workshop' in em19[vi['RM Remarks']], f"{em19[vi['Availability']]} {em19[vi['Verified By']]} {em19[vi['Verification Time']]} {em19[vi['RM Remarks']]}")
        sw = await pg.evaluate("!!document.querySelector('.rp-table .vehicle-color .color-swatch') && !!document.querySelector('.rp-table .copy-btn') && getComputedStyle(document.querySelector('.rp-table .chassis')).fontFamily.includes('Mono')")
        check("colour swatches, monospaced chassis and copy button shown", sw)
        await pg.screenshot(path="verif.png", full_page=False)
        # ---------- on-time ----------
        await pg.click("[data-rptab='ontime']"); await W(800); await set_size_all(); to = await table()
        oi = {x: col(to, x) for x in ['Reporting Date', 'Dealer Business Name', 'Lead Reporting Cut-off', 'Actual Lead Submission Time', 'Lead Reporting Status', 'Verification Reporting Status', 'Overall Reporting Status', 'Remarks', 'Vehicles Verified']}
        row = lambda n, d: next((r for r in to['rows'] if r[oi['Dealer Business Name']].startswith(n) and r[oi['Reporting Date']].startswith(d)), None)
        st = lambda r: (r[oi['Lead Reporting Cut-off']], r[oi['Lead Reporting Status']], r[oi['Verification Reporting Status']], r[oi['Overall Reporting Status']])
        e18, e19, e20, e21 = [row('Elite', f'{d}-Dec-2026') for d in (18, 19, 20, 21)]
        check("11 on-time: 18-Dec On Time/On Time = Fully On Time; 19-Dec Late/Late = Late; 20-Dec On Time + missing check = Incomplete; 21-Dec Late lead (8 AM cut-off) + on-time check = Late", st(e18) == ('6:00 PM', 'On Time', 'On Time', 'Fully On Time') and st(e19) == ('6:00 PM', 'Late', 'Late', 'Late') and st(e20) == ('6:00 PM', 'On Time', 'Overdue', 'Incomplete') and st(e21) == ('8:00 AM', 'Late', 'On Time', 'Late'), f"{[st(x) for x in (e18, e19, e20, e21)]}")
        check("12 the 21-Dec cut-off change did not alter 18–20 Dec deadlines or statuses", st(e18)[0] == st(e19)[0] == st(e20)[0] == '6:00 PM' and e19[oi['Actual Lead Submission Time']].startswith('06:30 PM'), e19[oi['Actual Lead Submission Time']])
        f19 = row('Fusion', '19-Dec-2026')
        check("19 a lead entered on a later date is Late and noted", f19[oi['Lead Reporting Status']] == 'Late' and 'Entered later, on 21-Dec-2026' in f19[oi['Remarks']] and 'on 21-Dec-2026' in f19[oi['Actual Lead Submission Time']], f"{f19[oi['Lead Reporting Status']]} | {f19[oi['Remarks']][:70]}")
        n20 = row('Nexgen', '20-Dec-2026')
        nkey = await pg.evaluate("[...document.querySelectorAll('.rp-table tbody tr[data-key]')].find(t=>t.innerText.includes('Nexgen')&&t.innerText.includes('20-Dec-2026')).dataset.key")
        await pg.click(f"[data-rpx='{nkey}']"); await W(400)
        mini = await pg.evaluate("[...document.querySelectorAll('.rp-sub .rp-mini tbody tr')].map(t=>t.innerText.replace(/\\s+/g,' '))")
        await pg.screenshot(path="ontime-expanded.png", full_page=False)
        check("18 multi-vehicle dealer shows 1/2 vehicles verified, Overdue, and expands to each vehicle's timestamp", n20[oi['Vehicles Verified']] == '1/2' and n20[oi['Verification Reporting Status']] == 'Overdue' and len(mini) == 2 and any('On Time' in m for m in mini) and any('Overdue' in m for m in mini), f"{n20[oi['Vehicles Verified']]} {mini}")
        heads = await pg.evaluate("[...document.querySelectorAll('.rp-table th.rp-grp')].map(t=>t.innerText.trim())")
        check("grouped headers: Lead Reporting / Daily Verification", heads == ['LEAD REPORTING', 'DAILY VERIFICATION'] or heads == ['Lead Reporting', 'Daily Verification'], str(heads))
        # compliance cross-check against the table
        lead_ob = [r for r in to['rows'] if r[oi['Lead Reporting Status']] not in ('—', 'Not Applicable', 'Pending')]
        lead_on = [r for r in lead_ob if r[oi['Lead Reporting Status']] == 'On Time']
        kk = await pg.evaluate("[...document.querySelectorAll('#rpKpis .kpi')].map(k=>[k.querySelector('.kpi-label').innerText, k.querySelector('[data-count]')?k.querySelector('[data-count]').dataset.count:k.querySelector('.kpi-na').innerText, k.querySelector('.kpi-desc').innerText])")
        exp_lead = round(len(lead_on) / len(lead_ob) * 100, 1) if lead_ob else None
        check("21 Lead On-Time % = on-time ÷ deadline-passed obligations (Not Applicable excluded)", abs(float(kk[0][1]) - exp_lead) < 0.05 and f"{len(lead_on)} of {len(lead_ob)}" in kk[0][2], f"{kk[0]} expected {exp_lead} ({len(lead_on)}/{len(lead_ob)})")
        vk = kk[1][2]; today_veh = sum(int(r[oi['Vehicles Verified']].split('/')[1]) for r in to['rows'] if r[oi['Reporting Date']].startswith('21-Dec-2026') and r[oi['Vehicles Verified']] != '—')
        all_veh = sum(int(r[oi['Vehicles Verified']].split('/')[1]) for r in to['rows'] if r[oi['Vehicles Verified']] != '—')
        check("21b verification % counts vehicles, excludes today's not-yet-due checks (cut-off 6 PM)", f"of {all_veh - today_veh} finalised" in vk, f"{vk} all={all_veh} today={today_veh}")
        # RM summary click
        rmsum = await pg.evaluate("[...document.querySelectorAll('.rp-sumtable tbody tr')].map(t=>t.innerText.replace(/\\s+/g,' '))")
        await pg.click(f"[data-rprm='{ids['thilan']}']"); await W(900); tt = await table()
        await pg.screenshot(path="ontime-rm.png", full_page=True)
        check("22 RM summary lists each RM; selecting Thilan filters the detailed report to Thilan's dates", len(rmsum) >= 4 and tt['rows'] and all(r[col(tt, 'Regional Manager')] == 'Thilan' for r in tt['rows']) and 'RM: Thilan' in await pg.inner_text('#rpChips'), f"{len(rmsum)} rows; detail n={len(tt['rows'])}")
        await reset()
        # ---------- table features ----------
        await pg.click("[data-rptab='leads']"); await W(700); await pg.select_option("#rpSize", "25"); await W(300)
        total = int((await pg.inner_text('#rpCount')).split()[0].replace(',', ''))
        shown = len((await table())['rows'])
        await pg.click("[data-rpsort='leads']"); await W(300); await pg.click("[data-rpsort='leads']"); await W(300); tb0 = await table(); top = tb0['rows'][0]; topLeads = top[col(tb0, 'No. of Leads')]
        await pg.click("[data-rp='cols']"); await W(300); await pg.click(".menu-pop .dd-item:has-text('City')"); await W(400); await pg.keyboard.press('Escape'); await W(200)
        hasCity = 'City' in (await table())['h']
        await pg.click("[data-rp='full']"); await W(300); full = await pg.evaluate("document.querySelector('#rpCard').classList.contains('rp-full')")
        sticky = await pg.evaluate("[getComputedStyle(document.querySelector('.rp-table thead th')).position, getComputedStyle(document.querySelector('.rp-table td.stk1')).position, getComputedStyle(document.querySelector('.rp-table td.stk2')).position]")
        await pg.screenshot(path="fullscreen.png"); await pg.keyboard.press('Escape'); await W(300); full2 = await pg.evaluate("document.querySelector('#rpCard').classList.contains('rp-full')")
        check("24 pagination 25 per page, sort by leads (highest first), hide a column, full screen + Esc, sticky header/date/dealer", shown == 25 and total > 25 and topLeads == '6' and not hasCity and full and not full2 and sticky == ['sticky', 'sticky', 'sticky'], f"shown={shown} total={total} top={top[:2]} city={hasCity} full={full}/{full2} {sticky}")
        await pg.click("[data-rp='cols']"); await W(300); await pg.click(".menu-pop .dd-item:has-text('City')"); await W(300); await pg.keyboard.press('Escape')
        # ---------- exports ----------
        async def dl(sel, name):
            async with pg.expect_download() as d: await pg.click(sel)
            f = await d.value; await f.save_as(name); return f.suggested_filename
        fn = await dl("[data-rp='xlsx']", "leads.xlsx")
        wb = openpyxl.load_workbook("leads.xlsx"); ws = wb['Report']
        hdr = [c.value for c in ws[6]]; data = [r for r in ws.iter_rows(min_row=7, values_only=True) if r[0] is not None and r[0] != 'Total']
        tot = [r for r in ws.iter_rows(min_row=7) if r[0].value == 'Total'][0]
        zero = [r for r in data if r[hdr.index('Reporting Status')] == 'Zero Confirmed']; miss = [r for r in data if r[hdr.index('Reporting Status')] == 'Not Reported']
        check("13 Excel: all matching records (not one page), title/period/filters/generated rows, frozen header, AutoFilter, conditional formatting, real dates, 0 vs blank kept, SUBTOTAL total", len(data) == total and ws['A1'].value.endswith('Daily Leads Report') and ws['A2'].value.startswith('Reporting period') and ws['A3'].value.startswith('Filters') and ws['A4'].value.startswith('Generated') and ws.freeze_panes == 'C7' and ws.auto_filter.ref and len(ws.conditional_formatting) >= 1 and isinstance(data[0][0], dt.datetime) and ws['A7'].number_format == 'dd\\-mmm\\-yyyy' and all(r[hdr.index('No. of Leads')] == 0 for r in zero) and all(r[hdr.index('No. of Leads')] is None for r in miss) and 'SUBTOTAL' in str(tot[hdr.index('No. of Leads')].value) and 'Summary' in wb.sheetnames, f"{fn} rows={len(data)} total={total} freeze={ws.freeze_panes} af={ws.auto_filter.ref} cf={len(ws.conditional_formatting)}")
        lo = subprocess.run(["soffice", "--headless", "--convert-to", "csv", "--outdir", "lo", "leads.xlsx"], capture_output=True, text=True, timeout=120)
        locsv = open("lo/leads.csv").read() if os.path.exists("lo/leads.csv") else ''
        check("Excel file opens in LibreOffice (independent spreadsheet app)", 'Daily Leads Report' in locsv and 'Zero Confirmed' in locsv, lo.stderr[-120:])
        fn2 = await dl("[data-rp='csv']", "leads.csv"); rows = list(csv.reader(io.StringIO(open("leads.csv", encoding="utf-8-sig").read())))
        check("CSV: header + every matching record; zero = 0, missing = empty", rows[0][0] == 'Reporting Date' and len(rows) - 1 == total and any(r[rows[0].index('No. of Leads')] == '0' for r in rows[1:]) and any(r[rows[0].index('No. of Leads')] == '' for r in rows[1:]), f"{fn2} {len(rows)-1}")
        await pg.click("[data-rptab='verif']"); await W(700)
        await dl("[data-rp='xlsx']", "verif.xlsx"); wv = openpyxl.load_workbook("verif.xlsx")['Report']; vh = [c.value for c in wv[6]]
        chc = wv.cell(row=7, column=vh.index('Chassis Number') + 1)
        check("Excel keeps chassis numbers as text", chc.data_type == 's' and chc.number_format == '@' and len(str(chc.value)) == 17, f"{chc.value} {chc.data_type} {chc.number_format}")
        await pg.click("[data-rptab='ontime']"); await W(700)
        await dl("[data-rp='xlsx']", "ontime.xlsx"); wo = openpyxl.load_workbook("ontime.xlsx")
        check("On-time Excel has grouped headers, RM summary and per-vehicle detail sheet", wo['Report']['E5'].value == 'Lead Reporting' and 'Vehicle Detail' in wo.sheetnames and any(r[0] == 'Regional Manager' for r in wo['Summary'].iter_rows(values_only=True)), str(wo.sheetnames))
        # print: all rows
        await pg.click("[data-rptab='leads']"); await W(700)
        await pg.evaluate("() => { window.print = () => { window.dispatchEvent(new Event('beforeprint')); window.__pr = document.querySelectorAll('#rpPrint tbody tr').length; window.__ph = document.querySelector('#rpPrint header').innerText; }; }")
        await pg.click("[data-rp='print']"); await W(500)
        pr = await pg.evaluate("[window.__pr, window.__ph]")
        await pg.emulate_media(media="print"); await pg.pdf(path="print.pdf", landscape=True); await pg.emulate_media(media="screen")
        check("Print Report prints every matching record with title, period, filters and generated time", pr[0] == total and 'Reporting period' in pr[1] and 'Filters' in pr[1] and 'Generated' in pr[1], f"{pr[0]} of {total}")
        await pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
        logn = await D("DB.activity.filter(a=>a.action==='Report exported').length")
        check("exports are recorded in the Activity Log", logn == 4, str(logn))
        # ---------- RM access ----------
        await logout(); await login('rm.thilan'); await reports()
        rtabs = await pg.evaluate("[...document.querySelectorAll('[data-rptab]')].map(b=>b.dataset.rptab)")
        ro = await pg.evaluate("[!!document.querySelector('.rp-ro'), document.querySelector('.rp-ro')?.innerText, !!document.querySelector('[data-msel=rms]')]")
        await pg.click("[data-msel='dealers']"); await W(300); opts = await pg.evaluate("[...document.querySelectorAll('#rpPop .rp-opt')].map(o=>o.innerText.split('\\n')[0])"); await pg.keyboard.press('Escape')
        mine = await D(f"DB.dealers.filter(d=>d.rmId==='{ids['thilan']}').map(d=>d.name).sort()")
        await set_size_all(); rt = await table(); names = set(r[col(rt, 'Dealer Business Name')].split(' BDC')[0] for r in rt['rows'])
        check("02/14 RM sees only Daily Leads + Daily Verification; RM filter is read-only with own name; dealer list = own dealers only", rtabs == ['leads', 'verif'] and ro[0] and 'Thilan' in ro[1] and not ro[2] and sorted(opts) == mine and names <= set(mine), f"{rtabs} {ro} opts={len(opts)} mine={len(mine)}")
        uid = await pg.evaluate("Object.keys(sessionStorage).find(k=>k.startsWith('bdcc.rp.'))")
        await pg.evaluate(f"(()=>{{const k='{uid}'; const s=JSON.parse(sessionStorage.getItem(k)); s.tab='ontime'; s.f.dealers=['{ids['AS']}']; sessionStorage.setItem(k, JSON.stringify(s));}})()")
        await reports(); t2 = await pg.evaluate("[document.querySelector('[data-rptab].on').dataset.rptab, document.querySelector('#rpChips').innerText]")
        await dl("[data-rp='xlsx']", "rm.xlsx"); wr = openpyxl.load_workbook("rm.xlsx")['Report']; rh = [c.value for c in wr[6]]
        rmd = set(r[rh.index('Dealer Business Name')] for r in wr.iter_rows(min_row=7, values_only=True) if r[0] not in (None, 'Total'))
        check("14b tampered saved filters cannot open On-Time or another RM's dealer; RM export contains own dealers only", t2[0] == 'leads' and 'Asiri' not in t2[1] and rmd <= set(mine) and 'Asiri Enterprises' not in rmd, f"{t2} export dealers={sorted(rmd)}")
        await pg.goto(URL + "#reports-exports"); await W(1200); alias = await pg.evaluate("location.hash")
        check("old Reports & Exports link opens Reports & History", alias == '#reports-history', alias)
        # light mode + phone
        await pg.evaluate("document.documentElement.setAttribute('data-theme','light')"); await pg.screenshot(path="rm-light.png", full_page=True)
        await pg.set_viewport_size({"width": 390, "height": 844}); await reports(); swd = await pg.evaluate("document.documentElement.scrollWidth"); await pg.screenshot(path="phone.png", full_page=True)
        check("phone layout has no sideways page scrolling (table scrolls inside its box)", swd <= 390, str(swd))
        await pg.set_viewport_size({"width": 1440, "height": 1000})
        await pg.reload(); await W(1300); keep = await pg.evaluate("document.querySelector('[data-rptab].on').dataset.rptab")
        print("ERRORS:", errs or "none"); print(f"{sum(R)}/{len(R)} passed"); await b.close()
asyncio.run(main())
