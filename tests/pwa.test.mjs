import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {register} from '../dev/src/app/startup.js';
import {register as registerAnalytics, initialize as initializeAnalytics} from '../dev/src/services/analytics.js';

const here=path.dirname(fileURLToPath(import.meta.url));
const repo=path.resolve(here,'..');
const dev=path.join(repo,'dev');

function read(rel){
  return fs.readFileSync(path.join(repo,rel),'utf8');
}

function pngSize(file){
  const buf=fs.readFileSync(file);
  assert.equal(buf.subarray(0,8).toString('binary'),'\x89PNG\r\n\x1a\n',file);
  return {width:buf.readUInt32BE(16),height:buf.readUInt32BE(20)};
}

test('Development web app manifest is installable and scoped to /Collect_TCG_Dev/dev/',()=>{
  const manifest=JSON.parse(read('dev/collect-tcg-manifest.webmanifest'));
  assert.equal(manifest.name,'Collect TCG');
  assert.equal(manifest.short_name,'Collect TCG');
  assert.equal(manifest.display,'standalone');
  assert.equal(manifest.start_url,'/Collect_TCG_Dev/dev/');
  assert.equal(manifest.scope,'/Collect_TCG_Dev/dev/');
  assert.equal(manifest.theme_color,'#0F1012');
  assert.equal(manifest.background_color,'#0F1012');
  const icons=manifest.icons||[];
  assert.ok(icons.some(icon=>icon.src==='./assets/icon-192.png' && icon.sizes==='192x192' && icon.type==='image/png'));
  assert.ok(icons.some(icon=>icon.src==='./assets/icon-512.png' && icon.sizes==='512x512' && icon.purpose==='any'));
  assert.ok(icons.some(icon=>icon.src==='./assets/icon-512-maskable.png' && icon.sizes==='512x512' && icon.purpose==='maskable'));
});

test('generated PWA icons exist at the required PNG dimensions',()=>{
  const expected={
    'dev/assets/icon-192.png':[192,192],
    'dev/assets/icon-512.png':[512,512],
    'dev/assets/icon-512-maskable.png':[512,512],
    'dev/assets/apple-touch-icon.png':[180,180]
  };
  for(const [rel,[width,height]] of Object.entries(expected)){
    const size=pngSize(path.join(repo,rel));
    assert.equal(size.width,width,rel);
    assert.equal(size.height,height,rel);
  }
});

test('dev/index.html exposes the required PWA meta tags and icon links',()=>{
  const html=read('dev/index.html');
  assert.match(html,/name="viewport" content="width=device-width, initial-scale=1\.0, viewport-fit=cover"/);
  assert.match(html,/name="theme-color" content="#0F1012"/);
  assert.match(html,/name="mobile-web-app-capable" content="yes"/);
  assert.match(html,/name="apple-mobile-web-app-capable" content="yes"/);
  assert.match(html,/name="apple-mobile-web-app-status-bar-style" content="black-translucent"/);
  assert.match(html,/name="apple-mobile-web-app-title" content="Collect TCG"/);
  assert.match(html,/rel="manifest" href="\.\/collect-tcg-manifest\.webmanifest"/);
  assert.match(html,/rel="apple-touch-icon" sizes="180x180" href="\.\/assets\/apple-touch-icon\.png"/);
  assert.match(html,/id="pwaInstallBanner"/);
  assert.match(html,/id="pwaInstallBtn"/);
  assert.match(html,/id="pwaInstallDismiss"/);
});

