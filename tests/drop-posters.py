from playwright.sync_api import sync_playwright
from shutil import which
from pathlib import Path
import sys, zipfile, time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=which("google-chrome") or which("chromium"))
 for w,btn in [(1280,'Prepare'),(390,'Zip')]:
  p=b.new_page(viewport={'width':w,'height':850})
  p.on('pageerror',lambda e:print(e))
  p.on('console',lambda m:print(m.text) if m.type=='error' else None)
  for f in ['collage.js','posts-card-list.js']:p.add_script_tag(content=(Path('dev' if Path('dev/src').exists() else '.')/'src/features'/('media' if f=='collage.js' else 'social')/f).read_text().replace('export function','function'))
  p.add_script_tag(path=sys.argv[1])
  p.evaluate("""()=>{
  const img=document.createElement("canvas");img.width=120;img.height=180;const ctx=img.getContext('2d');
  const pixels=ctx.createImageData(120,180);
  for(let i=0;i<pixels.data.length;i++) pixels.data[i]=i%4===3 ? 255 : (i*179+i*i)%256;
  ctx.putImageData(pixels,0,0);
  ctx.fillStyle="white";ctx.font="bold 22px sans-serif";ctx.fillText("PSA 10",8,36);
  window.packs=0;
  window.names=[];window.ids=[];window.owner=false;
  const a=window.a={view:document.body,$:id=>document.getElementById(id),requireOwner:()=>owner,normalizeFilterValue:x=>String(x).trim().toLowerCase(),effectiveFormat:c=>c.format,escapeHtml:x=>String(x??''),saveFbCardListPostPrefs:()=>{},normalizePostHashtags:String,postLanguageSelectHTML:id=>'<input id="'+id+'">',getPostGeneratorLanguage:()=>'en',showToast:console.log,savePostGeneratorLanguage:()=>{},getImages:c=>c.images,copyPlainText:s=>window.copied=s,safeDownloadName:String,cards:Array.from({length:62},(_,i)=>({id:i+1,name:'Card '+i,images:i===61?[]:[i+1],game:i===59?'B':'A',format:i<57?'graded':i===58?'sealed':'raw'}))};
  register(a);registerCardListPosts(a);
  Object.assign(a,{getFbCardListPostPrefs:()=>({postFormat:'drop',dropSelectionMode:'selected',dropLimit:8}),sortCardListCards:c=>c,buildFbCardListPost:c=>c.map(x=>x.id).join(),gradedPostLabel:()=>'PSA',rawConditionPostLabel:()=>'NM',loadWatermarkLogo:()=>img,loadImageForCollectionCollage:async id=>{if(id===61)throw Error('test');ids.push(id);return {img,cleanup(){}}},ensureJsZip:async()=>function Archive(){
    const zip=new JSZip(),generate=zip.generateAsync.bind(zip);
    zip.generateAsync=async options=>{
      const archive=await generate(options);
      window.packs++;
      // Simulate an oversized first pass on mobile to exercise the real resize path.
      return innerWidth===390 && packs===1 ? new Blob([archive,new Uint8Array(20000001)]) : archive;
    };
    return zip;
  }});
  a.renderFbCardListGeneratorPage();if(a.$('fbCardListPrepareBtn'))throw Error('public');window.owner=true;a.renderFbCardListGeneratorPage();
  }""")
  p.evaluate("""async()=>{
    const saved={...a},storage=new Map();
    Object.assign(a,{
      localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
      FB_CARD_LIST_POST_PREFS_KEY:'prefs',normalizeEbayListingUrl:v=>v.startsWith('https://www.ebay.com/itm/')?v:'',
      normalizePostLanguage:()=> 'en',safeHttpUrl:x=>x||'',postLocale:()=>({cardDrop:'Card Drop'}),
      fbGameLabel:c=>c.game,postPopLabel:()=>'',compactGeneratedPostSpacing:s=>s,
      hasListedPrice:Boolean,normalizePriceNegotiability:x=>x,priceNegotiabilityFromNotes:()=>'',fmtMYR:String,
      dateRangeForPreset:()=>({}),fetchInsights:async()=>[{card_id:12,views:20}],fetchCardEngagementInsights:async()=>({rows:[]}),
      insightInterestScore:r=>r.views||0,
      cards:a.cards.slice(0,24).map(c=>({...c,created_at:new Date(2026,0,c.id).toISOString(),price_myr:c.id,
        ebay_url:c.id%2?'https://www.ebay.com/itm/123456789123':'invalid'}))
    });
    registerCardListPosts(a);
    a.sortCardListCards=c=>c;
    storage.set('prefs',JSON.stringify({dropSelectionMode:'trending',hashtags:'#tcg https://example.com/test'}));
    const show=async()=>{a.renderFbCardListGeneratorPage();await new Promise(r=>setTimeout(r,0));};
    await show();
    const output=()=>a.$('fbCardListOutput').value;
    const picks=()=>output().split('\\n').filter(l=>/^\\d+\\. /.test(l));
    const first=picks();
    if(first.length!==8 || !first[0].includes('Card 11') || new Set(first.map(l=>l.split('. ')[1])).size!==8 ||
       (output().match(/Listed on eBay/g)||[]).length<4 || /http|example.com/.test(output()) || !output().includes('website and eBay'))throw Error(output());
    a.$('fbCardListOutput').value+=' www.test.com https://ebay.com/itm/123';
    a.$('fbCardListCopyBtn').click();await Promise.resolve();
    if(/www|https/.test(copied))throw Error('copy');
    a.$('fbRegenerateMix').click();
    if(picks().join()===first.join())throw Error('regenerate');
    await show();
    if(picks().some(l=>first.some(f=>f.split('. ')[1]===l.split('. ')[1])))throw Error('repeat');
    a.$('fbCardListClearAllBtn').click();
    if(output() || !a.$('fbCardListCopyBtn').disabled)throw Error('empty');
    a.cards=a.cards.slice(0,3);a.fetchInsights=async()=>{throw Error('offline')};
    await show();
    if(picks().length!==3 || (output().match(/Listed on eBay/g)||[]).length!==2)throw Error('fallback');
    Object.assign(a,saved);
    delete a.fetchInsights;
    a.renderFbCardListGeneratorPage();
  }""")
  start=time.monotonic()
  with p.expect_download(timeout=60000) as download:
   p.locator('#fbCardList'+btn+'Btn').click(timeout=6000)
  path=download.value.path()
  print(w, path.stat().st_size, 'bytes', time.monotonic()-start, 'seconds')
  assert 0<path.stat().st_size<=20000000
  assert p.evaluate('packs')==(2 if w==390 else 1)
  with zipfile.ZipFile(path) as z:
   assert z.testzip() is None
   names=z.namelist()
   for entry in z.infolist():
    assert entry.compress_type==zipfile.ZIP_STORED
    assert z.read(entry)[:2]==bytes([255,216])
  assert sorted(p.evaluate('ids'))==list(range(1,61))
  assert [n[5:] for n in names]==['A · Slabs - 1.jpg','A · Slabs - 2.jpg','A · Raw & Sealed - 1.jpg','B · Raw & Sealed - 1.jpg']
  if btn=='Prepare':assert p.evaluate('copied')=='1,2,3,4,5,6,7,8'
  assert 'MB' in p.inner_text('#fbCardListZipStatus')
  assert '2 skipped' in p.inner_text('#fbCardListZipStatus')
  p.select_option('#fbCardListPostFormat','full')
  assert 'Selected First' in p.inner_text('#fbCardListZipBtn')
  if w==1280:
   print('56-card comparison',p.evaluate("""async()=>{
     const page=a.cards.slice(0,56).map(card=>({card,src:card.id}));
     const stats=[];
     for(const compactDrop of [false,true]){
       const start=performance.now();
       const blob=await a.renderInventoryPoster(page,{compactDrop,title:'Collect TCG MY & SG Inventory',subtitle:'ONE PIECE · SLABS',background:'trophy',showLogo:true,reserveLogo:true,showDate:true,showWebsite:true},()=>{});
       const ms=performance.now()-start;
       const bitmap=await createImageBitmap(blob);
       if(bitmap.width!==(compactDrop?2160:3600)||bitmap.height!==(compactDrop?2700:4500))throw Error('dimensions');
       bitmap.close();
       stats.push([blob.type,blob.size,ms]);
     }
     if(stats[0][0]!=='image/png'||stats[1][0]!=='image/jpeg'||stats[1][1]>=stats[0][1])throw Error('compression');
     return stats;
   }"""))
  p.close()
