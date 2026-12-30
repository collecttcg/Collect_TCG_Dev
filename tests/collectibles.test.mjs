import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerFeatures} from '../dev/src/app/register-features.js';
import {
  COLLECTIBLE_FORMAT,
  collectibleTileBadge,
  collectibleTileSubtitle,
  deserializeCollectibleRow,
  gradingWithCollectible,
  normalizeCollectibleMeta,
  serializeCollectibleCard
} from '../dev/src/features/cards/collectibles.js';

const constants=JSON.parse(fs.readFileSync(new URL('./constants.json',import.meta.url),'utf8'));

function app(){
  const a={...constants};
  registerFeatures(a);
  a.LIFECYCLE_OPTIONS=['live','draft','archived'];
  a.isOwnerMode=()=>false;
  a.getPriceCurrencyPreference=()=>a.currency||'USD';
  a.$=id=>a.controls?.[id];
  a.pillFilterState=Object.fromEntries(['game','grade','language','era','availability','series'].map(k=>[k,new Set()]));
  a.collectionCardOrderById=new Map();
  a.inventoryCardOrderById=new Map();
  a.collectionGameOrderByKey=new Map();
  a.inventoryGameOrderByKey=new Map();
  return a;
}

const collectibleRow={
  id:'collectible-1',
  name:'HYPER BATTLE 3RD STAGE VENDING DISPLAY MOUNT',
  game:'One Piece Carddass Hyper Battle',
  series:'3rd Stage',
  year:'1999',
  era:'Vintage',
  language:'JP',
  format:'Collectible',
  condition:'MP',
  availability:'Available',
  lifecycle_status:'live',
  card_code:'',
  grading:[{collectible:{
    subtype:'Vending Display Mount',
    dimensions:'14.5 × 20.5 cm',
    specs:[{label:'Material',value:'Paperboard'},{label:'Origin',value:'Japan'}]
  }}],
  grading_private:[],
  price_usd:80,
  price_myr:350,
  created_at:'2026-12-20T00:00:00.000Z'
};

test('collectible metadata round-trips through grading jsonb without a schema change',()=>{
  const meta=normalizeCollectibleMeta({
    subtype:'Vending Display Mount',
    dimensions:'14.5 × 20.5 cm',
    customSpecs:[{label:'Material',value:'Paperboard'},{label:'',value:''}]
  });
  assert.deepEqual(meta,{
    subtype:'Vending Display Mount',
    dimensions:'14.5 × 20.5 cm',
    specs:[{label:'Material',value:'Paperboard'}]
  });
  assert.deepEqual(gradingWithCollectible(meta),[{collectible:meta}]);
  assert.deepEqual(gradingWithCollectible({}),[]);

  const packed=serializeCollectibleCard({
    format:'Collectible',
    collectible:meta,
    grading:[{company:'PSA',grade:'10',cert:'SECRET'}]
  });
  assert.equal(packed.format,COLLECTIBLE_FORMAT);
  assert.deepEqual(packed.grading,[{collectible:meta}]);
  assert.deepEqual(packed.grading_private,[]);

  const restored=deserializeCollectibleRow({format:'Collectible',grading:packed.grading});
  assert.equal(restored.format,'Collectible');
  assert.deepEqual(restored.grading,[]);
  assert.deepEqual(restored.collectible,meta);

  const empty=deserializeCollectibleRow({format:'Collectible',grading:[]});
  assert.equal(empty.format,'Collectible');
  assert.deepEqual(empty.collectible,{subtype:'',dimensions:'',specs:[]});
});

test('Raw, Graded and Sealed records stay arrays of grade rows after collectible helpers',()=>{
  const raw=serializeCollectibleCard({format:'Raw',grading:[],condition:'NM'});
  assert.equal(raw.format,'Raw');
  assert.deepEqual(raw.grading,[]);
  const graded=serializeCollectibleCard({
    format:'Graded',
    grading:[{company:'PSA',grade:'9',cert:'123',pop_count:4,pop_higher:1,pop_updated_at:null}]
  });
  assert.deepEqual(graded.grading,[{company:'PSA',grade:'9',pop_count:4,pop_higher:1,pop_updated_at:null}]);
  assert.deepEqual(graded.grading_private,[{company:'PSA',grade:'9',cert:'123'}]);
  const sealed=deserializeCollectibleRow({format:'Sealed',grading:[]});
  assert.equal(sealed.format,'Sealed');
  assert.deepEqual(sealed.grading,[]);
});

