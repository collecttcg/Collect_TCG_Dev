import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register as registerTools } from '../dev/src/features/owner/tools.js';
import { register as registerValues } from '../dev/src/features/owner/inventory-value-overview.js';

function memoryStorage(){
  const store=new Map();
  return {
    getItem:key=>store.has(key)?store.get(key):null,
    setItem:(key,value)=>store.set(key,String(value))
  };
}

function createContext(cards=[]){
  const appContext={
    cards,
    localStorage:memoryStorage(),
    escapeHtml:value=>String(value??'').replace(/[&<>"']/g,char=>({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    }[char])),
    isLiveLifecycle:card=>String(card?.lifecycle_status||'live').toLowerCase()==='live',
    normalizeFilterValue:value=>String(value||'').trim().toLowerCase(),
    getImages:card=>Array.isArray(card?.images)?card.images:[],
    hasListedPrice:value=>{
      const number=Number(value);
      return Number.isFinite(number) && number>0;
    },
    isNewCard:card=>{
      const created=Date.parse(card?.created_at||'');
      return Number.isFinite(created) && Date.now()-created<=7*24*60*60*1000;
    },
    ownerRecentEditTime:card=>{
      const edited=Date.parse(card?.updated_at||'');
      return Number.isFinite(edited)?edited:0;
    },
    effectiveFormat:card=>card?.format||'Raw',
    dataQualitySummary:()=>({missingPrice:0,priceIssues:0}),
    formatOwnerTimestamp:value=>String(value||''),
    cardMatchesListingScope:(card,scope)=>String(card?.availability||'').trim().toLowerCase()===scope,
    unassignedOwnerCards:()=>cards.filter(card=>
      appContext.isLiveLifecycle(card) &&
      appContext.normalizeFilterValue(card.availability||'Available')!=='sold' &&
      !String(card._owner_category||'').trim()
    ),
    ownerReservedAgeCache:{loaded:true,loading:false,map:new Map()},
    editHistorySupported:false
  };
  registerTools(appContext);
  registerValues(appContext);
  return appContext;
}

function card(overrides){
  return {
    id:'card',
    availability:'Available',
    lifecycle_status:'live',
    images:['https://example.test/a.jpg','https://example.test/b.jpg'],
    card_code:'OP01',
    year:'2024',
    series:'Romance Dawn',
    condition:'NM',
    language:'EN',
    format:'Raw',
    price_myr:10,
    price_usd:2,
    price_sgd:3,
    quantity:1,
    _owner_category:'Yen',
    created_at:'2020-01-01T00:00:00.000Z',
    updated_at:'2020-01-01T00:00:00.000Z',
    ...overrides
  };
}

test('inventory tools keep every existing destination behind four groups', ()=>{
  const appContext=createContext();
  const bulk=appContext.inventoryToolsSwitcher('bulk','prices');
  const titles=[...bulk.matchAll(/<strong>([^<]+)<\/strong>/g)].map(match=>match[1]);
  assert.deepEqual(titles.slice(0,4),['Bulk Edit','Data Quality','eBay','Records']);
  assert.equal(titles.filter(title=>['Activity','Invoices','Quality','Lifecycle','Storage'].includes(title)).length,0);
  assert.match(bulk,/data-owner-ebay-tools="true"/);
  assert.match(bulk,/href="#\/inventory-tools\?mode=ebay&sub=messages"/);
  assert.match(bulk,/class="inventory-tools-settings"/);
  assert.match(bulk,/href="#\/inventory-tools\?mode=storage&sub=health"/);
  assert.doesNotMatch(bulk,/Storage Audit/);
  assert.match(bulk,/href="#\/inventory-tools\?mode=bulk&sub=prices"/);
  assert.match(bulk,/href="#\/inventory-tools\?mode=bulk&sub=metadata"/);
  assert.match(bulk,/href="#\/inventory-tools\?mode=bulk&sub=status"/);
  assert.match(bulk,/href="#\/inventory-tools\?mode=bulk&sub=images"/);
  assert.match(bulk,/>PSA</);
  assert.doesNotMatch(bulk,/PSA POP/);
  assert.doesNotMatch(bulk,/Missing Certs/);

  const psa=appContext.inventoryToolsSwitcher('bulk','missing-certs');
  assert.match(psa,/inventory-tools-psa-choice/);
  assert.match(psa,/href="#\/inventory-tools\?mode=bulk&sub=psa"[^>]*>PSA POP/);
  assert.match(psa,/href="#\/inventory-tools\?mode=bulk&sub=missing-certs"[^>]*class="active">Missing Certs/);

  const quality=appContext.inventoryToolsSwitcher('lifecycle','lifecycle');
  assert.match(quality,/aria-selected="true"[^>]*data-owner-ebay-tools|Data Quality/);
  assert.match(quality,/class="active"[^>]*>\s*<strong>Data Quality<\/strong>/);
  assert.match(quality,/href="#\/inventory-tools\?mode=quality&sub=audit"/);
  assert.match(quality,/href="#\/inventory-tools\?mode=quality&sub=images"/);
  assert.match(quality,/href="#\/inventory-tools\?mode=quality&sub=duplicates"/);
  assert.match(quality,/href="#\/inventory-tools\?mode=quality&sub=reprocess"/);
  assert.match(quality,/href="#\/inventory-tools\?mode=lifecycle&sub=lifecycle"[^>]*class="active"/);

  const records=appContext.inventoryToolsSwitcher('invoices','invoice');
  assert.match(records,/class="active"[^>]*>\s*<strong>Records<\/strong>/);
  assert.match(records,/href="#\/inventory-tools\?mode=activity&sub=recent"/);
  assert.match(records,/href="#\/inventory-tools\?mode=activity&sub=history"/);
  assert.match(records,/href="#\/inventory-tools\?mode=activity&sub=qr"/);
  assert.doesNotMatch(records,/buyer-messages|Buyer Messages/);
  assert.match(records,/href="#\/inventory-tools\?mode=invoices&sub=invoice"[^>]*class="active"/);
  const ebayFrame=appContext.inventoryToolsFrame('ebay','messages');
  assert.match(ebayFrame,/<h3>To fix<\/h3>/);
  assert.match(ebayFrame,/Inventory Health/);
  assert.match(ebayFrame,/class="active"[^>]*>\s*<strong>eBay<\/strong>/);
  assert.doesNotMatch(ebayFrame,/Buyer Messages/);
  const ebaySource=readFileSync(new URL('../dev/src/features/owner/ebay-messages.js',import.meta.url),'utf8');
  assert.match(ebaySource,/location\.hash='#\/inventory-tools\?mode=ebay&sub=messages'/);
  assert.match(ebaySource,/inventoryToolsFrame\('ebay',activeSub\)/);

  const storage=appContext.inventoryToolsSwitcher('storage','migration');
  assert.match(storage,/inventory-tools-settings[\s\S]*class="active">Settings/);
  for(const href of ['health','storage-audit','storage-optimizer','migration','backup']){
    assert.match(storage,new RegExp(`mode=storage&sub=${href}`));
  }
  assert.match(storage,/sub=migration"[^>]*class="active"/);

  const source=readFileSync(new URL('../dev/src/features/owner/bulk-status.js',import.meta.url),'utf8');
  assert.match(source,/ownerAlertsDashboardHTML\(\)\+appContext\.inventoryToolsSwitcher/);
  const routing=readFileSync(new URL('../dev/src/app/routing.js',import.meta.url),'utf8');
  assert.match(routing,/route === "inventory-tools"[\s\S]{0,180}isOwnerMode\(\)[\s\S]{0,120}goToRoute\("inventory"\)/);
});

test('to-fix row hides zero counts and keeps the actions for the rest', ()=>{
  const cards=[
    card({id:'photo',images:['https://example.test/one.jpg']}),
    card({id:'meta',series:'',_owner_category:''}),
    card({id:'held',availability:'Reserved'}),
    card({id:'held-2',availability:'Reserved'})
  ];
  const appContext=createContext(cards);
  const html=appContext.ownerAlertsDashboardHTML();
  assert.match(html,/<h3>To fix<\/h3>/);
  assert.match(html,/href="#\/inventory-tools\?mode=quality&sub=images&filter=single"[\s\S]*One-photo listings/);
  assert.match(html,/href="#\/quality\?filter=metadata"[\s\S]*Metadata issues/);
  assert.match(html,/href="#\/reserved"[\s\S]*Reserved/);
  assert.match(html,/data-owner-reserved-age-summary/);
  assert.match(html,/href="#\/inventory-tools\?mode=bulk&sub=unassigned"[\s\S]*Unassigned Owners/);
  for(const hidden of ['Price issues','Missing images','Broken images','New this week','Edited this week']){
    assert.equal(html.includes(hidden),false,hidden);
  }
  assert.doesNotMatch(html,/owner-inventory-value-card/);
  assert.match(html,/class="owner-value-summary"/);
  assert.match(html,/href="#\/inventory">Available inventory/);
  assert.match(html,/href="#\/sold">Total sold/);
  assert.match(html,/<details class="owner-health-overview/);
  assert.doesNotMatch(html,/<details[^>]*\sopen/);
  assert.match(html,/Inventory Health/);
  assert.match(html,/>Images<\/span>/);
  assert.match(html,/>Pricing<\/span>/);
  assert.match(html,/>Metadata<\/span>/);
  assert.match(html,/>Grading<\/span>/);

  appContext.saveStoredImageHealthSummary({broken:4,issues:4});
  const rescanned=appContext.ownerAlertsDashboardHTML();
  assert.match(rescanned,/href="#\/inventory-tools\?mode=quality&sub=images&filter=broken"[\s\S]*Broken images/);

  const clear=createContext([card()]);
  const empty=clear.ownerAlertsDashboardHTML();
  assert.match(empty,/Nothing to fix right now/);
  assert.doesNotMatch(empty,/owner-to-fix-row/);
  assert.match(empty,/Inventory Health/);
});
