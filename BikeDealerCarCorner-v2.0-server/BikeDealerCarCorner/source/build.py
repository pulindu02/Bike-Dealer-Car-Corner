"""Builds the web app from this folder (app.js, styles.css, car.webp, vendor/).

    python build.py server     -> ../server/public/        (the hosted multi-user version — deploy the server folder)
    python build.py cdn        -> ../standalone/index.html          (single file, no server; libraries from CDNs)
    python build.py offline    -> ../standalone/index-offline.html  (single file, no server, no internet needed)
    python build.py shared     -> ../standalone/shared/index.html   (brand-neutral single-file copy)
    python build.py all        -> all of the above
"""
import base64, os, sys, shutil
ROOT = os.path.dirname(os.path.abspath(__file__))
UP = os.path.dirname(ROOT)
J = lambda *p: os.path.join(ROOT, *p)
read = lambda *p: open(J(*p), encoding="utf-8").read()

FAVICON = ("%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%2308663E'/%3E%3Cstop offset='1' stop-color='%23F0440A'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23g)'/%3E%3Cpath d='M18 40h28M22 32l8-10h10l6 10' stroke='white' stroke-width='5' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")

def build(mode):
    css = read("styles.css")
    js = open(os.path.join(UP, "server", "shared", "sync-core.js"), encoding="utf-8").read() + "\n" + read("app.js")
    b64 = lambda p, t="image/webp": f"data:{t};base64," + base64.b64encode(open(J(*p), "rb").read()).decode()
    if mode == "offline":
        chart = "<script>\n" + read("vendor", "chart.umd.min.js") + "\n</script>"
        lucide = "<script>\n" + read("vendor", "lucide.min.js") + "\n</script>\n<script>\n" + read("vendor", "xlsx.full.min.js") + "\n</script>"
        fonts = "<style>@font-face{font-family:'Fraunces';src:url('" + b64(("vendor", "fraunces-latin-full-normal.woff2"), "font/woff2") + "') format('woff2');font-weight:100 900;font-display:swap}</style>"
    else:
        chart = '<script src="https://cdn.jsdelivr.net/npm/chart.js@4.6.3/dist/chart.umd.min.js" defer></script>'
        lucide = '<script src="https://cdn.jsdelivr.net/npm/lucide@1.94.0/dist/umd/lucide.min.js" defer></script>\n<script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js" defer></script>'
        fonts = ('<link rel="preconnect" href="https://fonts.googleapis.com" />\n'
                 '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n'
                 '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Manrope:wght@600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Fraunces:opsz,wght,SOFT,WONK@9..144,700..900,0..100,0..1&display=swap" />')
    neutral = mode == "shared"
    if neutral:
        sys.path.insert(0, ROOT); import brand_neutral as BN
        for a, b in BN.REPLACE: js = js.replace(a, b)
    logo_h = ""  # logo images removed; the app uses a text wordmark
    logo_r = ""
    page_title = "Bike Dealer Car Corner" if neutral else "BIKE DEALER CAR CORNER · Hayleys Mobility"
    brand_word = "Northlight Mobility" if neutral else "Hayleys Mobility"
    search_meta = ('<meta name="claude:search" content="A dealer vehicle-deployment and lead-monitoring web app for an electric-vehicle campaign. Sign in as an Admin or Regional Manager to see role-based dashboards with KPI cards, charts, filters, an operations table and daily verification and lead-submission forms. Dark aurora-style enterprise SaaS look with light mode; all data and the brand are fictional samples." />\n' if neutral else '')
    viewport = "width=device-width, initial-scale=1" if neutral else "width=device-width, initial-scale=1, viewport-fit=cover"
    car = b64(("car.webp",))
    favicon = "data:image/svg+xml," + FAVICON
    html = f"""<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="{viewport}" />
<title>{page_title}</title>
{search_meta}<meta name="description" content="BIKE DEALER CAR CORNER — Vehicle Deployment &amp; Lead Monitoring System. {brand_word} internal operations platform." />
<meta name="theme-color" content="#080F1A" />
<link rel="icon" href="{favicon}" />
<!--
  BIKE DEALER CAR CORNER · single-file frontend
  ───────────────────────────────────────────────────────────────────
  EXTERNAL CDN DEPENDENCIES (internet connection required for these; the index-offline.html build embeds them instead):
    1. Google Fonts  — Plus Jakarta Sans, Inter, Manrope, JetBrains Mono, Fraunces (wordmark)   (fonts.googleapis.com / fonts.gstatic.com)
    2. Chart.js 4.6.3 — interactive charts                                 (cdn.jsdelivr.net/npm/chart.js@4.6.3)
    3. Lucide 1.94.0  — icon set                                           (cdn.jsdelivr.net/npm/lucide@1.94.0)
    4. SheetJS 0.18.5 — Excel (.xlsx) import/export                         (cdn.jsdelivr.net/npm/xlsx@0.18.5)
  Everything else (CSS, JavaScript, the vehicle image) is embedded in this file. No logo images are used; the name is shown as a text wordmark.
  If the CDNs are unreachable the app still runs: system fonts are used, icons are hidden, charts show a notice and RM import/export falls back to CSV.

  SECURITY NOTE: sign-in and data are currently stored in the browser (LocalStorage).
  Connect the backend database and authentication before relying on it across devices or users.
-->
{fonts}
{chart}
{lucide}
<script>
  /* Apply saved theme before first paint (avoids a flash) */
  (function () {{ try {{ var t = JSON.parse(localStorage.getItem('bdcc.theme')); if (t !== 'light' && t !== 'dark') t = 'dark'; document.documentElement.setAttribute('data-theme', t); }} catch (e) {{}} }})();
</script>
<style>
{css}
</style>
</head>
<body>
<div id="root"></div>
<div class="toasts" id="toasts" aria-live="polite" aria-atomic="false"></div>
<div id="modalRoot"></div>
<noscript><p style="padding:24px;font-family:sans-serif">BIKE DEALER CAR CORNER requires JavaScript to run.</p></noscript>
<script>
/* Embedded brand and vehicle image assets */
window.BRAND_LOGOS = {{
  primary: "{logo_h}",
  secondary: "{logo_r}",
  car: "{car}"
}};
</script>
<script>
{js}
</script>
</body>
</html>
"""

    out = os.path.join(UP, "standalone", {"cdn": "index.html", "offline": "index-offline.html", "shared": os.path.join("shared", "index.html")}[mode])
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(html)
    out = os.path.relpath(out, UP)
    print(f"{out}: {len(html)//1024} KB")