test('catalogue dbToCard and cardToDb persist Collectible format and public grading metadata',()=>{
  const a=app();
  const card=a.dbToCard(collectibleRow);
  assert.equal(card.format,'Collectible');
  assert.deepEqual(card.grading,[]);
  assert.equal(card.collectible.subtype,'Vending Display Mount');
  assert.equal(card.collectible.dimensions,'14.5 × 20.5 cm');
  assert.equal(card.collectible.specs[1].value,'Japan');

  const payload=a.cardToDb(card);
  assert.equal(payload.format,'Collectible');
  assert.deepEqual(payload.grading,[{collectible:card.collectible}]);
  assert.deepEqual(payload.grading_private,[]);
  assert.equal(JSON.stringify(payload).includes('SECRET'),false);

  const raw=a.dbToCard({
    id:'raw-1',name:'LUFFY',format:'Raw',condition:'NM',grading:[],grading_private:[],availability:'Available'
  });
  assert.equal(raw.format,'Raw');
  assert.equal(raw.rarity,'');
  assert.equal(a.cardToDb(raw).rarity,null);
  assert.equal(a.dbToCard({id:'common-1',name:'LUFFY',rarity:'Common',format:'Raw',grading:[],availability:'Available'}).rarity,'Common');
  assert.equal(a.cardToDb({name:'LUFFY',rarity:' SR ',format:'Raw',grading:[]}).rarity,'SR');
  assert.deepEqual(a.cardToDb(raw).grading,[]);
  const slab=a.dbToCard({
    id:'slab-1',name:'LUFFY',format:'Graded',grading:[{company:'PSA',grade:'10'}],
    grading_private:[{cert:'999'}],availability:'Available'
  });
  assert.equal(slab.grading[0].cert,'999');
  assert.deepEqual(a.cardToDb(slab).grading[0],{
    company:'PSA',grade:'10',pop_count:null,pop_higher:null,pop_updated_at:null
  });
});

test('COLLECTIBLES quick filter combines with franchise, vintage, newly added, eBay, search and sort',()=>{
  const a=app();
  const now=new Date().toISOString();
  a.cards=[
    {...a.dbToCard(collectibleRow),created_at:now,on_ebay:true,era:'Vintage'},
    {...a.dbToCard({...collectibleRow,id:'collectible-sold',availability:'Sold',sold_at:now,name:'SOLD PLAYMAT'}),availability:'Sold',created_at:now},
    {id:'raw-op',name:'LUFFY',game:'One Piece Carddass Hyper Battle',series:'3rd Stage',year:'1999',era:'Vintage',format:'Raw',condition:'NM',grading:[],availability:'Available',lifecycle_status:'live',created_at:now,on_ebay:false,price_usd:20},
    {id:'sealed-hh',name:'BINDER',game:'Hunter x Hunter Hyper Battle',series:'Hyper Battle',year:'2000',era:'Vintage',format:'Sealed',condition:'SEALED',grading:[],availability:'Available',lifecycle_status:'live',created_at:'2020-01-01T00:00:00.000Z',price_usd:40},
    {id:'draft-collectible',name:'HIDDEN MOUNT',game:'One Piece Carddass Hyper Battle',format:'Collectible',condition:'NM',grading:collectibleRow.grading,availability:'Available',lifecycle_status:'draft',created_at:now}
  ];
  a.listingAvailabilityScope='inventory';
  a.activeQuickFilter='collectible';
  a.controls={search:{value:''},sortBy:{value:'name'}};
  assert.deepEqual(a.getFiltered().map(card=>card.id),['collectible-1']);

  a.pillFilterState.game=new Set(['One Piece Carddass Hyper Battle']);
  assert.deepEqual(a.getFiltered().map(card=>card.id),['collectible-1']);
  a.pillFilterState.game=new Set(['Hunter x Hunter Hyper Battle']);
  assert.deepEqual(a.getFiltered().map(card=>card.id),[]);
  a.pillFilterState.game=new Set();

  a.activeQuickFilter='vintage';
  assert.ok(a.getFiltered().some(card=>card.id==='collectible-1'));
  a.activeQuickFilter='new';
  assert.ok(a.getFiltered().some(card=>card.id==='collectible-1'));
  a.activeQuickFilter='ebay';
  assert.deepEqual(a.getFiltered().map(card=>card.id),['collectible-1']);

  a.activeQuickFilter='collectible';
  a.controls.search.value='paperboard';
  assert.deepEqual(a.getFiltered().map(card=>card.id),['collectible-1']);
  a.controls.search.value='vending';
  assert.deepEqual(a.getFiltered().map(card=>card.id),['collectible-1']);
  a.controls.search.value='';
  a.controls.sortBy.value='price-high';
  assert.equal(a.getFiltered()[0].id,'collectible-1');

  a.listingAvailabilityScope='sold';
  a.activeQuickFilter='collectible';
  a.controls.sortBy.value='recent-sold';
  assert.deepEqual(a.getFiltered().map(card=>card.id),['collectible-sold']);
  a.listingAvailabilityScope='hidden-listings';
  a.activeQuickFilter='collectible';
  assert.deepEqual(a.getFiltered().map(card=>card.id),['draft-collectible']);
});

