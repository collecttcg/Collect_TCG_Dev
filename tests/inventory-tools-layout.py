"""Exercise the decluttered Inventory Tools overview with synthetic cards."""
from pathlib import Path
from shutil import which
from urllib.parse import urlsplit
import mimetypes
import re
import sys

from playwright.sync_api import expect, sync_playwright

root = Path(sys.argv[1]).resolve()
client = """
window.supabase = {createClient: () => ({
  auth: {getSession: async () => ({data:{session:null}}), onAuthStateChange() {}},
  from: () => { const chain = new Proxy({}, {get(_, key) {
    if (key === "then") return (resolve) => resolve({data: [], error: null});
    return () => chain;
  }}); return chain; },
  rpc: () => Promise.resolve({data: false, error: null}),
  functions: {invoke: async () => ({data:null})}
})};
"""

def serve(route):
    url = urlsplit(route.request.url)
    if url.hostname == "fixture.test":
        path = root / (url.path.lstrip("/") or "index.html")
        if path.is_file():
            route.fulfill(body=path.read_bytes(), content_type=mimetypes.guess_type(path)[0] or "application/octet-stream")
        else:
            route.fulfill(status=404, body="missing")
    elif "supabase-js" in url.path:
        route.fulfill(body=client, content_type="text/javascript")
    else:
        route.abort()

def sample_cards():
    return [
        {"id":"photo","availability":"Available","lifecycle_status":"live","images":["https://example.test/one.jpg"],"card_code":"A","year":"2024","series":"Set","condition":"NM","language":"EN","format":"Raw","price_myr":12,"price_usd":3,"price_sgd":4,"quantity":1,"_owner_category":"Yen","created_at":"2020-01-01T00:00:00.000Z","updated_at":"2020-01-01T00:00:00.000Z"},
        {"id":"meta","availability":"Available","lifecycle_status":"live","images":["https://example.test/a.jpg","https://example.test/b.jpg"],"card_code":"B","year":"2024","series":"","condition":"NM","language":"EN","format":"Raw","price_myr":20,"quantity":2,"_owner_category":"","created_at":"2020-01-01T00:00:00.000Z","updated_at":"2020-01-01T00:00:00.000Z"},
        {"id":"held","availability":"Reserved","lifecycle_status":"live","images":["https://example.test/c.jpg","https://example.test/d.jpg"],"card_code":"C","year":"2024","series":"Set","condition":"NM","language":"EN","format":"Raw","price_myr":30,"quantity":1,"_owner_category":"Yen","created_at":"2020-01-01T00:00:00.000Z","updated_at":"2020-01-01T00:00:00.000Z"},
        {"id":"sold","availability":"Sold","lifecycle_status":"live","images":["https://example.test/e.jpg"],"card_code":"D","year":"2023","series":"Set","condition":"NM","language":"EN","format":"Raw","price_myr":40,"quantity":1,"_owner_category":"Yen","created_at":"2020-01-01T00:00:00.000Z","updated_at":"2020-01-01T00:00:00.000Z"}
    ]

