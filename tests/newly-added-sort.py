import re
"""Exercise the shipped Inventory page with synthetic cards and no live traffic."""
from pathlib import Path
from shutil import which
from urllib.parse import urlsplit
import mimetypes
import sys

from playwright.sync_api import expect, sync_playwright

root = Path(sys.argv[1]).resolve()
client = """
const rows = ["Alpha", "Zulu", "Expired"].map((name, index) => ({
  id: "00000000-0000-4000-8000-00000000000" + index, name,
  created_at: new Date(Date.now() - [3600000, 60000, 864000000][index]).toISOString(),
  notes: index === 1 ? "eBay listing: https://www.ebay.com/itm/123456789012" : "",
  price_usd: [6000, 7500, 5600][index], game: "One Piece", availability: "Available", lifecycle_status: "live", format: "Raw"
}));
function query(data) {
  const chain = new Proxy({}, {get(_, key) {
    if (key === "then") return (resolve) => resolve({data, error: null});
    return () => chain;
  }});
  return chain;
}
window.supabase = {createClient: () => ({
  auth: {getSession: async () => ({data:{session:null}}), onAuthStateChange() {}},
  from: table => query(table === "cards" ? rows : []),
  rpc: () => query([]), functions: {invoke: async () => ({data:null})}
})};
"""

def serve(route):
    url = urlsplit(route.request.url)
    if url.hostname == "fixture.test":
        path = root / (url.path.lstrip("/") or "index.html")
        if path.is_file():
            route.fulfill(body=path.read_bytes(), content_type=mimetypes.guess_type(path)[0] or "application/octet-stream")
        else:
            route.fulfill(status=404)
    elif "supabase-js" in url.path:
        route.fulfill(body=client, content_type="text/javascript")
    else:
        route.abort()

with sync_playwright() as automation:
    browser = automation.chromium.launch(executable_path=which("google-chrome") or which("chromium"))
    for width in (1280, 390, 320, 430):
        page = browser.new_page(viewport={"width": width, "height": 850})
        page.route("**/*", serve)
        page.add_init_script("localStorage.setItem('collect_tcg_inventory_view_v1', 'compact')")
        page.goto("http://fixture.test/#/collection?sort=name")
        expect(page).to_have_url(re.compile(r"#/inventory(\?.*)?$"))
        nav = page.locator("#premiumDesktopNav" if width >= 1180 else "#mainnav")
        controls = [nav.locator(f':scope > a[data-route="{key}"]' if width < 1180 else f'a[data-route="{key}"]') for key in ("inventory", "sold", "about")]
        for control in controls:
            expect(control).to_be_visible()
        x = [control.bounding_box()["x"] for control in controls]
        assert x[0] < x[1] < x[2]
        page.locator("#premiumDesktopMore summary" if width >= 1180 else "#mobileMoreToggle").click()
        expect(page.locator(".collection-access:visible")).to_have_count(0)
        page.reload()
        controls[1].click()
        expect(page).to_have_url(re.compile(r"#/sold(\?.*)?$"))
        controls[2].click()
        expect(page).to_have_url(re.compile(r"#/about(\?.*)?$"))
        page.goto("http://fixture.test/#/inventory?sort=name")
        sort = page.locator("#sortBy")
        expect(sort).to_have_value("name")
        page.locator('[data-quick="new"]').click()
        expect(sort).to_have_value("newest")
        cards = page.locator("#invGrid [data-card-id]")
        expect(cards).to_have_count(2)
        expect(cards.first).to_have_attribute("data-card-id", "00000000-0000-4000-8000-000000000001")
        expect(page.locator("#invGrid .high-value-contact-alert")).to_have_count(0)
        expect(cards.first.locator(".clean-price-primary")).to_contain_text("7,500")
        expect(cards.last.locator(".clean-price-primary")).to_contain_text("6,000")
        page.goto("http://fixture.test/#/inventory?quick=new")
        page.reload()
        expect(sort).to_have_value("newest")
        expect(cards.first).to_have_attribute("data-card-id", "00000000-0000-4000-8000-000000000001")
        page.locator('#sortByMenu [data-value="custom"]').dispatch_event("click")
        page.reload()
        expect(sort).to_have_value("custom")
        expect(page.locator("#inventoryRearrangeBtn, #inventoryMobileOwnerBtn")).to_have_count(0)
        expect(cards).to_have_count(2)
        expect(page.locator("#compactViewToggle, .desktop-compact-view-toggle")).to_have_count(0)
        expect(page.locator("#invGrid.grid:not(.compact-list)")).to_have_count(1)
        expect(page.locator("#listingPerPageSelect")).to_have_count(1)
        page.goto("http://fixture.test/#/inventory?quick=new&sort=newest")
        page.reload()
        expect(cards.first).to_have_attribute("data-card-id", "00000000-0000-4000-8000-000000000001")
        cards.first.dispatch_event("click")
        inline = page.locator("#detailsMount .detail-ebay-cta")
        ebay = page.locator("#mobileDetailEbay")
        contact = page.locator("#mobileDetailCtaAction")
        url = "https://www.ebay.com/itm/123456789012"
        expect(inline).to_have_attribute("href", url)
        expect(page.locator("#detailsMount .high-value-contact-alert")).to_have_count(0)
        expect(page.locator("#detailsMount")).not_to_contain_text("USD 6,000+")
        if width <= 800:
            expect(ebay).to_be_visible()
            expect(ebay).to_have_attribute("href", url)
            expect(ebay).to_have_attribute("target", "_blank")
            expect(contact).to_be_visible()
            left, right = ebay.bounding_box(), contact.bounding_box()
            assert left["x"] + left["width"] <= right["x"] and right["x"] + right["width"] <= width
            assert abs(left["y"] - right["y"]) < 2 and left["height"] >= 44
            contact.click()
            expect(page.locator("#interestContactOverlay")).to_be_visible()
            page.locator("#interestContactClose").click()
            page.locator('[aria-label="Next card in current filtered results"]').dispatch_event("click")
            expect(inline).to_have_count(0)
            expect(ebay).to_be_hidden()
            assert ebay.get_attribute("href") is None
            expect(contact).to_be_visible()
        else:
            expect(ebay).to_be_hidden()
        page.close()
        print(f"Inventory sort and URL checks passed at {width}px")
    browser.close()