test('service worker registers under the Dev scope and never caches live listing or API data',()=>{
  const sw=read('dev/sw.js');
  const startup=read('dev/src/app/startup.js');
  assert.match(sw,/collect-tcg-dev-pwa-2027-01-02-v01/);
  assert.doesNotMatch(sw,/collect-tcg-dev-pwa-2026-12-30-v06/);
  assert.doesNotMatch(sw,/collect-tcg-dev-pwa-2026-12-30-v05/);
  assert.doesNotMatch(sw,/collect-tcg-dev-pwa-2026-12-30-v04/);
  assert.doesNotMatch(sw,/collect-tcg-dev-pwa-2026-12-30-v03/);
  assert.doesNotMatch(sw,/collect-tcg-dev-pwa-2026-12-30-v02/);
  assert.doesNotMatch(sw,/collect-tcg-dev-pwa-2026-12-30-v01/);
  assert.match(sw,/request\.method!=="GET"/);
  assert.match(sw,/url\.origin!==self\.location\.origin/);
  assert.match(sw,/supabase/);
  assert.match(sw,/isHtmlNavigation\(request\)\) return;/);
  assert.match(sw,/key\.startsWith\("collect-tcg-dev-pwa-"\) && key!==CACHE/);
  assert.doesNotMatch(sw,/cache\.put\(request[\s\S]*text\/html/);
  assert.match(startup,/navigator\.serviceWorker\.register\(root\+"sw\.js",\{scope:root\}\)/);
  assert.match(startup,/\/Collect_TCG_Dev\/dev\//);
  assert.match(startup,/script===currentWorker/);
  assert.doesNotMatch(startup,/registrations\.map\(registration=>registration\.unregister\(\)\)/);
  assert.doesNotMatch(startup,/keys\.map\(key=>caches\.delete\(key\)\)/);
  assert.match(sw,/insights_excluded/);
  assert.doesNotMatch(sw,/searchParams\.delete/);
  assert.doesNotMatch(sw,/location\.hash/);
});

test('install prompt helpers hide in standalone mode and keep the iOS two-step tip',()=>{
  const store=new Map();
  const banner={hidden:true,dataset:{},querySelector(){return copy;}};
  const copy={textContent:''};
  const installBtn={textContent:'Install'};
  const controls={
    pwaInstallBanner:banner,
    pwaInstallCopy:copy,
    pwaInstallBtn:installBtn
  };
  const appContext={
    localStorage:{
      getItem:key=>store.get(key)??null,
      setItem:(key,value)=>store.set(key,String(value))
    },
    $:id=>controls[id]||null
  };

  const originalMatchMedia=globalThis.matchMedia;
  const originalNavigator=globalThis.navigator;
  const originalLocation=globalThis.location;
  globalThis.location={pathname:'/'};
  globalThis.matchMedia=query=>({matches:String(query).includes('standalone'),addEventListener(){}});
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{standalone:false,userAgent:'Mozilla/5.0',platform:'Linux',maxTouchPoints:0}});

  try{
    register(appContext);
    assert.equal(appContext.collectTcgDevPwaRoot(),'/');
    assert.equal(appContext.isStandaloneDisplay(),true);
    appContext.showPwaInstallBanner('android');
    assert.equal(banner.hidden,true);

    globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:{standalone:true,userAgent:'Mozilla/5.0',platform:'iPhone',maxTouchPoints:5}});
    assert.equal(appContext.isStandaloneDisplay(),true);
    appContext.showPwaInstallBanner('ios');
    assert.equal(banner.hidden,true);

    Object.defineProperty(globalThis,'navigator',{configurable:true,value:{standalone:false,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',platform:'iPhone',maxTouchPoints:5}});
    assert.equal(appContext.isStandaloneDisplay(),false);
    assert.equal(appContext.isIosInstallBrowser(),true);
    appContext.showPwaInstallBanner('ios');
    assert.equal(banner.hidden,false);
    assert.equal(banner.dataset.mode,'ios');
    assert.equal(copy.textContent,'Tap Share → Add to Home Screen.');
    assert.equal(installBtn.textContent,'Got it');

    store.set('collect_tcg_pwa_dismissed_v1','1');
    banner.hidden=true;
    appContext.showPwaInstallBanner('android');
    assert.equal(banner.hidden,true);
  }finally{
    globalThis.matchMedia=originalMatchMedia;
    globalThis.location=originalLocation;
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:originalNavigator});
  }
});

