import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerFeatures} from '../dev/src/app/register-features.js';

const constants=JSON.parse(fs.readFileSync(new URL('./constants.json',import.meta.url),'utf8'));

function app(){
  const a={...constants};
  registerFeatures(a);
  return a;
}

const graded={
  id:'graded-nami',
  game:'One Piece Card Game',
  year:'2024',
  series:'PB Storage Box',
  name:'NAMI',
  card_code:'ST01-007',
  era:'Modern',
  language:'JP',
  format:'Graded',
  availability:'Available',
  grading:[{company:'PSA',grade:'10',pop_count:2874}]
};

test('Carousell titles reuse the eBay builder, stay within 80 characters, and include grade',()=>{
  const a=app();
  assert.equal(a.CAROUSELL_TITLE_LIMIT,80);
  const title=a.carousellListingTitle(graded);
  assert.equal(a.ebayListingTitle(graded),'ONE PIECE PB Storage Box 2024 NAMI ST01-007');
  assert.match(title,/ONE PIECE/);
  assert.match(title,/2024/);
  assert.match(title,/NAMI/);
  assert.match(title,/ST01-007/);
  assert.match(title,/PSA 10/);
  assert.ok(title.length<=80,title);
  assert.match(title,/^[A-Za-z0-9 +\-./]+$/);
  const long=a.carousellListingTitle({
    ...graded,
    series:'A very long series name that should truncate at a word boundary '.repeat(3),
    name:'CS 23 WINNER COMPLETE LAW KID HAWKINS KILLER DRAKE CAPONE'
  });
  assert.ok(long.length<=80,long);
  assert.doesNotMatch(long,/\s$/);
});

test('Carousell titles keep ERROR, lot names, 1st Stage and skip Collectible card-only terms',()=>{
  const a=app();
  const errorTitle=a.carousellListingTitle({
    ...graded,
    era:'Vintage',
    game:'One Piece Carddass Hyper Battle',
    series:'1st Stage',
    year:1999,
    name:'ERROR ZORO',
    card_code:'C01',
    format:'Raw',
    grading:[]
  });
  assert.match(errorTitle,/ERROR/);
  assert.match(errorTitle,/1st Stage/);
  assert.match(errorTitle,/ZORO/);
  assert.doesNotMatch(errorTitle,/PSA/);

  const lotTitle=a.carousellListingTitle({
    ...graded,
    era:'Vintage',
    game:'One Piece Carddass Hyper Battle',
    series:'Grand Box',
    year:2000,
    name:'LUFFY ZORO NAMI 70 CARDS LOT',
    card_code:'LOT70',
    format:'Raw',
    grading:[]
  });
  assert.match(lotTitle,/LUFFY/);
  assert.match(lotTitle,/ZORO/);
  assert.match(lotTitle,/NAMI/);
  assert.match(lotTitle,/70/);
  assert.match(lotTitle,/LOT/);
  assert.ok(lotTitle.length<=80,lotTitle);

  const collectibleTitle=a.carousellListingTitle({
    id:'collectible-1',
    game:'One Piece Carddass Hyper Battle',
    year:1999,
    series:'3rd Stage',
    name:'VENDING DISPLAY',
    card_code:'SHOULD-NOT-APPEAR',
    era:'Vintage',
    format:'Collectible',
    grading:[{collectible:{subtype:'Vending Display Mount',dimensions:'14.5 cm',specs:[]}}],
    collectible:{subtype:'Vending Display Mount',dimensions:'14.5 cm',specs:[]}
  });
  assert.match(collectibleTitle,/VENDING DISPLAY/);
  assert.doesNotMatch(collectibleTitle,/SHOULD-NOT-APPEAR/);
  assert.doesNotMatch(collectibleTitle,/PSA|Card Number/i);
  assert.ok(collectibleTitle.length<=80,collectibleTitle);

  const giveawayTitle=a.carousellGiveawayTitle({card_name:'PSA 10 NAMI PRIZE',title:'Giveaway #12'});
  assert.match(giveawayTitle,/NAMI/);
  assert.ok(giveawayTitle.length<=80);
});

test('Carousell listing descriptions omit COD rules and keep Product Details',()=>{
  const a=app();
  const english=a.buildCarousellPostText('ONE PIECE 【PSA 10】 NAMI ST01-007','en');
  assert.match(english,/^NO TRADE, ONLY SELL/);
  assert.match(english,/\[Product Details\]/);
  assert.match(english,/ONE PIECE 【PSA 10】 NAMI ST01-007/);
  assert.match(english,/\[Caution\]/);
  assert.match(english,/\[Important Notes\]/);
  assert.doesNotMatch(english,/\[COD Rules\]/);
  assert.doesNotMatch(english,/COD only in public places/);
  assert.doesNotMatch(english,/instant bank transfer/);
  assert.doesNotMatch(english,/grace period of up to 15 minutes/);

  for(const language of ['ms','zh','ja','ko']){
    const localized=a.buildCarousellPostText('Product details',language);
    assert.doesNotMatch(localized,/\[COD Rules\]|\[Peraturan COD\]|\[COD 规则\]|\[CODルール\]|\[COD 규정\]/);
    assert.doesNotMatch(localized,/Kuala Lumpur|吉隆坡|クアラルンプール|쿠알라룸푸르/);
  }

  const full=a.carousellFullPostText('ONE PIECE 2024 NAMI ST01-007 PSA 10', english);
  assert.match(full,/^TITLE\nONE PIECE 2024 NAMI ST01-007 PSA 10\n\nNO TRADE, ONLY SELL/);
  assert.equal(english.startsWith('ONE PIECE 2024 NAMI'),false);

  const source=fs.readFileSync(new URL('../dev/src/features/social/posts-marketplace.js',import.meta.url),'utf8');
  assert.match(source,/id="carousellTitleOutput"/);
  assert.match(source,/id="carousellCopyTitleBtn">Copy title</);
  assert.match(source,/carousellListingTitle/);
  assert.doesNotMatch(source,/\[COD Rules\]/);
  assert.doesNotMatch(source,/caution, COD and negotiation/);
});
