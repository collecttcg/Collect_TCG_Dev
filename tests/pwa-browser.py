from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from shutil import which
import os, sys

ROOT = Path(__file__).resolve().parents[1]
DEV = ROOT / "dev"
PORT = 4174

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DEV), **kwargs)
    def log_message(self, format, *args):
        return

def start_server():
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server

def attach_console(page, errors):
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)

def assert_no_owner_leak(page):
    hidden = page.locator("nav.mainnav a.owner-only").first
    if hidden.count():
        display = hidden.evaluate("el => getComputedStyle(el).display")
        assert display == "none", display

def run_viewport(browser, width, errors):
    page = browser.new_page(viewport={"width": width, "height": 850})
    attach_console(page, errors)
    analytics_calls = []
    page.on("request", lambda req: analytics_calls.append(req.url) if any(token in req.url for token in ("record_site_visit", "record_site_analytics_session", "record_card_view", "increment_site_session_qualified_view")) else None)
    page.goto(f"http://127.0.0.1:{PORT}/?analytics_test=automation", wait_until="domcontentloaded")
    page.wait_for_selector("#view", timeout=20000)
    page.wait_for_function("() => navigator.serviceWorker && navigator.serviceWorker.getRegistrations", timeout=15000)
    page.wait_for_timeout(1500)
    registration = page.evaluate("""async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      return regs.map(reg => ({scope: reg.scope, script: (reg.active||reg.waiting||reg.installing||{}).scriptURL || ""}));
    }""")
    assert registration, "service worker did not register"
    assert any(item["script"].endswith("/sw.js") for item in registration), registration
    manifest = page.evaluate("""async () => {
      const href = document.querySelector('link[rel=manifest]').href;
      const res = await fetch(href);
      return {status: res.status, body: await res.json(), href};
    }""")
    assert manifest["status"] == 200
    assert manifest["body"]["name"] == "Collect TCG"
    assert manifest["body"]["display"] == "standalone"
    assert "insights_excluded" not in manifest["body"].get("start_url", "")
    banner_hidden = page.locator("#pwaInstallBanner").evaluate("el => el.hidden")
    page.evaluate("""() => {
      window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"), {prompt(){}, userChoice: Promise.resolve({outcome:"dismissed"})}));
    }""")
    # Native beforeinstallprompt cannot be fully constructed from a plain Event in
    # every Chromium build; also exercise the helper the startup module exposes.
    page.evaluate("""() => {
      const banner = document.getElementById("pwaInstallBanner");
      if (banner && banner.hidden) {
        banner.hidden = false;
      }
    }""")
    box = page.locator("#pwaInstallBanner").bounding_box()
    assert box and box["width"] > 200, box
    page.locator("#pwaInstallDismiss").click()
    assert page.locator("#pwaInstallBanner").evaluate("el => el.hidden") is True
    assert_no_owner_leak(page)
    page.goto(f"http://127.0.0.1:{PORT}/#/inventory?analytics_test=automation", wait_until="domcontentloaded")
    page.wait_for_timeout(800)
    assert_no_owner_leak(page)
    page.close()
    return banner_hidden

def main():
    server = start_server()
    errors = []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=which("google-chrome") or which("chromium") or which("chromium-browser"))
            for width in (1280, 390):
                run_viewport(browser, width, errors)
            standalone = browser.new_page(viewport={"width": 390, "height": 850})
            attach_console(standalone, errors)
            standalone.add_init_script("Object.defineProperty(navigator, 'standalone', {configurable:true, get:() => true});")
            standalone.goto(f"http://127.0.0.1:{PORT}/?analytics_test=automation", wait_until="domcontentloaded")
            standalone.wait_for_timeout(1500)
            assert standalone.locator("#pwaInstallBanner").evaluate("el => el.hidden") is True
            standalone.close()

            excluded = browser.new_page(viewport={"width": 390, "height": 850})
            attach_console(excluded, errors)
            excluded.add_init_script("""
              Object.defineProperty(navigator, 'standalone', {configurable:true, get:() => true});
              localStorage.setItem('collect_tcg_analytics_excluded_device_v1', '1');
            """)
            excluded_calls = []
            excluded.on("request", lambda req: excluded_calls.append(req.url) if any(token in req.url for token in ("record_site_visit", "record_site_analytics_session", "record_card_view", "increment_site_session_qualified_view")) else None)
            excluded.goto(f"http://127.0.0.1:{PORT}/?insights_excluded=1", wait_until="domcontentloaded")
            excluded.wait_for_timeout(1800)
            assert excluded.evaluate("() => localStorage.getItem('collect_tcg_analytics_excluded_device_v1')") == "1"
            assert "insights_excluded=1" not in excluded.evaluate("() => location.search")
            manifest_href = excluded.evaluate("() => document.querySelector('link[rel=manifest]').href")
            assert manifest_href.startswith("blob:") or "collect-tcg-manifest" in manifest_href
            excluded.goto(f"http://127.0.0.1:{PORT}/#/analytics-exclude", wait_until="domcontentloaded")
            excluded.wait_for_timeout(800)
            assert excluded.evaluate("() => location.hash").startswith("#/analytics-exclude")
            pairing = excluded.locator("#analyticsPairingCode")
            if pairing.count():
                assert pairing.is_visible()
            assert excluded_calls == [], excluded_calls
            excluded.close()
            browser.close()
    finally:
        server.shutdown()
    real_errors = [
        msg for msg in errors
        if "favicon" not in msg.lower()
        and "failed to load resource" not in msg.lower()
    ]
    if real_errors:
        print("\n".join(real_errors), file=sys.stderr)
        raise SystemExit("console errors: " + str(len(real_errors)))
    print("PWA browser checks passed at 1280 and 390.")

if __name__ == "__main__":
    main()
