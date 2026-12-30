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
  rarity:'Common',
  grading:[{company:'PSA',grade:'10',pop_count:2874,cert:'156757773'}]
};

test('Carousell titles reuse the eBay builder, stay within 255 characters, and include grade',()=>{
  const a=app();
  assert.equal(a.CAROUSELL_TITLE_LIMIT,255);
  assert.equal(a.CAROUSELL_CHARACTER_OTHERS_LIMIT,40);
  assert.equal(a.CAROUSELL_SET_OTHERS_LIMIT,40);
  assert.equal(a.CAROUSELL_GAME_OTHERS_LIMIT,30);
  assert.equal(a.CAROUSELL_CARD_NUMBER_LIMIT,20);
  assert.equal(a.CAROUSELL_YEAR_LIMIT,15);
  const title=a.carousellListingTitle(graded);
  assert.equal(a.ebayListingTitle(graded),'ONE PIECE PB Storage Box 2024 NAMI ST01-007');
  assert.equal(title,'ONE PIECE PB Storage Box 2024 NAMI ST01-007 PSA 10');
  assert.match(title,/ONE PIECE/);
  assert.match(title,/2024/);
  assert.match(title,/NAMI/);
  assert.match(title,/ST01-007/);
  assert.match(title,/PSA 10/);
  assert.ok(title.length<=255,title);
  assert.ok(title.length<80,title);
  assert.match(title,/^[A-Za-z0-9 +\-./]+$/);
  const long=a.carousellListingTitle({
    ...graded,
    series:'A very long series name that should truncate at a word boundary '.repeat(20),
    name:'CS 23 WINNER COMPLETE LAW KID HAWKINS KILLER DRAKE CAPONE'
  });
  assert.ok(long.length<=255,long);
  assert.ok(long.length>80,long);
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
  assert.ok(lotTitle.length<=255,lotTitle);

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
  assert.ok(collectibleTitle.length<=255,collectibleTitle);

  const giveawayTitle=a.carousellGiveawayTitle({card_name:'PSA 10 NAMI PRIZE',title:'Giveaway #12'});
  assert.match(giveawayTitle,/NAMI/);
  assert.ok(giveawayTitle.length<=255);
});