def assert_no_overflow(page):
    overflow = page.evaluate("() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
    assert overflow is False, "page overflows horizontally"

with sync_playwright() as automation:
    browser = automation.chromium.launch(executable_path=which("google-chrome") or which("chromium") or which("google-chrome-stable"))
    for width in (1280, 390):
        page = browser.new_page(viewport={"width": width, "height": 900})
        page.route("**/*", serve)
        page.goto("http://fixture.test/tests/inventory-tools-harness.html#/inventory-tools?mode=bulk&sub=prices")
        page.wait_for_function("() => typeof window.setInventoryFixture === 'function'")
        page.evaluate("(cards) => window.setInventoryFixture({cards, priceIssues:0, missingPrice:0, broken:0, hash:'#/inventory-tools?mode=bulk&sub=prices'})", sample_cards())
        expect(page.locator(".inventory-tools-category-switcher strong")).to_have_text(["Bulk Edit", "Data Quality", "eBay", "Records"])
        expect(page.get_by_role("link", name="One-photo listings")).to_be_visible()
        expect(page.get_by_role("link", name="Metadata issues")).to_be_visible()
        expect(page.get_by_role("link", name="Reserved")).to_be_visible()
        expect(page.get_by_role("link", name="Unassigned Owners (1)")).to_be_visible()
        expect(page.get_by_text("Price issues")).to_have_count(0)
        expect(page.get_by_text("Missing images")).to_have_count(0)
        expect(page.get_by_text("Broken images")).to_have_count(0)
        expect(page.locator(".owner-inventory-value-card")).to_have_count(0)
        expect(page.locator(".owner-value-summary")).to_be_visible()
        expect(page.locator(".owner-health-breakdown")).to_be_hidden()
        page.locator("summary.owner-health-score").click()
        expect(page.locator(".owner-health-breakdown")).to_be_visible()
        expect(page.get_by_text("Pricing")).to_be_visible()
        page.locator("summary.owner-health-score").click()
        expect(page.locator(".owner-health-breakdown")).to_be_hidden()
        page.get_by_role("link", name="PSA", exact=True).click()
        expect(page.get_by_role("link", name="PSA POP")).to_be_visible()
        expect(page.get_by_role("link", name="Missing Certs")).to_be_visible()
        page.go_back()
        expect(page.get_by_role("link", name="PSA POP")).to_have_count(0)
        page.get_by_role("link", name="Settings").click()
        expect(page.get_by_role("link", name="Storage Audit")).to_be_visible()
        expect(page.get_by_role("link", name="Backup")).to_be_visible()
        page.goto("http://fixture.test/tests/inventory-tools-harness.html#/inventory-tools?mode=lifecycle&sub=lifecycle")
        page.evaluate("(cards) => window.setInventoryFixture({cards, hash:'#/inventory-tools?mode=lifecycle&sub=lifecycle'})", sample_cards())
        expect(page.locator('.inventory-tools-category-switcher a.active strong')).to_have_text("Data Quality")
        expect(page.get_by_role("link", name="Drafts & Archive")).to_have_class("active")
        page.goto("http://fixture.test/tests/inventory-tools-harness.html#/inventory-tools?mode=quality&sub=images")
        page.evaluate("(cards) => window.setInventoryFixture({cards, hash:'#/inventory-tools?mode=quality&sub=images&filter=single'})", sample_cards())
        expect(page.get_by_role("link", name="Image Health")).to_have_class("active")
        page.evaluate("(cards) => window.setInventoryFixture({cards, hash:'#/inventory-tools?mode=bulk&sub=unassigned'})", sample_cards())
        expect(page.locator(".page-head h2")).to_have_text("Unassigned Owners")
        expect(page.locator("[data-owner-unassigned]")).to_be_visible()
        page.goto("http://fixture.test/tests/inventory-tools-harness.html#/inventory-tools?mode=activity&sub=recent")
        page.evaluate("(cards) => window.setInventoryFixture({cards, hash:'#/inventory-tools?mode=activity&sub=recent'})", sample_cards())
        expect(page.locator('.inventory-tools-category-switcher a.active strong')).to_have_text("Records")
        expect(page.get_by_role("link", name="Recently Edited")).to_have_class("active")
        expect(page.get_by_role("link", name="Buyer Messages")).to_have_count(0)
        expect(page.locator(".owner-alerts-dashboard")).to_be_visible()
        page.locator(".inventory-tools-category-switcher").get_by_role("tab", name=re.compile(r"eBay")).click()
        expect(page.locator(".owner-alerts-dashboard")).to_be_visible()
        expect(page.locator(".owner-value-summary")).to_be_visible()
        expect(page.locator(".page-head")).to_contain_text("Inventory Tools · eBay")
        expect(page.locator('.inventory-tools-category-switcher a.active strong')).to_have_text("eBay")
        page.get_by_role("link", name="eBay Listing Status").click()
        expect(page.locator(".owner-alerts-dashboard")).to_be_visible()
        expect(page.locator(".page-head h2")).to_have_text("eBay Listing Status")
        page.go_back()
        expect(page.locator(".page-head h2")).to_have_text("eBay Messages")
        expect(page.locator(".owner-alerts-dashboard")).to_be_visible()
        page.goto("http://fixture.test/tests/inventory-tools-harness.html#/inventory-tools?mode=activity&sub=buyer-messages")
        page.evaluate("(cards) => window.setInventoryFixture({cards, hash:'#/inventory-tools?mode=activity&sub=buyer-messages'})", sample_cards())
        expect(page).to_have_url(re.compile(r"mode=ebay&sub=messages"))
        expect(page.locator(".owner-alerts-dashboard")).to_be_visible()
        expect(page.get_by_role("link", name="Buyer Messages")).to_have_count(0)
        page.evaluate("(cards) => window.setInventoryFixture({cards, hash:'#/inventory-tools?mode=invoices&sub=invoice'})", sample_cards())
        expect(page.locator(".owner-alerts-dashboard")).to_be_visible()
        expect(page.locator(".page-head h2")).to_have_text("Invoice Generator")
        page.evaluate("(cards) => window.setInventoryFixture({cards, hash:'#/inventory-tools?mode=storage&sub=health'})", sample_cards())
        expect(page.locator(".owner-alerts-dashboard")).to_be_visible()
        expect(page.get_by_role("link", name="Settings")).to_have_class("active")
        page.evaluate("() => window.setInventoryFixture({cards:[], priceIssues:0, missingPrice:0, broken:0, hash:'#/inventory-tools?mode=bulk&sub=prices'})")
        expect(page.get_by_text("Nothing to fix right now.")).to_be_visible()
        expect(page.get_by_role("link", name="Unassigned Owners (0)")).to_have_count(0)
        assert_no_overflow(page)
        page.evaluate("""async () => {
          const card={id:"example", name:"Sample",grading:[{company:"PSA",cert:"00123",grade:"10",pop_count:10,pop_higher:0}]};
          const app={view:document.querySelector("#view"),cards:[card],requireOwner:()=>true,isOwnerMode:()=>true,
            getCardById:()=>card,sessionStorage,escapeHtml:String,$:id=>document.getElementById(id)};
          for(const name of ["psa","bulk-status","psa-never-synced"]){
            (await import("/dev/src/features/owner/"+name+".js")).register(app);
          }
          app.renderBulkPsaPopPage();
        }""")
        page.locator("[data-enter-pop]").click()
        field=page.locator("#popEntryRows")
        expect(field).to_have_value("00123,")
        field.fill("00123,11,0")
        page.locator("[data-review]").click()
        expect(page.locator("[data-pop-entry] [role=status]")).to_contain_text("10 → 11")
        expect(page.locator("[data-save]")).to_be_enabled()
        field.fill("00123,11,")
        expect(page.locator("[data-save]")).to_be_disabled()
        page.locator("[data-review]").click()
        expect(page.locator("[data-pop-entry] [role=status]")).to_contain_text("whole numbers")
        expect(page.locator("#psaBulkDueBtn")).to_be_visible()
        assert_no_overflow(page)
        print(f"PSA POP entry and validation passed at {width}px")
        page.close()
        print(f"Inventory Tools layout checks passed at {width}px")

    for width in (1280, 390):
        page = browser.new_page(viewport={"width": width, "height": 900})
        page.route("**/*", serve)
        page.goto("http://fixture.test/dev/index.html#/inventory-tools")
        page.wait_for_timeout(800)
        expect(page.locator(".inventory-tools-switcher")).to_have_count(0)
        expect(page.get_by_role("heading", name="To fix")).to_have_count(0)
        links = page.locator('a[data-route="inventory-tools"]')
        assert links.count() > 0
        for index in range(links.count()):
            expect(links.nth(index)).to_be_hidden()
        page.close()
        print(f"Public Inventory Tools boundary passed at {width}px")
    browser.close()
