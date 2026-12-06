from playwright.sync_api import sync_playwright
from pathlib import Path
from shutil import which
from urllib.parse import urlsplit
root=Path(__file__).resolve().parents[1]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=which('google-chrome') or which('chromium'),args=['--no-sandbox'])
 for width in [1280,390]:
  p=b.new_page(viewport={'width':width,'height':840})
  def serve(route):
   path=urlsplit(route.request.url).path
   if path=='/':route.fulfill(body='<main></main>',content_type='text/html')
   elif path.endswith('invoice-pdf.js'):route.fulfill(body='export async function readInvoiceDetails(blob){if(!(await blob.text()).startsWith("PDF")) throw Error();return {seller:"Synthetic",date:"2026-12-06",description:"Fixture"};}',content_type='text/javascript')
   else:route.fulfill(body=(root/path.lstrip('/')).read_text(),content_type='text/javascript')
  p.route('**/*',serve);p.goto('http://fixture.test')
  p.evaluate("""async()=>{window.confirm=()=>true;window.owner=true;
   const db=await new Promise(ok=>{let r=indexedDB.open("collect-tcg-invoices",1);r.onupgradeneeded=()=>r.result.createObjectStore("invoices",{keyPath:"sequence"});r.onsuccess=()=>ok(r.result)});
   await new Promise(ok=>{let t=db.transaction("invoices","readwrite");for(let i=1;i<=3;i++)t.objectStore("invoices").put({sequence:i,pdf:new Blob(["PDF123"])});t.oncomplete=ok});
   window.context={view:document.querySelector("main"),$:id=>document.getElementById(id),inventoryToolsSwitcher:()=>"",cards:[],requireOwner:()=>window.owner,isOwnerMode:()=>window.owner,supabaseClient:{storage:{from:()=>({list:async()=>({data:[1,2].map(i=>({id:String(i),name:String(i).padStart(10,"0")+".pdf"}))}),download:async path=>({data:new Blob([path.endsWith("1.pdf")?"PDF123":"PDF456"])})})}}};
   const {renderInvoiceGenerator}=await import("/dev/src/features/owner/invoice.js");renderInvoiceGenerator(context)}""")
  buttons=p.get_by_role('button',name='Remove verified browser copy')
  buttons.first.wait_for();assert buttons.count()==2
  buttons.first.click();p.get_by_text('Could not verify the saved PDF. Browser copy retained.').wait_for();assert buttons.count()==2
  buttons.last.click();p.get_by_text('Verified browser copy removed.',exact=True).wait_for();assert buttons.count()==1
  assert not p.evaluate("Object.keys(sessionStorage).length")
  p.close();print('Invoice fixture passed at width',width)
 b.close()