function exclusionHarness({search='',hash='',standalone=true,stored=false}={}){
  const store=new Map();
  if(stored) store.set('collect_tcg_analytics_excluded_device_v1','1');
  const rpcCalls=[];
  const link={href:'./collect-tcg-manifest.webmanifest',dataset:{},getAttribute(){return this.href;}};
  const historyState={url:`https://collecttcg.github.io/Collect_TCG_Dev/dev/${search}${hash}`};
  const locationObj={
    get href(){return historyState.url;},
    get origin(){return 'https://collecttcg.github.io';},
    get hostname(){return 'collecttcg.github.io';},
    get pathname(){return '/Collect_TCG_Dev/dev/';},
    get search(){return new URL(historyState.url).search;},
    get hash(){return new URL(historyState.url).hash;}
  };
  globalThis.location=locationObj;
  globalThis.window=globalThis;
  globalThis.history={replaceState(_s,_t,next){
    historyState.url=new URL(next, historyState.url).href;
  }};
  globalThis.document={
    cookie:'',
    querySelector(sel){return sel==='link[rel="manifest"]'?link:null;}
  };
  globalThis.matchMedia=query=>({matches:standalone && String(query).includes('standalone'),addEventListener(){}});
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{standalone,userAgent:'Mozilla/5.0',platform:'Linux',maxTouchPoints:0}});
  const appContext={
    localStorage:{
      getItem:key=>store.has(key)?store.get(key):null,
      setItem:(key,value)=>store.set(key,String(value)),
      removeItem:key=>store.delete(key)
    },
    sessionStorage:{getItem(){return null;},setItem(){},removeItem(){}},
    ANALYTICS_EXCLUDED_DEVICE_KEY:'collect_tcg_analytics_excluded_device_v1',
    ANALYTICS_EXCLUDED_DEVICE_COOKIE:'collect_tcg_analytics_excluded_v1',
    ANALYTICS_EXCLUSION_COOKIE_MAX_AGE:60,
    isOwnerAuthenticated:()=>false,
    isOwnerMode:()=>false,
    supabaseClient:{rpc:async(name)=>{rpcCalls.push(name);return {data:true,error:null};},functions:{invoke:async()=>({error:null})}},
    $:()=>null
  };
  registerAnalytics(appContext);
  initializeAnalytics(appContext);
  return {appContext,store,rpcCalls,link,historyState};
}

test('standalone PWA install marker excludes the device before any insight events fire',async()=>{
  const original={location:globalThis.location,history:globalThis.history,document:globalThis.document,matchMedia:globalThis.matchMedia,navigator:globalThis.navigator};
  try{
    const {appContext,store,rpcCalls}=exclusionHarness({search:'?insights_excluded=1',standalone:true});
    assert.equal(appContext.isStandaloneDisplay?.() ?? true, true);
    assert.equal(appContext.analyticsExclusionInstallMarkerPresent(),true);
    assert.equal(appContext.isAnalyticsExcludedDevice(),true);
    assert.equal(appContext.applyAnalyticsExclusionInstallMarker(),true);
    assert.equal(store.get('collect_tcg_analytics_excluded_device_v1'),'1');
    assert.equal(appContext.analyticsExclusionInstallMarkerPresent(),false);
    assert.equal(await appContext.recordAnalyticsSession(),false);
    assert.equal(await appContext.recordWebsiteVisit(),false);
    assert.equal(appContext.recordCardViewEvent({id:'card-1'}),false);
    assert.deepEqual(rpcCalls,[]);
  }finally{
    globalThis.location=original.location;
    globalThis.history=original.history;
    globalThis.document=original.document;
    globalThis.matchMedia=original.matchMedia;
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:original.navigator});
  }
});

test('excluded standalone storage blocks visits and card views without a URL marker',async()=>{
  const original={location:globalThis.location,history:globalThis.history,document:globalThis.document,matchMedia:globalThis.matchMedia,navigator:globalThis.navigator};
  try{
    const {appContext,rpcCalls,link}=exclusionHarness({standalone:true,stored:true});
    assert.equal(appContext.isAnalyticsExcludedDevice(),true);
    appContext.syncAnalyticsExclusionPwaInstallState();
    assert.equal(link.dataset.exclusionManifest,'1');
    assert.match(String(link.href),/^blob:/);
    assert.equal(await appContext.recordWebsiteVisit(),false);
    assert.equal(appContext.recordCardViewEvent({id:'card-2'}),false);
    assert.deepEqual(rpcCalls,[]);
    const pairing=appContext.analyticsExclusionPairingUrl('7KQ9M4PX2R');
    assert.equal(pairing,'https://collecttcg.github.io/Collect_TCG_Dev/dev/#/analytics-exclude?code=7KQ9M4PX2R');
  }finally{
    globalThis.location=original.location;
    globalThis.history=original.history;
    globalThis.document=original.document;
    globalThis.matchMedia=original.matchMedia;
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:original.navigator});
  }
});

