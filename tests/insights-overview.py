"""Exercise the Owner Insights overview with local fixture data."""
from pathlib import Path
from shutil import which
from urllib.parse import urlsplit
import mimetypes

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1] / "dev"
fixture = """<!doctype html><meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="src/styles/01-foundation.css">
<link rel="stylesheet" href="src/styles/02-components.css">
<main id="view" style="max-width:1100px;margin:auto;padding:12px"></main>
<script type="module">
import {registerFeatures} from './src/app/register-features.js';
const a={};
registerFeatures(a);
const cards=Array.from({length:7}, (_,i)=>({id:String(i),name:'Card '+i,card_code:'C0'+i,availability:'Available',game:'One Piece'}));
Object.assign(a,{
  view:document.querySelector('main'), $:id=>document.getElementById(id),
  cards, isOwnerMode:()=>!location.search, goToRoute:route=>document.body.dataset.route=route,
  supabaseClient:{rpc:async()=>({data:[]})},
  getCardById:id=>cards.find(card=>card.id===id), getImages:()=>[],
  openInsightsCardDetails:id=>document.body.dataset.opened=id
});
for(const name of Object.keys(a).filter(name=>name.startsWith('fetch'))) {
  a[name]=async()=>({supported:false, rows:[]});
}
a.fetchInsights=a.fetchViewSeries=async()=>[];
a.fetchWebsiteVisitSeries=async()=>[{date:'2026-12-10',visits:12}];
a.fetchRecentQualifiedCardViews=async(start,end,status)=>({supported:true,
  rows:status?[]:cards.map(card=>({card_id:card.id,views_in_period:2,unique_visitors:1,viewed_at:start.toISOString()}))
});
await a.renderInsightsPage();
</script>"""

def serve(route):
    path = urlsplit(route.request.url).path.lstrip("/")
    if not path:
        route.fulfill(body=fixture, content_type="text/html")
    elif (root / path).is_file():
        route.fulfill(body=(root / path).read_bytes(), content_type=mimetypes.guess_type(path)[0])
    else:
        route.fulfill(status=404, body="Missing")

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("google-chrome") or which("chromium"))
    for width in (390, 1280):
        page = browser.new_page(viewport={"width":width,"height":900})
        page.route("**/*", serve)
        page.on("pageerror", lambda error: print(error, flush=True))
        page.goto("http://fixture.test/")
        expect(page.locator(".insights-figures dt")).to_have_text(["Website visits","Qualified card views","Favorites added","Contact actions"])
        expect(page.locator(".insights-figures dd").first).to_contain_text("12")
        expect(page.locator(".insights-recent-qualified-item:visible")).to_have_count(5)
        expect(page.locator("#insightsTabs")).to_be_hidden()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.get_by_text("Show 2 more cards").click()
        expect(page.locator(".insights-recent-qualified-item:visible")).to_have_count(7)
        page.get_by_role("button", name="Open details for Card 6").click()
        expect(page.locator("body")).to_have_attribute("data-opened","6")
        page.get_by_text("Detailed reports",exact=True).click()
        page.locator('[data-insights-tab="sales"]').click()
        expect(page.locator("#insightsSales h3").first).to_be_visible()
        page.get_by_text("Detailed reports",exact=True).click()
        page.locator("#insightsStatus").select_option("Sold")
        expect(page.get_by_text("No cards viewed for this period and filter selection.")).to_be_visible()
        page.goto("http://fixture.test/?public")
        expect(page.locator("body")).to_have_attribute("data-route","inventory")
        expect(page.locator("#insightsActivity")).to_have_count(0)
        page.close()
    browser.close()
print("Insights overview, disclosures, filters and public guard passed at 390px and 1280px.")
