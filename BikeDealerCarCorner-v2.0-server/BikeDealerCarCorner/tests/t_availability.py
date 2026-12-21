import asyncio, sys, os, datetime as dt, csv, io, subprocess, openpyxl
from playwright.async_api import async_playwright
from _env import CHROME, WORKBOOK, DEFAULT_URL, SERVER_URL, env_login, env_time, env_mutate
URL = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_URL
WB = WORKBOOK
R = []
def check(n, ok, info=""): R.append(ok); print(("PASS " if ok else "FAIL ") + n + (f"  [{info}]" if info else ""), flush=True)
def T(day, hh, mm=0): return dt.datetime(2026, 12, day, hh, mm, tzinfo=dt.timezone(dt.timedelta(hours=5, minutes=30)))
HEAD = ['Reporting Date', 'Chassis Number', 'Model', 'Colour', 'Shipment Date', 'Delivered Date to Dealer', 'Dealer Name', 'RM Name', 'Current Status', 'Ageing from Shipment (days)', 'Ageing from Delivery (days)', 'Last Verified Date', 'Last Verified Time']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])
        pg = await (await b.new_context(viewport={"width": 1440, "height": 1000}, accept_downloads=True)).new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        W = lambda ms=450: pg.wait_for_timeout(ms)
        clear = lambda: pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
        D = lambda js: pg.evaluate(f"(()=>{{const DB=BDCC.data(); return {js}}})()")
        async def at(t): await env_time(pg, t); await pg.reload(); await W(1300); await clear()
        async def logout():
            await pg.click("#profileBtn"); await pg.click("#profileDD [data-logout]"); await W(300); await pg.click(".modal [data-act='yes']"); await W(500)
        async def login(u): await env_login(pg, u); await W(1400); await clear()
        async def verify(vid, yes, note=""):
            await pg.goto(URL + "#daily-verification"); await W(1200); await clear()
            if note: await pg.fill(f".dv-row[data-vid='{vid}'] .dv-note", note)
            await pg.click(f".dv-row[data-vid='{vid}'] [data-dv='{'yes' if yes else 'no'}']"); await W(700); await clear()
        async def table():
            return await pg.evaluate("""(()=>{const t=document.querySelector('#rpCard .rp-table'); if(!t) return {h:[],rows:[]};
              return {h:[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim()), rows:[...t.querySelectorAll('tbody > tr[data-key]')].map(tr=>[...tr.children].map(td=>td.innerText.replace(/\\s+/g,' ').trim()))};})()""")
        async def dl(sel, name):
            async with pg.expect_download() as d: await pg.click(sel)
            f = await d.value; await f.save_as(name); return f.suggested_filename
        await env_time(pg, T(18, 10)); await pg.goto(URL); await W(600); await login('admin')
        await pg.goto(URL + "#dealer-management"); await W(1000); await pg.click("[data-dm='import']"); await W(300)
        await pg.set_input_files("#wiFile", WB); await W(600); await pg.click("[data-wi='validate']"); await W(700); await pg.click("[data-wi='go']"); await W(800); await pg.click("#wiDone"); await W(700)
        ids = await D("""(()=>{const f=n=>DB.dealers.find(d=>d.name.startsWith(n)).id; const v=id=>DB.vehicles.find(x=>x.dealerId===id);
          const em=v(f('Elite Motors')), ak=v(f('AK Exotics')); return {vEM:em.id, chEM:em.chassis, shipEM:em.shipmentDate, arrEM:DB.allocations.find(a=>a.vehicleId===em.id).from, vAK:ak.id, chAK:ak.chassis, n:DB.vehicles.filter(x=>x.dealerId).length};})()""")
        await logout(); await login('rm.sumila'); await verify(ids['vEM'], True)
        await at(T(19, 18, 30)); await verify(ids['vEM'], False, "At workshop")
        await at(T(20, 10)); await logout(); await login('admin')
        await pg.goto(URL + "#vehicle-allocation"); await W(1300); await clear()
        await pg.click(f"[data-va-menu='{ids['vAK']}']"); await W(300); await pg.click(".menu-pop button:has-text('Remove from System')"); await W(400)
        await pg.fill("#rvDate", "2026-12-20"); await pg.select_option("#rvWhy", "Sold to customer"); await pg.click("#rvGo"); await W(900); await clear()
        await at(T(21, 9))
        # ---- checks ----
        await pg.goto(URL + "#reports-history"); await W(1300); await clear()
        tabs = await pg.evaluate("[...document.querySelectorAll('[data-rptab]')].map(b=>[b.dataset.rptab, !!b.querySelector('.rp-admin')])")
        check("Admin sees the new Vehicle Availability tab, marked Admin only", ['avail', True] in tabs and len(tabs) == 4, str(tabs))
        await pg.click("[data-rptab='avail']"); await W(800); await pg.select_option("#rpSize", "all"); await W(400)
        tb = await table(); await pg.screenshot(path="avail.png", full_page=True)
        check("columns in the requested order", tb['h'] == HEAD, str(tb['h']))
        c = {h: i for i, h in enumerate(tb['h'])}
        em = {r[0].split(' ')[0]: r for r in tb['rows'] if r[c['Chassis Number']] == ids['chEM']}
        ages = lambda day: (dt.date(2026, 12, day) - dt.date.fromisoformat(ids['shipEM'])).days
        g = lambda d: (em[d][c['Current Status']], em[d][c['Last Verified Date']], em[d][c['Last Verified Time']]) if d in em else None
        check("status for each date and last verification on or before that date", g('18-Dec-2026') == ('Available', '18-Dec-2026 Available', '10:00 AM') and g('19-Dec-2026') == ('Not Available', '19-Dec-2026 Not Available', '06:30 PM') and g('20-Dec-2026') == ('Not Verified', '19-Dec-2026 Not Available', '06:30 PM') and g('21-Dec-2026') == ('Pending Verification', '19-Dec-2026 Not Available', '06:30 PM'), str([g(x) for x in ('18-Dec-2026', '19-Dec-2026', '20-Dec-2026', '21-Dec-2026')]))
        check("rows start on the delivery date to the dealer (nothing earlier)", sorted(em) == ['18-Dec-2026', '19-Dec-2026', '20-Dec-2026', '21-Dec-2026'] and ids['arrEM'] == '2026-12-18', f"{sorted(em)} arrival={ids['arrEM']}")
        a21 = em['21-Dec-2026']
        check("ageing from shipment and from delivery as at each date, with age brackets", a21[c['Ageing from Delivery (days)']].startswith('3 d') and a21[c['Ageing from Shipment (days)']].startswith(f"{ages(21)} d") and em['18-Dec-2026'][c['Ageing from Delivery (days)']].startswith('0 d') and 'days' in a21[c['Ageing from Shipment (days)']], f"21-Dec ship={a21[c['Ageing from Shipment (days)']]} deliv={a21[c['Ageing from Delivery (days)']]} (expected ship {ages(21)})")
        ak = [r[0].split(' ')[0] for r in tb['rows'] if r[c['Chassis Number']] == ids['chAK']]
        check("removed vehicle stops the day before removal", '19-Dec-2026' in ak and '20-Dec-2026' not in ak, f"last={ak[0] if ak else None}")
        sw = await pg.evaluate("!!document.querySelector('#rpCard .vehicle-color .color-swatch') && !!document.querySelector('#rpCard .copy-btn')")
        check("colour swatch and copy-chassis button shown", sw)
        # Today snapshot
        await pg.select_option("#rpRange", "today"); await W(200); await pg.click("[data-rp='apply']"); await W(700); td = await table()
        chs = [r[c['Chassis Number']] for r in td['rows']]
        check("Date Range 'Today' gives one row per vehicle currently at a dealer", len(chs) == len(set(chs)) == ids['n'] - 1 and all(r[0].startswith('21-Dec-2026') for r in td['rows']), f"{len(chs)} rows, vehicles at dealers={ids['n'] - 1}")
        k = await pg.evaluate("[...document.querySelectorAll('#rpKpis .kpi')].map(k=>[k.querySelector('.kpi-label').innerText, (k.querySelector('[data-count]')||{}).dataset?.count])")
        check("summary cards: vehicles, available, not available, not verified, average shipment ageing", [x[0] for x in k] == ['Vehicles in View', 'Available', 'Not Available', 'Not Verified', 'Avg. Ageing from Shipment'] and k[0][1] == str(ids['n'] - 1), str(k))
        await pg.fill("#rpQ", ids['chEM'][-5:]); await pg.keyboard.press("Enter"); await W(700); sq = await table()
        check("search by chassis finds the vehicle", len(sq['rows']) == 1 and sq['rows'][0][c['Chassis Number']] == ids['chEM'], str(len(sq['rows'])))
        await pg.click("#rpFilters [data-rp='reset']"); await W(700)
        total = int((await pg.inner_text('#rpCount')).split()[0])
        fn = await dl("[data-rp='xlsx']", "avail.xlsx"); wb = openpyxl.load_workbook("avail.xlsx"); ws = wb['Report']
        hdr = [x.value for x in ws[6]]; data = [r for r in ws.iter_rows(min_row=7) if r[0].value not in (None, 'Total')]
        r0 = data[0]
        check("Excel: same headers, every record, dates as dates, ageing as numbers, chassis as text, status colours, frozen header", hdr == HEAD and len(data) == total and isinstance(r0[0].value, dt.datetime) and isinstance(r0[hdr.index('Ageing from Delivery (days)')].value, int) and r0[1].data_type == 's' and r0[1].number_format == '@' and len(ws.conditional_formatting) == 1 and ws.freeze_panes == 'C7' and ws['A1'].value.endswith('Vehicle Availability'), f"{fn} rows={len(data)}/{total}")
        lo = subprocess.run(["soffice", "--headless", "--convert-to", "csv", "--outdir", "lo", "avail.xlsx"], capture_output=True, text=True, timeout=120)
        check("Excel file opens in LibreOffice", os.path.exists("lo/avail.csv") and 'Vehicle Availability' in open("lo/avail.csv").read())
        await dl("[data-rp='csv']", "avail.csv"); rows = list(csv.reader(io.StringIO(open("avail.csv", encoding="utf-8-sig").read())))
        check("CSV: headers and every record", rows[0] == HEAD and len(rows) - 1 == total, str(len(rows) - 1))
        await pg.evaluate("() => { window.print = () => { window.dispatchEvent(new Event('beforeprint')); window.__pr = document.querySelectorAll('#rpPrint tbody tr').length; window.__h = document.querySelector('#rpPrint h1').innerText; }; }")
        await pg.click("[data-rp='print']"); await W(500); pr = await pg.evaluate("[window.__pr, window.__h]")
        check("Print: every record", pr == [total, 'Vehicle Availability'], str(pr))
        # RM cannot see it, even via saved state
        await logout(); await login('rm.thilan'); await pg.goto(URL + "#reports-history"); await W(1200)
        rt = await pg.evaluate("[...document.querySelectorAll('[data-rptab]')].map(b=>b.dataset.rptab)")
        k2 = await pg.evaluate("Object.keys(sessionStorage).find(x=>x.startsWith('bdcc.rp.'))")
        await pg.evaluate(f"(()=>{{const s=JSON.parse(sessionStorage.getItem('{k2}')); s.tab='avail'; sessionStorage.setItem('{k2}', JSON.stringify(s));}})()")
        await pg.goto(URL + "#dashboard"); await W(800); await pg.goto(URL + "#reports-history"); await W(1200)
        on = await pg.evaluate("document.querySelector('[data-rptab].on').dataset.rptab")
        check("RMs do not get the Vehicle Availability report, even with a saved tab", rt == ['leads', 'verif'] and on == 'leads', f"{rt} {on}")
        print("ERRORS:", errs or "none"); print(f"{sum(R)}/{len(R)} passed"); await b.close()
asyncio.run(main())
