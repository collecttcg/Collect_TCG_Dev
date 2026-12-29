import {registerInventoryShell} from '../dev/src/features/inventory/page-shell.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerFeatures} from '../dev/src/app/register-features.js';
import {register as registerAuth} from '../dev/src/services/auth.js';
const golden=JSON.parse(fs.readFileSync(new URL('./v92-golden.json',import.meta.url),'utf8'));
const constants=JSON.parse(fs.readFileSync(new URL('./constants.json',import.meta.url),'utf8'));
function readSource(path){return fs.readFileSync(new URL(path,import.meta.url),'utf8');}
function postGeneratorSource(){return [
 '../dev/src/features/social/posts.js',
 '../dev/src/features/social/posts-giveaway.js',
 '../dev/src/features/social/posts-marketplace.js',
 '../dev/src/features/social/posts-card-list.js'
].map(readSource).join('\n');}
function inventoryPageSource(){return [
 '../dev/src/features/inventory/page-shell.js',
 '../dev/src/features/inventory/page.js'
].map(readSource).join('\n');}

function app(){
 const a={...constants};registerFeatures(a);
 Object.assign(a,{cards:structuredClone(golden.cards),pillFilterState:Object.fromEntries(['game','grade','language','era','availability','series'].map(k=>[k,new Set()])),collectionCardOrderById:new Map(),inventoryCardOrderById:new Map(),collectionGameOrderByKey:new Map(),inventoryGameOrderByKey:new Map()});
 a.isOwnerMode=()=>a.owner;
 a.getPriceCurrencyPreference=()=>a.currency;
 a.$=id=>a.controls[id];
 return a;
}
test('all 350 V92 filter/sort results are preserved by the modular app',()=>{
 const a=app();for(const scenario of golden.scenarios){Object.assign(a,{controls:Object.fromEntries(Object.entries(scenario.control).map(([k,v])=>[k,{value:v}])),listingAvailabilityScope:scenario.scope,currency:scenario.currency,activeQuickFilter:scenario.quick,owner:scenario.owner});assert.deepEqual(a.getFiltered().map(c=>c.id),scenario.expected);}
});
test('Related Cards preserve availability/diversity while prioritizing stronger collector matches',()=>{
 const a=app();
 for(const row of golden.related){
  const results=a.getRelatedCards(row.source,6);
  assert.ok(results.length<=6);
  assert.ok(results.every(card=>card.id!==row.source.id));
  assert.ok(results.every(card=>a.isLiveLifecycle(card)));
  assert.ok(results.every(card=>a.normalizeFilterValue(card.availability||'Available')==='available' ||
    (a.normalizeFilterValue(row.source.availability||'Available')==='collection (nfs)' &&
     a.normalizeFilterValue(card.availability||'Available')==='collection (nfs)')));
  const identities=results.map(card=>a.relatedCardIdentityKey(card));
  for(const identity of new Set(identities)) assert.ok(identities.filter(value=>value===identity).length<=2);
 }

 const source={id:'source',game:'One Piece Card Game',series:'Treasure Cup 2024',name:'Monkey D. Luffy Winner',card_code:'OP01-001',era:'Championship',language:'ENG',format:'Graded',availability:'Available',lifecycle_status:'live',grading:[{company:'PSA',grade:'10'}],price_usd:3000};
 const sameCode={...source,id:'same-code',name:'Monkey D. Luffy Finalist',grading:[{company:'PSA',grade:'9'}],price_usd:2800};
 const sameCharacter={...source,id:'same-character',card_code:'P-001',series:'Regional 2024',name:'Monkey D. Luffy Promo',price_usd:2600};
 const sameEvent={...source,id:'same-event',card_code:'OP01-002',name:'Roronoa Zoro Winner',price_usd:2500};
 const generic={...source,id:'generic',card_code:'OP09-001',series:'Modern Booster',name:'Random Character',era:'Modern',price_usd:2900};
 a.cards=[source,sameCode,sameCharacter,sameEvent,generic];
 const ranked=a.getRelatedCards(source,4);
 assert.equal(ranked[0].id,'same-code');
 assert.ok(ranked.findIndex(card=>card.id==='same-character') < ranked.findIndex(card=>card.id==='generic'));
 assert.ok(ranked.findIndex(card=>card.id==='same-event') < ranked.findIndex(card=>card.id==='generic'));
});
test('feature registry has no missing cross-module dependencies',()=>{
 const a=app();const map=JSON.parse(fs.readFileSync(new URL('../docs/function-map.json',import.meta.url),'utf8'));for(const row of map)assert.equal(typeof a[row.name],'function',row.name);assert.equal(map.length,654);
 for(const name of ['getInventoryViewMode','setInventoryViewMode','effectiveInventoryViewMode'])assert.equal(a[name],undefined,name);
});

test('critical retained features remain registered and their public intents remain available',()=>{
 const map=JSON.parse(fs.readFileSync(new URL('../docs/function-map.json',import.meta.url),'utf8'));
 const names=new Set(map.map(row=>row.name));
 for(const name of ['isOwnerMode','requireOwner','applyOwnerMode','renderContactPage','publicContactSellerMessage','loadGiveaways','saveGiveaway','renderCarousellPostGeneratorPage','isAnalyticsExcludedDevice','createAnalyticsExclusionPairingCode'])assert.ok(names.has(name),name);
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const details=source('../dev/src/features/cards/details.js');
 for(const intent of ['Availability','Make an offer','More photos / video','COD / meetup'])assert.ok(details.includes(intent),intent);
 const giveaway=source('../dev/src/features/content/giveaways-data.js');
 assert.match(giveaway,/bonus/i);
 const posts=postGeneratorSource();
 assert.match(posts,/Facebook Group/i);
 assert.match(posts,/Carousell/i);
 const analytics=readSource('../dev/src/services/analytics.js');
 assert.match(analytics,/analyticsExclusionPairingUrl/);
});

test('card list generator keeps the detailed format and limits the short drop post',()=>{
 const a=app();
 a.getWebsiteShareUrl=()=>"https://example.test/#/inventory";
 a.collectSocialPostLines=()=>[];
 const cards=golden.cards.slice(0,6);
 const prefs={listTitle:"TEST DROP",dropLimit:3,hashtags:"#tcg"};
 const drop=a.buildFbCardListPost(cards,{...prefs,postFormat:"drop"});
 assert.match(drop,/CARD DROP/);
 assert.match(drop,/Explore all listings on our website and eBay/);
 assert.match(drop,/Search for Collect TCG MY & SG/);
 assert.match(drop,/Direct purchase discounts available/);
 assert.doesNotMatch(drop,/https?:|www\.|OFFICIAL COLLECT TCG EBAY ACCOUNTS/i);
 for(const card of cards.slice(0,3)) assert.match(drop,new RegExp(card.card_code));
 for(const card of cards.slice(3)) assert.doesNotMatch(drop,new RegExp(card.card_code));
 const full=a.buildFbCardListPost(cards,{...prefs,postFormat:"full"});
 assert.match(full,/CARD LIST/);
});

test('short card drop removes repeated series text and keeps price readable',()=>{
 const a=app();
 a.getWebsiteShareUrl=()=>"https://example.test/#/inventory";
 a.collectSocialPostLines=()=>[];
 const card={
  id:'buggy',year:'1999',series:'FIRST STAGE',name:'FIRST STAGE BUGGY',card_code:'C24',era:'VINTAGE',language:'Mixed / Multiple languages',language_details:'JP × 2 · ENG × 1',
  grading:[{company:'PSA',grade:'9',pop_count:45}],price_myr:16000,price_usd:4000,price_sgd:5050,price_negotiability:'Negotiable'
 };
 const drop=a.buildFbCardDropPost([card],{listTitle:'AVAILABLE INVENTORY',dropLimit:5,hashtags:'#tcg'});
 assert.match(drop,/1\. Buggy · C24/);
 assert.match(drop,/1999 · First Stage · Mixed \/ Multiple languages: JP × 2 · ENG × 1 · PSA 9 · POP 45 · Vintage/);
 assert.match(drop,/RM 16,000 · US\$4,000 · S\$5,050 · negotiable/);
 assert.doesNotMatch(drop,/PRICE\s*:/);
});

test('every post generator shares an English-default template language selector',()=>{
 const a=app();
 a.getWebsiteShareUrl=()=>"https://example.test/#/inventory";
 a.collectSocialPostLines=()=>[];
 assert.equal(a.normalizePostLanguage(),"en");
 assert.equal(a.normalizePostLanguage("zh"),"zh");
 assert.equal(a.normalizePostLanguage("unsupported"),"en");
 const card={
  id:'language-post',name:'KOREAN / CHINESE PROMOS',card_code:'DON!!',year:'2024',series:'Championship',language:'Mixed / Multiple languages',language_details:'KR × 1 · CN × 1',availability:'Available',format:'Raw',condition:'Mint',grading:[],price_myr:7000
 };
 const chinese=a.buildFbCardListPost([card],{postFormat:'drop',language:'zh',listTitle:'AVAILABLE INVENTORY',dropLimit:3,hashtags:'#tcg'});
 assert.match(chinese,/卡牌上新/);
 assert.match(chinese,/欢迎在我们的网站和 eBay 浏览所有商品/);
 assert.doesNotMatch(chinese,/https?:|www\./i);
 assert.match(chinese,/Mixed \/ Multiple languages: KR × 1 · CN × 1/);
 const source=postGeneratorSource();
 for(const id of ['fbPostLanguage','winnerPostLanguage','fbGiveawayLanguage','carousellPostLanguage','fbCardListLanguage']) assert.match(source,new RegExp(id));
 for(const language of ['English','Bahasa Melayu','中文（简体）','日本語','한국어']) assert.match(source,new RegExp(language));
});

test('language details preserve a single filter value and an optional exact breakdown',()=>{
 const a=app();
 a.LANGUAGE_OPTIONS=['JP','ENG','KR','CN','Mixed / Multiple languages','N/A'];
 a.LIFECYCLE_OPTIONS=['live','draft','archived'];
 assert.ok(a.LANGUAGE_OPTIONS.includes('Mixed / Multiple languages'));
 assert.ok(a.LANGUAGE_OPTIONS.includes('N/A'));
 a.languageDetailsSupported=true;
 const db=a.cardToDb({
  name:'Mixed-language lot',language:'Mixed / Multiple languages',language_details:'JP × 2 · ENG × 1',
  grading:[],availability:'Available',format:'Raw',condition:'NM'
 });
 assert.equal(db.language,'Mixed / Multiple languages');
 assert.equal(db.language_details,'JP × 2 · ENG × 1');
 const card=a.dbToCard({id:'language-test',name:'Mixed-language lot',language:db.language,language_details:db.language_details});
  assert.equal(card.language_details,'JP × 2 · ENG × 1');
 assert.match(
  a.cardWriteErrorText({message:'new row violates check constraint "cards_language_check"'},'update'),
  /EXTEND-LANGUAGE-OPTIONS\.sql/
 );
});

