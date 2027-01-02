import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {register as registerForms} from '../dev/src/features/owner/forms.js';
import {register as registerCatalogue} from '../dev/src/services/catalogue.js';

function context(){
  const ctx={};
  registerForms(ctx);
  registerCatalogue(ctx);
  ctx.sanitizeOwnerPrivateNotes=value=>String(value||'').trim().slice(0,2000);
  return ctx;
}

const notes='Internal stock note\nKeep this line too\nPrice terms: Non-negotiable';
const facebook='https://www.facebook.com/groups/collectors/posts/12345/';
const facebook2='https://www.facebook.com/marketplace/item/67890/';
const carousellMy='https://www.carousell.com.my/p/error-straw-hat-crew-123';
const carousellSg='https://carousell.sg/p/error-straw-hat-crew-456';

test('private listing notes round-trip two Facebook URLs and both Carousell URLs',()=>{
  const ctx=context();
  const facebookOnly=ctx.ownerNotesWithListingUrls(notes,{facebookListingUrl:facebook});
  assert.deepEqual(ctx.splitOwnerPrivateListingNotes(facebookOnly),{
    notes,
    facebookListingUrl:facebook,
    facebookListingUrl2:'',
    carousellMyListingUrl:'',
    carousellSgListingUrl:''
  });
  assert.deepEqual(ctx.splitFacebookListingNote(facebookOnly),{notes,url:facebook});

  const carousellOnly=ctx.ownerNotesWithListingUrls(notes,{
    carousellMyListingUrl:carousellMy,
    carousellSgListingUrl:carousellSg
  });
  assert.equal(carousellOnly.includes('Facebook listing URL:'),false);
  assert.match(carousellOnly,/Carousell MY listing URL: https:\/\/www\.carousell\.com\.my\/p\/error-straw-hat-crew-123/);
  assert.match(carousellOnly,/Carousell SG listing URL: https:\/\/carousell\.sg\/p\/error-straw-hat-crew-456/);
  assert.deepEqual(ctx.splitOwnerPrivateListingNotes(carousellOnly).notes,notes);

  const allThree=ctx.ownerNotesWithListingUrls(notes,{
    facebookListingUrl:facebook,
    facebookListingUrl2:facebook2,
    carousellMyListingUrl:carousellMy,
    carousellSgListingUrl:carousellSg
  });
  assert.equal(allThree,[
    notes,
    `Facebook listing URL: ${facebook}`,
    `Facebook listing URL 2: ${facebook2}`,
    `Carousell MY listing URL: ${carousellMy}`,
    `Carousell SG listing URL: ${carousellSg}`
  ].join('\n'));
  assert.deepEqual(ctx.splitOwnerPrivateListingNotes(allThree),{
    notes,
    facebookListingUrl:facebook,
    facebookListingUrl2:facebook2,
    carousellMyListingUrl:carousellMy,
    carousellSgListingUrl:carousellSg
  });

  const clearedMy=ctx.ownerNotesWithListingUrls(ctx.splitOwnerPrivateListingNotes(allThree).notes,{
    facebookListingUrl:facebook,
    facebookListingUrl2:facebook2,
    carousellMyListingUrl:'',
    carousellSgListingUrl:carousellSg
  });
  assert.equal(clearedMy.includes('Carousell MY listing URL:'),false);
  assert.match(clearedMy,/Facebook listing URL:/);\n  assert.match(clearedMy,/Facebook listing URL 2:/);
  assert.match(clearedMy,/Carousell SG listing URL:/);
  assert.match(clearedMy,/Price terms: Non-negotiable/);
  assert.match(clearedMy,/Internal stock note/);
});


