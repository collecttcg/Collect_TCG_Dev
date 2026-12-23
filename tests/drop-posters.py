from playwright.sync_api import sync_playwright
from shutil import which
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=which("google-chrome") or which("chromium"))
 for w,btn in [(1280,'Prepare'),(390,'Zip')]:
  p=b.new_page(viewport={'width':w,'height':850})
  p.on('pageerror',lambda e:print(e))
  p.on('console',lambda m:print(m.text) if m.type=='error' else None)
  for f in ['collage.js','posts-card-list.js']:p.add_script_tag(content=(Path('dev' if Path('dev/src').exists() else '.')/'src/features'/('media' if f=='collage.js' else 'social')/f).read_text().replace('export function','function'))
  p.evaluate("""()=>{
  const img=document.createElement("canvas");img.width=120;img.height=180;img.getContext('2d').fillRect(0,0,120,180);
  window.names=[];window.ids=[];window.owner=false;
  const a=window.a={view:document.body,$:id=>document.getElementById(id),requireOwner:()=>owner,normalizeFilterValue:x=>String(x).trim().toLowerCase(),effectiveFormat:c=>c.format,escapeHtml:x=>String(x??''),saveFbCardListPostPrefs:()=>{},normalizePostHashtags:String,postLanguageSelectHTML:id=>'<input id="'+id+'">',getPostGeneratorLanguage:()=>'en',showToast:console.log,savePostGeneratorLanguage:()=>{},getImages:c=>c.images,copyPlainText:s=>window.copied=s,safeDownloadName:String,cards:Array.from({length:62},(_,i)=>({id:i+1,name:'Card '+i,images:i===61?[]:[i+1],game:i===59?'B':'A',format:i<57?'graded':i===58?'sealed':'raw'}))};
  register(a);registerCardListPosts(a);
  Object.assign(a,{getFbCardListPostPrefs:()=>({postFormat:'drop',dropSelectionMode:'selected',dropLimit:8}),sortCardListCards:c=>c,buildFbCardListPost:c=>c.map(x=>x.id).join(),gradedPostLabel:()=>'PSA',rawConditionPostLabel:()=>'NM',loadWatermarkLogo:()=>img,loadImageForCollectionCollage:async id=>{if(id===61)throw Error('test');ids.push(id);return {img,cleanup(){}}},ensureJsZip:async()=>class{file(n,blob){if(blob.type!=='image/png'||blob.size<10000)throw Error('invalid PNG');names.push(n)}generateAsync(){return new Blob(['fixture'])}}});
  a.renderFbCardListGeneratorPage();if(a.$('fbCardListPrepareBtn'))throw Error('public');window.owner=true;a.renderFbCardListGeneratorPage();
  }""")
  p.locator('#fbCardList'+btn+'Btn').click(timeout=4000)
  p.wait_for_function("names.length===4 || document.querySelector('#fbCardListZipStatus').textContent.includes('Could not')",timeout=45000)
  print(w,p.evaluate('[names,ids.length,window.copied,fbCardListZipStatus.textContent]'))
  assert sorted(p.evaluate('ids'))==list(range(1,61))
  assert p.evaluate('names.map(n=>n.substring(5))')==['A · Slabs - 1.png','A · Slabs - 2.png','A · Raw & Sealed - 1.png','B · Raw & Sealed - 1.png']
  if btn=='Prepare':assert p.evaluate('copied')=='1,2,3,4,5,6,7,8'
  assert '2 skipped' in p.inner_text('#fbCardListZipStatus')
  p.select_option('#fbCardListPostFormat','full')
  assert 'Selected First' in p.inner_text('#fbCardListZipBtn')
  p.close()