test('card edits do not depend on a full REST row being returned after save',async()=>{
 const a=app();
 a.owner=true;
 a.requireOwner=()=>true;
 a.LIFECYCLE_OPTIONS=['live','draft','archived'];
 a.languageDetailsSupported=true;
 a.lifecycleSupported=true;
 a.soldAtSupported=false;
 const calls=[];
 a.supabaseClient={
  from:table=>({
   update:payload=>({
    eq:(field,value)=>({
     select:columns=>({
      maybeSingle:()=>{
       calls.push({table,payload,field,value,columns});
       return {data:{id:value},error:null};
      }
     })
    })
   })
  })
 };
 const saved=await a.updateCardStorage({
  id:'language-test',name:'mixed-language lot',card_code:'don!!',game:'One Piece Card Game',
  language:'Mixed / Multiple languages',language_details:'KR × 1, CN × 1',grading:[],
  availability:'Available',format:'Raw',condition:'NM',lifecycle_status:'live'
 });
 assert.equal(calls.length,1);
 assert.equal(calls[0].columns,'id');
 assert.equal(calls[0].payload.language_details,'KR × 1, CN × 1');
 assert.equal(saved.language_details,'KR × 1, CN × 1');
 assert.equal(saved.name,'MIXED-LANGUAGE LOT');
});

test('Edit preserves saved manual USD/SGD until MYR is changed or rate refresh is requested',async()=>{
 const a=app();
 const control=value=>({
  value:String(value),
  dataset:{},
  listeners:{},
  addEventListener(type,handler){this.listeners[type]=handler;}
 });
 const myr=control(1000);
 const usd=control(333);
 const sgd=control(444);
 a.controls={editPriceMYR:myr,editPriceUSD:usd,editPriceSGD:sgd};
 a.FX_PRICE_ROUND_STEP=50;
 a.FX_CLEAN_HUNDRED_TOLERANCE=20;
 a.fetchCurrentMyrFxRates=async()=>({usdPerMyr:0.25,sgdPerMyr:0.30,fetchedAt:Date.now(),source:'test'});
 a.updateFxRateStatus=()=>{};

 a.wireAutoCurrencyConversion('edit');
 await new Promise(resolve=>setImmediate(resolve));

 assert.equal(usd.value,'333');
 assert.equal(sgd.value,'444');

 myr.value='2000';
 myr.listeners.input();
 assert.equal(usd.value,'500');
 assert.equal(sgd.value,'600');
});

test('owner save flows distinguish an unsaved card from non-critical post-save work',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const add=source('../dev/src/features/owner/add.js');
 const editor=source('../dev/src/features/owner/editor.js');
 assert.match(add,/Card was not saved\. Please refresh and try again\./);
 assert.match(add,/Card added · \$\{postSaveStep/);
 assert.doesNotMatch(add,/Card saved; a follow-up step failed/);
 assert.match(editor,/Card was not saved\. Please refresh and try again\./);
 assert.match(editor,/cleanupSaved=await appContext\.cleanupRemovedCardStorageImages/);
 assert.match(editor,/Card updated · \$\{postSaveStep/);
 assert.doesNotMatch(editor,/Card saved; a follow-up step failed/);
});

test('Inventory omits rearrange while Collection keeps it',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const details=source('../dev/src/features/cards/details.js');
 const inventory=inventoryPageSource();
 assert.match(details,/async function downloadInventoryQrImage\(\)/);
 assert.match(details,/Collect-TCG-Inventory-QR\.png/);
 assert.doesNotMatch(inventory,/inventoryQrDownloadBtn|inventoryExportCollageBtn|inventoryMobileCollageBtn|copyFilterLinkBtn/);
 assert.doesNotMatch(inventory,/inventoryRearrangeBtn|inventoryMobileOwnerBtn|Rearrange Inventory/);
 for(const mobile of [false,true]) for(const owner of [false,true]){
   const a={escapeHtml:String};
   registerInventoryShell(a);
   Object.assign(a,{canManageCollectionOrder:()=>owner,isMobileOwnerBlocked:()=>mobile,isOwnerMode:()=>owner&&!mobile,getRecentlyViewedCards:()=>[],getPriceCurrencyPreference:()=>"USD",LISTING_PER_PAGE_OPTIONS:[40],listingPerPage:40});
   const html=a.inventoryPageHTML({},"inventory");
   assert.doesNotMatch(html,/Rearrange|Save Order/);
   assert.equal(html.includes('id="inventoryMobileOwnerLogoutBtn"'),mobile&&owner);
   const collection=a.inventoryPageHTML({},"collection");
   assert.equal(collection.includes('id="collectionRearrangeBtn"'),owner);
   assert.equal(collection.includes('id="collectionMobileOwnerBtn"'),mobile&&owner);
 }
 assert.match(inventory,/id="collectionExportCollageBtn"/);
});

test('buyer contact makes worldwide shipping a clear option alongside MY/SG COD',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const details=source('../dev/src/features/cards/details.js');
 const html=source('../dev/index.html');
 const mobile=source('../dev/src/ui/enhancement-2.js');
 assert.match(details,/Worldwide Shipping/);
 assert.match(details,/Shipping \/ delivery/);
 assert.match(details,/Is international shipping available to my location\?/);
 assert.match(details,/COD \/ meetup in MY &amp; SG/);
 assert.match(html,/data-inquiry-intent="shipping">Shipping \/ delivery/);
 assert.match(html,/High-value delivery by arrangement · COD \/ meetup in Malaysia &amp; Singapore/);
 assert.match(mobile,/shipping:"Copy a shipping inquiry"/);
});


