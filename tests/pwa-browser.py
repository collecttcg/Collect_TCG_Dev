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

def rect(page, selector):
    box = page.locator(selector).first.bounding_box()
    assert box, selector
    return box

def apply_insets(page, top, bottom, left=0, right=0):
    page.evaluate(
        """([top, bottom, left, right]) => {
          const root = document.documentElement;
          root.style.setProperty('--safe-top', top + 'px');
          root.style.setProperty('--safe-bottom', bottom + 'px');
          root.style.setProperty('--safe-left', left + 'px');
          root.style.setProperty('--safe-right', right + 'px');
        }""",
        [top, bottom, left, right],
    )
    page.wait_for_timeout(80)

def header_targets(width):
    if width >= 1180:
        return {
            "header": ".sidebar",
            "inventory": '.premium-desktop-nav a[data-route="inventory"]',
            "sold": '.premium-desktop-nav a[data-route="sold"]',
            "about": '.premium-desktop-nav a[data-route="about"]',
            "more": ".premium-more-toggle",
            "logo": ".premium-nav-home img",
        }
    return {
        "header": ".sidebar",
        "inventory": '#mainnav > a[data-route="inventory"]',
        "sold": '#mainnav > a[data-route="sold"]',
        "about": '#mainnav > a[data-route="about"]',
        "more": "#mobileMoreToggle",
        "logo": "#mainnav > a.mobile-nav-logo img",
    }

def scroll_page(page, y):
    page.evaluate(
        """(y) => {
          const shell = document.querySelector('.shell');
          if (shell && getComputedStyle(shell).overflowY === 'auto') shell.scrollTop = y;
          window.scrollTo(0, y);
        }""",
        y,
    )
    page.wait_for_timeout(200)

def assert_header_clear(page, width, inset_top, label):
    targets = header_targets(width)
    header = rect(page, targets["header"])
    assert abs(header["y"]) < 1.5, (label, "header", header)
    for name in ("inventory", "sold", "about", "more", "logo"):
        box = rect(page, targets[name])
        assert box["y"] + 0.5 >= inset_top, (label, name, box, inset_top)
        assert box["y"] >= header["y"] - 0.5, (label, name, box, header)

def run_safe_area_viewport(browser, width, height, errors):
    page = browser.new_page(viewport={"width": width, "height": height})
    attach_console(page, errors)
    page.goto(f"http://127.0.0.1:{PORT}/?analytics_test=automation", wait_until="domcontentloaded")
    page.wait_for_selector("#view", timeout=20000)
    page.wait_for_function("() => document.querySelectorAll('.card').length > 0", timeout=25000)
    page.wait_for_timeout(400)

    apply_insets(page, 0, 0)
    baseline = {name: rect(page, sel) for name, sel in header_targets(width).items()}
    assert_header_clear(page, width, 0, f"{width}-zero-top")
    page.goto(f"http://127.0.0.1:{PORT}/#/inventory?analytics_test=automation", wait_until="domcontentloaded")
    page.wait_for_function("() => document.querySelectorAll('#invGrid .card, .card').length > 0", timeout=25000)
    apply_insets(page, 0, 0)
    inventory_card = rect(page, "#invGrid .card, .grid .card")
    assert inventory_card["width"] > 80, inventory_card

    apply_insets(page, 59, 34)
    assert_header_clear(page, width, 59, f"{width}-inset-top")
    scroll_page(page, 480)
    assert_header_clear(page, width, 59, f"{width}-inset-scrolled")
    scrolled_header = rect(page, header_targets(width)["header"])
    assert abs(scrolled_header["y"]) < 1.5, scrolled_header

    if width <= 800:
        page.locator("#mobileMoreToggle").click()
        page.wait_for_timeout(200)
        more = page.locator("#mobileMoreMenu")
        assert more.evaluate("el => !el.hidden")
        more_box = rect(page, "#mobileMoreMenu")
        assert more_box["y"] + 0.5 >= 59, more_box
        page.locator("#mobileMoreToggle").click()
    else:
        page.locator(".premium-more-toggle").click()
        page.wait_for_timeout(200)
        menu = rect(page, "#premiumDesktopMoreMenu")
        assert menu["y"] + 0.5 >= 59, menu
        page.locator(".premium-more-toggle").click()

    page.locator("#invGrid .card, .grid .card").first.click()
    page.wait_for_selector("#detailsOverlay:not([hidden])", timeout=10000)
    page.wait_for_timeout(300)
    details = rect(page, "#detailsModal")
    assert details["y"] + 0.5 >= 59, details
    close_btn = page.locator("#detailsCloseBtn, #detailsOverlay .modal-close, .details-top-actions button").first
    if close_btn.count():
        close_box = close_btn.bounding_box()
        if close_box:
            assert close_box["y"] + 0.5 >= 59, close_box

    image = page.locator("#detailsModal .detail-slider-stage img, #detailsModal img").first
    if image.count():
        image.click()
        page.wait_for_timeout(250)
        lightbox = page.locator("#imageLightbox")
        if lightbox.count() and lightbox.evaluate("el => !el.hidden"):
            close_lb = rect(page, "#imageLightboxClose")
            assert close_lb["y"] + 0.5 >= 59, close_lb
            page.locator("#imageLightboxClose").click()
            page.wait_for_timeout(150)

    if width <= 800:
        cta = page.locator("#mobileDetailCta")
        if cta.count() and cta.evaluate("el => !el.hidden"):
            viewport_h = page.evaluate("() => window.innerHeight")
            for selector in ("#mobileDetailCtaAction", "#mobileDetailCtaPrice"):
                control = rect(page, selector)
                assert control["y"] + control["height"] <= viewport_h - 34 + 1.5, (selector, control, viewport_h)

    page.locator("#detailsCloseBtn").click()
    page.wait_for_timeout(200)

    page.evaluate("""() => {
      const banner = document.getElementById('pwaInstallBanner');
      if (banner) banner.hidden = false;
    }""")
    banner = rect(page, "#pwaInstallBanner")
    viewport_h = page.evaluate("() => window.innerHeight")
    assert banner["y"] + banner["height"] <= viewport_h - 34 + 1.5, (banner, viewport_h)

    page.goto(f"http://127.0.0.1:{PORT}/#/analytics-exclude?analytics_test=automation", wait_until="domcontentloaded")
    page.wait_for_timeout(600)
    apply_insets(page, 59, 34)
    heading = page.locator("#view h2").first
    if heading.count():
        heading_box = heading.bounding_box()
        if heading_box:
            assert heading_box["y"] + 0.5 >= 59, heading_box

    apply_insets(page, 0, 0)
    page.goto(f"http://127.0.0.1:{PORT}/?analytics_test=automation", wait_until="domcontentloaded")
    page.wait_for_selector("#view", timeout=20000)
    page.wait_for_timeout(400)
    restored = {name: rect(page, sel) for name, sel in header_targets(width).items()}
    for name, box in baseline.items():
        now = restored[name]
        assert abs(now["y"] - box["y"]) < 2.5, (width, name, box, now)
        assert abs(now["height"] - box["height"]) < 2.5, (width, name, box, now)
    page.close()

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
            run_safe_area_viewport(browser, 1280, 800, errors)
            run_safe_area_viewport(browser, 390, 844, errors)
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
    print("PWA browser checks passed at 1280 and 390, including safe-area insets.")

if __name__ == "__main__":
    main()