test('safe-area CSS variables keep standalone PWA chrome clear of iOS insets',()=>{
  const foundation=read('dev/src/styles/01-foundation.css');
  const components=read('dev/src/styles/02-components.css');
  const html=read('dev/index.html');
  assert.match(foundation,/--safe-top:env\(safe-area-inset-top,0px\)/);
  assert.match(foundation,/--safe-bottom:env\(safe-area-inset-bottom,0px\)/);
  assert.match(foundation,/--safe-left:env\(safe-area-inset-left,0px\)/);
  assert.match(foundation,/--safe-right:env\(safe-area-inset-right,0px\)/);
  assert.match(components,/DEV 2026-12-26-v02 — iOS standalone PWA safe areas/);
  assert.match(components,/padding-top:var\(--safe-top\) !important/);
  assert.match(components,/position:sticky !important/);
  assert.match(components,/overflow-x:clip !important/);
  assert.match(components,/bottom:calc\(18px \+ var\(--safe-bottom\)\) !important/);
  assert.match(components,/top:calc\(18px \+ var\(--safe-top\)\) !important/);
  assert.match(html,/viewport-fit=cover/);
  assert.match(html,/apple-mobile-web-app-status-bar-style" content="black-translucent"/);
  assert.match(foundation,/var\(--safe-bottom\)/);
  assert.match(components,/var\(--safe-top\)/);
  assert.match(components,/var\(--safe-bottom\)/);
});

test('Development shell cache-busts CSS and JS at 2027-01-02-v01',()=>{
  const html=read('dev/index.html');
  const reviews=read('dev/reviews/index.html');
  const main=read('dev/src/main.js');
  const startup=read('dev/src/app/startup.js');
  const components=read('dev/src/styles/02-components.css');
  assert.match(html,/01-foundation\.css\?[^"]*pwa=2026-12-26-v02/);
  assert.match(html,/01-foundation\.css\?[^"]*carousell=2027-01-02-v01/);
  assert.match(html,/02-components\.css\?[^"]*safe-area=2026-12-26-v02/);
  assert.match(html,/02-components\.css\?[^"]*filters=2026-12-28-v02/);
  assert.match(html,/src\/main\.js\?v=2027-01-02-v01/);
  assert.match(reviews,/pwa=2026-12-26-v02/);
  assert.match(reviews,/carousell=2027-01-02-v01/);
  assert.match(reviews,/safe-area=2026-12-26-v02/);
  assert.match(reviews,/filters=2026-12-28-v02/);
  assert.match(reviews,/main\.js\?v=2027-01-02-v01/);
  assert.match(main,/register-features\.js\?v=2027-01-02-v01/);
  assert.match(main,/initialize\.js\?v=2027-01-02-v01/);
  assert.match(startup,/collect-tcg-dev-pwa-2027-01-02-v01/);
  assert.match(components,/top:auto !important/);
  assert.doesNotMatch(components,/pill-filter-summary:not\(\[hidden\]\)\{\s*top:calc\(var\(--mobile-header-h\)/);
  assert.doesNotMatch(html,/main\.js\?v=2026-12-30-v06/);
  assert.doesNotMatch(html,/main\.js\?v=2026-12-30-v05/);
  assert.doesNotMatch(html,/main\.js\?v=2026-12-30-v04/);
  assert.doesNotMatch(html,/main\.js\?v=2026-12-30-v03/);
  assert.doesNotMatch(html,/main\.js\?v=2026-12-30-v02/);
  assert.doesNotMatch(html,/main\.js\?v=2026-12-30-v01/);
  assert.doesNotMatch(startup,/collect-tcg-dev-pwa-2026-12-30-v06/);
  assert.doesNotMatch(startup,/collect-tcg-dev-pwa-2026-12-30-v05/);
  assert.doesNotMatch(startup,/collect-tcg-dev-pwa-2026-12-30-v04/);
  assert.doesNotMatch(startup,/collect-tcg-dev-pwa-2026-12-30-v03/);
  assert.doesNotMatch(startup,/collect-tcg-dev-pwa-2026-12-30-v02/);
  assert.doesNotMatch(startup,/collect-tcg-dev-pwa-2026-12-30-v01/);
});

test('static manifest start_url stays clean for non-excluded installs',()=>{
  const manifest=JSON.parse(read('dev/collect-tcg-manifest.webmanifest'));
  assert.equal(manifest.start_url,'/Collect_TCG_Dev/dev/');
  assert.doesNotMatch(JSON.stringify(manifest),/insights_excluded/);
  const html=read('dev/index.html');
  assert.match(html,/insights_excluded/);
  const startup=read('dev/src/app/startup.js');
  const applyAt=startup.indexOf('applyAnalyticsExclusionInstallMarker');
  const visitAt=startup.indexOf('recordWebsiteVisit');
  assert.ok(applyAt>=0 && visitAt>applyAt);
});