test('home titles use a consistent uppercase display style and trust copy stays readable',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const css=source('../dev/src/styles/02-components.css');
 assert.match(css,/\.home-premium-hero-copy h2,[\s\S]*\.home-premium-trust-points strong\{[\s\S]*text-transform:uppercase/);
 assert.match(css,/\.home-premium-trust-copy h3\{\s*font-size:clamp\(23px,1\.55vw,30px\)/);
 assert.match(css,/\.home-premium-trust-points small\{\s*font-size:clamp\(10\.5px,\.68vw,13px\)/);
 assert.match(css,/@media\(max-width:800px\)\{[\s\S]*\.home-premium-trust-copy h3\{font-size:22px;\}/);
});


test('the Home currency label is readable without changing other currency controls',()=>{
 const css=readSource('../dev/src/styles/02-components.css');
 assert.match(css,/\.home-premium-currency > span:not\(\.sr-only\)\{\s*font-size:12px !important;/);
 assert.match(css,/\.home-premium-currency select\{\s*font-size:11px !important;/);
});


test('trust descriptions stay on one line and Collection accordion uses the gold accent',()=>{
 const css=readSource('../dev/src/styles/02-components.css');
 assert.match(css,/\.home-premium-trust-points small\{[\s\S]*white-space:nowrap/);
 assert.match(css,/\.collection-game-group-header\{[\s\S]*border-color:rgba\(227,179,65,\.28\)/);
 assert.match(css,/\.collection-game-chevron\{[\s\S]*color:#efc45d/);
});


test('Collection NFS cards use the same gold accent rather than a purple stripe',()=>{
 const css=readSource('../dev/src/styles/02-components.css');
 assert.match(css,/\.card\.nfs-collection-card\{[\s\S]*--stripe:#e3b341 !important/);
 assert.match(css,/inset 3px 0 0 rgba\(227,179,65,\.70\)/);
});


test('Inventory and Sold cards use gold stripes without changing their status badges',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const inventory=inventoryPageSource();
 const css=source('../dev/src/styles/02-components.css');
 assert.match(inventory,/\["inventory","sold"\]\.includes\(appContext\.listingAvailabilityScope\)/);
 assert.match(inventory,/grid\.classList\.add\("gold-card-stripes"\)/);
 assert.match(css,/#invGrid\.gold-card-stripes \.card\{\s*--stripe:#e3b341 !important;/);
});

test('balanced card drop mix prioritizes different games before repeating one',()=>{
 const a=app();
 const cards=[
  {id:'a',game:'ONE PIECE',series:'Alpha',era:'Vintage',grading:[{company:'PSA',grade:'10'}]},
  {id:'b',game:'ONE PIECE',series:'Beta',era:'Modern',grading:[{company:'PSA',grade:'9'}]},
  {id:'c',game:'GUNDAM',series:'Gamma',era:'Modern',grading:[]},
  {id:'d',game:'ZATCH BELL',series:'Delta',era:'Vintage',grading:[]}
 ];
 assert.deepEqual(a.balancedCardDropCards(cards,4).map(card=>card.id),['a','c','d','b']);
});

test('SEO phase 1 preserves legacy card routes and activates clean URLs only after generation',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const utilities=source('../dev/src/features/core/utilities.js');
 const routing=source('../dev/src/app/routing.js');
 const details=source('../dev/src/features/cards/details.js');
 const html=source('../dev/index.html');
 const generator=source('../tools/generate-seo.mjs');

 assert.match(utilities,/function seoCardSlug\(card\)/);
 assert.match(utilities,/function publishedSeoCardUrl\(card\)/);
 assert.match(utilities,/seoCardSlugMap\s*=\s*new Map\(\)/);
 assert.match(routing,/meta\[name="collect-tcg-card-id"\]/);
 assert.match(routing,/return `card\/\$\{seoCardId\}`/);
 assert.match(details,/publishedSeoCardUrl\(card\)/);
 assert.match(details,/cardShareHash\(cardId\)/);
 assert.match(routing,/history\.pushState\(state,"",cleanUrl\.pathname\+cleanUrl\.search\+cleanUrl\.hash\)/);
 assert.match(routing,/collectTcgSpaCardId=id/);
 assert.match(routing,/collect_tcg_clean_card_return_v1/);
 assert.doesNotMatch(routing,/location\.assign\(clean\)/);
 assert.match(details,/history\.replaceState\(state,"",target\)/);
 assert.match(details,/location\.assign\(new URL\(target,appContext\.siteRootUrl\(\)\)\.toString\(\)\)/);
 assert.match(html,/name="robots" content="noindex,nofollow,noarchive"/);
 assert.match(generator,/application\/ld\+json/);
 assert.match(generator,/rel="canonical"/);
 assert.match(generator,/seo-slugs\.json/);
 assert.match(generator,/cards\/\$\{slug\}\//);
 assert.doesNotMatch(generator,/slug\}--\$\{encodeURIComponent\(card\.id\)\}/);
});

test('Private listings have no static route index or private SEO input',()=>{
 const generator=fs.readFileSync(new URL('../tools/generate-seo.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(generator,/get_private_card_routes|renderPrivateCardRoutePage/);
 assert.equal(fs.existsSync(new URL('../dev/owner-card-routes.json',import.meta.url)),false);
});

test('Phase 2A discovery surfaces keep clean-card routing and source context',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const routing=source('../dev/src/app/routing.js');
 const home=source('../dev/src/features/content/home.js');
 const tiles=source('../dev/src/features/cards/tiles.js');
 const details=source('../dev/src/features/cards/details.js');

 assert.match(routing,/function rememberCardDiscoverySource\(cardId,source\)/);
 assert.match(routing,/function currentCardDiscoverySource\(\)/);
 assert.match(routing,/openCardRoute\(cardId,discoverySource=""\)/);
 assert.match(routing,/history\.pushState\(state,"",cleanUrl\.pathname\+cleanUrl\.search\+cleanUrl\.hash\)/);
 assert.doesNotMatch(routing,/location\.assign\(clean\)/);
 assert.doesNotMatch(home,/home-collector-spotlight-media" href="#\/card\//);
 assert.match(home,/data-spotlight-card-id/);
 assert.match(home,/source:"recently-added"/);
 assert.match(home,/source:"trending"/);
 assert.match(tiles,/data-discovery-source="related"/);
 assert.match(tiles,/openCardRoute\(card\.id,tile\.dataset\.discoverySource\|\|""\)/);
 assert.match(details,/rememberCardDiscoverySource\(id,el\.dataset\.discoverySource\|\|"related"\)/);
});

test('Phase 2B1 records discovery attribution only after qualified views',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const analytics=readSource('../dev/src/services/analytics.js');
 const sql=source('../migrations/2026/2026-09-24-v07-DISCOVERY-ATTRIBUTION.sql');

 assert.match(analytics,/async function recordQualifiedViewDiscoveryAttribution\(cardId,visitorId\)/);
 assert.match(analytics,/getCardDiscoverySource\?\.\(id\)/);
 assert.match(analytics,/record_card_discovery_view/);
 assert.match(analytics,/recordQualifiedViewDiscoveryAttribution\(cardId,visitorId\)\.catch/);
 assert.match(sql,/create table if not exists public\.card_discovery_views/);
 assert.match(sql,/alter table public\.card_discovery_views enable row level security/);
 assert.match(sql,/revoke all on table public\.card_discovery_views from anon, authenticated/);
 assert.match(sql,/create or replace function public\.record_card_discovery_view/);
 assert.match(sql,/grant execute on function public\.record_card_discovery_view/);
 assert.match(sql,/lifecycle_status/);
});

test('Phase 2 Trending ranks unique collectors ahead of repeat-heavy views',()=>{
 const a=app();
 a.trending7dViewsByCard=new Map([['repeat',8],['broader',3],['single',2]]);
 a.trending7dUniqueViewsByCard=new Map([['repeat',1],['broader',3],['single',1]]);
 const repeat={id:'repeat'};
 const broader={id:'broader'};
 const single={id:'single'};
 assert.ok(a.trendingCardScore(broader)>a.trendingCardScore(repeat));
 assert.ok(a.trendingCardScore(repeat)>a.trendingCardScore(single));
 const source=fs.readFileSync(new URL('../dev/src/features/content/home.js',import.meta.url),'utf8');
 assert.match(source,/trendingCardScore\(b\)-appContext\.trendingCardScore\(a\)/);
 assert.match(source,/unique qualified collector interest/);
});

test('Phase 2 discovery summary is owner-only and intentionally lightweight',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const sql=source('../migrations/2026/2026-09-24-v08-DISCOVERY-SUMMARY.sql');
 const analytics=readSource('../dev/src/services/analytics.js');
 const dashboard=source('../dev/src/features/owner/insights-dashboard.js');
 assert.match(sql,/create or replace function public\.get_card_discovery_summary/);
 assert.match(sql,/public\.is_app_owner\(\)/);
 assert.match(sql,/revoke all on function public\.get_card_discovery_summary[\s\S]*from anon/);
 assert.match(sql,/grant execute on function public\.get_card_discovery_summary[\s\S]*to authenticated/);
 assert.match(analytics,/async function fetchDiscoverySourceSummary\(start,end\)/);
 assert.match(dashboard,/Where card interest starts/);
 assert.match(dashboard,/directional context while traffic is still small/);
});

test('clean card URLs use SPA history internally while direct static pages remain supported',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const routing=source('../dev/src/app/routing.js');
 const details=source('../dev/src/features/cards/details.js');

 assert.match(routing,/state\.collectTcgSpaCardId=id/);
 assert.match(routing,/state\.collectTcgSpaCard=true/);
 assert.match(routing,/history\.pushState\(state,"",cleanUrl\.pathname\+cleanUrl\.search\+cleanUrl\.hash\)/);
 assert.match(routing,/if\(pushedCleanUrl\)\{[\s\S]*appContext\.openDetailsModal\(card\);[\s\S]*return;/);
 assert.doesNotMatch(routing,/location\.assign\(clean\)/);
 assert.match(routing,/history\.state\.collectTcgSpaCardId/);
 assert.match(routing,/meta\[name="collect-tcg-card-id"\]/);
 assert.match(routing,/window\.addEventListener\("popstate", appContext\.router\)/);

 assert.match(details,/if\(state\.collectTcgSpaCard\)\{[\s\S]*state\.collectTcgSpaCardId=id/);
 assert.match(details,/const spaCardEntry=!!\(/);
 assert.match(details,/history\.state\.collectTcgSpaCard/);
 assert.match(details,/history\.back\(\)/);
 assert.match(details,/const cleanPage=!!document\.querySelector\('meta\[name="collect-tcg-card-id"\]'\)/);
});

test('Collector Spotlight click stops before the shared card delegate',()=>{
 const source=fs.readFileSync(new URL('../dev/src/features/content/home.js',import.meta.url),'utf8');
 assert.match(source,/data-spotlight-card-id/);
 assert.match(source,/event\.preventDefault\(\);[\s\S]*event\.stopPropagation\(\);[\s\S]*openCardRoute\(id,"spotlight"\)/);
});

test('internal card opens never reload the static SEO page',()=>{
 const routing=fs.readFileSync(new URL('../dev/src/app/routing.js',import.meta.url),'utf8');
 const openStart=routing.indexOf('async function openCardRoute');
 const openEnd=routing.indexOf('\nfunction getCollectionStats',openStart);
 const openBlock=routing.slice(openStart,openEnd);

 assert.ok(openStart>=0 && openEnd>openStart);
 assert.match(openBlock,/history\.pushState\(/);
 assert.match(openBlock,/appContext\.openDetailsModal\(card\)/);
 assert.match(openBlock,/location\.hash=fallbackTarget/);
 assert.doesNotMatch(openBlock,/appContext\.router\(\)/);
 assert.doesNotMatch(openBlock,/location\.assign\(/);
});

test('Phase 3 buyer inquiries carry full card context and record explicit copies',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const details=source('../dev/src/features/cards/details.js');
 assert.match(details,/function contactCardReferenceLines\(card\)/);
 assert.match(details,/Grade \/ Condition:/);
 assert.match(details,/Language:/);
 assert.match(details,/Price:/);
 assert.match(details,/Link:/);
 assert.match(details,/recordCardEngagement\(card\.id,"inquiry_copy",platform\)/);
 assert.match(details,/inquiry copied and ready to paste/);
});

test('Phase 3 owner card details reuse existing analytics for a private conversion summary',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const analytics=readSource('../dev/src/services/analytics.js');
 const details=source('../dev/src/features/cards/details.js');
 assert.match(analytics,/async function fetchOwnerCardConversionSummary\(cardId/);
 assert.match(analytics,/appContext\.fetchInsights\(start,end,\{silent:true\}\)/);
 assert.match(analytics,/appContext\.fetchCardEngagementInsights\(start,end\)/);
 assert.match(analytics,/ownerCardConversionSummaryCache/);
 assert.match(analytics,/ownerCardConversionSummaryCache = new Map/);
 assert.match(details,/data-owner-conversion="unique"/);
 assert.match(details,/data-owner-conversion="favorites"/);
 assert.match(details,/data-owner-conversion="intent"/);
 assert.match(details,/data-owner-conversion="intent-rate"/);
 assert.match(details,/appContext\.refreshOwnerCardConversionSummary\(card\.id\)/);
});

test('Phase 3 card-detail media preloading deduplicates image requests',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const catalogue=source('../dev/src/services/catalogue.js');
 const tiles=source('../dev/src/features/cards/tiles.js');
 assert.match(catalogue,/cardImageLoadPromises\.get\(id\)/);
 assert.match(catalogue,/cardImageLoadPromises\.set\(id,request\)/);
 assert.match(catalogue,/async function preloadCardDetailsMedia\(card\)/);
 assert.match(tiles,/addEventListener\("pointerover"/);
 assert.match(tiles,/addEventListener\("focusin"/);
 assert.match(tiles,/preloadCardDetailsMedia\?\.\(card\)/);
});

test('Phase 3 direct card entry renders before unrelated content finishes loading',()=>{
 const startup=fs.readFileSync(new URL('../dev/src/app/startup.js',import.meta.url),'utf8');
 assert.match(startup,/const directCardEntry=String\(initialRoute\|\|""\)\.startsWith\("card\/"\)/);
 assert.match(startup,/if\(directCardEntry\)\{\s*cardsLoaded=await appContext\.loadCards\(\)/);
 assert.match(startup,/appContext\.router\(\);[\s\S]*if\(directCardEntry\)\{[\s\S]*Promise\.allSettled/);
});

test('Phase 3 Owner Insights surfaces saved cards that have not produced buyer intent',()=>{
 const dashboard=fs.readFileSync(new URL('../dev/src/features/owner/insights-dashboard.js',import.meta.url),'utf8');
 assert.match(dashboard,/const savedWithoutIntent=safe/);
 assert.match(dashboard,/favorite_adds\|\|0\)>=1 && contactIntent\(row\)===0/);
 assert.match(dashboard,/Saved without contact/);
 assert.match(dashboard,/review price or trust signals/);
});



test('2026-09-25-v06 visitor UX keeps discovery, recovery, sharing and keyboard behavior together',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const inventory=inventoryPageSource();
 const filtering=source('../dev/src/features/inventory/filtering.js');
 const details=source('../dev/src/features/cards/details.js');
 const home=source('../dev/src/features/content/home.js');

 assert.match(inventory,/id="pillFilterSummary"/);
 assert.match(inventory,/id="inventoryResultCount"/);
 assert.match(inventory,/data-empty-clear-all/);
 assert.match(inventory,/data-empty-clear-search/);
 assert.match(inventory,/data-empty-clear-price/);
 assert.match(filtering,/function cardSearchScore\(card,query\)/);
 assert.match(filtering,/function cardMatchesSmartSearch\(card,query\)/);
 assert.match(details,/navigator\.share/);
 assert.match(details,/detailsLastFocusedElement/);
 assert.match(home,/premiumShelf\("Recently Viewed"/);
 assert.match(home,/source:"recently-viewed"/);
});


test('2026-09-25-v07 extracts high-risk pagination and modal keyboard behavior',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const page=inventoryPageSource();
 const pagination=source('../dev/src/features/inventory/pagination.js');
 const details=source('../dev/src/features/cards/details.js');
 const keyboard=source('../dev/src/features/cards/modal-keyboard.js');
 assert.match(page,/createInventoryPagination/);
 assert.match(page,/inventoryPagination\.render/);
 assert.match(pagination,/function pageItems\(current,total\)/);
 assert.match(pagination,/data-page-direction="prev"/);
 assert.match(pagination,/data-page-direction="next"/);
 assert.match(details,/createModalKeyboardController/);
 assert.match(details,/imageLightboxKeyboard\?\.open/);
 assert.match(details,/imageLightboxKeyboard\?\.close/);
 assert.match(keyboard,/event\.key==="Escape"/);
 assert.match(keyboard,/event\.key!=="Tab"/);
 assert.match(keyboard,/preventScroll:true/);
});


test('2026-09-25-v08 removes duplicate desktop buy block and gives eBay image ZIP download',()=>{
 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const details=source('../dev/src/features/cards/details.js');
 const posts=postGeneratorSource();
 assert.doesNotMatch(details,/class="details-desktop-contact-socials"/);
 assert.match(details,/class="detail-buy-cta"/);
 assert.match(details,/detailsContactSocialLinksHtml\("details-buy-social-links"\)/);
 assert.match(posts,/id="ebayDownloadImages"/);
 assert.match(posts,/downloadEbayListingImagesZip\(selected/);
 assert.match(posts,/useLogoOnlyPhotos:true/);
 assert.match(posts,/includeInventoryQr:false/);
 assert.match(posts,/download eBay listing images/);
 assert.match(posts,/eBay images ZIP downloaded/);
});


test('2026-09-25-v09 keeps inventory pagination filter signature defined before initialization',()=>{
 const source=inventoryPageSource();
 const definition=source.indexOf('function currentPaginationFilterSignature()');
 const use=source.indexOf('getFilterSignature:currentPaginationFilterSignature');
 assert.ok(definition>=0,'pagination filter signature must be defined');
 assert.ok(use>definition,'pagination filter signature must be defined before pagination initialization');
 assert.match(source,/pills:pillState/);
});


test('new Inventory cards stay inside their game and use grade/raw/sealed order without rearranging existing cards',()=>{
  const a=app();
  a.cardMatchesListingScope=(card,scope)=>scope==='inventory' && card.availability!=='Collection (NFS)';
  const ids=Array.from({length:9},(_,index)=>`00000000-0000-4000-8000-${String(index+1).padStart(12,'0')}`);
  const existing=[
   {id:ids[0],name:'OPCG PSA 10',game:'One Piece Card Game',format:'Graded',grading:[{company:'PSA',grade:'10'}]},
   {id:ids[1],name:'OPCG Near Mint',game:'One Piece Card Game',format:'Raw',condition:'NM',grading:[]},
   {id:ids[2],name:'OPCG Sealed',game:'One Piece Card Game',format:'Sealed',condition:'SEALED',grading:[]},
   {id:ids[3],name:'Hyper Battle PSA 9',game:'One Piece Hyper Battle',format:'Graded',grading:[{company:'PSA',grade:'9'}]},
   {id:ids[4],name:'Hyper Battle LP',game:'One Piece Hyper Battle',format:'Raw',condition:'LP',grading:[]},
   {id:ids[5],name:'Hyper Battle Sealed',game:'One Piece Hyper Battle',format:'Sealed',condition:'SEALED',grading:[]}
  ];
  a.cards=existing.slice();
  existing.forEach((card,index)=>a.inventoryCardOrderById.set(card.id,index+1));
  a.inventoryGameOrderByKey.set(a.normalizeFilterValue('One Piece Card Game'),1);
  a.inventoryGameOrderByKey.set(a.normalizeFilterValue('One Piece Hyper Battle'),2);

  const newHp={id:ids[6],name:'Zoro C401',game:'One Piece Hyper Battle',format:'Raw',condition:'HP',grading:[],availability:'Available'};
  a.cards.push(newHp);
  assert.deepEqual(a.inventoryCustomOrderWithNewCard(newHp),[
    ids[0],ids[1],ids[2],
    ids[3],ids[4],ids[6],ids[5]
  ]);

  a.cards=existing.slice();
  const newPsa10={id:ids[7],name:'Hyper Battle PSA 10',game:'One Piece Hyper Battle',format:'Graded',grading:[{company:'PSA',grade:'10'}],availability:'Available'};
  a.cards.push(newPsa10);
  assert.deepEqual(a.inventoryCustomOrderWithNewCard(newPsa10),[
    ids[0],ids[1],ids[2],
    ids[7],ids[3],ids[4],ids[5]
  ]);

  assert.deepEqual(existing.map(card=>card.id),ids.slice(0,6));
});


test('Beta cleanup keeps migrations centralized and retained owner tools wired',()=>{
 const exists=path=>fs.existsSync(new URL(path,import.meta.url));
 for(const path of [
  '../dev/src/app/beta-config.js',
  '../dev/src/features/content/retention.js',
  '../dev/src/styles/beta.css',
  '../dev/assets/one-piece-card-game-logo.png',
  '../dev/README.md',
  '../docs/SANDBOX.md',
  '../docs/package-checksums.json'
 ]) assert.equal(exists(path),false,path);

 for(const path of [
  '../migrations/legacy/V208-GIVEAWAY-FACEBOOK-GROUP-BONUS.sql',
  '../migrations/2026/2026-09-15-v10-LANGUAGE-DETAILS.sql',
  '../migrations/2026/2026-09-15-v13-EXTEND-LANGUAGE-OPTIONS.sql',
  '../migrations/2026/2026-09-17-v18-COUNTRY-CARD-DEMAND.sql',
  '../migrations/2026/2026-09-24-v01-SEO-PUBLIC-CATALOG.sql',
  '../migrations/2026/2026-09-24-v07-DISCOVERY-ATTRIBUTION.sql',
  '../migrations/2026/2026-09-24-v08-DISCOVERY-SUMMARY.sql',
  '../migrations/2026/2026-09-26-v10-PUBLIC-HIDDEN-LISTING-GUARD.sql',
  '../migrations/2026/2026-09-28-v02-PUBLIC-SOLD-ORDER.sql',
  '../migrations/2026/2026-09-28-v04-PRIVATE-CARD-ROUTES.sql'
 ]) assert.equal(exists(path),true,path);

 const source=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8');
 const dashboard=source('../dev/src/features/owner/insights-dashboard.js');
 const bulkStatus=source('../dev/src/features/owner/bulk-status.js');
 const tools=source('../dev/src/features/owner/tools.js');
 const index=source('../dev/index.html');
 assert.match(dashboard,/27-insights-dashboard\.css/);
 assert.match(bulkStatus,/function renderQrGeneratorPage\(\)/);
 assert.match(bulkStatus,/submode==="qr"/);
 assert.match(tools,/\["qr","QR Generator","#\/inventory-tools\?mode=activity&sub=qr"\]/);
 assert.match(index,/qrcodejs\/1\.0\.0\/qrcode\.min\.js/);
});


test('filtered custom reorder preserves hidden card slots',()=>{
 const a=app();
 const ids=[
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000004',
  '00000000-0000-4000-8000-000000000005',
  '00000000-0000-4000-8000-000000000006'
 ];
 assert.deepEqual(
  a.mergeFilteredCustomOrder(ids,[ids[4],ids[2],ids[0]]),
  [ids[4],ids[1],ids[2],ids[3],ids[0],ids[5]]
 );
 assert.deepEqual(
  a.mergeFilteredCustomOrder(ids,[ids[3],ids[1]]),
  [ids[0],ids[3],ids[2],ids[1],ids[4],ids[5]]
 );
});

test('filtered rearrange stays enabled while game-order dragging is protected',()=>{
 const source=inventoryPageSource();
 assert.doesNotMatch(source,/Clear Collection filters before rearranging/);
 assert.match(source,/mergeFilteredCustomOrder\(collectionFullCustomCardIds\(\),visibleIds\)/);
 assert.match(source,/filteredRearrange\s*\?\s*Promise\.resolve\(true\)/);
 assert.match(source,/function collectionCanRearrangeGameGroups\(\)/);
});


test('Development ChatGPT/GitHub test URLs are excluded from buyer analytics without affecting Production',()=>{
  const analytics=fs.readFileSync(new URL('../dev/src/services/analytics.js',import.meta.url),'utf8');
  const startup=fs.readFileSync(new URL('../dev/src/app/startup.js',import.meta.url),'utf8');
  assert.match(analytics,/function developmentAnalyticsTestSource\(\)/);
  assert.match(analytics,/hostname!=="collecttcg\.github\.io"/);
  assert.match(analytics,/!pathname\.startsWith\("\/Collect_TCG_Dev\/"\)/);
  assert.match(analytics,/get\("analytics_test"\)/);
  assert.match(analytics,/DEVELOPMENT_ANALYTICS_TEST_SOURCES\.has\(value\)/);
  assert.match(analytics,/isDevelopmentAnalyticsTestSession\(\)/);
  assert.match(analytics,/new Set\(\["chatgpt","github","openai","automation"\]\)/);
  assert.match(startup,/!appContext\.isDevelopmentAnalyticsTestSession\(\)/);
});


test('Sold ordering is identical for public rank data and Owner sold_at data',()=>{
  const controls=()=>Object.fromEntries([
    'search','filterGame','filterGrade','filterLanguage','filterEra','filterAvailability',
    'filterSeries','filterPriceMin','filterPriceMax'
  ].map(id=>[id,{value:''}]).concat([['sortBy',{value:'recent-sold'}]]));

  const publicApp=app();
  Object.assign(publicApp,{
    controls:controls(),
    listingAvailabilityScope:'sold',
    currency:'USD',
    activeQuickFilter:'all',
    owner:false,
    cards:[
      {id:'older',name:'OLDER SALE',availability:'Sold',lifecycle_status:'live',sold_order:2,updated_at:'2026-09-28T12:00:00Z',created_at:'2026-09-28T12:00:00Z',grading:[]},
      {id:'newer',name:'NEWER SALE',availability:'Sold',lifecycle_status:'live',sold_order:1,updated_at:'2026-09-01T12:00:00Z',created_at:'2026-09-01T12:00:00Z',grading:[]}
    ]
  });
  assert.deepEqual(publicApp.getFiltered().map(card=>card.id),['newer','older']);

  const ownerApp=app();
  Object.assign(ownerApp,{
    controls:controls(),
    listingAvailabilityScope:'sold',
    currency:'USD',
    activeQuickFilter:'all',
    owner:true,
    cards:[
      {id:'older',name:'OLDER SALE',availability:'Sold',lifecycle_status:'live',sold_at:'2026-09-01T12:00:00Z',grading:[]},
      {id:'newer',name:'NEWER SALE',availability:'Sold',lifecycle_status:'live',sold_at:'2026-09-28T12:00:00Z',grading:[]}
    ]
  });
  assert.deepEqual(ownerApp.getFiltered().map(card=>card.id),['newer','older']);
});

test('public catalogue hydrates Sold rank through the privacy-safe RPC',async()=>{
  const a=app();
  a.publicSoldOrderSupported=null;
  a.supabaseClient={
    rpc:async name=>{
      assert.equal(name,'get_public_sold_order');
      return {data:[{id:'newer',sold_order:1},{id:'older',sold_order:2}],error:null};
    }
  };
  const order=await a.fetchPublicSoldOrder();
  assert.equal(a.publicSoldOrderSupported,true);
  assert.equal(order.get('newer'),1);
  assert.equal(order.get('older'),2);

  const sql=fs.readFileSync(new URL('../migrations/2026/2026-09-28-v02-PUBLIC-SOLD-ORDER.sql',import.meta.url),'utf8');
  assert.match(sql,/security definer/i);
  assert.match(sql,/lifecycle_status::text,'live'/);
  assert.match(sql,/availability::text,''\)\) = 'sold'/);
  assert.match(sql,/grant execute on function public\.get_public_sold_order\(\) to anon/);
  assert.doesNotMatch(sql,/returns table\s*\([^)]*sold_at/is);
});


test('Development v05 exposes Newly Added beside Trending using the existing seven-day new filter',()=>{
  const page=inventoryPageSource();
  const filtering=fs.readFileSync(new URL('../dev/src/features/inventory/filtering.js',import.meta.url),'utf8');
  assert.match(page,/\["trending","🔥 Trending","Trending"\],\s*\["new","Newly Added","Newly Added"\]/);
  assert.match(page,/new:"Newly Added"/);
  assert.match(page,/\["all","new","graded","raw","sealed","collectible","championship","ebay","vintage","trending"\]\.includes\(value\)/);
  assert.match(page,/activeQuickFilter=normalizeInventoryQuickFilter\(requestedQuick\)/);
  assert.match(filtering,/function isNewCard\(card, days = 7\)/);
  assert.match(filtering,/activeQuickFilter === "new" && !appContext\.isNewCard\(c\)/);
});


test('Development v06 gives the eBay description editor a larger initial height without changing item specifics',()=>{
  const posts=postGeneratorSource();
  assert.match(posts,/<textarea id="ebaySpecificsOutput" rows="8" readonly><\/textarea>/);
  assert.match(posts,/<textarea id="ebayDescriptionOutput" class="fb-post-output" rows="14" readonly><\/textarea>/);
});


test('Development v07 eBay descriptions include buyer-friendly condition disclosures by item format',()=>{
  const a=app();
  const base={id:'ebay-test',name:'TEST CARD',card_code:'T-001',game:'One Piece Card Game',series:'Championship',year:'2023',language:'ENG',availability:'Available'};
  const raw=a.ebayListingDescription({...base,format:'Raw',condition:'NM',grading:[]});
  assert.match(raw,/Only the cards\/items shown and described in this listing are included\./);
  assert.match(raw,/photos form part of the item description and condition assessment/);
  assert.match(raw,/may not be fully visible in photos due to lighting, reflections, camera angle, or display differences/);
  assert.match(raw,/Raw card condition is a subjective assessment and does not guarantee any specific grade from PSA, BGS, CGC, or any other grading company\./);
  assert.match(raw,/Please ensure your delivery address is correct before completing your purchase\./);
  assert.doesNotMatch(raw,/holder\/slab/i);
  assert.doesNotMatch(raw,/Factory-sealed products/i);

  const graded=a.ebayListingDescription({...base,format:'Graded',condition:'NM',grading:[{company:'PSA',grade:'10'}]});
  assert.match(graded,/grade shown is the grade assigned by the stated grading company/);
  assert.match(graded,/holder\/slab may have minor surface marks, scratches, or other signs of handling/i);
  assert.doesNotMatch(graded,/Raw card condition is a subjective assessment/);
  assert.doesNotMatch(graded,/Factory-sealed products/i);

  const sealed=a.ebayListingDescription({...base,format:'Sealed',condition:'SEALED',grading:[]});
  assert.match(sealed,/Factory-sealed products may have minor wear, dents, scratches, loose wrapping, or other imperfections to the outer packaging\./);
  assert.doesNotMatch(sealed,/Raw card condition is a subjective assessment/);
  assert.doesNotMatch(sealed,/holder\/slab/i);
  for (const description of [raw, graded, sealed]) {
    const details = description.split('[ITEM DETAILS]')[1].split('[NEGOTIATION]')[0];
    assert.match(details, /concerned about scratches, wear, or other damage/);
    assert.match(details, /close-up photos or a short video where possible so you can judge the condition for yourself before buying/);
  }
  assert.equal(a.ebayListingDescription(null), '');
});


test('Development 2026-09-29-v01 card quick menu opens FB, Carousell and eBay generators for the selected card',()=>{
  const tiles=fs.readFileSync(new URL('../dev/src/features/cards/tiles.js',import.meta.url),'utf8');
  const posts=postGeneratorSource();
  assert.match(tiles,/data-action="fb-post"[^>]*>Generate FB Post<\/button>/);
  assert.match(tiles,/data-action="carousell-post"[^>]*>Generate Carousell Post<\/button>/);
  assert.match(tiles,/data-action="ebay-post"[^>]*>Generate eBay Post<\/button>/);
  assert.match(tiles,/openOwnerPostGenerator\("single",card\.id\)/);
  assert.match(tiles,/openOwnerPostGenerator\("carousell",card\.id\)/);
  assert.match(tiles,/openOwnerPostGenerator\("ebay",card\.id\)/);
  assert.match(posts,/function renderEbayListingGeneratorPage\(\)[\s\S]*?currentHashParams\(\)\.get\("card"\)[\s\S]*?select\.value=requestedCardId/);
  assert.match(posts,/function renderCarousellPostGeneratorPage\(\)[\s\S]*?currentHashParams\(\)\.get\("card"\)[\s\S]*?setSelection\(requestedValue\)/);
});


test('Development 2026-09-29-v02 opens card post generators in a separate tab and preserves the inventory tab',()=>{
  const auth=fs.readFileSync(new URL('../dev/src/services/auth.js',import.meta.url),'utf8');
  const tiles=fs.readFileSync(new URL('../dev/src/features/cards/tiles.js',import.meta.url),'utf8');
  assert.match(auth,/function openOwnerPostGenerator\(mode,cardId\)/);
  assert.match(auth,/new URLSearchParams\(\{mode:safeMode,card:safeId,handoff:nonce\}\)/);
  assert.match(auth,/window\.open\(url\.toString\(\),"_blank"\)/);
  assert.match(auth,/access_token:accessToken/);
  assert.match(auth,/refresh_token:refreshToken/);
  assert.match(auth,/new BroadcastChannel\(channelName\)/);
  assert.match(auth,/opened\.postMessage\(payload,location\.origin\)/);
  assert.match(tiles,/openOwnerPostGenerator\("single",card\.id\)/);
  assert.match(tiles,/openOwnerPostGenerator\("carousell",card\.id\)/);
  assert.match(tiles,/openOwnerPostGenerator\("ebay",card\.id\)/);
  assert.doesNotMatch(tiles,/#\/fb-tools\?mode=(?:single|carousell|ebay)&card=\$\{encodeURIComponent\(card\.id\)\}/);
});


test('Development 2026-09-29-v04 preserves owner-only routes until persisted authentication is conclusively resolved',()=>{
  const auth=fs.readFileSync(new URL('../dev/src/services/auth.js',import.meta.url),'utf8');
  const startup=fs.readFileSync(new URL('../dev/src/app/startup.js',import.meta.url),'utf8');
  const catalogue=fs.readFileSync(new URL('../dev/src/services/catalogue.js',import.meta.url),'utf8');
  const runtime=fs.readFileSync(new URL('../dev/src/app/production-runtime.js',import.meta.url),'utf8');
  const routing=fs.readFileSync(new URL('../dev/src/app/routing.js',import.meta.url),'utf8');

  assert.match(auth,/function applyOwnerMode\(\)/);
  const applyOwnerModeBody=auth.slice(auth.indexOf('function applyOwnerMode()'),auth.indexOf('function requireOwner('));
  assert.doesNotMatch(applyOwnerModeBody,/goToRoute\("inventory"\)/);
  assert.match(routing,/if\(appContext\.isOwnerOnlyRoute\(route\) && !appContext\.isOwnerMode\(\)\)/);
  assert.match(startup,/await appContext\.refreshOwnerSession\(\);[\s\S]*?if\(ownerPostHandoffRequested && !appContext\.isOwnerMode\(\)\)/);
  assert.match(auth,/async function verifyOwnerSessionResult\(session\)/);
  assert.match(auth,/Owner verification failed; retrying once/);
  assert.match(auth,/supabaseClient\.auth\.getUser\(\)/);
  assert.match(catalogue,/Secure owner card read failed; retrying once/);
  assert.match(catalogue,/await appContext\.refreshOwnerSession\(\);/);
  assert.match(catalogue,/ownerResult=await appContext\.supabaseClient\.rpc\("get_owner_cards"\)/);
  assert.match(runtime,/storage:host\.localStorage/);
  assert.match(runtime,/persistSession:true/);
  assert.match(runtime,/autoRefreshToken:true/);
});

test('Development 2026-09-29-v04 retries a transient owner verification error without losing Owner Mode',async()=>{
  const session={user:{id:'owner-test'},access_token:'access',refresh_token:'refresh'};
  let ownerRpcCalls=0;
  let getUserCalls=0;
  const a={
    sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},
    supabaseClient:{
      auth:{
        getSession:async()=>({data:{session},error:null}),
        getUser:async()=>{getUserCalls++;return {data:{user:session.user},error:null};}
      },
      rpc:async name=>{
        assert.equal(name,'is_app_owner');
        ownerRpcCalls++;
        if(ownerRpcCalls===1) return {data:null,error:{message:'temporary auth timing failure'}};
        return {data:true,error:null};
      }
    }
  };
  registerAuth(a);
  a.isMobileOwnerBlocked=()=>false;
  a.applyOwnerMode=()=>{};
  a.readOwnerBuyerPreviewPreference=()=>false;

  await a.refreshOwnerSession();

  assert.equal(a.ownerSession,session);
  assert.equal(a.ownerVerified,true);
  assert.equal(a.ownerBuyerPreview,false);
  assert.equal(ownerRpcCalls,2);
  assert.equal(getUserCalls,1);
});

test('Development 2026-09-29-v04 still fails closed for a conclusive non-owner result',async()=>{
  const session={user:{id:'public-test'}};
  let getUserCalls=0;
  const a={
    sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},
    supabaseClient:{
      auth:{
        getSession:async()=>({data:{session},error:null}),
        getUser:async()=>{getUserCalls++;return {data:{user:session.user},error:null};}
      },
      rpc:async name=>{assert.equal(name,'is_app_owner');return {data:false,error:null};}
    }
  };
  registerAuth(a);
  a.isMobileOwnerBlocked=()=>false;
  a.applyOwnerMode=()=>{};
  a.readOwnerBuyerPreviewPreference=()=>false;

  await a.refreshOwnerSession();

  assert.equal(a.ownerVerified,false);
  assert.equal(a.isOwnerMode(),false);
  assert.equal(getUserCalls,0);
});

test('Development 2026-09-29-v09 legacy refactor keeps canonical module and CSS contracts',()=>{
  const registry=readSource('../dev/src/app/register-features.js');
  const initializer=readSource('../dev/src/app/initialize.js');
  const analytics=readSource('../dev/src/services/analytics.js');
  const policy=readSource('../dev/src/services/contact-intent-policy.js');
  const ordering=readSource('../dev/src/features/inventory/ordering.js');
  const utilities=readSource('../dev/src/features/core/utilities.js');
  const routing=readSource('../dev/src/app/routing.js');
  const enhancement=readSource('../dev/src/ui/enhancement-2.js');
  const index=readSource('../dev/index.html');
  const styleOrder=JSON.parse(readSource('../docs/style-order.json'));

  assert.match(initializer,/export \{ initializeApp \} from '\.\/register-features\.js\?v=[^\x27]+'/);
  assert.equal((registry.match(/from '\.\.\/features\/social\/posts\.js\?v=[^']+'/g)||[]).length,1);
  assert.equal((registry.match(/inventory\/page\.js\?v=[^\x27]+/g)||[]).length,1);
  assert.doesNotMatch(analytics,/function insightContactMetrics\(/);
  assert.doesNotMatch(analytics,/function insightInterestScore\(/);
  assert.match(policy,/function insightContactMetrics\(/);
  assert.match(policy,/function insightInterestScore\(/);
  assert.doesNotMatch(ordering,/appContext\.insightsCache\s*=/);
  assert.doesNotMatch(ordering,/appContext\.mainNavEl\s*=/);
  assert.doesNotMatch(utilities,/appContext\.RARITY_LIST\s*=/);
  assert.doesNotMatch(utilities,/appContext\.INDEX_KEY\s*=/);
  assert.doesNotMatch(routing,/appContext\.CARD_IMAGE_TYPES\s*=/);
  assert.doesNotMatch(enhancement,/window\.collect(?:Open|Close)ContactChooser/);
  assert.match(index,/src\/styles\/01-foundation\.css\?v=2026-09-29-v09/);
  assert.match(index,/src\/styles\/02-components\.css\?v=2026-11-13-safari-fix01/);
  assert.equal(styleOrder.filter(row=>row.load==='global').length,2);
  assert.ok(styleOrder.some(row=>row.file==='src/styles/27-insights-dashboard.css' && row.load==='dynamic-owner-insights'));
});


test("Development 2026-09-29-v10 Post Generator titles start with the game category when game data exists",()=>{
 const a=app();
 a.getWebsiteShareUrl=()=>"https://example.test/#/inventory";
 a.collectSocialPostLines=()=>[];
 const card={id:"game-first-title",game:"One Piece Card Game",year:"2024",series:"Championship",name:"Monkey D. Luffy",card_code:"P-001",era:"Championship",language:"English",format:"Graded",availability:"Available",grading:[{company:"PSA",grade:"10",pop_count:12}]};
 assert.match(a.defaultFbPostTitle(card),/^WTS【PSA 10】/);
 assert.match(a.singleCardCopyTitle(card),/^ONE PIECE · /);
 assert.equal(a.ebayListingTitle(card),"ONE PIECE Championship 2024 Monkey D. Luffy P-001");
 assert.equal(a.ebayListingTitle({...card,year:null,series:"",card_code:""}),"ONE PIECE Monkey D. Luffy");
 const longName="CS 23 WINNER COMPLETE LAW KID HAWKINS KILLER DRAKE CAPONE";
 const longTitle=a.ebayListingTitle({...card,year:2023,name:longName});
 assert.equal(longTitle,"ONE PIECE 2023 CS 23 WINNER COMPLETE LAW KID HAWKINS KILLER DRAKE CAPONE P-001");
 assert.ok(longTitle.length<=80);
 const vintageCard={...card,era:"Vintage",game:"One Piece Carddass Hyper Battle",series:"Grand Line Compilation 1",year:2001,name:"VIVI",card_code:"C411"};
 assert.equal(a.ebayListingTitle(vintageCard),"Vintage ONE PIECE CARDDASS HYPER BATTLE Grand Line Compilation 1 2001 VIVI C411");
 for(const series of [vintageCard.series,"A very long series name ".repeat(5)]){
   const vintageTitle=a.ebayListingTitle({...vintageCard,series,name:longName});
   assert.match(vintageTitle,/^Vintage .* C411$/);
   assert.ok(vintageTitle.length<=80);
 }
 const tightVintage=a.ebayListingTitle({...vintageCard,name:"ERROR NEFERTARI VIVI"});
 assert.equal(tightVintage,"Vintage ONE PIECE HYPER BATTLE Grand Line Comp. 1 2001 ERROR NEFERTARI VIVI C411");
 const tightCode=a.ebayListingTitle({...vintageCard,game:"An exceptionally long game ".repeat(4),card_code:"X".repeat(83)});
 assert.equal(tightCode,"Vintage "+"X".repeat(72));
 assert.equal(a.ebayListingTitle(null),"");
 assert.match(a.ebayItemSpecifics(card),/Language: English/);
 assert.match(a.ebayItemSpecifics(card),/Grade: PSA 10/);
 assert.match(a.defaultCarousellProductDetails(card),/^ONE PIECE 【PSA 10】/);
 const prefs={listTitle:"TEST",dropLimit:3,hashtags:"#tcg",language:"en"};
 
 assert.match(a.buildFbCardListPost([card],{...prefs,postFormat:"drop"}),/^ONE PIECE ✨ CARD DROP/);
 const source=readSource("../dev/src/features/social/posts.js");
 assert.ok(source.includes("appContext.fbGameLabel(selectedCard)} COLLECTION SHOWCASE【NFS】"));
});




test("Development 2026-09-30-v03 shows Raw condition in shared card details information grid",()=>{
  const details=readSource("../dev/src/features/cards/details.js");
  assert.ok(details.includes('appContext.effectiveFormat(card)==="Raw" || appContext.effectiveFormat(card)==="Collectible" ? `<div class="detail-item"><div class="detail-label">Condition</div>'));
  assert.ok(details.includes("appContext.escapeHtml(condition)"));
  assert.equal((details.match(/<div class="detail-label">Condition<\/div>/g)||[]).length,1);
});

test("Single-card Facebook posts put status and labels first",()=>{
  const a=app();
  a.fbFormatLabel=()=>"DMG";
  a.postPopLabel=()=>"";
  const card={id:"wts-first-title",game:"One Piece Hyper Battle",year:"2001",series:"Grand Box DX",name:"Ace",card_code:"C531",era:"Vintage",language:"Japanese",format:"Raw",availability:"Available"};
  assert.equal(a.defaultFbPostTitle(card),"WTS【DMG】【VINTAGE】ONE PIECE HYPER BATTLE 2001 CARDDASS GRAND BOX DX ACE C531");
  assert.match(a.defaultFbPostTitle({...card,availability:"Sold"}),/^SOLD【DMG】【VINTAGE】/);
  a.postPopLabel=()=>"【POP 88】";
  assert.match(a.defaultFbPostTitle(card),/^WTS【DMG】【VINTAGE】【POP 88】ONE PIECE/);
  const album=a.singleCardCopyTitle({...card,name:"KOREAN/CHINESE PROMOS DON!! CARD CHAMPIONSHIP WORLD FINAL LUFFY",card_code:"DON!!"});
  assert.ok(album.length<=65);
  assert.match(album,/WORLD FINAL LUFFY · DON!!$/);
});

test("Development 2026-09-29-v12 restores only Card List title order while Card Drop stays Game-first",()=>{
  const a=app();
  a.getWebsiteShareUrl=()=>"https://example.test/#/inventory";
  a.collectSocialPostLines=()=>[];
  const card={id:"card-list-revert",game:"One Piece Card Game",year:"2024",series:"Championship",name:"Monkey D. Luffy",card_code:"P-001",era:"Championship",language:"English",format:"Graded",availability:"Available",grading:[{company:"PSA",grade:"10",pop_count:12}]};
  const prefs={listTitle:"TEST",dropLimit:3,hashtags:"#tcg",language:"en"};
  const full=a.buildFbCardListPost([card],{...prefs,postFormat:"full"});
  const drop=a.buildFbCardListPost([card],{...prefs,postFormat:"drop"});
  assert.match(full,/^‼️ CARD LIST ‼️/);
  assert.match(full,/ONE PIECE WTS【CARD LIST】TEST/);
  assert.doesNotMatch(full,/^ONE PIECE ‼️ CARD LIST ‼️/);
  assert.match(drop,/^ONE PIECE ✨ CARD DROP/);
});

test("Development 2026-09-29-v11 watermark CTA says CHECK FULL INVENTORY while preserving approved banner and QR rendering",()=>{
  const source=readSource("../dev/src/features/media/images.js");
  const registry=readSource("../dev/src/app/register-features.js");
  assert.match(source,/const label="CHECK FULL INVENTORY"/);
  assert.match(source,/drawWebsiteWatermarkCta\(ctx,banner,bannerX,bannerY,scale\)/);
  assert.match(source,/const qrCanvas=createWebsiteWatermarkQrCanvas\(watermarkUrl,360\)/);
  assert.match(source,/ctx\.drawImage\(banner,bannerX,bannerY,bannerWidth,bannerHeight\)/);
  assert.match(registry,/media\/images\.js\?v=\d{4}-\d{2}-\d{2}-v\d{2}/);
});

test('Mark Sold quick action stamps the click time and leaving Sold clears sold_at',async()=>{
  const a=app();
  const card={id:'quick-sold-date',name:'TEST CARD',availability:'Available',sold_at:null};
  let savedPayload=null;
  a.requireOwner=()=>true;
  a.captureSaleConversionSnapshot=async()=>{};
  a.updateCardStorage=async candidate=>{savedPayload=structuredClone(candidate);return candidate;};
  a.getCardIndexById=()=>-1;
  a.invalidateOwnerReservedAgeCache=()=>{};
  a.showToast=()=>{};
  a.router=()=>{};
  const originalConfirm=globalThis.confirm;
  globalThis.confirm=()=>true;
  try{
    const before=Date.now();
    assert.equal(await a.quickSetCardAvailability(card,'Sold'),true);
    const after=Date.now();
    assert.equal(savedPayload.availability,'Sold');
    const soldMs=Date.parse(savedPayload.sold_at);
    assert.ok(Number.isFinite(soldMs));
    assert.ok(soldMs>=before && soldMs<=after,'sold_at must be stamped during the Mark Sold click');
    assert.equal(await a.quickSetCardAvailability({...card,availability:'Sold',sold_at:savedPayload.sold_at},'Available'),true);
    assert.equal(savedPayload.availability,'Available');
    assert.equal(savedPayload.sold_at,null);
  }finally{
    if(originalConfirm===undefined) delete globalThis.confirm;
    else globalThis.confirm=originalConfirm;
  }
});

test('Development v14 eBay generator has one-step Prepare eBay Listing workflow',()=>{
  const posts=postGeneratorSource();
  assert.ok(posts.includes('id="ebayPrepareListing" disabled>Prepare eBay Listing</button>'));
  assert.ok(posts.includes('requireOwner("prepare eBay listing")'));
  assert.ok(!posts.includes('const copied=await appContext.copyPlainText(fullListingText(),"eBay listing copied")'), 'Prepare must not automatically copy listing text');
  assert.ok(posts.includes('copyAll.addEventListener("click",()=>appContext.copyPlainText(fullListingText(),"eBay listing copied"))'), 'Copy All remains explicit');
  assert.ok(posts.includes('downloadEbayListingImagesZip(selected,(done,total)=>{prepareListing.textContent='));
  assert.ok(posts.includes('eBay images ZIP downloaded'));
  assert.ok(posts.includes('No images available to download'));
  assert.ok(posts.includes('Could not fully prepare eBay listing'));
});
test('Development 2026-09-30-v02 places Prepare eBay Listing above the listing fields',()=>{
  const posts=postGeneratorSource();
  const prepareIndex=posts.indexOf('id="ebayPrepareListing"');
  const titleIndex=posts.indexOf('id="ebayTitleOutput"');
  assert.ok(prepareIndex>=0,'Prepare eBay Listing button should exist');
  assert.ok(titleIndex>=0,'eBay title field should exist');
  assert.ok(prepareIndex<titleIndex,'Prepare eBay Listing should appear above the eBay listing fields');
  assert.equal((posts.match(/id="ebayPrepareListing"/g)||[]).length,1);
});


test('Development Qualified Views retain request-country attribution across embedded-browser visitor-ID races',()=>{
  const analytics=readSource('../dev/src/services/analytics.js');
  const migration=readSource('../migrations/2026/2026-10-05-v01-QUALIFIED-VIEW-COUNTRY.sql');
  const edge=readSource('../supabase/functions/record-card-view-dev/index.ts');

  assert.match(analytics,/functions\.invoke\("record-card-view-dev"/);
  assert.match(analytics,/record_qualified_card_view_event_with_country/);
  assert.match(analytics,/p_country_code:countryCode\|\|null/);
  assert.match(analytics,/functions\.invoke\("record-card-view"/);
  assert.match(migration,/add column if not exists country_code text/i);
  assert.match(migration,/coalesce\(nullif\(q\.country_code,'XX'\),country_event\.country_code,'XX'\)/);
  assert.match(edge,/country_code: code \|\| null/);
  assert.match(edge,/record_card_view_event/);
});



test('Development 2026-11-10-v04 keeps paired mobile purchase actions compact and equal',()=>{
  const css=readSource('../dev/src/styles/02-components.css');
  const index=readSource('../dev/index.html');

  assert.match(css,/--detail-purchase-action-height:78px/);
  assert.match(css,/detail-purchase-actions\.has-ebay-link > \.detail-buy-cta,[\s\S]*detail-purchase-actions\.has-ebay-link > \.detail-ebay-cta/);
  assert.match(css,/detail-purchase-actions\.has-ebay-link > \.detail-buy-cta > summary\{[\s\S]*height:100%/);
  assert.match(index,/02-components\.css\?v=2026-11-13-safari-fix01/);
});

test('Development 2026-11-10-v02 exposes valid saved eBay listings from card details',()=>{
  const details=readSource('../dev/src/features/cards/details.js');
  const listing=readSource('../dev/src/features/owner/ebay-listing-status.js');
  const css=readSource('../dev/src/styles/02-components.css');
  const index=readSource('../dev/index.html');
  const register=readSource('../dev/src/app/register-features.js');

  assert.match(details,/card\?\.on_ebay===true/);
  assert.match(details,/normalizeEbayListingUrl\(card\.ebay_url\|\|""\)/);
  assert.match(details,/class="detail-ebay-cta"/);
  assert.match(details,/View on eBay/);
  assert.match(details,/target="_blank" rel="noopener noreferrer"/);
  assert.match(listing,/function normalizeEbayListingUrl\(value\)/);
  assert.match(css,/\.detail-ebay-cta/);
  assert.match(index,/02-components\.css\?v=2026-11-13-safari-fix01/);
  assert.match(register,/details\.js\?v=\d{4}-\d{2}-\d{2}-v\d{2}/);
});


test('Development 2026-11-10-v05 offers a desktop-only ZIP of all listing images',()=>{
  const details=readSource('../dev/src/features/cards/details.js');
  const index=readSource('../dev/index.html');
  const css=readSource('../dev/src/styles/02-components.css');
  const register=readSource('../dev/src/app/register-features.js');

  assert.match(index,/class="details-download-all-desktop" id="detailsDownloadAllBtn" role="menuitem">Download all listing images/);
  assert.match(details,/async function downloadSingleCardImagesZip\(card, progressCallback, \{includeInventoryQr=true, useOriginalPhotos=false, useLogoOnlyPhotos=false, selectDisplayedImages=null\}=\{\}\)/);
  assert.match(details,/const totalItems = images.length \+ \(includeInventoryQr \? 1 : 0\);/);
  assert.match(details,/if\(includeInventoryQr\)\{/);
  assert.match(details,/downloadSingleCardImagesZip\(card,null,\{includeInventoryQr:false\}\)/);
  assert.match(details,/recordCardEngagement\(card.id,"download","All listing images"\)/);
  assert.match(css,/\.details-download-all-desktop\{display:none;\}/);
  assert.match(css,/@media \(min-width:801px\)\{\s*\.details-download-all-desktop\{display:block;\}/);
  assert.match(index,/02-components\.css\?v=2026-11-13-safari-fix01/);
  assert.match(register,/details\.js\?v=\d{4}-\d{2}-\d{2}-v\d{2}/);
});

test('Hidden Listings reuse the shared inventory discovery surface while keeping drafts private',()=>{
 const repository=readSource('../dev/src/features/cards/repository.js');
 const filtering=readSource('../dev/src/features/inventory/filtering.js');
 const shell=readSource('../dev/src/features/inventory/page-shell.js');
 const page=readSource('../dev/src/features/inventory/page.js');
 const lifecycle=readSource('../dev/src/features/owner/lifecycle.js');
 const owners=readSource('../dev/src/features/owner/card-owner-category.js');
 const registry=readSource('../dev/src/app/register-features.js');
 assert.match(repository,/INVENTORY_ROUTES = new Set\([^\n]*"hidden-listings"/);
 assert.match(filtering,/scope === "hidden-listings"\) return lifecycle === "draft"/);
 assert.match(filtering,/title:"Hidden Listings"/);
 assert.match(shell,/\["inventory","collection","hidden-listings"\]\.includes\(scope\)/);
 assert.match(page,/\["inventory","collection","hidden-listings"\]\.includes\(appContext\.listingAvailabilityScope\)/);
 assert.match(lifecycle,/return appContext\.renderInventoryPage\("hidden-listings"\);/);
 assert.doesNotMatch(owners,/hiddenListingsGrid/);
 for(const ref of ['repository.js?v=2026-12-22-v01','filtering.js?v=','inventory/page.js?v=','lifecycle.js?v=2026-11-11-v01','card-owner-category.js?v=']) assert.ok(registry.includes(ref));
});


test('Owner pre-errata/error checkbox round-trips through Add/Edit card name without schema changes',()=>{
  const forms=readSource('../dev/src/features/owner/forms.js');
  const registry=readSource('../dev/src/app/register-features.js');
  assert.match(forms,/id="\$\{p\}PreErrataError"/);
  assert.match(forms,/nameInput\.value=storedName/);
  assert.match(forms,/errorToggle\.addEventListener\("change"/);
  assert.match(forms,/wirePreErrataError,populateFields/);
  assert.match(forms,/wireCollectibleControls/);
  assert.match(readSource("../dev/src/features/owner/add.js"),/else appContext\.wirePreErrataError\("add"\)/);
  assert.match(forms,/PreErrataError"\)\?\.checked/);
  assert.match(registry,/forms\.js\?v=[^\x27]+/);
  const a=app();
  const name={value:"[PRE ERRATA] [ERROR] ZORO"};
  const toggle={dataset:{},addEventListener(type,listener){this.change=listener;}};
  a.$=id=>id==="editName" ? name : id==="editPreErrataError" ? toggle : {value:""};
  a.wirePreErrataError("edit");
  assert.equal(toggle.checked,true);
  assert.equal(name.value,"ERROR ZORO");
  assert.equal(a.collectFields("edit","card",{images:[],grading:[]}).name,"ERROR ZORO");
  toggle.checked=false;
  toggle.change();
  assert.equal(name.value,"ZORO");
  name.value="PRE ERRATA ERROR ZORO";
  a.wirePreErrataError("edit");
  assert.equal(toggle.checked,true);
  assert.equal(name.value,"ERROR ZORO");
  a.wirePreErrataError("edit");
  assert.equal(toggle.checked,true);
  assert.equal(a.ebayListingTitle({game:"One Piece Card Game",name:"[PRE ERRATA] [ERROR] ZORO",card_code:"C06",era:"Vintage"}),"Vintage ONE PIECE ERROR ZORO C06");
  assert.equal(a.ebayListingTitle({name:"[PROMO] ZORO"}),"[PROMO] ZORO");
});

test("Sold Facebook post shows the USD price and preserves both listing URLs",()=>{
  const a=app();
  const websiteUrl="https://example.com/cards/luffy";
  const ebayUrl="https://www.ebay.com/itm/123456789012";
  a.getCardShareUrl=()=>websiteUrl;
  const card={id:"luffy",availability:"Sold",price_usd:1250,price:2000,ebay_url:ebayUrl};
  const values={title:"Luffy",language:"en",templateMode:"detailed"};

  const sold=a.buildFbPostText(card,values);
  assert.match(sold,/^💰 SOLD PRICE: USD \$1,250$/m);
  assert.ok(sold.includes("🛒 eBay Listing:\n"+ebayUrl));
  assert.ok(sold.includes("🔗 Card on Collect TCG:\n"+websiteUrl));

  assert.match(a.buildFbPostText({...card,price_usd:"35.50"},values),/^💰 SOLD PRICE: USD \$35\.5$/m);
  const available=a.buildFbPostText({...card,availability:"Available"},values);
  assert.ok(available.includes(websiteUrl));
  assert.ok(available.includes(ebayUrl));
  assert.doesNotMatch(available,/SOLD PRICE/);

  const groupPost=a.buildFbPostText({...card,availability:"Available"},{...values,templateMode:"group"});
  assert.match(groupPost,/Price & full details:/);
  assert.match(groupPost,/Worldwide shipping available/);
  assert.ok(groupPost.includes(websiteUrl));
  assert.ok(groupPost.includes(ebayUrl));

  const missing=a.buildFbPostText({...card,price_usd:null,price:null,ebay_url:""},values);
  assert.match(missing,/^💰 SOLD PRICE: Price unavailable$/m);
  assert.doesNotMatch(missing,/🛒 eBay Listing:/);
  assert.ok(missing.includes(websiteUrl));
});

test('On eBay quick filter uses published listing status and replaces the Championship button',()=>{
  const a=app();
  Object.assign(a,{controls:{},listingAvailabilityScope:'inventory',currency:'USD',owner:false,activeQuickFilter:'all'});
  const [listed,unlisted]=a.getFiltered();
  listed.on_ebay=true;
  unlisted.on_ebay=false;
  a.activeQuickFilter='ebay';
  assert.deepEqual(a.getFiltered().map(card=>card.id),[listed.id]);
  listed.on_ebay=false;
  assert.deepEqual(a.getFiltered(),[]);
  const markup=a.inventoryQuickFiltersHTML();
  assert.match(markup,/data-quick="ebay"[^>]*><span[^>]*>Listed on eBay<\/span><span[^>]*>Listed on eBay<\/span>/);
  assert.doesNotMatch(markup,/data-quick="championship"/);
});

test('Card Details post actions follow the active card, lifecycle, and Owner mode',async()=>{
  const {register}=await import('../dev/src/features/cards/details.js');
  const originalDocument=globalThis.document;
  const items=[];
  const launches=[];
  let owner=true;
  let card={id:'A',lifecycle:'live'};
  const clone={focus(){}};
  const menu={
    hidden:true,
    querySelectorAll:()=>[...items],
    querySelector:selector=>selector==='#detailsCloneBtn'?clone:items[0]||clone,
    insertBefore:(item,before)=>{assert.equal(before,clone);items.push(item);}
  };
  const context={
    detailsMoreMenuEl:menu,
    detailsCardId:'A',
    $:()=>({setAttribute(){}}),
    isOwnerMode:()=>owner,
    requireOwner:()=>owner,
    getCardById:id=>card.id===id?card:null,
    cardLifecycle:item=>item.lifecycle,
    isLiveLifecycle:item=>item.lifecycle==='live',
    openOwnerPostGenerator:(mode,id)=>launches.push([mode,id])
  };
  globalThis.document={createElement:()=>({
    dataset:{},
    setAttribute(){},
    focus(){},
    addEventListener(_type,listener){this.click=listener;},
    remove(){items.splice(items.indexOf(this),1);}
  })};
  try{
    register(context);
    context.toggleDetailsMoreMenu();
    assert.deepEqual(items.map(item=>item.textContent),['Generate FB Post','Generate Carousell Post','Generate eBay Post']);
    items.forEach(item=>item.click());
    assert.deepEqual(launches,[['single','A'],['carousell','A'],['ebay','A']]);
    const staleButton=items[0];
    owner=false;
    staleButton.click();
    assert.equal(launches.length,3);
    context.toggleDetailsMoreMenu();
    context.toggleDetailsMoreMenu();
    assert.equal(items.length,0);
    owner=true;
    card={id:'B',lifecycle:'archived'};
    context.detailsCardId='B';
    context.toggleDetailsMoreMenu();
    context.toggleDetailsMoreMenu();
    assert.deepEqual(items.map(item=>item.dataset.detailsPost),['single']);
    staleButton.click();
    items[0].click();
    assert.deepEqual(launches.slice(3),[['single','B']]);
  }finally{
    if(originalDocument===undefined) delete globalThis.document;
    else globalThis.document=originalDocument;
  }
});

test('eBay listing image ZIP uses logo-only photos from stored originals and omits the inventory QR while Facebook keeps both', async ()=>{
  const a=app();
  const card={
    id:'00000000-0000-4000-8000-0000000000e1',
    name:'Original Photo Card',
    card_code:'EB-1',
    availability:'Sold'
  };
  const displayed=['https://cdn.example/watermarked.jpg','https://cdn.example/legacy-only.jpg'];
  const variants=[{
    image_key:'photo-1',
    original_url:'https://cdn.example/original.jpg',
    watermarked_url:'https://cdn.example/watermarked.jpg',
    active_variant:'watermarked'
  }];
  const zips=[];
  class Zip{
    constructor(){this.files=[];zips.push(this);}
    file(name,blob){this.files.push({name,blob});}
    async generateAsync(){return new Blob(['zip']);}
  }
  a.owner=true;
  a.isOwnerMode=()=>a.owner;
  a.getImages=()=>displayed.slice();
  a.fetchOwnerCardImageVariants=async(_id,options={})=>{
    if(options.throwOnError && a.variantReadError) throw a.variantReadError;
    return variants.map(row=>({...row}));
  };
  a.safeHttpUrl=value=>String(value||'');
  a.shouldApplySoldDownloadWatermark=()=>a.canonicalAvailability(card.availability)==='Sold';
  let soldOverlay=0;
  let qrBuilds=0;
  const fetched=[];
  a.renderSoldDownloadBlob=async()=>{soldOverlay+=1;return new Blob(['sold-overlay'],{type:'image/jpeg'});};
  a.imageSourceToBlob=async src=>{fetched.push(src);return new Blob([src],{type:'image/jpeg'});};
  a.createInventoryQrDownloadBlob=async()=>{qrBuilds+=1;return new Blob(['inventory-qr'],{type:'image/png'});};
  a.renderLogoOnlyDownloadBlob=async src=>{fetched.push(src);return new Blob(['logo-only:'+src],{type:'image/jpeg'});};
  a.ensureJsZip=async()=>Zip;
  const originalCreate=URL.createObjectURL;
  const originalRevoke=URL.revokeObjectURL;
  const originalDocument=globalThis.document;
  URL.createObjectURL=()=>'blob:ebay-zip-test';
  URL.revokeObjectURL=()=>{};
  globalThis.document={
    createElement:()=>({click(){},remove(){}}),
    body:{appendChild(){}}
  };
  try{
    const ebay=await a.downloadSingleCardImagesZip(card,null,{includeInventoryQr:false,useLogoOnlyPhotos:true});
    assert.equal(ebay.added,2);
    assert.equal(ebay.failed.length,0);
    assert.equal(soldOverlay,0);
    assert.equal(qrBuilds,0);
    assert.deepEqual(zips[0].files.map(file=>file.name),[
      '01 - EB-1 - Original Photo Card.jpg',
      '02 - EB-1 - Original Photo Card.jpg'
    ]);
    assert.deepEqual(fetched,[
      'https://cdn.example/original.jpg',
      'https://cdn.example/legacy-only.jpg'
    ]);
    assert.equal(await zips[0].files[0].blob.text(),'logo-only:https://cdn.example/original.jpg');

    fetched.length=0;
    const facebook=await a.downloadSingleCardImagesZip(card);
    assert.equal(facebook.added,3);
    assert.equal(soldOverlay,2);
    assert.equal(qrBuilds,1);
    assert.deepEqual(fetched,[]);
    assert.equal(zips[1].files.at(-1).name,'03 - Inventory QR.png');
    assert.equal(await zips[1].files[0].blob.text(),'sold-overlay');
    assert.equal(await zips[1].files.at(-1).blob.text(),'inventory-qr');

    a.variantReadError=new Error('variant read failed');
    await assert.rejects(
      ()=>a.downloadSingleCardImagesZip(card,null,{useLogoOnlyPhotos:true,includeInventoryQr:false}),
      /variant read failed/
    );
    assert.equal(zips.length,2);

    const marketplace=readSource('../dev/src/features/social/posts-marketplace.js');
    const facebookPage=readSource('../dev/src/features/social/posts.js');
    assert.equal((marketplace.match(/downloadEbayListingImagesZip\(/g)||[]).length,3);
    assert.match(marketplace,/selectDisplayedImages:\(\)=>selectedImages\(\)/);
    assert.match(marketplace,/useLogoOnlyPhotos:true/);
    assert.doesNotMatch(facebookPage,/useOriginalPhotos|useLogoOnlyPhotos/);
    assert.match(facebookPage,/downloadSingleCardImagesZip\(\s*card,/);
    assert.match(facebookPage,/downloadSingleCardImagesZip\(\s*selectedCard,/);
  }finally{
    if(originalCreate) URL.createObjectURL=originalCreate;
    else delete URL.createObjectURL;
    if(originalRevoke) URL.revokeObjectURL=originalRevoke;
    else delete URL.revokeObjectURL;
    if(originalDocument===undefined) delete globalThis.document;
    else globalThis.document=originalDocument;
  }
});