def build_server():
    """The hosted version: separate files so the server can apply a strict Content-Security-Policy."""
    css = read("styles.css")
    js = open(os.path.join(UP, "server", "shared", "sync-core.js"), encoding="utf-8").read() + "\n" + read("app.js")
    car = "data:image/webp;base64," + base64.b64encode(open(J("car.webp"), "rb").read()).decode()
    pub = os.path.join(UP, "server", "public")
    if os.path.isdir(pub): shutil.rmtree(pub)
    os.makedirs(os.path.join(pub, "assets")); os.makedirs(os.path.join(pub, "vendor"))
    for f in ("chart.umd.min.js", "lucide.min.js", "xlsx.full.min.js"): shutil.copy(J("vendor", f), os.path.join(pub, "vendor", f))
    shutil.copy(J("vendor", "fraunces-latin-full-normal.woff2"), os.path.join(pub, "assets", "fraunces.woff2"))
    w = lambda rel, text: open(os.path.join(pub, rel), "w", encoding="utf-8").write(text)
    w("assets/app.css", "@font-face{font-family:'Fraunces';src:url('/assets/fraunces.woff2') format('woff2');font-weight:100 900;font-display:swap}\n" + css)
    w("assets/theme.js", "(function () { try { var t = JSON.parse(localStorage.getItem('bdcc.theme')); if (t !== 'light' && t !== 'dark') t = 'dark'; document.documentElement.setAttribute('data-theme', t); } catch (e) {} })();\n")
    w("assets/app.js", "window.BDCC_SERVER = true;\nwindow.BRAND_LOGOS = { primary: '', secondary: '', car: '" + car + "' };\n" + js)
    fav = "data:image/svg+xml," + FAVICON
    w("index.html", f"""<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>BIKE DEALER CAR CORNER · Hayleys Mobility</title>
<meta name="description" content="BIKE DEALER CAR CORNER — Vehicle Deployment &amp; Lead Monitoring System. Hayleys Mobility internal operations platform." />
<meta name="theme-color" content="#080F1A" />
<meta name="robots" content="noindex, nofollow" />
<link rel="icon" href="{fav}" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Manrope:wght@600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" />
<link rel="stylesheet" href="/assets/app.css" />
<script src="/assets/theme.js"></script>
<script src="/vendor/chart.umd.min.js" defer></script>
<script src="/vendor/lucide.min.js" defer></script>
<script src="/vendor/xlsx.full.min.js" defer></script>
<script src="/assets/app.js" defer></script>
</head>
<body>
<div id="root"></div>
<div class="toasts" id="toasts" aria-live="polite" aria-atomic="false"></div>
<div id="modalRoot"></div>
<noscript><p style="padding:24px;font-family:sans-serif">BIKE DEALER CAR CORNER requires JavaScript to run.</p></noscript>
</body>
</html>
""")
    size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(pub) for f in fs)
    print(f"server/public: {size // 1024} KB")

if __name__ == "__main__":
    arg = sys.argv[1] if len(sys.argv) > 1 else "server"
    for m in (["server", "cdn", "offline", "shared"] if arg == "all" else [arg]):
        build_server() if m == "server" else build(m)