test('Carousell Character Others stays within 40 characters and prefers names then key terms',()=>{
  const a=app();
  const gradedOthers=a.carousellCharacterOthers(graded);
  assert.equal(gradedOthers,'NAMI');
  assert.doesNotMatch(gradedOthers,/ST01-007|PSA 10/);
  assert.ok(gradedOthers.length<=40, gradedOthers);
  assert.ok(a.carousellListingTitle(graded).length<=255);

  const longOthers=a.carousellCharacterOthers({
    ...graded,
    name:'MONKEY D LUFFY GEAR FIVE COMPLETE WINNER SPECIAL EDITION',
    card_code:'OP05-119',
    grading:[{company:'PSA',grade:'10'}]
  });
  assert.match(longOthers,/^MONKEY/);
  assert.doesNotMatch(longOthers,/OP05-119/);
  assert.ok(longOthers.length<=40, longOthers);
  assert.doesNotMatch(longOthers,/\s$/);
  assert.match(longOthers,/^[A-Za-z0-9 +\-./]+$/);

  const errorOthers=a.carousellCharacterOthers({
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
  assert.match(errorOthers,/^ERROR/);
  assert.match(errorOthers,/ZORO/);
  assert.match(errorOthers,/1st Stage/);
  assert.doesNotMatch(errorOthers,/\bC01\b/);
  assert.ok(errorOthers.length<=40, errorOthers);

  const lotOthers=a.carousellCharacterOthers({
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
  assert.match(lotOthers,/LUFFY/);
  assert.match(lotOthers,/ZORO/);
  assert.match(lotOthers,/NAMI/);
  assert.match(lotOthers,/70/);
  assert.doesNotMatch(lotOthers,/LOT70/);
  assert.ok(lotOthers.length<=40, lotOthers);

  const collectibleOthers=a.carousellCharacterOthers({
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
  assert.match(collectibleOthers,/VENDING DISPLAY/);
  assert.doesNotMatch(collectibleOthers,/SHOULD-NOT-APPEAR/);
  assert.doesNotMatch(collectibleOthers,/PSA|Card Number/i);
  assert.ok(collectibleOthers.length<=40, collectibleOthers);

  const giveawayOthers=a.carousellGiveawayCharacterOthers({
    card_name:'PSA 10 NAMI PRIZE WITH A VERY LONG GIVEAWAY SUBJECT NAME',
    title:'Giveaway #12'
  });
  assert.match(giveawayOthers,/NAMI/);
  assert.ok(giveawayOthers.length<=40, giveawayOthers);
  assert.doesNotMatch(giveawayOthers,/\s$/);
});

const SHIPPING_RULES=`[Shipping Rules]
1. Shipping only. No COD or meetups.
2. Item will be reserved only after full payment is received.
3. Shipping fee and method will be confirmed before payment.
4. All items are shipped with tracking, and the tracking number will be shared once shipped.
5. Cards are packed securely to protect them during transit.
6. Please double-check your shipping address. We are not responsible for delays or losses caused by an incorrect address or by courier/customs delays.`;

test('Carousell listing descriptions use shipping rules and keep Product Details',()=>{
  const a=app();
  const english=a.buildCarousellPostText('ONE PIECE 【PSA 10】 NAMI ST01-007','en');
  assert.match(english,/^NO TRADE, ONLY SELL/);
  assert.match(english,/\[Product Details\]/);
  assert.match(english,/ONE PIECE 【PSA 10】 NAMI ST01-007/);
  assert.match(english,/\[Caution\]/);
  assert.match(english,/\[Important Notes\]/);
  assert.match(english,/\[Important Notes\]\n- Price may be subject to change to match the market\.\n- No trades\. Listings are for sale only\.\n- Please carefully review the photos before purchasing\.\n- Feel free to ask if you would like additional photos\.\n- Even PSA 10 cards may contain scratches, dents, holo chipping, whitening, print lines, etc\.\n- The case itself may have scratches, dirt, embedded dust, or other damage\. If you are concerned about such issues, please refrain from purchasing\.\n\n\[Shipping Rules\]/);
  assert.equal(english.includes(SHIPPING_RULES),true);
  assert.match(english,/\[Shipping Rules\][\s\S]*6\. Please double-check your shipping address\. We are not responsible for delays or losses caused by an incorrect address or by courier\/customs delays\.\n\nThank you for your interest\.\nPlease make an offer so that we may consider it\./);
  assert.match(english,/Basic negotiation rules we follow:\n1\. No lowball offers\. Please check the market value beforehand\. We recommend using SNKRDUNK and 130 Point for listing and actual sold listings\.\n2\. Please be respectful during negotiations\.\n3\. Once a price is agreed, any backout will result in being blacklisted from future dealings\./);
  assert.doesNotMatch(english,/\[COD Rules\]/);
  assert.doesNotMatch(english,/For both buyer and seller protection, COD only/);
  assert.doesNotMatch(english,/COD only in public places/);
  assert.doesNotMatch(english,/instant bank transfer/);
  assert.doesNotMatch(english,/grace period of up to 15 minutes/);
  assert.doesNotMatch(english,/deposits or advance payments/);
  assert.doesNotMatch(english,/7\. We recommend recording an unboxing video/);
  assert.doesNotMatch(english,/unboxing video/);
  assert.doesNotMatch(english,/^7\. /m);

  const localizedShipping={
    ms:`[Peraturan Penghantaran]
1. Penghantaran sahaja. Tiada COD atau pertemuan.
2. Item hanya akan ditempah selepas bayaran penuh diterima.
3. Yuran dan kaedah penghantaran akan disahkan sebelum bayaran.
4. Semua item dihantar dengan penjejakan, dan nombor penjejakan akan dikongsi selepas dihantar.
5. Kad dibungkus dengan selamat untuk melindunginya semasa transit.
6. Sila semak semula alamat penghantaran anda. Kami tidak bertanggungjawab atas kelewatan atau kehilangan yang disebabkan oleh alamat yang salah atau kelewatan kurier/kastam.`,
    zh:`[运输规则]
1. 仅限运输。不接受 COD 或面交。
2. 仅在收到全额付款后才会保留商品。
3. 运费和运输方式将在付款前确认。
4. 所有商品均附追踪寄出，发货后会分享追踪号码。
5. 卡牌会妥善包装，以在运输过程中保护商品。
6. 请仔细核对您的收货地址。因地址错误或快递/海关延误造成的延误或遗失，我们概不负责。`,
    ja:`[配送ルール]
1. 配送のみです。CODおよび対面取引は行いません。
2. 商品は全額の支払いを受け取った後にのみ取り置きします。
3. 送料と配送方法は支払い前に確認します。
4. すべての商品は追跡付きで発送し、発送後に追跡番号をお知らせします。
5. カードは輸送中に保護できるよう丁寧に梱包します。
6. 配送先住所を再度ご確認ください。住所の誤り、または配送業者・税関の遅延による遅れや紛失については責任を負いかねます。`,
    ko:`[배송 규칙]
1. 배송만 가능합니다. COD 및 직거래는 불가합니다.
2. 상품은 전액 결제가 확인된 후에만 예약됩니다.
3. 배송비와 배송 방법은 결제 전에 확인됩니다.
4. 모든 상품은 추적 배송되며, 발송 후 운송장 번호를 공유합니다.
5. 카드는 운송 중 보호되도록 안전하게 포장됩니다.
6. 배송 주소를 다시 한번 확인해 주세요. 잘못된 주소 또는 택배/세관 지연으로 인한 지연이나 분실에 대해서는 책임지지 않습니다.`
  };
  const localizedRule3={
    ms:'3. Setelah harga dipersetujui, sebarang pembatalan akan menyebabkan disenarai hitam daripada urusan masa hadapan.',
    zh:'3. 价格一经谈妥，任何反悔都将被列入黑名单，无法再进行后续交易。',
    ja:'3. 価格合意後のキャンセルは、今後のお取引をお断りする対象となります。',
    ko:'3. 가격이 합의된 후 거래를 취소하면 향후 거래가 제한됩니다.'
  };

  for(const language of ['ms','zh','ja','ko']){
    const localized=a.buildCarousellPostText('Product details',language);
    assert.equal(localized.includes(localizedShipping[language]),true);
    assert.equal(localized.includes(localizedRule3[language]),true);
    assert.doesNotMatch(localized,/\[Shipping Rules\]/);
    assert.doesNotMatch(localized,/\[COD Rules\]|\[Peraturan COD\]|\[COD 规则\]|\[CODルール\]|\[COD 규정\]/);
    assert.doesNotMatch(localized,/COD only|COD sahaja|仅接受 COD|CODのみです|COD만 가능/);
    assert.doesNotMatch(localized,/urusan COD sahaja|仅接受 COD|CODのみです|COD만 가능합니다/);
    assert.doesNotMatch(localized,/Kuala Lumpur|吉隆坡|クアラルンプール|쿠알라룸푸르/);
    assert.doesNotMatch(localized,/unboxing video|video unboxing|开箱视频|開封動画|언박싱/);
    assert.doesNotMatch(localized,/^7\. /m);
    assert.doesNotMatch(localized,/deposits or advance payments|deposit|订金|手付|계약금/);
  }

  const full=a.carousellFullPostText('ONE PIECE 2024 NAMI ST01-007 PSA 10', english);
  assert.match(full,/^TITLE\nONE PIECE 2024 NAMI ST01-007 PSA 10\n\nNO TRADE, ONLY SELL/);
  assert.equal(full.includes(SHIPPING_RULES),true);
  assert.equal(english.startsWith('ONE PIECE 2024 NAMI'),false);

  const source=fs.readFileSync(new URL('../dev/src/features/social/posts-marketplace.js',import.meta.url),'utf8');
  assert.match(source,/id="carousellTitleOutput"/);
  assert.match(source,/Carousell MY title/);
  assert.match(source,/id="carousellCopyTitleBtn">Copy title</);
  assert.match(source,/id="carousellCharacterOthersOutput"/);
  assert.match(source,/id="carousellSetOthersOutput"/);
  assert.match(source,/id="carousellCardNumberOutput"/);
  assert.match(source,/id="carousellRarityOutput"/);
  assert.match(source,/id="carousellYearOutput"/);
  assert.match(source,/id="carousellGradeOthersOutput"/);
  assert.match(source,/id="carousellCertNumberOutput"/);
  assert.match(source,/id="carousellSgTitlePreview"/);
  assert.match(source,/Carousell SG title preview/);
  assert.match(source,/id="carousellCopyCharacterOthersBtn">Copy</);
  assert.match(source,/id="carousellTitleCount"/);
  assert.match(source,/id="carousellCharacterOthersCount"/);
  assert.match(source,/CAROUSELL_TITLE_LIMIT = 255/);
  assert.match(source,/CAROUSELL_CHARACTER_OTHERS_LIMIT = 40/);
  assert.match(source,/CAROUSELL_SET_OTHERS_LIMIT = 40/);
  assert.match(source,/CAROUSELL_GAME_OTHERS_LIMIT = 30/);
  assert.match(source,/CAROUSELL_CARD_NUMBER_LIMIT = 20/);
  assert.match(source,/CAROUSELL_YEAR_LIMIT = 15/);
  assert.match(source,/CAROUSELL_RARITY_LIMIT = 30/);
  assert.match(source,/CAROUSELL_GRADE_OTHERS_LIMIT = 20/);
  assert.match(source,/CAROUSELL_CERT_NUMBER_LIMIT = 20/);
  assert.match(source,/CAROUSELL_PHOTO_LIMIT = 10/);
  assert.doesNotMatch(source,/Provisional limit/);
  assert.doesNotMatch(source,/provisional/i);
  assert.match(source,/Download Carousell photos \(ZIP\)/);
  assert.match(source,/Preparing photo selection/);
  assert.match(source,/photoSelectionSettled/);
  assert.match(source,/CAROUSELL_PHOTO_HASH_TIMEOUT_MS/);
  assert.match(source,/selectDisplayedImages:\(\)=>selectedImages\(\)/);
  assert.match(source,/id="carousellPhotoCountNote"/);
  assert.match(source,/id="carousellPhotoGrid"/);
  assert.match(source,/id="carousellPhotoSelectCount"/);
  assert.match(source,/Save selection/);
  assert.match(source,/Reset to auto-pick/);
  assert.match(source,/collect_tcg_carousell_photo_selection_v1/);
  assert.match(source,/maxlength="\$\{CAROUSELL_TITLE_LIMIT\}"/);
  assert.match(source,/maxlength="\$\{CAROUSELL_CHARACTER_OTHERS_LIMIT\}"/);
  assert.match(source,/carousellListingTitle/);
  assert.match(source,/carousellCharacterOthers/);
  assert.match(source,/\[Shipping Rules\]/);
  assert.doesNotMatch(source,/\[COD Rules\]/);
  assert.doesNotMatch(source,/caution, COD and negotiation/);
  assert.doesNotMatch(source,/For both buyer and seller protection, COD only/);
  assert.doesNotMatch(source,/deposits or advance payments/);
  assert.doesNotMatch(source,/unboxing video/);
});

test('Carousell photo ZIP caps at 10, skips PSA cert scans, and keeps the error comparison photo last',()=>{
  const a=app();
  assert.equal(a.CAROUSELL_PHOTO_LIMIT,10);

  const photos=Array.from({length:12},(_,i)=>`https://cdn.example/nami-${String(i+1).padStart(2,'0')}.jpg`);
  const capped=a.carousellListingPhotos({...graded, images:photos});
  assert.equal(capped.photos.length,10);
  assert.deepEqual(capped.photos, photos.slice(0,10));
  assert.equal(capped.note,'10 of 12 photos');

  const seven=a.carousellListingPhotos({...graded, images:photos.slice(0,7)});
  assert.equal(seven.photos.length,7);
  assert.equal(seven.note,'7 photos');

  const withCert=a.carousellListingPhotos({
    ...graded,
    grading:[{company:'PSA',grade:'10',cert:'156757773'}],
    images:[
      'https://cdn.example/nami-front.jpg',
      'https://cdn.example/nami-back.jpg',
      'https://cdn.example/psa-cert-scan.jpg',
      'https://cdn.example/156757773-label.jpg'
    ]
  });
  assert.deepEqual(withCert.photos,[
    'https://cdn.example/nami-front.jpg',
    'https://cdn.example/nami-back.jpg'
  ]);
  assert.equal(withCert.note,'2 of 4 photos');

  const comparison='https://cdn.example/Hyper-Battle-Pre-Errata-Error-Comparison.png';
  const many=Array.from({length:12},(_,i)=>`https://cdn.example/error-${String(i+1).padStart(2,'0')}.jpg`);
  const forced=a.carousellListingPhotos({
    ...graded,
    format:'Raw',
    grading:[],
    images:[...many, comparison]
  });
  assert.equal(forced.photos.length,10);
  assert.deepEqual(forced.photos.slice(0,9), many.slice(0,9));
  assert.equal(forced.photos[9], comparison);
  assert.equal(forced.note,'10 of 13 photos');
  assert.equal(a.isErrorComparisonImageSource(comparison), true);
  assert.equal(a.shouldSkipLogoOnlyDownload(comparison, comparison, {active_variant:'watermarked'}), true);

  const twelve=[
    ...Array.from({length:11},(_,i)=>`https://cdn.example/error-luffy-${String(i+1).padStart(2,'0')}.jpg`),
    comparison
  ];
  const twelvePick=a.carousellListingPhotos({
    id:'c50d02b7-error-luffy',
    name:'ERROR LUFFY PISTOL',
    card_code:'C02',
    format:'Raw',
    grading:[],
    images:twelve
  });
  assert.equal(twelvePick.photos.length,10);
  assert.equal(twelvePick.photos[0], twelve[0]);
  assert.equal(twelvePick.photos[1], twelve[1]);
  assert.equal(twelvePick.photos.at(-1), comparison);
  assert.equal(twelvePick.note,'10 of 12 photos');

  const few=a.carousellListingPhotos({
    ...graded,
    format:'Raw',
    grading:[],
    images:[...twelve.slice(0,6), comparison]
  });
  assert.equal(few.photos.length,7);
  assert.equal(few.photos.at(-1), comparison);
});

test('Carousell smart auto-pick keeps lead photos, drops duplicates, and orders lots',()=>{
  const a=app();
  const photos=Array.from({length:12},(_,i)=>`https://cdn.example/nami-${String(i+1).padStart(2,'0')}.jpg`);
  const distinct=['aaaaaaaaaaaaaaaa','bbbbbbbbbbbbbbbb','aaaaaaaaaaaaaaaa','cccccccccccccccc','dddddddddddddddd','eeeeeeeeeeeeeeee','ffffffffffffffff','0123456789abcdef','fedcba9876543210','13579bdf02468ace','0f0f0f0f0f0f0f0f','f0f0f0f0f0f0f0f0'];
  const hashes=Object.fromEntries(photos.map((url,i)=>[url, distinct[i]]));
  const deduped=a.carousellAutoPickPhotos({...graded, images:photos},{hashes});
  assert.equal(deduped.photos[0], photos[0]);
  assert.equal(deduped.photos[1], photos[1]);
  assert.equal(deduped.photos.includes(photos[2]), false);
  assert.equal(deduped.photos.length,10);
  assert.equal(deduped.photos.includes(photos[10]), true);

  const comparison='https://cdn.example/Hyper-Battle-Pre-Errata-Error-Comparison.png';
  const lotPhotos=[
    'https://cdn.example/lot-collage-1.jpg',
    'https://cdn.example/lot-collage-2.jpg',
    'https://cdn.example/lot-angle-a.jpg',
    'https://cdn.example/lot-angle-b.jpg',
    'https://cdn.example/lot-angle-c.jpg',
    'https://cdn.example/lot-angle-d.jpg',
    'https://cdn.example/lot-angle-e.jpg',
    'https://cdn.example/lot-angle-f.jpg',
    'https://cdn.example/lot-angle-g.jpg',
    'https://cdn.example/lot-angle-h.jpg',
    'https://cdn.example/lot-standalone-final.jpg',
    comparison
  ];
  const lot=a.carousellAutoPickPhotos({
    ...graded,
    name:'LUFFY ZORO NAMI 70 CARDS LOT',
    card_code:'LOT70',
    format:'Raw',
    grading:[],
    images:lotPhotos
  });
  assert.equal(a.isCarousellLotCard({name:'LUFFY ZORO NAMI 70 CARDS LOT', card_code:'LOT70'}), true);
  assert.equal(lot.photos.includes('https://cdn.example/lot-collage-1.jpg'), true);
  assert.equal(lot.photos.includes('https://cdn.example/lot-collage-2.jpg'), true);
  assert.equal(lot.photos.at(-2), 'https://cdn.example/lot-standalone-final.jpg');
  assert.equal(lot.photos.at(-1), comparison);
  assert.equal(lot.photos.length,10);

  const errorComparison='https://cdn.example/Hyper-Battle-Pre-Errata-Error-Comparison.png';
  const errorPhotos=[
    ...Array.from({length:11},(_,i)=>`https://cdn.example/error-luffy-${String(i+1).padStart(2,'0')}.jpg`),
    errorComparison
  ];
  const underfillHashes={
    [errorPhotos[0]]:'aaaaaaaaaaaaaaaa',
    [errorPhotos[1]]:'bbbbbbbbbbbbbbbb',
    [errorPhotos[2]]:'aaaaaaaaaaaaaaaa',
    [errorPhotos[3]]:'aaaaaaaaaaaaaaaa',
    [errorPhotos[4]]:'aaaaaaaaaaaaaaaa',
    [errorPhotos[5]]:'cccccccccccccccc',
    [errorPhotos[6]]:'dddddddddddddddd',
    [errorPhotos[7]]:'eeeeeeeeeeeeeeee',
    [errorPhotos[8]]:'ffffffffffffffff',
    [errorPhotos[9]]:'0123456789abcdef',
    [errorPhotos[10]]:'fedcba9876543210',
    [errorComparison]:'13579bdf02468ace'
  };
  const topped=a.carousellAutoPickPhotos({
    id:'c50d02b7-error-luffy',
    name:'ERROR LUFFY PISTOL',
    card_code:'C02',
    format:'Raw',
    grading:[],
    images:errorPhotos
  },{hashes:underfillHashes});
  assert.equal(topped.photos.length,10);
  assert.equal(topped.photos[0], errorPhotos[0]);
  assert.equal(topped.photos[1], errorPhotos[1]);
  assert.equal(topped.photos.at(-1), errorComparison);
  assert.equal(topped.photos.includes(errorPhotos[2]), true);
});

test('1st Stage Error auto-pick keeps a generic-filename comparison photo last',()=>{
  const a=app();
  const images=[
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007153394-1-2be4a655-476b-4fac-bc72-f177f4a0e8df.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007156410-2-8eccc012-2a87-4ec8-82ea-bc96b639a14c.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007158593-3-8b8c9862-57ee-4ac6-bd3c-98b9814574ed.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007159822-4-d091ae6a-b75c-4226-a467-4d58402d130b.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007161950-5-8d17ed93-e500-4231-8fe4-c075315dbc49.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007163510-6-51b1935e-6475-47c2-b6b1-2b2aaf91cdc8.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007165983-7-451e3d8a-c2c1-4a49-b13c-ddc925e49b71.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007167196-8-e2b0e1df-7832-4322-b817-b0eb8c155ad8.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007168423-9-e2a387f0-a45f-43c4-be3d-fa888b5da72f.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007169826-10-32430007-a17f-4f05-a4a8-489d54d30c0e.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007170886-11-4b20e88a-5332-4f75-a7ac-310c32df4e57.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007171802-12-f297d3ed-f278-45c6-ab2a-72e9e83e18a4.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007172843-13-743eab6c-bf12-4255-aeea-9d57274ef5c9.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007174260-14-d4c1b42f-fc9f-4cfb-b4a4-5e0d7cfbd366.jpg',
    'https://cbzytysxtdcqxuckspye.supabase.co/storage/v1/object/public/card-images/a9e0a551-f503-4feb-8af1-2296215462f5/1795007175181-15-8b74eb26-7f23-4a56-a5e9-3b5b41aa9489.jpg'
  ];
  const errorCard={
    id:'59c00215-b381-4e9f-aeec-97f704ab731b',
    name:'ERROR STRAW HAT CREW',
    series:'1st Stage',
    card_code:'S01',
    format:'Raw',
    grading:[],
    images
  };
  assert.equal(a.isErrorComparisonImageSource(images[14]), false);
  assert.equal(a.isErrorComparisonImageSource(images[14], errorCard), true);
  assert.equal(a.isFirstStageErrorCard(errorCard), true);
  const picked=a.carousellAutoPickPhotos(errorCard);
  assert.equal(picked.photos.length,10);
  assert.equal(picked.photos[0], images[0]);
  assert.equal(picked.photos[1], images[1]);
  assert.equal(picked.photos[9], images[14]);
  assert.equal(picked.photos.filter(url=>url===images[14]).length,1);
  assert.equal(picked.photos.includes(images[14]), true);
  assert.equal(picked.photos.slice(0,9).includes(images[14]), false);

  const short=a.carousellAutoPickPhotos({...errorCard, images:images.slice(0,8)});
  assert.equal(short.photos.length,8);
  assert.equal(short.photos.at(-1), images[7]);
  assert.equal(short.photos.filter(url=>url===images[7]).length,1);

  const nonError=a.carousellAutoPickPhotos({
    id:'plain-nami',
    name:'NAMI',
    series:'1st Stage',
    card_code:'S01',
    format:'Raw',
    grading:[],
    images
  });
  assert.equal(a.isErrorComparisonImageSource(images[14], {name:'NAMI', series:'1st Stage', images}), false);
  assert.equal(nonError.photos.length,10);
  assert.equal(nonError.photos.includes(images[14]), false);
  assert.equal(nonError.photos.at(-1), images[9]);
});

test('Carousell photo selection persists locally without changing grading_private or public columns',()=>{
  const a=app();
  const store={};
  a.localStorage={
    getItem:key=>store[key]||null,
    setItem:(key,value)=>{store[key]=String(value);}
  };
  const card={
    ...graded,
    images:['https://cdn.example/a.jpg','https://cdn.example/b.jpg','https://cdn.example/c.jpg'],
    grading_private:[{company:'PSA',grade:'10',cert:'156757773'}]
  };
  const before=structuredClone(card.grading_private);
  a.saveCarousellPhotoSelection(card, ['https://cdn.example/c.jpg','https://cdn.example/a.jpg']);
  assert.deepEqual(card.grading_private, before);
  const saved=a.carousellListingPhotos(card);
  assert.equal(saved.source,'saved');
  assert.deepEqual(saved.photos,['https://cdn.example/a.jpg','https://cdn.example/c.jpg']);
  a.clearCarousellPhotoSelection(card);
  assert.equal(a.carousellListingPhotos(card).source,'auto');

  const catalogue=fs.readFileSync(new URL('../dev/src/services/catalogue.js',import.meta.url),'utf8');
  const pricing=fs.readFileSync(new URL('../dev/src/features/cards/pricing.js',import.meta.url),'utf8');
  const seo=fs.readFileSync(new URL('../tools/generate-seo.mjs',import.meta.url),'utf8');
  assert.match(pricing,/CARD_PUBLIC_COLUMNS_BASE = "[^"]+"/);
  assert.doesNotMatch(pricing,/grading_private/);
  assert.doesNotMatch(catalogue,/carousellPhotoSelection|collect_tcg_carousell_photo_selection/);
  assert.doesNotMatch(seo,/carousellPhotoSelection|collect_tcg_carousell_photo_selection|grading_private/);
  assert.match(catalogue,/Array.isArray\(row.grading_private\)/);
});

const LIVE_LOT_BASE={
  game:'One Piece Hyper Battle',
  format:'Raw',
  condition:'HP',
  rarity:'Common',
  set:'',
  era:'Vintage',
  grading:[]
};

const LIVE_LOTS=[
  {name:'LOT OF 36', series:'Grand Line Compilation 1', card_code:'C399 S96', year:'2001', count:'36', set:'Grand Line Compilation 1', cardNumber:'C399 S96'},
  {name:'LOT 8', series:'2nd Stage', card_code:'C44, S09, ETC', year:'2000', count:'8', set:'2nd Stage', cardNumber:'C44 S09 ETC'},
  {name:'LOT 16', series:'Grand Box', card_code:'C76 C81 ETC', year:'2000', count:'16', set:'Grand Box', cardNumber:'C76 C81 ETC'},
  {name:'LOT 20', series:'3rd Stage', card_code:'C115 C117 ETC', year:'2000', count:'20', set:'3rd Stage', cardNumber:'C115 C117 ETC'},
  {name:'LOT OF 28', series:'Grand Box 5', card_code:'', year:'2001', count:'28', set:'Grand Box 5', cardNumber:''},
  {name:'LOT OF 9', series:'5th Stage', card_code:'S53, ETC', year:'2000', count:'9', set:'5th Stage', cardNumber:'S53 ETC'},
  {name:'LOT OF 34', series:'6th Stage', card_code:'S57, S59', year:'2000', count:'34', set:'6th Stage', cardNumber:'S57 S59'},
  {name:'ERROR LOT OF 23 CARDS LUFFY ZORO', series:'1st Stage', card_code:'C03 C04 C06', year:'1999', count:'23', set:'1st Stage', cardNumber:'C03 C04 C06', named:['LUFFY','ZORO']},
  {name:'1ST STAGE ERROR LUFFY NAMI ZORO 281 LOT', series:'1st Stage', card_code:'', year:'1999', count:'281', set:'1st Stage', cardNumber:'', named:['LUFFY','NAMI','ZORO']},
  {name:'LUFFY ZORO CHOPPER 82 CARD LOT', series:'1st Stage', card_code:'', year:'1999', count:'82', set:'1st Stage', cardNumber:'', named:['LUFFY','ZORO','CHOPPER']},
  {name:'IC LOT (64 CARDS)', game:'One Piece OnePy Berry Match', series:'', card_code:'', year:'2011-2012', count:'64', set:'One Piece OnePy Berry Match', cardNumber:''}
];

test('Carousell lot Character, Set, Card Number and MY title keep the count and drop OF filler',()=>{
  const a=app();
  for(const fixture of LIVE_LOTS){
    const card={...LIVE_LOT_BASE, ...fixture};
    const fields=a.carousellListingFields(card);
    assert.doesNotMatch(fields.character, /^(?:OF|THE|AND|&|-|\()/i, fixture.name);
    assert.doesNotMatch(fields.character, /\bOF\b/, fixture.name);
    assert.match(fields.character, new RegExp(`\\b${fixture.count}\\b`), fixture.name);
    assert.ok(fields.character.length<=40, `${fixture.name}: ${fields.character}`);
    assert.equal(fields.set, fixture.set, fixture.name);
    assert.ok(fields.set.length<=40, fields.set);
    assert.equal(fields.cardNumber, fixture.cardNumber, fixture.name);
    assert.ok(fields.cardNumber.length<=20, fields.cardNumber);
    assert.doesNotMatch(fields.title, /\bOF\s+\d+\b/, fields.title);
    assert.match(fields.title, new RegExp(`\\b${fixture.count} CARD LOT\\b`), fields.title);
    assert.ok(fields.title.length<=255, fields.title);
    assert.doesNotMatch(fields.sgTitle, /(?:^| · )OF\b/, fields.sgTitle);
    if(fixture.named){
      for(const name of fixture.named) assert.match(fields.character, new RegExp(name), fixture.name);
    }else{
      assert.match(fields.character, /\bLot\b/);
      assert.match(fields.character, /\bCards\b/);
    }
  }

  const lot36=a.carousellListingFields({...LIVE_LOT_BASE, name:'LOT OF 36', series:'Grand Line Compilation 1', card_code:'C399 S96', year:'2001'});
  assert.equal(lot36.character,'Hyper Battle Lot 36 Cards');
  assert.equal(lot36.title,'ONE PIECE CARDDASS HYPER BATTLE Grand Line Compilation 1 2001 36 CARD LOT C399 S96');
  assert.equal(lot36.rarity,'');
  assert.equal(lot36.sgTitle,'Hyper Battle Lot 36 Cards · C399 S96 · Grand Line Compilation 1');
  assert.doesNotMatch(lot36.sgTitle,/ ·  · /);

  const lot8=a.carousellListingFields({...LIVE_LOT_BASE, name:'LOT 8', series:'2nd Stage', card_code:'C44, S09, ETC', year:'2000'});
  assert.equal(lot8.character,'Hyper Battle Lot 8 Cards');
  assert.equal(lot8.set,'2nd Stage');
  assert.equal(lot8.cardNumber,'C44 S09 ETC');
});

test('Carousell SG per-field outputs stay within limits and compose the SG title',()=>{
  const a=app();
  assert.equal(a.CAROUSELL_SET_OTHERS_LIMIT,40);
  assert.equal(a.CAROUSELL_CARD_NUMBER_LIMIT,20);
  assert.equal(a.CAROUSELL_RARITY_LIMIT,30);
  assert.equal(a.CAROUSELL_YEAR_LIMIT,15);
  assert.equal(a.CAROUSELL_GRADE_OTHERS_LIMIT,20);
  assert.equal(a.CAROUSELL_CERT_NUMBER_LIMIT,20);

  const fields=a.carousellListingFields(graded);
  assert.equal(fields.character,'NAMI');
  assert.equal(fields.cardNumber,'ST01-007');
  assert.equal(fields.rarity,'');
  assert.equal(fields.set,'ST01 PB Storage Box');
  assert.equal(fields.year,'2024');
  assert.equal(fields.grade,'PSA 10');
  assert.equal(fields.cert,'156757773');
  assert.equal(fields.slab,true);
  assert.equal(fields.sgTitle,'PSA 10 · NAMI · ST01-007 · ST01 PB Storage Box');
  assert.doesNotMatch(fields.sgTitle,/ ·  · /);
  assert.ok(fields.character.length<=40);
  assert.ok(fields.set.length<=40);
  assert.ok(fields.cardNumber.length<=20);
  assert.ok(fields.rarity.length<=30);
  assert.ok(fields.year.length<=15);
  assert.ok(fields.grade.length<=20);
  assert.ok(fields.cert.length<=20);
  assert.doesNotMatch(fields.character, new RegExp(`\\b${fields.cardNumber}\\b`));

  const rawError={
    id:'raw-error-luffy',
    game:'One Piece Carddass Hyper Battle',
    year:'1999',
    series:'1st Stage',
    name:'ERROR LUFFY PISTOL',
    card_code:'C02',
    rarity:'Common',
    era:'Vintage',
    format:'Raw',
    grading:[]
  };
  const rawFields=a.carousellListingFields(rawError);
  assert.equal(rawFields.character,'ERROR 1st Stage LUFFY PISTOL');
  assert.equal(rawFields.cardNumber,'C02');
  assert.equal(rawFields.set,'Carddass Hyper Battle');
  assert.equal(rawFields.year,'1999');
  assert.equal(rawFields.grade,'');
  assert.equal(rawFields.cert,'');
  assert.equal(rawFields.slab,false);
  assert.equal(rawFields.rarity,'');
  assert.equal(rawFields.sgTitle,'ERROR 1st Stage LUFFY PISTOL · C02 · Carddass Hyper Battle');
  assert.doesNotMatch(rawFields.character,/\bC02\b/);

  const longSet=a.carousellSetOthers({
    ...graded,
    series:'A very long set name that should clip at a word boundary for Carousell Others'
  });
  assert.ok(longSet.length<=40, longSet);
  assert.doesNotMatch(longSet,/\s$/);

  const longNumber=a.carousellCardNumber({...graded, card_code:'OP01-ABCDEFGHIJKLMNOPQRST'});
  assert.ok(longNumber.length<=20, longNumber);

  const longRarity=a.carousellRarity({...graded, rarity:'Super Ultra Rare Alternate Art Parallel'});
  assert.ok(longRarity.length<=30, longRarity);
  assert.doesNotMatch(longRarity,/\s$/);

  assert.equal(a.carousellYearField('Year 1999 JP'),'1999');
  assert.equal(a.carousellYearField('2024'),'2024');
  assert.equal(a.carousellYearField('1999-2000'),'1999-2000');
  assert.equal(a.carousellYearField('circa 1999'),'1999');
  assert.ok(a.carousellYearField('1999-2000-2001-2002').length<=15);

  const privateCertCard={
    ...graded,
    grading:[{company:'PSA',grade:'10',pop_count:2874}],
    grading_private:[{company:'PSA',grade:'10',cert:'156757773'}]
  };
  assert.equal(a.carousellCertNumber(privateCertCard),'156757773');
  const description=a.buildCarousellPostText(a.defaultCarousellProductDetails(privateCertCard),'en');
  assert.doesNotMatch(description,/156757773/);
  assert.doesNotMatch(a.carousellListingTitle(privateCertCard),/156757773/);
  assert.doesNotMatch(a.carousellSgTitlePreview(a.carousellListingFields(privateCertCard)),/156757773/);

  const rarityFixtures=[
    {name:'ADMIRALS KUZAN SAKAZUKI BORSALINO SR ALT ART JP 3 LOT', game:'One Piece Card Game', series:'Prb-01', card_code:'', rarity:'Common', expected:'SR'},
    {name:'BOA HANCOCK SR ALT ART PEACH MOMOKO JP', game:'One Piece Card Game', series:'Storage Box Set', card_code:'ST17-004', rarity:'Common', expected:'SR'},
    {name:'BOA HANCOCK SP', game:'One Piece Card Game', series:'Op09', card_code:'OP07-051', rarity:'Common', expected:'SP'},
    {name:'BUGGY WANTED POSTER SP', game:'One Piece Card Game', series:'Op09', card_code:'OP09-051', rarity:'Common', expected:'SP'},
    {name:'ASSORTED PORTOGAS D ACE PROMO', game:'One Piece Card Game', series:'', card_code:'P-028', rarity:'Common', expected:'Promo'},
    {name:'CS 23 WINNER KILLER PROMO', game:'One Piece Card Game', series:'Championship', card_code:'OP01-039', rarity:'Common', expected:'Promo'},
    {name:'BOA HANCOCK PSA 10', game:'One Piece Card Game', series:'Pb Storage Box', card_code:'ST17-004', rarity:'Common', format:'Graded', grading:[{company:'PSA',grade:'10'}], expected:''},
    {name:'LOT OF 36', game:'One Piece Hyper Battle', series:'Grand Line Compilation 1', card_code:'C399 S96', rarity:'Common', expected:''},
    {name:'LOT 8', game:'One Piece Hyper Battle', series:'2nd Stage', card_code:'C44, S09, ETC', rarity:'Common', expected:''},
    {name:'BOA HANCOCK PSA 10', game:'One Piece Card Game', series:'Pb Storage Box', card_code:'ST17-004', rarity:'SEC', expected:'SEC'},
    {name:'PLAIN NAMI', game:'One Piece Card Game', series:'OP01', card_code:'OP01-016', rarity:'Common', expected:''}
  ];
  for(const fixture of rarityFixtures){
    const card={format:'Raw', grading:[], year:'2024', era:'Modern', language:'JP', ...fixture};
    const rarity=a.carousellRarity(card);
    assert.equal(rarity, fixture.expected, fixture.name);
    const preview=a.carousellSgTitlePreview(a.carousellListingFields(card));
    if(fixture.expected) assert.match(preview, new RegExp(`(?:^| · )${fixture.expected}(?: · |$)`));
    else assert.doesNotMatch(preview, /(?:^| · )(?:Common|SR|SP|Promo)(?: · |$)/);
    assert.doesNotMatch(preview, / ·  · /);
    assert.doesNotMatch(a.carousellListingTitle(card), /\bCommon\b/);
  }
  assert.equal(a.carousellRarity({name:'MONKEY D LUFFY LEADER', card_code:'OP01-001', rarity:'Common'}), 'L');
  assert.equal(a.carousellRarity({name:'NAMI C', card_code:'C399', rarity:''}), 'C');
  assert.equal(a.carousellRarity({name:'HYPER BATTLE LOT', card_code:'C399 S96', rarity:'Common'}), '');
  assert.equal(a.carousellRarity({name:'ACE P-028', card_code:'', rarity:'Common'}), 'Promo');
  assert.equal(a.carousellRarity({name:'ACE', card_code:'P-028', rarity:'Common'}), 'Promo');

  const giveawayFields=a.carousellGiveawayListingFields({card_name:'PSA 10 NAMI PRIZE',title:'Giveaway #12'});
  assert.match(giveawayFields.character,/NAMI/);
  assert.equal(giveawayFields.cardNumber,'');
  assert.equal(giveawayFields.rarity,'');
  assert.equal(giveawayFields.grade,'');
  assert.equal(giveawayFields.cert,'');
  assert.equal(giveawayFields.giveaway,true);

  const details=fs.readFileSync(new URL('../dev/src/features/cards/details.js',import.meta.url),'utf8');
  const pricing=fs.readFileSync(new URL('../dev/src/features/cards/pricing.js',import.meta.url),'utf8');
  const seo=fs.readFileSync(new URL('../tools/generate-seo.mjs',import.meta.url),'utf8');
  assert.match(details,/appContext\.isOwnerMode\(\) && cert/);
  assert.doesNotMatch(pricing,/grading_private/);
  assert.doesNotMatch(seo,/grading_private/);
  assert.doesNotMatch(details,/card\.rarity/);
});
