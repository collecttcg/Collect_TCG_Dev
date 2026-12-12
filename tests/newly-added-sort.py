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
  game: "One Piece", availability: "Available", lifecycle_status: "live", format: "Raw"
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
    for width in (1280, 390):
        page = browser.new_page(viewport={"width": width, "height": 850})
        page.route("**/*", serve)
        page.add_init_script("localStorage.setItem('collect_tcg_inventory_view_v1', 'compact')")
        page.goto("http://fixture.test/#/inventory?sort=name")
        sort = page.locator("#sortBy")
        expect(sort).to_have_value("name")
        page.locator('[data-quick="new"]').click()
        expect(sort).to_have_value("newest")
        cards = page.locator("#invGrid [data-card-id]")
        expect(cards).to_have_count(2)
        expect(cards.first).to_have_attribute("data-card-id", "00000000-0000-4000-8000-000000000001")
        page.goto("http://fixture.test/#/inventory?quick=new")
        page.reload()
        expect(sort).to_have_value("newest")
        expect(cards.first).to_have_attribute("data-card-id", "00000000-0000-4000-8000-000000000001")
        page.locator('#sortByMenu [data-value="custom"]').dispatch_event("click")
        page.reload()
        expect(sort).to_have_value("custom")
        expect(cards).to_have_count(2)
        expect(page.locator("#compactViewToggle, .desktop-compact-view-toggle")).to_have_count(0)
        expect(page.locator("#invGrid.grid:not(.compact-list)")).to_have_count(1)
        expect(page.locator("#listingPerPageSelect")).to_have_count(1)
        page.close()
        print(f"Inventory sort and URL checks passed at {width}px")
    browser.close()
