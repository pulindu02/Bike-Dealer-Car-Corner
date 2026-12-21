"""Shared settings and helpers for the browser tests.

CHROME_PATH      optional: path to a Chrome/Chromium executable (otherwise Playwright's bundled Chromium is used)
BDCC_WORKBOOK    path to the campaign workbook (.xlsx) to import during the tests (default: tests/workbook.xlsx)
BDCC_SERVER_URL  set by run_all.py --server: the tests then run against a temporary hosted server
"""
import os, json, pathlib, urllib.request
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
CHROME = os.environ.get("CHROME_PATH") or None
WORKBOOK = os.environ.get("BDCC_WORKBOOK") or str(HERE / "workbook.xlsx")
SERVER_URL = os.environ.get("BDCC_SERVER_URL") or ""
DEFAULT_URL = SERVER_URL or (ROOT / "standalone" / "index-offline.html").as_uri()
TEST_PASSWORD = "Test-Only-Password-2026"

def _post(path, body):
    req = urllib.request.Request(SERVER_URL.rstrip("/") + path, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    return json.loads(urllib.request.urlopen(req).read() or b"{}")

async def env_login(pg, user, wait=0):
    """Sign in as a user: quick sign-in button (single file) or the real sign-in form (hosted server)."""
    if not SERVER_URL:
        if await pg.query_selector(f"[data-demo='{user}']"):
            await pg.click(f"[data-demo='{user}']")
    elif await pg.query_selector("#lgUser"):
        _post("/__test/password", {"username": user})
        await pg.fill("#lgUser", user); await pg.fill("#lgPass", TEST_PASSWORD); await pg.click("#signinBtn")
        await pg.wait_for_timeout(900)
    if wait: await pg.wait_for_timeout(wait)

async def env_time(pg, t):
    """Set the browser clock (and the server clock when testing the hosted server)."""
    await pg.clock.set_fixed_time(t)
    if SERVER_URL: _post("/__test/clock", {"iso": t.isoformat()})

async def env_mutate(pg, code):
    """Apply a raw data change written as JavaScript on `doc` (used only to simulate a vehicle transfer)."""
    if SERVER_URL: _post("/__test/mutate", {"code": code})
    else: await pg.evaluate(f"(()=>{{const doc=BDCC.data(); {code}; localStorage.setItem('bdcc.campaignData', JSON.stringify(doc));}})()")