test('collectible tiles use condition plus COLLECTIBLE and a clean series/year subtitle',()=>{
  const a=app();
  const card=a.dbToCard(collectibleRow);
  assert.deepEqual(collectibleTileBadge(card,'MP'),{primary:'MP',secondary:'COLLECTIBLE'});
  assert.deepEqual(collectibleTileBadge({...card,condition:''},''),{primary:'COLLECTIBLE',secondary:''});
  assert.equal(collectibleTileSubtitle(card),'3rd Stage · 1999');
  assert.equal(collectibleTileSubtitle({...card,card_code:'X1'}),'X1 · 1999');

  const presentation=fs.readFileSync(new URL('../dev/src/features/cards/presentation.js',import.meta.url),'utf8');
  const tiles=fs.readFileSync(new URL('../dev/src/features/cards/tiles.js',import.meta.url),'utf8');
  assert.match(presentation,/overviewCollectibleConditionOverlayHTML/);
  assert.match(presentation,/<small>COLLECTIBLE<\/small>|badge\.secondary/);
  assert.match(tiles,/collectibleTileSubtitle/);
  assert.match(presentation,/<small>RAW<\/small>/);
});

test('eBay generator skips card-only specifics for Collectibles and keeps card listings unchanged',()=>{
  const a=app();
  const card=a.dbToCard(collectibleRow);
  const title=a.ebayListingTitle(card);
  assert.match(title,/HYPER BATTLE 3RD STAGE VENDING DISPLAY MOUNT|VENDING DISPLAY MOUNT/);
  assert.doesNotMatch(title,/Card Number/);
  const specifics=a.ebayItemSpecifics(card);
  assert.match(specifics,/Item Name:/);
  assert.match(specifics,/Subtype: Vending Display Mount/);
  assert.match(specifics,/Dimensions \/ Size: 14.5 × 20.5 cm/);
  assert.match(specifics,/Material: Paperboard/);
  assert.doesNotMatch(specifics,/Card Number:/);
  assert.doesNotMatch(specifics,/Card Name:/);
  assert.doesNotMatch(specifics,/Grade:/);
  const description=a.ebayListingDescription(card);
  assert.match(description,/Collectible condition is based on the photos/);
  assert.doesNotMatch(description,/Raw card condition is a subjective assessment/);
  assert.doesNotMatch(description,/holder\/slab/);

  const raw=a.ebayListingDescription({
    id:'raw',name:'TEST CARD',card_code:'T-001',game:'One Piece Card Game',series:'Championship',
    year:'2023',language:'ENG',format:'Raw',condition:'NM',grading:[],availability:'Available'
  });
  assert.match(raw,/Raw card condition is a subjective assessment/);
  const rawSpecifics=a.ebayItemSpecifics({
    id:'raw',name:'TEST CARD',card_code:'T-001',game:'One Piece Card Game',series:'Championship',
    year:'2023',language:'ENG',format:'Raw',condition:'NM',grading:[]
  });
  assert.match(rawSpecifics,/Card Number: T-001/);
});

test('inventory shell exposes the Collectibles pill and keeps Active filters in document flow',()=>{
  const shell=fs.readFileSync(new URL('../dev/src/features/inventory/page-shell.js',import.meta.url),'utf8');
  const css=fs.readFileSync(new URL('../dev/src/styles/02-components.css',import.meta.url),'utf8');
  assert.match(shell,/\["collectible","Collectibles","Collectibles"\]/);
  assert.match(shell,/Search inventory\.\./);
  assert.match(css,/top:auto !important/);
});