test('the second Facebook listing URL validates and can be cleared independently',()=>{
  const ctx=context();
  const both=ctx.ownerNotesWithListingUrls(notes,{facebookListingUrl:facebook,facebookListingUrl2:facebook2});
  assert.deepEqual(ctx.splitOwnerPrivateListingNotes(both),{
    notes,facebookListingUrl:facebook,facebookListingUrl2:facebook2,carousellMyListingUrl:'',carousellSgListingUrl:''
  });
  const firstOnly=ctx.ownerNotesWithListingUrls(ctx.splitOwnerPrivateListingNotes(both).notes,{facebookListingUrl:facebook,facebookListingUrl2:''});
  assert.deepEqual(ctx.splitOwnerPrivateListingNotes(firstOnly),{
    notes,facebookListingUrl:facebook,facebookListingUrl2:'',carousellMyListingUrl:'',carousellSgListingUrl:''
  });
  assert.throws(()=>ctx.ownerNotesWithListingUrls(notes,{facebookListingUrl2:'http://facebook.com/p/abc'}),/Facebook listing URL/);
  assert.throws(()=>ctx.ownerNotesWithListingUrls(notes,{facebookListingUrl2:'https://facebook.com.example.org/p/abc'}),/Facebook listing URL/);
});

test('legacy Facebook-only private notes still parse and save',()=>{
  const ctx=context();
  const legacy=`${notes}\nFacebook listing URL: ${facebook}`;
  assert.deepEqual(ctx.splitFacebookListingNote(legacy),{notes,url:facebook});
  assert.equal(ctx.ownerNotesWithFacebookListing(notes,facebook),legacy);
  assert.equal(ctx.ownerNotesWithFacebookListing(notes,''),notes);
});

test('Carousell listing URL validation requires https and the matching host',()=>{
  const ctx=context();
  assert.equal(ctx.validateCarousellMyListingUrl('https://carousell.com.my/p/abc'),'https://carousell.com.my/p/abc');
  assert.equal(ctx.validateCarousellMyListingUrl('https://www.carousell.com.my/p/abc'),'https://www.carousell.com.my/p/abc');
  assert.equal(ctx.validateCarousellSgListingUrl('https://www.carousell.sg/p/abc'),'https://www.carousell.sg/p/abc');
  assert.equal(ctx.validateCarousellSgListingUrl('https://carousell.sg/p/abc'),'https://carousell.sg/p/abc');
  assert.throws(()=>ctx.validateCarousellMyListingUrl('http://www.carousell.com.my/p/abc'),/Carousell MY listing URL/);
  assert.throws(()=>ctx.validateCarousellMyListingUrl('https://www.carousell.sg/p/abc'),/carousell\.com\.my/);
  assert.throws(()=>ctx.validateCarousellSgListingUrl('https://www.carousell.com.my/p/abc'),/carousell\.sg/);
  assert.throws(()=>ctx.ownerNotesWithListingUrls(notes,{carousellMyListingUrl:'https://example.com/p/abc'}),/Carousell MY listing URL/);
});

test('public rendering paths do not include private listing marker text',()=>{
  const ctx=context();
  assert.doesNotMatch(ctx.cardPublicColumns('id,name,notes,images'),/facebook|carousell|private/i);
  const publicFiles=[
    'dev/src/services/catalogue.js',
    'dev/src/features/cards/details.js',
    'dev/src/features/cards/tiles.js',
    'dev/src/features/inventory/filtering.js',
    'tools/generate-seo.mjs',
    'dev/src/services/analytics.js'
  ];
  for(const file of publicFiles){
    const source=fs.readFileSync(new URL(`../${file}`,import.meta.url),'utf8');
    assert.doesNotMatch(source,/Carousell MY listing URL:|Carousell SG listing URL:|Facebook listing URL:/);
  }
  const seoPage=fs.readFileSync(new URL('../dev/cards/1999-one-piece-hyper-battle-first-stage-pre-errata-error-straw-hat-crew-s01/index.html',import.meta.url),'utf8');
  assert.doesNotMatch(seoPage,/Carousell MY listing URL:|Carousell SG listing URL:|Facebook listing URL:/);
  const sitemap=fs.readFileSync(new URL('../dev/sitemap.xml',import.meta.url),'utf8');
  assert.doesNotMatch(sitemap,/Carousell MY listing URL:|Carousell SG listing URL:|Facebook listing URL:/);
});
