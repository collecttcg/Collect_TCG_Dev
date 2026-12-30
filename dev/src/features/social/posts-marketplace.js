/** 2026-09-29-v10: focused marketplace Post Generator module. */
export function registerMarketplacePosts(appContext){
function defaultCarousellProductDetails(card,language="en"){
    if(!card) return "";

    const lines=[];
    const grade=Array.isArray(card.grading)
      ? card.grading.find(g=>g && String(g.company||"").trim())
      : null;

    const carousellFormatLabel=grade
      ? `${String(grade.company||"").trim().toUpperCase()} ${String(grade.grade||"").trim()}`.trim()
      : (appContext.normalizeFilterValue(appContext.effectiveFormat(card))==="sealed"
          ? "SEALED"
          : appContext.rawConditionPostLabel(card));
    const carousellName=[card.name,card.card_code].filter(Boolean).join(" ").trim();
    if(carousellName){
      lines.push(`${appContext.fbGameLabel(card)} 【${carousellFormatLabel}】${appContext.postPopLabel(card)}${appContext.postEraLabel(card)} ${carousellName}`.replace(/\s+/g," ").trim());
    }
    const labels={
      en:["Year","Series","Game","Language","Price Terms"],
      ms:["Tahun","Siri","Permainan","Bahasa","Syarat Harga"],
      zh:["年份","系列","游戏","语言","价格条款"],
      ja:["年","シリーズ","ゲーム","言語","価格条件"],
      ko:["연도","시리즈","게임","언어","가격 조건"]
    }[appContext.normalizePostLanguage(language)]||["Year","Series","Game","Language","Price Terms"];
    if(card.year) lines.push(`${labels[0]}: ${card.year}`);
    if(card.series) lines.push(`${labels[1]}: ${String(card.series).trim()}`);
    if(card.game) lines.push(`${labels[2]}: ${String(card.game).trim()}`);
    if(card.language) lines.push(`${labels[3]}: ${String(card.language).trim()}`);

    const savedTerm=appContext.normalizePriceNegotiability(
      card.price_negotiability || appContext.priceNegotiabilityFromNotes(card.notes||"")
    );
    if(savedTerm) lines.push(`${labels[4]}: ${savedTerm}`);

    const publicNotes=appContext.stripPriceNegotiabilityMarker(card.notes||"");
    if(publicNotes) lines.push("",publicNotes);

    return lines.join("\n");
  }

function getCarousellPostPrefs(){
    try{
      const parsed=JSON.parse(appContext.localStorage.getItem(appContext.CAROUSELL_POST_PREFS_KEY)||"{}");
      return {
        productDetails:String(parsed.productDetails||"").slice(0,5000)
      };
    }catch{
      return {productDetails:""};
    }
  }

function saveCarousellPostPrefs(values){
    try{
      appContext.localStorage.setItem(appContext.CAROUSELL_POST_PREFS_KEY,JSON.stringify({
        productDetails:String(values.productDetails||"").slice(0,5000)
      }));
    }catch{}
  }

function buildCarousellPostText(productDetails,language="en"){
    const details=String(productDetails||"").trim()||"[Add product/card explanation here]";
    const selectedLanguage=appContext.normalizePostLanguage(language);
    const text=appContext.postLocale(selectedLanguage);

    if(selectedLanguage!=="en"){
      const local={
        ms:{
          caution:["Mungkin terdapat calar awal atau kecacatan pembuatan.","Sila semak gambar dengan teliti sebelum membeli."],
          notes:["Harga boleh berubah mengikut pasaran.","Tiada trade. Item ini untuk jualan sahaja.","Sila semak gambar dengan teliti sebelum membeli."],
          shippingTitle:"[Peraturan Penghantaran]",
          shipping:[
            "1. Penghantaran sahaja. Tiada COD atau pertemuan.",
            "2. Item hanya akan ditempah selepas bayaran penuh diterima.",
            "3. Yuran dan kaedah penghantaran akan disahkan sebelum bayaran.",
            "4. Semua item dihantar dengan penjejakan, dan nombor penjejakan akan dikongsi selepas dihantar.",
            "5. Kad dibungkus dengan selamat untuk melindunginya semasa transit.",
            "6. Sila semak semula alamat penghantaran anda. Kami tidak bertanggungjawab atas kelewatan atau kehilangan yang disebabkan oleh alamat yang salah atau kelewatan kurier/kastam."
          ],
          thanks:["Terima kasih atas minat anda.","Sila buat tawaran untuk pertimbangan kami."],
          negotiationTitle:"Peraturan rundingan asas yang kami ikuti:",
          negotiation:[
            "1. Tiada tawaran terlalu rendah. Sila semak nilai pasaran terlebih dahulu. Kami mengesyorkan menggunakan SNKRDUNK dan 130 Point untuk senarai dan jualan sebenar.",
            "2. Sila bersikap hormat semasa rundingan.",
            "3. Setelah harga dipersetujui, sebarang pembatalan akan menyebabkan disenarai hitam daripada urusan masa hadapan."
          ]
        },
        zh:{
          caution:["可能存在初始刮痕或生产瑕疵。","购买前请仔细查看照片。"],
          notes:["价格可能随市场变化。","不接受交换，仅出售。","购买前请仔细查看照片。"],
          shippingTitle:"[运输规则]",
          shipping:[
            "1. 仅限运输。不接受 COD 或面交。",
            "2. 仅在收到全额付款后才会保留商品。",
            "3. 运费和运输方式将在付款前确认。",
            "4. 所有商品均附追踪寄出，发货后会分享追踪号码。",
            "5. 卡牌会妥善包装，以在运输过程中保护商品。",
            "6. 请仔细核对您的收货地址。因地址错误或快递/海关延误造成的延误或遗失，我们概不负责。"
          ],
          thanks:["感谢您的关注。","欢迎报价，我们会考虑。"],
          negotiationTitle:"我们遵循的基本议价规则：",
          negotiation:[
            "1. 谢绝过低报价。请事先查看市场价值。我们建议使用 SNKRDUNK 和 130 Point 查看挂牌和实际成交记录。",
            "2. 议价时请保持尊重。",
            "3. 价格一经谈妥，任何反悔都将被列入黑名单，无法再进行后续交易。"
          ]
        },
        ja:{
          caution:["初期傷や製造上の不具合がある場合があります。","購入前に写真をよくご確認ください。"],
          notes:["価格は市場に合わせて変更される場合があります。","トレード不可、販売のみです。","購入前に写真をよくご確認ください。"],
          shippingTitle:"[配送ルール]",
          shipping:[
            "1. 配送のみです。CODおよび対面取引は行いません。",
            "2. 商品は全額の支払いを受け取った後にのみ取り置きします。",
            "3. 送料と配送方法は支払い前に確認します。",
            "4. すべての商品は追跡付きで発送し、発送後に追跡番号をお知らせします。",
            "5. カードは輸送中に保護できるよう丁寧に梱包します。",
            "6. 配送先住所を再度ご確認ください。住所の誤り、または配送業者・税関の遅延による遅れや紛失については責任を負いかねます。"
          ],
          thanks:["ご関心をお寄せいただきありがとうございます。","ご検討のため、オファーをお送りください。"],
          negotiationTitle:"基本的な交渉ルール：",
          negotiation:[
            "1. 大幅な値下げ交渉はご遠慮ください。事前に市場価格をご確認ください。出品価格と実際の落札価格の確認には SNKRDUNK と 130 Point の利用をおすすめします。",
            "2. 交渉中は礼儀正しくお願いします。",
            "3. 価格合意後のキャンセルは、今後のお取引をお断りする対象となります。"
          ]
        },
        ko:{
          caution:["초기 스크래치나 제조상 하자가 있을 수 있습니다.","구매 전 사진을 꼼꼼히 확인해 주세요."],
          notes:["가격은 시장 상황에 따라 변경될 수 있습니다.","교환 불가, 판매만 가능합니다.","구매 전 사진을 꼼꼼히 확인해 주세요."],
          shippingTitle:"[배송 규칙]",
          shipping:[
            "1. 배송만 가능합니다. COD 및 직거래는 불가합니다.",
            "2. 상품은 전액 결제가 확인된 후에만 예약됩니다.",
            "3. 배송비와 배송 방법은 결제 전에 확인됩니다.",
            "4. 모든 상품은 추적 배송되며, 발송 후 운송장 번호를 공유합니다.",
            "5. 카드는 운송 중 보호되도록 안전하게 포장됩니다.",
            "6. 배송 주소를 다시 한번 확인해 주세요. 잘못된 주소 또는 택배/세관 지연으로 인한 지연이나 분실에 대해서는 책임지지 않습니다."
          ],
          thanks:["관심을 가져 주셔서 감사합니다.","검토를 위해 제안 가격을 보내 주세요."],
          negotiationTitle:"기본 협상 규칙:",
          negotiation:[
            "1. 터무니없는 가격 제안은 사절합니다. 미리 시장 가격을 확인해 주세요. 판매 등록가와 실제 거래가는 SNKRDUNK와 130 Point 사용을 권장합니다.",
            "2. 협상 중에는 예의를 지켜 주세요.",
            "3. 가격이 합의된 후 거래를 취소하면 향후 거래가 제한됩니다."
          ]
        }
      }[selectedLanguage];
      return appContext.compactGeneratedPostSpacing([
        text.carousellNoTrade,"",text.productDetails,details,"",text.caution,local.caution[0],local.caution[1],"",text.importantNotes,
        ...local.notes.map(note=>`- ${note}`),"",
        local.shippingTitle,
        ...local.shipping,"",
        ...local.thanks,"",
        local.negotiationTitle,
        ...local.negotiation
      ].join("\n"));
    }

    const lines = [
      "NO TRADE, ONLY SELL",
      "",
      "[Product Details]",
      details,
      "",
      "[Caution]",
      "There may be initial scratches or manufacturing defects.",
      "Please purchase for play/use purposes only.",
      "As these items are stored by an amateur, please refrain from purchasing if you are overly sensitive about condition.",
      "Please do not leave reviews based on the contents/condition alone.",
      "Thank you for viewing.",
      "",
      "[Important Notes]",
      "- Price may be subject to change to match the market.",
      "- No trades. Listings are for sale only.",
      "- Please carefully review the photos before purchasing.",
      "- Feel free to ask if you would like additional photos.",
      "- Even PSA 10 cards may contain scratches, dents, holo chipping, whitening, print lines, etc.",
      "- The case itself may have scratches, dirt, embedded dust, or other damage. If you are concerned about such issues, please refrain from purchasing.",
      "",
      "[Shipping Rules]",
      "1. Shipping only. No COD or meetups.",
      "2. Item will be reserved only after full payment is received.",
      "3. Shipping fee and method will be confirmed before payment.",
      "4. All items are shipped with tracking, and the tracking number will be shared once shipped.",
      "5. Cards are packed securely to protect them during transit.",
      "6. Please double-check your shipping address. We are not responsible for delays or losses caused by an incorrect address or by courier/customs delays.",
      "",
      "Thank you for your interest.",
      "Please make an offer so that we may consider it.",
      "",
      "Basic negotiation rules we follow:",
      "1. No lowball offers. Please check the market value beforehand. We recommend using SNKRDUNK and 130 Point for listing and actual sold listings.",
      "2. Please be respectful during negotiations.",
      "3. Once a price is agreed, any backout will result in being blacklisted from future dealings."
    ];

    return appContext.compactGeneratedPostSpacing(lines.join("\n"));
  }


function carousellGiveawayImages(giveaway){
    if(!giveaway) return [];
    const out=[];
    const add=value=>{
      const url=appContext.safeHttpUrl(value||"");
      if(url && !out.includes(url)) out.push(url);
    };
    if(Array.isArray(giveaway.images)) giveaway.images.forEach(add);
    add(giveaway.image_url);
    return out.slice(0,10);
  }

function defaultCarousellGiveawayProductDetails(giveaway){
    if(!giveaway) return "";
    const lines=[];
    const prize=String(giveaway.card_name||giveaway.title||"Giveaway prize").trim();
    const title=String(giveaway.title||"").trim();
    if(prize) lines.push(`【GIVEAWAY PRIZE】 ${prize}`);
    if(title && title!==prize) lines.push(`Giveaway: ${title}`);
    if(giveaway.status){
      const status=String(giveaway.status).replace(/_/g," ").trim();
      lines.push(`Giveaway Status: ${status.replace(/\b\w/g,c=>c.toUpperCase())}`);
    }
    if(giveaway.ends_at && typeof appContext.giveawayDateLabel==="function"){
      const label=appContext.giveawayDateLabel(giveaway.ends_at);
      if(label) lines.push(`Giveaway Ends: ${label}`);
    }
    const notes=String(giveaway.details||"").trim();
    if(notes) lines.push("",notes);
    return lines.join("\n");
  }

async function downloadCarousellGiveawayImagesZip(giveaway,progressCallback){
    if(!giveaway) return {added:0,failed:[]};
    const images=appContext.carousellGiveawayImages(giveaway).slice(0, CAROUSELL_PHOTO_LIMIT);
    if(!images.length) return {added:0,failed:[]};

    const ZipCtor=await appContext.ensureJsZip();
    const zip=new ZipCtor();
    const failed=[];
    let added=0;
    const base=typeof appContext.safeDownloadName==="function"
      ? appContext.safeDownloadName(giveaway.card_name||giveaway.title||"Collect-TCG-Giveaway")
      : String(giveaway.card_name||giveaway.title||"Collect-TCG-Giveaway").replace(/[\\/:*?"<>|]+/g,"-").trim();

    for(let i=0;i<images.length;i++){
      try{
        const blob=await appContext.imageSourceToBlob(images[i]);
        const ext=appContext.imageExtensionFromBlob(blob);
        zip.file(`${String(i+1).padStart(2,"0")} - ${base}.${ext}`,blob);
        added++;
      }catch(error){
        failed.push({index:i+1,reason:error?.message||"Image could not be read"});
        console.warn("Could not add giveaway image to Carousell ZIP:",giveaway?.id,i+1,error);
      }
      if(progressCallback) progressCallback(i+1,images.length,added,failed.length);
    }

    if(!added){
      const error=new Error("No downloadable giveaway images found");
      error.failed=failed;
      throw error;
    }

    const blob=await zip.generateAsync({
      type:"blob",
      compression:"DEFLATE",
      compressionOptions:{level:6}
    });
    const href=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=href;
    a.download=`${base} - Giveaway Images.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(href),1500);
    return {added,failed};
  }

// Carousell MY field limits confirmed on the live sell form.
const CAROUSELL_TITLE_LIMIT = 255;
const CAROUSELL_CHARACTER_OTHERS_LIMIT = 40;
const CAROUSELL_PHOTO_LIMIT = 10;
// Carousell attribute limits used by the per-field preview. SG auto-builds the title from these fields.
const CAROUSELL_SET_OTHERS_LIMIT = 40;
const CAROUSELL_GAME_OTHERS_LIMIT = 30;
const CAROUSELL_CARD_NUMBER_LIMIT = 20;
const CAROUSELL_YEAR_LIMIT = 15;
const CAROUSELL_RARITY_LIMIT = 30;
const CAROUSELL_GRADE_OTHERS_LIMIT = 20;
const CAROUSELL_CERT_NUMBER_LIMIT = 20;
const CAROUSELL_PHOTO_SELECTION_KEY = "collect_tcg_carousell_photo_selection_v1";
const CAROUSELL_PHOTO_HASH_DISTANCE = 10;
const CAROUSELL_PHOTO_HASH_TIMEOUT_MS = 8000;

function latinListingText(value){
    return String(value ?? "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9+\-./ ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

function dedupeListingWords(value){
    const seen = new Set();
    return String(value || "").split(/\s+/).filter(word => {
      if(!word) return false;
      const key = word.toLowerCase();
      if(seen.has(key)) return false;
      seen.add(key);
      return true;
    }).join(" ");
  }

function marketplaceListingTitle(card, options = {}){
    if(!card) return "";
    const latinOnly = Boolean(options.latinOnly);
    const clean = value => {
      const text = String(value ?? "").trim().replace(/\s+/g, " ");
      return latinOnly ? latinListingText(text) : text;
    };
    const vintage = appContext.normalizeFilterValue(card.era) === "vintage" ? "Vintage" : "";
    let game = clean(appContext.fbGameLabel(card));
    let series = clean(card.series);
    const year = clean(card.year);
    const formattedName = clean(appContext.formatPreErrataErrorName(card.name));
    const errorLabel = /^ERROR(?: |$)/.test(formattedName) ? "ERROR" : "";
    let name = errorLabel ? formattedName.slice(errorLabel.length).trimStart() : formattedName;
    const isCollectible = appContext.normalizeFilterValue(appContext.effectiveFormat(card)) === "collectible";
    let code = isCollectible ? "" : clean(card.card_code);
    const subtype = isCollectible ? clean(appContext.cardCollectibleMeta?.(card)?.subtype) : "";
    if(isCollectible && subtype && !name.toLowerCase().includes(subtype.toLowerCase())){
      name = `${name} ${subtype}`.trim();
    }
    let grade = "";
    if(options.includeGrade && !isCollectible){
      const gradeRow = Array.isArray(card.grading)
        ? card.grading.find(g => g && String(g.company || "").trim())
        : null;
      if(gradeRow){
        grade = clean(`${String(gradeRow.company || "").trim().toUpperCase()} ${String(gradeRow.grade || "").trim()}`.trim());
      }
    }
    const limit = Number(options.limit) > 0 ? Number(options.limit) : 80;
    const join = (...parts) => parts.filter(Boolean).join(" ");
    const title = () => {
      const raw = join(vintage, game, series, year, errorLabel, name, code, grade);
      return options.dedupeWords ? dedupeListingWords(raw) : raw;
    };
    const available = (...parts) => limit - join(...parts).length - Number(parts.some(Boolean));
    const clip = (value, budget) => value.slice(0, Math.max(0, budget)).replace(/[\uD800-\uDBFF]$/, "").trimEnd();
    const wholeWords = (value, budget) => {
      if(value.length <= budget) return value;
      const prefix = clip(value, budget);
      return /\S/.test(value[budget] || "") && !value.slice(0, budget).endsWith(" ")
        ? prefix.slice(0, Math.max(0, prefix.lastIndexOf(" ")))
        : prefix;
    };

    if(title().length <= limit) return title();

    // Shorten catalogue labels before sacrificing the name or card number.
    game = game.replace(/\bCARDDASS\b/gi, "").replace(/\s+/g, " ").trim();
    if(title().length <= limit) return title();

    const shortSeries = series.replace(/\bCompilation\b/gi, "Comp.")
      .replace(/\bAnniversary\b/gi, "Anniv.");
    const seriesBudget = available(vintage, game, year, errorLabel, name, code, grade);
    if(seriesBudget >= 0){
      series = wholeWords(shortSeries, seriesBudget);
      return title();
    }
    series = "";

    const gameBudget = available(vintage, year, errorLabel, name, code, grade);
    const shortGame = wholeWords(game, gameBudget);
    if(shortGame){
      game = shortGame;
      return title();
    }

    const nameBudget = available(vintage, game, year, errorLabel, code, grade);
    if(nameBudget > 0){
      name = wholeWords(name, nameBudget) || clip(name, nameBudget);
      return title();
    }

    // Malformed or unusually long metadata can exhaust even the reserved space.
    code = clip(code, available(vintage, errorLabel, grade));
    name = wholeWords(name, available(vintage, errorLabel, code, grade));
    const fallback = join(vintage, errorLabel, name, code, grade);
    return options.dedupeWords ? dedupeListingWords(fallback) : fallback;
  }

function ebayListingTitle(card){
    return marketplaceListingTitle(card);
  }

function clipListingText(value, limit){
    const text = dedupeListingWords(latinListingText(value));
    if(!text) return "";
    if(text.length <= limit) return text;
    const prefix = text.slice(0, limit).replace(/[\uD800-\uDBFF]$/, "").trimEnd();
    const clipped = /\S/.test(text[limit] || "") && !text.slice(0, limit).endsWith(" ")
      ? prefix.slice(0, Math.max(0, prefix.lastIndexOf(" ")))
      : prefix;
    return clipped || prefix;
  }

function carousellLotListingTitle(card){
    const game = latinListingText(card.game);
    const gameLabel = /hyper battle/i.test(game)
      ? "ONE PIECE CARDDASS HYPER BATTLE"
      : latinListingText(appContext.fbGameLabel?.(card) || game).toUpperCase();
    const series = latinListingText(card.series);
    const year = carousellYearField(card.year);
    const count = carousellLotCount(card);
    const formattedName = latinListingText(appContext.formatPreErrataErrorName?.(card.name) || card.name);
    const errorLabel = /\bERROR\b/i.test(formattedName) ? "ERROR" : "";
    const names = carousellLotCharacterNames(card).filter(word => !/^ERROR$/i.test(word)).join(" ");
    const lotLabel = count ? `${count} CARD LOT` : "CARD LOT";
    const codes = carousellCardNumber(card);
    return clipListingText(dedupeListingWords([gameLabel, series, year, errorLabel, names, lotLabel, codes].filter(Boolean).join(" ")), CAROUSELL_TITLE_LIMIT);
  }

function carousellListingTitle(card){
    if(isCarousellLotCard(card)) return carousellLotListingTitle(card);
    return clipListingText(marketplaceListingTitle(card, {
      limit: CAROUSELL_TITLE_LIMIT,
      includeGrade: true,
      latinOnly: true,
      dedupeWords: true
    }), CAROUSELL_TITLE_LIMIT);
  }

function carousellTitleFromText(value){
    return clipListingText(value, CAROUSELL_TITLE_LIMIT);
  }

function carousellGiveawayTitle(giveaway){
    if(!giveaway) return "";
    return carousellTitleFromText(giveaway.card_name || giveaway.title || "Giveaway Prize");
  }

function carousellGradeRow(card){
    return Array.isArray(card?.grading)
      ? card.grading.find(g => g && String(g.company || "").trim())
      : null;
  }

function carousellIsCollectible(card){
    return appContext.normalizeFilterValue(appContext.effectiveFormat?.(card) || card?.format) === "collectible";
  }

function carousellIsSlab(card){
    return Boolean(card) && !carousellIsCollectible(card) && Boolean(carousellGradeRow(card));
  }

function carousellStripCardNumber(text, cardNumber){
    const code = latinListingText(cardNumber);
    if(!code) return latinListingText(text);
    const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return latinListingText(String(text || "").replace(new RegExp(`\\b${escaped}\\b`, "ig"), " "));
  }

const CAROUSELL_LOT_FILLER = /^(?:OF|THE|AND|LOT|CARD|CARDS|ETC|&|-|\(|\))$/i;

function carousellLotCount(card){
    const name = String(card?.name || "");
    const code = String(card?.card_code || "");
    const patterns = [
      /\bLOT\s+OF\s+(\d+)\b/i,
      /\bLOT\s*\(\s*(\d+)\s*CARDS?\s*\)/i,
      /\b(\d+)\s*CARDS?\s*LOT\b/i,
      /\b(\d+)\s*LOT\b/i,
      /\bLOT\s+(\d+)\b/i,
      /^LOT\s*(\d+)$/i
    ];
    for(const pattern of patterns){
      const match = name.match(pattern) || code.match(pattern);
      if(match) return match[1];
    }
    return "";
  }

function carousellLotShortProduct(card){
    const game = latinListingText(card?.game);
    if(/hyper battle/i.test(game)) return "Hyper Battle";
    if(/berry match/i.test(game)) return "OnePy Berry Match";
    if(/one piece card game/i.test(game)) return "One Piece";
    return game.replace(/^ONE PIECE\s+/i, "").trim() || "Card";
  }

function carousellLotCharacterNames(card){
    const formattedName = latinListingText(appContext.formatPreErrataErrorName?.(card?.name) || card?.name);
    let name = formattedName
      .replace(/\bLOT\s+OF\s+\d+\b/ig, " ")
      .replace(/\bLOT\s*\(\s*\d+\s*CARDS?\s*\)/ig, " ")
      .replace(/\b\d+\s*CARDS?\s*LOT\b/ig, " ")
      .replace(/\b\d+\s*LOT\b/ig, " ")
      .replace(/\bLOT\s+\d+\b/ig, " ")
      .replace(/\b(?:LOT|CARDS?|OF|THE|AND|IC)\b/ig, " ")
      .replace(/\b(?:1st|2nd|3rd|4th|5th|6th|7th)\s+Stage\b/ig, " ")
      .replace(/[&()\-]/g, " ");
    name = carousellStripCardNumber(name, card?.card_code);
    String(card?.card_code || "").split(/[^A-Za-z0-9]+/).filter(Boolean).forEach(token => {
      name = name.replace(new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "ig"), " ");
    });
    return name.split(/\s+/).filter(word => word && !CAROUSELL_LOT_FILLER.test(word) && !/^\d+$/.test(word));
  }

function carousellCharacterLeadOk(value){
    return !/^(?:OF|THE|AND|&|-|\()/i.test(String(value || "").trim());
  }

function carousellFitLotCharacter(parts, count, suffix){
    const tail = [count, suffix].filter(Boolean).join(" ");
    let names = parts.filter(Boolean);
    let result = dedupeListingWords([...names, tail].filter(Boolean).join(" "));
    while(result.length > CAROUSELL_CHARACTER_OTHERS_LIMIT && names.length){
      names = names.slice(0, -1);
      result = dedupeListingWords([...names, tail].filter(Boolean).join(" "));
    }
    if(result.length > CAROUSELL_CHARACTER_OTHERS_LIMIT){
      result = clipListingText(tail || result, CAROUSELL_CHARACTER_OTHERS_LIMIT);
    }
    return result;
  }

function carousellCharacterOthers(card){
    if(!card) return "";
    if(isCarousellLotCard(card)){
      const count = carousellLotCount(card);
      const formattedName = latinListingText(appContext.formatPreErrataErrorName?.(card.name) || card.name);
      const errorLabel = /\bERROR\b/i.test(formattedName) ? "Error" : "";
      const names = carousellLotCharacterNames(card).filter(word => !/^ERROR$/i.test(word));
      let result = "";
      if(names.length){
        const suffix = /\bCARDS?\s*LOT\b/i.test(card.name) || /\bLOT\s+OF\s+\d+\s+CARDS?\b/i.test(card.name) ? "Card Lot" : "Lot";
        result = carousellFitLotCharacter([errorLabel, ...names], count, count ? suffix : "");
      }else{
        result = carousellFitLotCharacter([carousellLotShortProduct(card), "Lot"], count, count ? "Cards" : "");
      }
      if(!carousellCharacterLeadOk(result)) result = carousellFitLotCharacter([carousellLotShortProduct(card), "Lot"], count, count ? "Cards" : "");
      return clipListingText(result, CAROUSELL_CHARACTER_OTHERS_LIMIT);
    }

    const formattedName = latinListingText(appContext.formatPreErrataErrorName(card.name));
    const errorLabel = /^ERROR(?: |$)/.test(formattedName) ? "ERROR" : "";
    let name = errorLabel ? formattedName.slice(errorLabel.length).trimStart() : formattedName;
    const series = latinListingText(card.series);
    const firstStage = /\b1st Stage\b/i.test(`${series} ${formattedName}`) ? "1st Stage" : "";
    name = name.replace(/\b1st Stage\b/ig, " ").replace(/\s+/g, " ").trim();
    name = carousellStripCardNumber(name, card.card_code);

    const isCollectible = carousellIsCollectible(card);
    if(isCollectible){
      const subtype = latinListingText(appContext.cardCollectibleMeta?.(card)?.subtype);
      if(subtype && !name.toLowerCase().includes(subtype.toLowerCase())){
        name = `${name} ${subtype}`.trim();
      }
    }

    const prefix = [errorLabel, firstStage].filter(Boolean).join(" ");
    return clipListingText(carousellStripCardNumber([prefix, name].filter(Boolean).join(" "), card.card_code), CAROUSELL_CHARACTER_OTHERS_LIMIT);
  }

function carousellGiveawayCharacterOthers(giveaway){
    if(!giveaway) return "";
    return clipListingText(giveaway.card_name || giveaway.title || "Giveaway Prize", CAROUSELL_CHARACTER_OTHERS_LIMIT);
  }

function carousellCharacterOthersFromText(value){
    return clipListingText(value, CAROUSELL_CHARACTER_OTHERS_LIMIT);
  }

function carousellSetOthers(card){
    if(!card) return "";
    const series = latinListingText(card.series);
    const setName = latinListingText(card.set);
    const game = latinListingText(card.game);
    const hyperBattle = /hyper battle/i.test(game);
    const stageSeries = /^(?:1st|2nd|3rd|4th|5th|6th|7th)\s+Stage$/i.test(series);
    let value = "";
    if(isCarousellLotCard(card) && series){
      value = series;
    }else if(hyperBattle && (stageSeries || !series)){
      value = "Carddass Hyper Battle";
    }else if(series){
      value = series;
    }else if(setName){
      value = setName;
    }else if(hyperBattle){
      value = "Carddass Hyper Battle";
    }else if(/one piece card game/i.test(game)){
      value = "One Piece Card Game";
    }else{
      value = game;
    }
    const setCode = String(card.card_code || "").trim().match(/^([A-Za-z]{1,4}\d{2})-/);
    if(setCode && value && !new RegExp(`\\b${setCode[1]}\\b`, "i").test(value)){
      const prefixed = `${setCode[1].toUpperCase()} ${value}`.trim();
      if(prefixed.length <= CAROUSELL_SET_OTHERS_LIMIT) value = prefixed;
    }
    return clipListingText(value, CAROUSELL_SET_OTHERS_LIMIT);
  }

function carousellSetOthersFromText(value){
    return clipListingText(value, CAROUSELL_SET_OTHERS_LIMIT);
  }

function carousellCardNumber(card){
    if(!card || carousellIsCollectible(card)) return "";
    const code = latinListingText(String(card.card_code || "").replace(/,/g, " "));
    if(!code || /^LOT\s*\d+$/i.test(code)) return "";
    if(code.length <= CAROUSELL_CARD_NUMBER_LIMIT) return code;
    const tokens = code.split(/\s+/);
    let fitted = "";
    for(const token of tokens){
      const next = `${fitted} ${token}`.trim();
      if(next.length > CAROUSELL_CARD_NUMBER_LIMIT) break;
      fitted = next;
    }
    return fitted || clipListingText(code, CAROUSELL_CARD_NUMBER_LIMIT);
  }

function carousellCardNumberFromText(value){
    return clipListingText(value, CAROUSELL_CARD_NUMBER_LIMIT);
  }

function carousellNameHasWholeToken(name, token){
    const escaped = String(token || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if(!escaped) return false;
    return new RegExp(`(?:^|[^A-Za-z0-9])${escaped}(?:$|[^A-Za-z0-9])`, "i").test(String(name || ""));
  }

// Derived Carousell rarity uses one Promo label for PROMO, standalone P, and OPCG codes such as P-028.
// Priority when several tokens match: SEC > SP > SR > L > TR > Promo > R > UC > C.
function carousellDerivedRarity(card){
    const name = String(card?.name || "");
    const code = String(card?.card_code || "").trim();
    const rules = [
      {label:"SEC", tokens:["SEC"]},
      {label:"SP", tokens:["SP"]},
      {label:"SR", tokens:["SR"]},
      {label:"L", tokens:["L","LEADER"]},
      {label:"TR", tokens:["TR"]},
      {label:"Promo", tokens:["PROMO","P"], code:/^P-\d/i, nameCode:/\bP-\d/i},
      {label:"R", tokens:["R"]},
      {label:"UC", tokens:["UC"]},
      {label:"C", tokens:["C"]}
    ];
    for(const rule of rules){
      if(rule.tokens.some(token => carousellNameHasWholeToken(name, token))) return rule.label;
      if(rule.nameCode && rule.nameCode.test(name)) return rule.label;
      if(rule.code && rule.code.test(code)) return rule.label;
    }
    return "";
  }

function carousellRarity(card){
    if(!card || carousellIsCollectible(card)) return "";
    const stored = String(card.rarity || "").trim();
    if(stored && stored.toLowerCase() !== "common") return clipListingText(stored, CAROUSELL_RARITY_LIMIT);
    return clipListingText(carousellDerivedRarity(card), CAROUSELL_RARITY_LIMIT);
  }

function carousellRarityFromText(value){
    return clipListingText(value, CAROUSELL_RARITY_LIMIT);
  }

function carousellYearField(value){
    const sanitized = String(value ?? "")
      .replace(/[A-Za-z]/g, "")
      .replace(/[^\d\s\-–—/.]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if(sanitized.length <= CAROUSELL_YEAR_LIMIT) return sanitized;
    const prefix = sanitized.slice(0, CAROUSELL_YEAR_LIMIT).trimEnd();
    const clipped = /\S/.test(sanitized[CAROUSELL_YEAR_LIMIT] || "") && !sanitized.slice(0, CAROUSELL_YEAR_LIMIT).endsWith(" ")
      ? prefix.slice(0, Math.max(0, prefix.lastIndexOf(" ")))
      : prefix;
    return (clipped || prefix).slice(0, CAROUSELL_YEAR_LIMIT);
  }

function carousellGradeOthers(card){
    if(!carousellIsSlab(card)) return "";
    const gradeRow = carousellGradeRow(card);
    return clipListingText(`${String(gradeRow.company || "").trim().toUpperCase()} ${String(gradeRow.grade || "").trim()}`.trim(), CAROUSELL_GRADE_OTHERS_LIMIT);
  }

function carousellGradeOthersFromText(value){
    return clipListingText(value, CAROUSELL_GRADE_OTHERS_LIMIT);
  }

function carousellCertNumber(card){
    if(!carousellIsSlab(card)) return "";
    const gradeRow = carousellGradeRow(card);
    const privateRows = Array.isArray(card.grading_private) ? card.grading_private : [];
    const cert = String(gradeRow?.cert || privateRows.find(row => row && String(row.cert || "").trim())?.cert || "").trim();
    return clipListingText(cert, CAROUSELL_CERT_NUMBER_LIMIT);
  }

function carousellCertNumberFromText(value){
    return clipListingText(value, CAROUSELL_CERT_NUMBER_LIMIT);
  }

function carousellSgTitlePreview(fields = {}){
    const parts = [];
    if(fields.grade) parts.push(fields.grade);
    if(fields.character) parts.push(fields.character);
    if(fields.cardNumber) parts.push(fields.cardNumber);
    if(fields.rarity) parts.push(fields.rarity);
    if(fields.set) parts.push(fields.set);
    return parts.join(" · ");
  }

function carousellListingFields(card){
    const fields = {
      title: carousellListingTitle(card),
      character: carousellCharacterOthers(card),
      set: carousellSetOthers(card),
      cardNumber: carousellCardNumber(card),
      rarity: carousellRarity(card),
      year: carousellYearField(card?.year),
      grade: carousellGradeOthers(card),
      cert: carousellCertNumber(card),
      slab: carousellIsSlab(card),
      collectible: carousellIsCollectible(card),
      giveaway: false
    };
    fields.sgTitle = carousellSgTitlePreview(fields);
    return fields;
  }

function carousellGiveawayListingFields(giveaway){
    const fields = {
      title: carousellGiveawayTitle(giveaway),
      character: carousellGiveawayCharacterOthers(giveaway),
      set: "",
      cardNumber: "",
      rarity: "",
      year: "",
      grade: "",
      cert: "",
      slab: false,
      collectible: false,
      giveaway: true
    };
    fields.sgTitle = carousellSgTitlePreview(fields);
    return fields;
  }

function carousellFullPostText(title, description){
    const heading = String(title || "").trim();
    const body = String(description || "").trim();
    if(heading && body) return `TITLE\n${heading}\n\n${body}`;
    return body || heading;
  }

function ebayItemSpecifics(card){
    if(!card) return "";
    const type=appContext.cardListFormat(card);
    if(type==="collectible"){
      const meta=appContext.cardCollectibleMeta ? appContext.cardCollectibleMeta(card) : {subtype:"",dimensions:"",specs:[]};
      const rows=[
        ["Game",card.game],
        ["Item Name",card.name],
        ["Subtype",meta.subtype],
        ["Set / Series",card.series],
        ["Year",card.year],
        ["Language",card.language],
        ["Condition",appContext.CONDITION_LABEL?.[card.condition] || card.condition || "Collectible"],
        ["Dimensions / Size",meta.dimensions]
      ];
      (meta.specs||[]).forEach(spec=>{
        if(spec?.label || spec?.value) rows.push([spec.label || "Spec", spec.value]);
      });
      return rows.filter(row=>String(row[1]||"").trim()).map(row=>row[0]+": "+String(row[1]).trim()).join("\n");
    }
    const rows=[["Game",card.game],["Card Name",card.name],["Card Number",card.card_code],["Set / Series",card.series],["Year",card.year],["Language",card.language],["Condition",type==="graded"?"Graded":type==="sealed"?"Sealed":appContext.rawConditionPostLabel(card)]];
    if(type==="graded") rows.push(["Grade",appContext.gradedPostLabel(card)]);
    return rows.filter(row=>String(row[1]||"").trim()).map(row=>row[0]+": "+String(row[1]).trim()).join("\n");
  }

function ebayListingDescription(card){
    if(!card) return "";
    const type=appContext.cardListFormat(card);
    const conditionNotice=type==="graded"
      ? ["The card grade shown is the grade assigned by the stated grading company.","The holder/slab may have minor surface marks, scratches, or other signs of handling that do not affect the card's assigned grade."]
      : type==="sealed"
        ? ["Factory-sealed products may have minor wear, dents, scratches, loose wrapping, or other imperfections to the outer packaging."]
        : type==="collectible"
          ? ["Collectible condition is based on the photos and the listed condition. Please review the photos carefully for wear, creases, folds, or other signs of handling."]
          : ["Raw card condition is a subjective assessment and does not guarantee any specific grade from PSA, BGS, CGC, or any other grading company."];
    return appContext.compactGeneratedPostSpacing([
      String(card.name||"").toUpperCase()+(type!=="collectible" && card.card_code ? " · "+String(card.card_code).toUpperCase() : ""),
      "",
      appContext.ebayItemSpecifics(card),
      "",
      "[ITEM DETAILS]",
      "You will receive the exact card/item shown in the photos.",
      "Only the cards/items shown and described in this listing are included.",
      "Please review all photos carefully before purchasing, as the photos form part of the item description and condition assessment.",
      "Minor imperfections such as surface marks, edge/corner wear, print lines, factory defects, or other small flaws may not be fully visible in photos due to lighting, reflections, camera angle, or display differences.",
      ...conditionNotice,
      "Condition can be subjective. If you’re concerned about scratches, wear, or other damage, please tell us which area you’d like to see. We can provide close-up photos or a short video where possible so you can judge the condition for yourself before buying.",
      "",
      "[NEGOTIATION]",
      "We welcome reasonable offers. However, please refrain from asking for our \"best price.\" If you wish to negotiate, kindly provide your best offer first.",
      "We will review your offer and, if acceptable, arrange the purchase at the agreed price through eBay, where supported. If we are unable to accept your offer, we will respectfully decline.",
      "Thank you for your understanding.",
      "",
      "[SHIPPING]",
      "The item will be packed securely for shipment.",
      "Tracking will be provided after dispatch.",
      "Please ensure your delivery address is correct before completing your purchase.",
      "",
      "[COLLECT TCG MY & SG]",
      "More trading cards, vintage cards and tournament cards are available in our inventory."
    ].join("\n"));
  }

function downloadEbayListingImagesZip(card, progressCallback){
    return appContext.downloadSingleCardImagesZip(card, progressCallback, {
      includeInventoryQr:false,
      useLogoOnlyPhotos:true
    });
  }

function isCarousellLotCard(card){
    if(!card) return false;
    const name = String(card.name || "");
    const code = String(card.card_code || "");
    return /\bLOT\b/i.test(name) || /\b\d+\s*(?:CARDS?)?\s*LOT\b/i.test(name) || /^LOT\s*(?:OF\s*)?\d+$/i.test(code);
  }

function isCarousellCollagePhoto(url){
    let text = String(url || "");
    try{ text = decodeURIComponent(text); }catch{}
    return /collage|grid|multi[-_ ]?card/i.test(text);
  }

function carousellHammingDistance(left, right){
    const a = String(left || "");
    const b = String(right || "");
    if(!a || !b || a.length !== b.length) return Infinity;
    let distance = 0;
    for(let i=0;i<a.length;i++){
      let bits = parseInt(a[i], 16) ^ parseInt(b[i], 16);
      while(bits){
        distance += bits & 1;
        bits >>= 1;
      }
    }
    return distance;
  }

function carousellPhotoNote(selectedCount, websiteCount){
    return selectedCount < websiteCount
      ? `${selectedCount} of ${websiteCount} photos`
      : `${selectedCount} photo${selectedCount === 1 ? "" : "s"}`;
  }

function carousellClassifyPhotos(card){
    const websiteImages = card ? appContext.getImages(card) : [];
    const comparison = [];
    const eligible = [];
    const certScans = [];
    websiteImages.forEach(image => {
      if(appContext.isErrorComparisonImageSource?.(image, card)){
        comparison.push(image);
        return;
      }
      if(appContext.isPsaCertScanImageSource?.(image, card)){
        certScans.push(image);
        return;
      }
      eligible.push(image);
    });
    return {
      websiteImages,
      eligible,
      certScans,
      comparisonPhoto: comparison[0] || ""
    };
  }

function carousellOrderSelectedPhotos(card, selected, comparisonPhoto){
    const websiteImages = card ? appContext.getImages(card) : [];
    const chosen = new Set(selected);
    const ordered = websiteImages.filter(image => chosen.has(image) && image !== comparisonPhoto);
    if(isCarousellLotCard(card) && ordered.length){
      const standalone = [...ordered].reverse().find(image => !isCarousellCollagePhoto(image)) || ordered[ordered.length - 1];
      const withoutStandalone = ordered.filter(image => image !== standalone);
      ordered.length = 0;
      ordered.push(...withoutStandalone, standalone);
    }
    if(comparisonPhoto && chosen.has(comparisonPhoto)) ordered.push(comparisonPhoto);
    return ordered;
  }

function carousellAutoPickPhotos(card, options = {}){
    const {websiteImages, eligible, comparisonPhoto} = carousellClassifyPhotos(card);
    const hashes = options.hashes || {};
    const limit = CAROUSELL_PHOTO_LIMIT;
    const reserved = new Set();
    eligible.slice(0, 2).forEach(image => reserved.add(image));
    let lotStandalone = "";
    if(isCarousellLotCard(card) && eligible.length){
      const detectedCollages = eligible.filter(isCarousellCollagePhoto);
      const collages = detectedCollages.length ? detectedCollages : eligible.slice(0, Math.max(0, eligible.length - 1));
      collages.forEach(image => reserved.add(image));
      lotStandalone = [...eligible].reverse().find(image => !collages.includes(image)) || eligible[eligible.length - 1];
      if(lotStandalone) reserved.add(lotStandalone);
    }
    if(comparisonPhoto) reserved.add(comparisonPhoto);

    let selected = eligible.slice();
    if(comparisonPhoto) selected.push(comparisonPhoto);

    const droppable = () => selected.filter(image => !reserved.has(image));
    const droppedDuplicates = [];
    if(selected.length > limit){
      selected = selected.filter((image, index) => {
        if(reserved.has(image) || !hashes[image]) return true;
        const duplicate = selected.slice(0, index).some(earlier => hashes[earlier] && carousellHammingDistance(hashes[image], hashes[earlier]) <= CAROUSELL_PHOTO_HASH_DISTANCE);
        if(duplicate) droppedDuplicates.push(image);
        return !duplicate;
      });
    }
    while(selected.length > limit){
      const extras = droppable();
      if(!extras.length) break;
      const drop = extras[extras.length - 1];
      selected = selected.filter(image => image !== drop);
    }
    if(selected.length > limit){
      selected = selected.slice(0, limit);
      if(comparisonPhoto && !selected.includes(comparisonPhoto)){
        selected[selected.length - 1] = comparisonPhoto;
      }
    }
    // Dedupe can leave fewer than 10 even when more eligible photos remain.
    // Top up in website order, then restore dropped near-duplicates only as a last resort.
    if(selected.length < limit){
      const selectedSet = new Set(selected);
      const topUp = image => {
        if(!image || selectedSet.has(image) || selected.length >= limit) return;
        selected.push(image);
        selectedSet.add(image);
      };
      eligible.forEach(image => {
        if(!droppedDuplicates.includes(image)) topUp(image);
      });
      droppedDuplicates.forEach(topUp);
      if(comparisonPhoto) topUp(comparisonPhoto);
    }

    let photos = carousellOrderSelectedPhotos(card, selected, comparisonPhoto);
    if(comparisonPhoto){
      photos = photos.filter(url => url !== comparisonPhoto).slice(0, Math.max(0, limit - 1));
      photos.push(comparisonPhoto);
    }
    return {
      photos,
      available: eligible.length + (comparisonPhoto ? 1 : 0),
      websiteCount: websiteImages.length,
      trimmed: photos.length < websiteImages.length,
      note: carousellPhotoNote(photos.length, websiteImages.length),
      source: "auto"
    };
  }

function readCarousellPhotoSelections(){
    try{
      const parsed = JSON.parse(appContext.localStorage.getItem(CAROUSELL_PHOTO_SELECTION_KEY) || "{}");
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    }catch{
      return {};
    }
  }

function writeCarousellPhotoSelections(store){
    try{
      appContext.localStorage.setItem(CAROUSELL_PHOTO_SELECTION_KEY, JSON.stringify(store || {}));
    }catch{}
  }

function savedCarousellPhotoSelection(card){
    if(!card?.id) return null;
    const entry = readCarousellPhotoSelections()[String(card.id)];
    const urls = Array.isArray(entry?.urls) ? entry.urls.map(String) : [];
    return urls.length ? {urls, savedAt: entry.savedAt || ""} : null;
  }

function saveCarousellPhotoSelection(card, urls){
    if(!card?.id) return null;
    const store = readCarousellPhotoSelections();
    const previous = {...store};
    store[String(card.id)] = {
      urls: Array.isArray(urls) ? urls.map(String) : [],
      savedAt: new Date().toISOString()
    };
    writeCarousellPhotoSelections(store);
    return {previous, store, grading_private: card.grading_private};
  }

function clearCarousellPhotoSelection(card){
    if(!card?.id) return;
    const store = readCarousellPhotoSelections();
    delete store[String(card.id)];
    writeCarousellPhotoSelections(store);
  }

function carousellListingPhotos(card, options = {}){
    const classified = carousellClassifyPhotos(card);
    const saved = options.ignoreSaved ? null : savedCarousellPhotoSelection(card);
    if(saved){
      const allowed = new Set([...classified.eligible, classified.comparisonPhoto].filter(Boolean));
      let selected = saved.urls.filter(url => allowed.has(url)).slice(0, CAROUSELL_PHOTO_LIMIT);
      if(classified.comparisonPhoto && !selected.includes(classified.comparisonPhoto) && selected.length < CAROUSELL_PHOTO_LIMIT){
        selected.push(classified.comparisonPhoto);
      }else if(classified.comparisonPhoto && !selected.includes(classified.comparisonPhoto) && selected.length >= CAROUSELL_PHOTO_LIMIT){
        selected[selected.length - 1] = classified.comparisonPhoto;
      }
      const photos = carousellOrderSelectedPhotos(card, selected, classified.comparisonPhoto);
      if(photos.length){
        return {
          photos,
          available: classified.eligible.length + (classified.comparisonPhoto ? 1 : 0),
          websiteCount: classified.websiteImages.length,
          trimmed: photos.length < classified.websiteImages.length,
          note: carousellPhotoNote(photos.length, classified.websiteImages.length),
          source: "saved"
        };
      }
    }
    return carousellAutoPickPhotos(card, options);
  }

function downloadCarousellListingImagesZip(card, progressCallback){
    return appContext.downloadSingleCardImagesZip(card, progressCallback, {
      includeInventoryQr:false,
      useLogoOnlyPhotos:true,
      selectDisplayedImages: selected => carousellListingPhotos(selected).photos
    });
  }

function renderEbayListingGeneratorPage(){
    if(!appContext.requireOwner("open eBay listing generator")) return;
    const cards=appContext.cards.filter(card=>appContext.isLiveLifecycle(card)).slice().sort((a,b)=>String(a.name||"").localeCompare(String(b.name||"")));
    appContext.view.innerHTML='<div class="page-head fb-post-page-head"><div><div class="eyebrow">Owner Tool</div><h2>eBay Listing Generator</h2><p>Select an inventory card and copy an eBay-ready title, item specifics and description. Downloaded listing photos use the Collect TCG logo only.</p></div></div><div class="fb-post-layout"><section class="panel fb-post-builder"><div class="fb-post-section-title"><div><div class="eyebrow">1 · Select Card</div><h3>Card Details</h3></div></div><div class="field"><label for="ebayCardSearch">Search cards</label><input id="ebayCardSearch" type="search" maxlength="100" placeholder="Name, code, series, game…"></div><div class="field"><label for="ebayCardSelect">Card</label><select id="ebayCardSelect"><option value="">Select a card…</option></select><div class="hint" id="ebayCardCount"></div></div><div id="ebaySelectedCard" class="fb-post-selected-card" hidden></div></section><section class="panel fb-post-output-panel"><div class="fb-post-section-title"><div><div class="eyebrow">2 · Copy Listing</div><h3>eBay Listing</h3></div></div><div class="fb-post-copy-actions"><button type="button" class="btn-primary" id="ebayPrepareListing" disabled>Prepare eBay Listing</button></div><div class="field"><label for="ebayTitleOutput">eBay Title <span id="ebayTitleCount">0 / 80</span></label><input id="ebayTitleOutput" type="text" maxlength="80"><div class="hint">Game · set / series · year · card name · card code.</div></div><div class="fb-post-copy-actions"><button type="button" class="btn-ghost" id="ebayCopyTitle" disabled>Copy Title</button></div><div class="field"><label for="ebaySpecificsOutput">Item Specifics</label><textarea id="ebaySpecificsOutput" rows="8" readonly></textarea></div><div class="fb-post-copy-actions"><button type="button" class="btn-ghost" id="ebayCopySpecifics" disabled>Copy Item Specifics</button></div><div class="field"><label for="ebayDescriptionOutput">Description</label><textarea id="ebayDescriptionOutput" class="fb-post-output" rows="14" readonly></textarea></div><div class="fb-post-copy-actions"><button type="button" class="btn-ghost" id="ebayCopyDescription" disabled>Copy Description</button><button type="button" class="btn-primary" id="ebayCopyAll" disabled>Copy All</button></div><div class="hint">Prepare eBay Listing and Download Logo-only Images render each photo from the clean original with the Collect TCG logo only. CTA, URL, QR and the Inventory QR file are left out.</div><div class="fb-post-bottom-actions"><button type="button" class="btn-ghost" id="ebayDownloadImages" disabled>Download Logo-only Images (.ZIP)</button><button type="button" class="btn-ghost" id="ebayOpenCard" disabled>Open Card</button></div></section></div>';
    const search=appContext.$("ebayCardSearch"),select=appContext.$("ebayCardSelect"),count=appContext.$("ebayCardCount"),mount=appContext.$("ebaySelectedCard"),title=appContext.$("ebayTitleOutput"),titleCount=appContext.$("ebayTitleCount"),specifics=appContext.$("ebaySpecificsOutput"),description=appContext.$("ebayDescriptionOutput"),copyTitle=appContext.$("ebayCopyTitle"),copySpecifics=appContext.$("ebayCopySpecifics"),copyDescription=appContext.$("ebayCopyDescription"),copyAll=appContext.$("ebayCopyAll"),prepareListing=appContext.$("ebayPrepareListing"),downloadImages=appContext.$("ebayDownloadImages"),open=appContext.$("ebayOpenCard");
    let selected=null;
    function renderOptions(){const q=appContext.normalizeFilterValue(search.value);const visible=cards.filter(c=>!q||[c.name,c.card_code,c.series,c.game,c.year,c.language].map(v=>appContext.normalizeFilterValue(v)).join(" ").includes(q));const id=String(selected?.id||select.value||"");select.innerHTML='<option value="">Select a card…</option>'+visible.map(c=>'<option value="'+appContext.escapeHtml(c.id)+'">'+appContext.escapeHtml([c.name,c.card_code,c.series].filter(Boolean).join(" · "))+'</option>').join("");if(id&&visible.some(c=>String(c.id)===id))select.value=id;count.textContent=visible.length+" of "+cards.length+" cards shown";}
    function update(){if(!selected){title.value=specifics.value=description.value="";mount.hidden=true;[copyTitle,copySpecifics,copyDescription,copyAll,prepareListing,downloadImages,open].forEach(b=>b.disabled=true);titleCount.textContent="0 / 80";return;}title.value=appContext.ebayListingTitle(selected);specifics.value=appContext.ebayItemSpecifics(selected);description.value=appContext.ebayListingDescription(selected);titleCount.textContent=title.value.length+" / 80";mount.hidden=false;const image=appContext.getImages(selected)[0]||"";mount.innerHTML='<div class="fb-post-card-image">'+(image?'<img src="'+appContext.escapeHtml(image)+'" alt="">':'<div class="fb-post-no-image">No image</div>')+'</div><div class="fb-post-card-copy"><strong>'+appContext.escapeHtml(selected.name||"Untitled card")+'</strong><span>'+appContext.escapeHtml([selected.card_code,selected.series,selected.year].filter(Boolean).join(" · "))+'</span><small class="fb-post-card-price">Price · '+appContext.escapeHtml(appContext.postGeneratorCardPricePreview(selected))+'</small></div>';[copyTitle,copySpecifics,copyDescription,copyAll,prepareListing,open].forEach(b=>b.disabled=false);downloadImages.disabled=appContext.getImages(selected).length===0;}
    search.addEventListener("input",renderOptions);select.addEventListener("change",()=>{selected=cards.find(card=>String(card.id)===String(select.value))||null;update();});title.addEventListener("input",()=>{titleCount.textContent=title.value.length+" / 80";copyTitle.disabled=!title.value.trim();copyAll.disabled=!title.value.trim();prepareListing.disabled=!title.value.trim();});copyTitle.addEventListener("click",()=>appContext.copyPlainText(title.value,"eBay title copied"));copySpecifics.addEventListener("click",()=>appContext.copyPlainText(specifics.value,"eBay item specifics copied"));copyDescription.addEventListener("click",()=>appContext.copyPlainText(description.value,"eBay description copied"));const fullListingText=()=>"TITLE\n"+title.value+"\n\nITEM SPECIFICS\n"+specifics.value+"\n\nDESCRIPTION\n"+description.value;copyAll.addEventListener("click",()=>appContext.copyPlainText(fullListingText(),"eBay listing copied"));
    prepareListing.addEventListener("click",async()=>{
      if(!selected || !appContext.requireOwner("prepare eBay listing")) return;
      if(!title.value.trim()){appContext.showToast("No eBay listing to prepare");return;}
      const old=prepareListing.textContent;
      prepareListing.disabled=true;
      copyAll.disabled=true;
      prepareListing.textContent="Preparing…";
      try{
        if(appContext.getImages(selected).length){
          prepareListing.textContent="Creating image ZIP…";
          const result=await downloadEbayListingImagesZip(selected,(done,total)=>{prepareListing.textContent="Preparing "+done+"/"+total;});
          appContext.showToast(result?.failed?.length ? "eBay image ZIP downloaded · "+result.added+" images included · "+result.failed.length+" skipped" : "eBay images ZIP downloaded");
        }else appContext.showToast("No images available to download");
      }catch(error){
        console.error("Prepare eBay listing error:",error);
        appContext.showToast("Could not fully prepare eBay listing");
      }finally{
        prepareListing.textContent=old;
        prepareListing.disabled=!selected || !title.value.trim();
        copyAll.disabled=!selected || !title.value.trim();
      }
    });
    downloadImages.addEventListener("click",async()=>{
      if(!selected || !appContext.requireOwner("download eBay listing images")) return;
      if(!appContext.getImages(selected).length){appContext.showToast("No images available");return;}
      const old=downloadImages.textContent;
      downloadImages.disabled=true;
      downloadImages.textContent="Preparing ZIP…";
      try{
        const result=await downloadEbayListingImagesZip(selected,(done,total)=>{downloadImages.textContent=`Preparing ${done}/${total}`;});
        appContext.showToast(result?.failed?.length
          ? `eBay ZIP downloaded · ${result.added} included · ${result.failed.length} skipped`
          : "eBay images ZIP downloaded");
      }catch(error){
        console.error("eBay image ZIP error:",error);
        appContext.showToast("Could not create image ZIP");
      }finally{
        downloadImages.textContent=old;
        downloadImages.disabled=!selected || appContext.getImages(selected).length===0;
      }
    });
    open.addEventListener("click",()=>{if(selected)appContext.openDetailsModal(selected);});
    renderOptions();
    const requestedCardId=appContext.safeCardId(appContext.currentHashParams().get("card"));
    if(requestedCardId && cards.some(card=>String(card.id)===requestedCardId)){
      select.value=requestedCardId;
      selected=cards.find(card=>String(card.id)===requestedCardId)||null;
    }
    update();
  }

function renderCarousellPostGeneratorPage(){
    if(!appContext.requireOwner("open Carousell post generator")) return;

    const prefs=appContext.getCarousellPostPrefs();
    const selectableCards=appContext.cards
      .filter(card=>appContext.cardLifecycle(card)!=="archived")
      .slice()
      .sort((a,b)=>String(a.name||"").localeCompare(String(b.name||"")));

    const selectableGiveaways=(Array.isArray(appContext.giveaways)?appContext.giveaways:[])
      .filter(g=>String(g.card_name||g.title||"").trim())
      .slice()
      .sort((a,b)=>{
        const aPast=appContext.normalizeFilterValue(a.status)==="gave_away" ? 1 : 0;
        const bPast=appContext.normalizeFilterValue(b.status)==="gave_away" ? 1 : 0;
        return aPast-bPast || String(a.card_name||a.title||"").localeCompare(String(b.card_name||b.title||""));
      });

    const carousellGameOptions=[...new Set(
      selectableCards.map(card=>String(card.game||"").trim()).filter(Boolean)
    )].sort((a,b)=>a.localeCompare(b));

    const carousellStatusOptions=[...new Set(
      selectableCards.map(card=>String(card.availability||"Available").trim()).filter(Boolean)
    )].sort((a,b)=>a.localeCompare(b));

    appContext.view.innerHTML=`
      <div class="page-head fb-post-page-head">
        <div>
          <div class="eyebrow">Owner Tool</div>
          <h2>Carousell Post Generator</h2>
          <p>Choose an inventory card or a giveaway prize, review/edit Product Details, then copy the complete Carousell listing template.</p>
        </div>
      </div>

      <div class="fb-post-layout carousell-post-layout">
        <section class="panel fb-post-builder">
          <div class="fb-post-section-title">
            <div>
              <div class="eyebrow">1 · Select Product</div>
              <h3>Product Details</h3>
            </div>
          </div>

          <div class="fb-card-list-selection-toolbar">
            <div class="field fb-card-list-search-field">
              <label for="carousellPostCardSearch">Search cards / giveaways</label>
              <input id="carousellPostCardSearch" type="search" maxlength="100" placeholder="Name, code, series, giveaway title…">
            </div>

            <div class="fb-card-list-filter-row">
              <div class="field">
                <label for="carousellPostSourceFilter">Source</label>
                <select id="carousellPostSourceFilter">
                  <option value="">Cards + giveaways</option>
                  <option value="card">Inventory / Collection</option>
                  <option value="giveaway">Giveaway prizes</option>
                </select>
              </div>
              <div class="field">
                <label for="carousellPostGameFilter">Game</label>
                <select id="carousellPostGameFilter">
                  <option value="">All games</option>
                  ${carousellGameOptions.map(v=>`<option value="${appContext.escapeHtml(v)}">${appContext.escapeHtml(v)}</option>`).join("")}
                </select>
              </div>
              <div class="field">
                <label for="carousellPostStatusFilter">Status</label>
                <select id="carousellPostStatusFilter">
                  <option value="">All statuses</option>
                  ${carousellStatusOptions.map(v=>`<option value="${appContext.escapeHtml(v)}">${appContext.escapeHtml(v)}</option>`).join("")}
                </select>
              </div>
              <div class="field">
                <label for="carousellPostTypeFilter">Type</label>
                <select id="carousellPostTypeFilter">
                  <option value="">All types</option>
                  <option value="graded">Graded</option>
                  <option value="raw">Raw</option>
                  <option value="sealed">Sealed</option>
                </select>
              </div>
            </div>
          </div>

          <div class="field">
            <label for="carousellPostCardSelect">Card / Giveaway Prize <span class="field-optional">(optional)</span></label>
            <select id="carousellPostCardSelect">
              <option value="">Manual product details</option>
            </select>
            <div class="hint" id="carousellPostFilterCount">Selecting an item fills Product Details automatically. Giveaway prizes use their giveaway photos.</div>
          </div>

          <div id="carousellPostSelectedCard" class="fb-post-selected-card" hidden></div>

          <div class="field">
            <label for="carousellProductDetails">Product Details / card explanation</label>
            <textarea id="carousellProductDetails" rows="12" maxlength="5000" placeholder="Explain the card/product here…">${appContext.escapeHtml(prefs.productDetails)}</textarea>
            <div class="hint">You can edit the generated details before copying. The caution and negotiation rules remain fixed in the template.</div>
          </div>

          ${appContext.postLanguageSelectHTML("carousellPostLanguage",appContext.getPostGeneratorLanguage())}
        </section>

        <section class="panel fb-post-output-panel">
          <div class="fb-post-section-title">
            <div>
              <div class="eyebrow">2 · Preview & Copy</div>
              <h3>Carousell Listing</h3>
            </div>
            <div class="fb-post-copy-actions">
              <button type="button" class="btn-ghost" id="carousellCopyPostBtn">Copy Full Post</button>
              <button type="button" class="btn-primary" id="carousellPreparePostBtn">Prepare Carousell Post</button>
            </div>
          </div>

          <div class="field">
            <label for="carousellTitleOutput">Carousell MY title <span id="carousellTitleCount" class="carousell-char-count">0 / ${CAROUSELL_TITLE_LIMIT}</span></label>
            <input id="carousellTitleOutput" type="text" maxlength="${CAROUSELL_TITLE_LIMIT}">
            <div class="hint">Carousell MY Title field. Game · set / series · year · card name · card code · grade. English / Latin letters only. Limit ${CAROUSELL_TITLE_LIMIT}. Carousell SG has no editable title.</div>
          </div>
          <div class="fb-post-copy-actions">
            <button type="button" class="btn-ghost" id="carousellCopyTitleBtn">Copy title</button>
          </div>

          <div class="carousell-sg-preview" id="carousellSgTitlePreviewWrap">
            <div class="eyebrow">Carousell SG title preview</div>
            <div id="carousellSgTitlePreview" class="carousell-sg-preview-value">—</div>
            <div class="hint">SG auto-builds Grade · Character · Card Number · Rarity · Set. Grade is included only for slabs.</div>
          </div>

          <div class="field" id="carousellGradeOthersField" hidden>
            <label for="carousellGradeOthersOutput">Grade (Others) <span id="carousellGradeOthersCount" class="carousell-char-count">0 / ${CAROUSELL_GRADE_OTHERS_LIMIT}</span></label>
            <input id="carousellGradeOthersOutput" type="text" maxlength="${CAROUSELL_GRADE_OTHERS_LIMIT}">
            <div class="hint">Slabs only. Example: PSA 10. Limit ${CAROUSELL_GRADE_OTHERS_LIMIT}.</div>
          </div>
          <div class="fb-post-copy-actions" id="carousellGradeOthersCopyWrap" hidden>
            <button type="button" class="btn-ghost" id="carousellCopyGradeOthersBtn">Copy</button>
          </div>

          <div class="field">
            <label for="carousellCharacterOthersOutput">Character (Others) <span id="carousellCharacterOthersCount" class="carousell-char-count">0 / ${CAROUSELL_CHARACTER_OTHERS_LIMIT}</span></label>
            <input id="carousellCharacterOthersOutput" type="text" maxlength="${CAROUSELL_CHARACTER_OTHERS_LIMIT}">
            <div class="hint">Use this when Carousell Character is set to Others. ERROR or 1st Stage first, then the character name and a short descriptor. Card number and grade stay in their own fields. Limit ${CAROUSELL_CHARACTER_OTHERS_LIMIT}.</div>
          </div>
          <div class="fb-post-copy-actions">
            <button type="button" class="btn-ghost" id="carousellCopyCharacterOthersBtn">Copy</button>
          </div>

          <div class="field" id="carousellCardNumberField">
            <label for="carousellCardNumberOutput">Card Number <span id="carousellCardNumberCount" class="carousell-char-count">0 / ${CAROUSELL_CARD_NUMBER_LIMIT}</span></label>
            <input id="carousellCardNumberOutput" type="text" maxlength="${CAROUSELL_CARD_NUMBER_LIMIT}">
            <div class="hint" id="carousellCardNumberHint">Card code only. Limit ${CAROUSELL_CARD_NUMBER_LIMIT}.</div>
          </div>
          <div class="fb-post-copy-actions" id="carousellCardNumberCopyWrap">
            <button type="button" class="btn-ghost" id="carousellCopyCardNumberBtn">Copy</button>
          </div>

          <div class="field" id="carousellRarityField">
            <label for="carousellRarityOutput">Rarity <span id="carousellRarityCount" class="carousell-char-count">0 / ${CAROUSELL_RARITY_LIMIT}</span></label>
            <input id="carousellRarityOutput" type="text" maxlength="${CAROUSELL_RARITY_LIMIT}">
            <div class="hint" id="carousellRarityHint">Limit ${CAROUSELL_RARITY_LIMIT}.</div>
          </div>
          <div class="fb-post-copy-actions" id="carousellRarityCopyWrap">
            <button type="button" class="btn-ghost" id="carousellCopyRarityBtn">Copy</button>
          </div>

          <div class="field" id="carousellSetOthersField">
            <label for="carousellSetOthersOutput">Set (Others) <span id="carousellSetOthersCount" class="carousell-char-count">0 / ${CAROUSELL_SET_OTHERS_LIMIT}</span></label>
            <input id="carousellSetOthersOutput" type="text" maxlength="${CAROUSELL_SET_OTHERS_LIMIT}">
            <div class="hint">Concise set name, for example Carddass Hyper Battle or OP01 Romance Dawn. Limit ${CAROUSELL_SET_OTHERS_LIMIT}.</div>
          </div>
          <div class="fb-post-copy-actions" id="carousellSetOthersCopyWrap">
            <button type="button" class="btn-ghost" id="carousellCopySetOthersBtn">Copy</button>
          </div>

          <div class="field" id="carousellYearField">
            <label for="carousellYearOutput">Year <span id="carousellYearCount" class="carousell-char-count">0 / ${CAROUSELL_YEAR_LIMIT}</span></label>
            <input id="carousellYearOutput" type="text" maxlength="${CAROUSELL_YEAR_LIMIT}">
            <div class="hint">Digits, symbols and spaces only. Limit ${CAROUSELL_YEAR_LIMIT}.</div>
          </div>
          <div class="fb-post-copy-actions" id="carousellYearCopyWrap">
            <button type="button" class="btn-ghost" id="carousellCopyYearBtn">Copy</button>
          </div>

          <div class="field" id="carousellCertNumberField" hidden>
            <label for="carousellCertNumberOutput">Cert Number <span id="carousellCertNumberCount" class="carousell-char-count">0 / ${CAROUSELL_CERT_NUMBER_LIMIT}</span></label>
            <input id="carousellCertNumberOutput" type="text" maxlength="${CAROUSELL_CERT_NUMBER_LIMIT}">
            <div class="hint">Slabs only. Owner tool field from the private certificate record. Limit ${CAROUSELL_CERT_NUMBER_LIMIT}.</div>
          </div>
          <div class="fb-post-copy-actions" id="carousellCertNumberCopyWrap" hidden>
            <button type="button" class="btn-ghost" id="carousellCopyCertNumberBtn">Copy</button>
          </div>

          <div class="field">
            <label for="carousellPostOutput">Carousell Listing Description</label>
            <textarea id="carousellPostOutput" class="fb-post-output carousell-post-output" readonly></textarea>
          </div>

          <div class="field" id="carousellPhotoPickerField" hidden>
            <label>Carousell photos <span id="carousellPhotoSelectCount">0 / ${CAROUSELL_PHOTO_LIMIT} selected</span></label>
            <div class="hint">Smart auto-pick keeps the first two photos, skips PSA cert scans, and keeps the Error comparison photo last. Tick or untick to swap, up to ${CAROUSELL_PHOTO_LIMIT}.</div>
            <div id="carousellPhotoGrid" class="carousell-photo-grid"></div>
            <div class="fb-post-copy-actions">
              <button type="button" class="btn-ghost" id="carousellSavePhotoSelectionBtn">Save selection</button>
              <button type="button" class="btn-ghost" id="carousellResetPhotoSelectionBtn">Reset to auto-pick</button>
            </div>
          </div>

          <div class="fb-post-bottom-actions">
            <button type="button" class="btn-ghost" id="carousellDownloadImagesBtn" disabled>Download Carousell photos (ZIP)</button>
            <span class="hint" id="carousellPhotoCountNote"></span>
            <button type="button" class="btn-ghost" id="carousellOpenCardBtn" disabled>Open Card</button>
          </div>
        </section>
      </div>
    `;

    const select=appContext.$("carousellPostCardSelect");
    const searchInput=appContext.$("carousellPostCardSearch");
    const sourceFilter=appContext.$("carousellPostSourceFilter");
    const gameFilter=appContext.$("carousellPostGameFilter");
    const statusFilter=appContext.$("carousellPostStatusFilter");
    const typeFilter=appContext.$("carousellPostTypeFilter");
    const filterCount=appContext.$("carousellPostFilterCount");
    const detailsInput=appContext.$("carousellProductDetails");
    const languageInput=appContext.$("carousellPostLanguage");
    const selectedMount=appContext.$("carousellPostSelectedCard");
    const output=appContext.$("carousellPostOutput");
    const titleOutput=appContext.$("carousellTitleOutput");
    const titleCount=appContext.$("carousellTitleCount");
    const copyTitleBtn=appContext.$("carousellCopyTitleBtn");
    const characterOthersOutput=appContext.$("carousellCharacterOthersOutput");
    const characterOthersCount=appContext.$("carousellCharacterOthersCount");
    const copyCharacterOthersBtn=appContext.$("carousellCopyCharacterOthersBtn");
    const sgTitlePreview=appContext.$("carousellSgTitlePreview");
    const gradeOthersField=appContext.$("carousellGradeOthersField");
    const gradeOthersCopyWrap=appContext.$("carousellGradeOthersCopyWrap");
    const gradeOthersOutput=appContext.$("carousellGradeOthersOutput");
    const gradeOthersCount=appContext.$("carousellGradeOthersCount");
    const copyGradeOthersBtn=appContext.$("carousellCopyGradeOthersBtn");
    const cardNumberField=appContext.$("carousellCardNumberField");
    const cardNumberCopyWrap=appContext.$("carousellCardNumberCopyWrap");
    const cardNumberOutput=appContext.$("carousellCardNumberOutput");
    const cardNumberCount=appContext.$("carousellCardNumberCount");
    const copyCardNumberBtn=appContext.$("carousellCopyCardNumberBtn");
    const cardNumberHint=appContext.$("carousellCardNumberHint");
    const rarityField=appContext.$("carousellRarityField");
    const rarityCopyWrap=appContext.$("carousellRarityCopyWrap");
    const rarityOutput=appContext.$("carousellRarityOutput");
    const rarityCount=appContext.$("carousellRarityCount");
    const copyRarityBtn=appContext.$("carousellCopyRarityBtn");
    const rarityHint=appContext.$("carousellRarityHint");
    const setOthersField=appContext.$("carousellSetOthersField");
    const setOthersCopyWrap=appContext.$("carousellSetOthersCopyWrap");
    const setOthersOutput=appContext.$("carousellSetOthersOutput");
    const setOthersCount=appContext.$("carousellSetOthersCount");
    const copySetOthersBtn=appContext.$("carousellCopySetOthersBtn");
    const yearField=appContext.$("carousellYearField");
    const yearCopyWrap=appContext.$("carousellYearCopyWrap");
    const yearOutput=appContext.$("carousellYearOutput");
    const yearCount=appContext.$("carousellYearCount");
    const copyYearBtn=appContext.$("carousellCopyYearBtn");
    const certNumberField=appContext.$("carousellCertNumberField");
    const certNumberCopyWrap=appContext.$("carousellCertNumberCopyWrap");
    const certNumberOutput=appContext.$("carousellCertNumberOutput");
    const certNumberCount=appContext.$("carousellCertNumberCount");
    const copyCertNumberBtn=appContext.$("carousellCopyCertNumberBtn");
    const copyBtn=appContext.$("carousellCopyPostBtn");
    const prepareBtn=appContext.$("carousellPreparePostBtn");
    const downloadBtn=appContext.$("carousellDownloadImagesBtn");
    const photoCountNote=appContext.$("carousellPhotoCountNote");
    const openCardBtn=appContext.$("carousellOpenCardBtn");

    let selectedCard=null;
    let selectedGiveaway=null;
    let manualPhotoUrls=null;
    let photoHashes={};
    let photoSelectionSettled=true;
    let zipDownloadInProgress=false;
    const downloadReadyLabel="Download Carousell photos (ZIP)";
    const downloadPreparingLabel="Preparing photo selection…";
    const photoPickerField=appContext.$("carousellPhotoPickerField");
    const photoGrid=appContext.$("carousellPhotoGrid");
    const photoSelectCount=appContext.$("carousellPhotoSelectCount");
    const savePhotoSelectionBtn=appContext.$("carousellSavePhotoSelectionBtn");
    const resetPhotoSelectionBtn=appContext.$("carousellResetPhotoSelectionBtn");

    function giveawayMatchesSearch(giveaway){
      const q=appContext.normalizeFilterValue(searchInput.value);
      if(!q) return true;
      const hay=[
        giveaway.title,
        giveaway.card_name,
        giveaway.status,
        giveaway.details,
        giveaway.giveaway_code
      ].map(v=>appContext.normalizeFilterValue(v)).join(" ");
      return hay.includes(q);
    }

    function carousellMatchesFilters(card){
      const q=appContext.normalizeFilterValue(searchInput.value);
      const game=appContext.normalizeFilterValue(gameFilter.value);
      const status=appContext.normalizeFilterValue(statusFilter.value);
      const type=appContext.normalizeFilterValue(typeFilter.value);

      if(game && appContext.normalizeFilterValue(card.game)!==game) return false;
      if(status && appContext.normalizeFilterValue(card.availability||"Available")!==status) return false;
      if(type && appContext.cardListFormat(card)!==type) return false;

      if(q){
        const hay=[
          card.name,
          card.card_code,
          card.series,
          card.year,
          card.game,
          card.era,
          card.language,
          card.availability
        ].map(v=>appContext.normalizeFilterValue(v)).join(" ");
        if(!hay.includes(q)) return false;
      }
      return true;
    }

    function renderCarousellCardOptions(){
      const source=sourceFilter.value;
      const visibleCards=source==="giveaway" ? [] : selectableCards.filter(carousellMatchesFilters);

      const giveawayFiltersActive=Boolean(gameFilter.value || statusFilter.value || typeFilter.value);
      const visibleGiveaways=(source==="card" || giveawayFiltersActive)
        ? []
        : selectableGiveaways.filter(giveawayMatchesSearch);

      const currentValue=String(select.value||(
        selectedGiveaway ? `giveaway:${selectedGiveaway.id}` :
        selectedCard ? `card:${selectedCard.id}` : ""
      ));

      const options=[`<option value="">Manual product details</option>`];

      if(visibleCards.length){
        options.push(`<optgroup label="Inventory / Collection">`);
        visibleCards.forEach(card=>{
          options.push(`
            <option value="card:${appContext.escapeHtml(card.id)}">
              ${appContext.escapeHtml(`${card.card_code ? card.card_code+" · " : ""}${card.name}${card.year ? " · "+card.year : ""}`)}
            </option>
          `);
        });
        options.push(`</optgroup>`);
      }

      if(visibleGiveaways.length){
        options.push(`<optgroup label="Giveaway Prizes">`);
        visibleGiveaways.forEach(g=>{
          const status=appContext.normalizeFilterValue(g.status)==="gave_away" ? "Past Winner" : String(g.status||"Active").replace(/_/g," ");
          options.push(`
            <option value="giveaway:${appContext.escapeHtml(g.id)}">
              ${appContext.escapeHtml(`${g.card_name||g.title||"Giveaway prize"} · ${g.title||"Giveaway"} · ${status}`)}
            </option>
          `);
        });
        options.push(`</optgroup>`);
      }

      select.innerHTML=options.join("");

      if(currentValue && [...select.options].some(option=>option.value===currentValue)){
        select.value=currentValue;
      }

      const parts=[];
      if(source!=="giveaway") parts.push(`${visibleCards.length} card${visibleCards.length===1?"":"s"}`);
      if(source!=="card" && !giveawayFiltersActive) parts.push(`${visibleGiveaways.length} giveaway prize${visibleGiveaways.length===1?"":"s"}`);
      filterCount.textContent=`${parts.join(" + ") || "0 items"} shown · selecting an item fills Product Details automatically.${giveawayFiltersActive && source!=="card" ? " Clear Game/Status/Type filters to show giveaway prizes." : ""}`;
    }

    function selectedPhotoPlan(){
      if(selectedGiveaway){
        const photos=appContext.carousellGiveawayImages(selectedGiveaway);
        const selected=photos.slice(0, CAROUSELL_PHOTO_LIMIT);
        const trimmed=selected.length < photos.length;
        return {
          photos:selected,
          note:trimmed
            ? `${selected.length} of ${photos.length} photos`
            : `${selected.length} photo${selected.length === 1 ? "" : "s"}`
        };
      }
      if(selectedCard){
        if(Array.isArray(manualPhotoUrls)){
          const photos=appContext.carousellListingPhotos(selectedCard,{ignoreSaved:true}).photos;
          const allowed=new Set(appContext.getImages(selectedCard));
          const chosen=manualPhotoUrls.filter(url=>allowed.has(url)).slice(0, CAROUSELL_PHOTO_LIMIT);
          const comparison=chosen.find(url=>appContext.isErrorComparisonImageSource?.(url, selectedCard))
            || appContext.getImages(selectedCard).find(url=>appContext.isErrorComparisonImageSource?.(url, selectedCard) && chosen.includes(url));
          const ordered=appContext.getImages(selectedCard).filter(url=>chosen.includes(url) && url!==comparison);
          if(comparison && chosen.includes(comparison)) ordered.push(comparison);
          const websiteCount=appContext.getImages(selectedCard).length;
          const picked=ordered.length ? ordered : photos;
          return {
            photos: picked,
            note: picked.length < websiteCount
              ? `${picked.length} of ${websiteCount} photos`
              : `${picked.length} photo${picked.length === 1 ? "" : "s"}`
          };
        }
        return appContext.carousellListingPhotos(selectedCard,{hashes:photoHashes});
      }
      return {photos:[], note:""};
    }

    function selectedImages(){
      return selectedPhotoPlan().photos;
    }

    function syncDownloadButton(){
      if(!downloadBtn || zipDownloadInProgress) return;
      const waiting=Boolean(selectedCard) && !photoSelectionSettled;
      downloadBtn.disabled=waiting || selectedImages().length===0;
      downloadBtn.textContent=waiting ? downloadPreparingLabel : downloadReadyLabel;
    }

    function syncPhotoCountNote(){
      const plan=selectedPhotoPlan();
      if(photoCountNote) photoCountNote.textContent=plan.note;
      if(photoSelectCount){
        photoSelectCount.textContent=`${plan.photos.length} / ${CAROUSELL_PHOTO_LIMIT} selected`;
        photoSelectCount.classList.toggle("is-at-limit", plan.photos.length >= CAROUSELL_PHOTO_LIMIT);
      }
    }

    function currentManualUrls(){
      if(Array.isArray(manualPhotoUrls)) return manualPhotoUrls.slice();
      return selectedCard ? appContext.carousellListingPhotos(selectedCard,{hashes:photoHashes}).photos : [];
    }

    function renderPhotoPicker(){
      if(!photoPickerField || !photoGrid) return;
      if(!selectedCard){
        photoPickerField.hidden=true;
        photoGrid.innerHTML="";
        manualPhotoUrls=null;
        syncPhotoCountNote();
        return;
      }
      photoPickerField.hidden=false;
      const images=appContext.getImages(selectedCard);
      const selected=new Set(currentManualUrls());
      photoGrid.innerHTML=images.map((image,index)=>{
        const cert=appContext.isPsaCertScanImageSource?.(image, selectedCard);
        const comparison=appContext.isErrorComparisonImageSource?.(image, selectedCard);
        const checked=selected.has(image) && !cert;
        const disabled=cert || comparison;
        return `<div class="carousell-photo-tile${disabled?" is-disabled":""}">
          <img src="${appContext.escapeHtml(image)}" alt="Photo ${index+1}">
          <label><input type="checkbox" data-carousell-photo="${appContext.escapeHtml(image)}" ${checked?"checked":""} ${disabled?"disabled":""}> ${index+1}${comparison?" · last":""}${cert?" · cert":""}</label>
        </div>`;
      }).join("");
      photoGrid.querySelectorAll("input[data-carousell-photo]").forEach(input=>{
        input.addEventListener("change",()=>{
          const url=input.getAttribute("data-carousell-photo");
          let next=currentManualUrls();
          if(input.checked){
            if(next.length>=CAROUSELL_PHOTO_LIMIT){
              input.checked=false;
              appContext.showToast(`Carousell allows ${CAROUSELL_PHOTO_LIMIT} photos`);
              return;
            }
            if(!next.includes(url)) next.push(url);
          }else{
            next=next.filter(item=>item!==url);
          }
          const comparison=images.find(item=>appContext.isErrorComparisonImageSource?.(item, selectedCard));
          if(comparison && !next.includes(comparison) && next.length<CAROUSELL_PHOTO_LIMIT) next.push(comparison);
          manualPhotoUrls=next;
          renderPhotoPicker();
          syncDownloadButton();
        });
      });
      syncPhotoCountNote();
      syncDownloadButton();
    }

    async function refreshPhotoHashes(card){
      photoHashes={};
      photoSelectionSettled=false;
      syncDownloadButton();
      if(!card || typeof document==="undefined"){
        photoSelectionSettled=true;
        syncDownloadButton();
        return;
      }
      const images=appContext.getImages(card);
      const hashImage=image=>new Promise(resolve=>{
        let finished=false;
        const finish=()=>{
          if(finished) return;
          finished=true;
          resolve();
        };
        const timer=setTimeout(finish, CAROUSELL_PHOTO_HASH_TIMEOUT_MS);
        const img=new Image();
        img.crossOrigin="anonymous";
        img.onload=()=>{
          clearTimeout(timer);
          try{
            const canvas=document.createElement("canvas");
            canvas.width=9; canvas.height=8;
            const ctx=canvas.getContext("2d",{willReadFrequently:true});
            ctx.drawImage(img,0,0,9,8);
            const data=ctx.getImageData(0,0,9,8).data;
            let bits="";
            for(let y=0;y<8;y++){
              for(let x=0;x<8;x++){
                const i=(y*9+x)*4;
                const j=(y*9+x+1)*4;
                const left=data[i]*0.299+data[i+1]*0.587+data[i+2]*0.114;
                const right=data[j]*0.299+data[j+1]*0.587+data[j+2]*0.114;
                bits+=left>right?"1":"0";
              }
            }
            let hex="";
            for(let i=0;i<bits.length;i+=4) hex+=parseInt(bits.slice(i,i+4),2).toString(16);
            photoHashes[image]=hex;
          }catch{}
          finish();
        };
        img.onerror=()=>{
          clearTimeout(timer);
          finish();
        };
        img.src=image;
      });
      await Promise.race([
        Promise.all(images.map(hashImage)),
        new Promise(resolve=>setTimeout(resolve, CAROUSELL_PHOTO_HASH_TIMEOUT_MS))
      ]);
      if(selectedCard!==card) return;
      const saved=appContext.savedCarousellPhotoSelection(card);
      if(saved){
        manualPhotoUrls=saved.urls.slice();
      }else if(!manualPhotoUrls){
        manualPhotoUrls=null;
      }
      photoSelectionSettled=true;
      renderPhotoPicker();
      syncDownloadButton();
    }

    function renderSelected(){
      const selected=selectedGiveaway||selectedCard;
      if(!selected){
        selectedMount.hidden=true;
        selectedMount.innerHTML="";
        photoSelectionSettled=true;
        syncDownloadButton();
        renderPhotoPicker();
        openCardBtn.disabled=true;
        openCardBtn.textContent="Open Card";
        return;
      }

      const images=selectedImages();
      const image=images[0]||"";
      const isGiveaway=Boolean(selectedGiveaway);
      selectedMount.hidden=false;
      selectedMount.innerHTML=`
        <div class="fb-post-card-image">
          ${image ? `<img src="${appContext.escapeHtml(image)}" alt="${appContext.escapeHtml(isGiveaway ? (selected.card_name||selected.title||"Giveaway prize") : selected.name)}">` : `<div class="fb-post-no-image">No image</div>`}
        </div>
        <div class="fb-post-card-copy">
          <strong>${appContext.escapeHtml(isGiveaway ? (selected.card_name||selected.title||"Giveaway prize") : (selected.name||"Untitled card"))}</strong>
          <span>${appContext.escapeHtml(isGiveaway
            ? [selected.title,"Giveaway"].filter(Boolean).join(" · ")
            : [selected.card_code,selected.era,selected.year,selected.series].filter(Boolean).join(" · "))}</span>
          <small>${appContext.escapeHtml(isGiveaway
            ? `Giveaway · ${String(selected.status||"active").replace(/_/g," ")}`
            : (selected.availability||"Available"))} · ${images.length} image${images.length===1?"":"s"}</small>
          ${isGiveaway ? "" : `<small class="fb-post-card-price">Price · ${appContext.escapeHtml(appContext.postGeneratorCardPricePreview(selected))}</small>`}
        </div>
      `;
      syncDownloadButton();
      renderPhotoPicker();
      openCardBtn.disabled=false;
      openCardBtn.textContent=isGiveaway ? "Open Giveaway" : "Open Card";
    }

    function generatedTitle(){
      if(selectedCard) return appContext.carousellListingTitle(selectedCard);
      if(selectedGiveaway) return appContext.carousellGiveawayTitle(selectedGiveaway);
      return appContext.carousellTitleFromText(String(detailsInput.value||"").split("\n")[0]||"");
    }

    function generatedCharacterOthers(){
      if(selectedCard) return appContext.carousellCharacterOthers(selectedCard);
      if(selectedGiveaway) return appContext.carousellGiveawayCharacterOthers(selectedGiveaway);
      return appContext.carousellCharacterOthersFromText(String(detailsInput.value||"").split("\n")[0]||"");
    }

    function generatedListingFields(){
      if(selectedCard) return appContext.carousellListingFields(selectedCard);
      if(selectedGiveaway) return appContext.carousellGiveawayListingFields(selectedGiveaway);
      return {
        title: generatedTitle(),
        character: generatedCharacterOthers(),
        set: "",
        cardNumber: "",
        rarity: "",
        year: "",
        grade: "",
        cert: "",
        slab: false,
        collectible: false,
        giveaway: false,
        sgTitle: appContext.carousellSgTitlePreview({character: generatedCharacterOthers()})
      };
    }

    function setFieldVisible(field, copyWrap, visible){
      if(field) field.hidden = !visible;
      if(copyWrap) copyWrap.hidden = !visible;
    }

    function applyFieldVisibility(fields){
      const giveaway = Boolean(fields.giveaway || selectedGiveaway);
      const collectible = Boolean(fields.collectible);
      const slab = Boolean(fields.slab);
      setFieldVisible(gradeOthersField, gradeOthersCopyWrap, slab);
      setFieldVisible(certNumberField, certNumberCopyWrap, slab);
      setFieldVisible(cardNumberField, cardNumberCopyWrap, !giveaway && !collectible);
      setFieldVisible(rarityField, rarityCopyWrap, !giveaway && !collectible);
      setFieldVisible(yearField, yearCopyWrap, !giveaway);
      setFieldVisible(setOthersField, setOthersCopyWrap, !giveaway);
      if(cardNumberHint) cardNumberHint.textContent = fields.cardNumber ? `Card code only. Limit ${CAROUSELL_CARD_NUMBER_LIMIT}.` : `No card number for this item. Limit ${CAROUSELL_CARD_NUMBER_LIMIT}.`;
      if(rarityHint) rarityHint.textContent = fields.rarity ? `Limit ${CAROUSELL_RARITY_LIMIT}.` : `No rarity stored for this item. Limit ${CAROUSELL_RARITY_LIMIT}.`;
    }

    function clampField(input, limit, sanitizer){
      if(!input) return;
      if(sanitizer && (input === yearOutput || input.value.length > limit)) input.value = sanitizer(input.value);
      if(input.value.length > limit) input.value = input.value.slice(0, limit);
    }

    function syncCount(input, counter, limit, copyButton, sanitizer){
      if(!input || !counter) return;
      clampField(input, limit, sanitizer);
      counter.textContent=`${input.value.length} / ${limit}`;
      counter.classList.toggle("is-at-limit", input.value.length >= limit);
      if(copyButton) copyButton.disabled=!input.value.trim();
    }

    function currentSgTitle(){
      return appContext.carousellSgTitlePreview({
        grade: gradeOthersField?.hidden ? "" : gradeOthersOutput.value,
        character: characterOthersOutput.value,
        cardNumber: cardNumberField?.hidden ? "" : cardNumberOutput.value,
        rarity: rarityField?.hidden ? "" : rarityOutput.value,
        set: setOthersField?.hidden ? "" : setOthersOutput.value
      });
    }

    function syncTitleCount(){
      syncCount(titleOutput, titleCount, CAROUSELL_TITLE_LIMIT, copyTitleBtn, value=>appContext.carousellTitleFromText(value));
      syncCount(characterOthersOutput, characterOthersCount, CAROUSELL_CHARACTER_OTHERS_LIMIT, copyCharacterOthersBtn, value=>appContext.carousellCharacterOthersFromText(value));
      syncCount(setOthersOutput, setOthersCount, CAROUSELL_SET_OTHERS_LIMIT, copySetOthersBtn, value=>appContext.carousellSetOthersFromText(value));
      syncCount(cardNumberOutput, cardNumberCount, CAROUSELL_CARD_NUMBER_LIMIT, copyCardNumberBtn, value=>appContext.carousellCardNumberFromText(value));
      syncCount(rarityOutput, rarityCount, CAROUSELL_RARITY_LIMIT, copyRarityBtn, value=>appContext.carousellRarityFromText(value));
      syncCount(yearOutput, yearCount, CAROUSELL_YEAR_LIMIT, copyYearBtn, value=>appContext.carousellYearField(value));
      syncCount(gradeOthersOutput, gradeOthersCount, CAROUSELL_GRADE_OTHERS_LIMIT, copyGradeOthersBtn, value=>appContext.carousellGradeOthersFromText(value));
      syncCount(certNumberOutput, certNumberCount, CAROUSELL_CERT_NUMBER_LIMIT, copyCertNumberBtn, value=>appContext.carousellCertNumberFromText(value));
      if(sgTitlePreview) sgTitlePreview.textContent = currentSgTitle() || "—";
    }

    function fullPostText(){
      return appContext.carousellFullPostText(titleOutput.value, output.value);
    }

    function regenerate({refreshTitle=false}={}){
      appContext.saveCarousellPostPrefs({productDetails:detailsInput.value});
      appContext.savePostGeneratorLanguage(languageInput.value);
      output.value=appContext.buildCarousellPostText(detailsInput.value,languageInput.value);
      if(refreshTitle){
        const fields=generatedListingFields();
        titleOutput.value=fields.title;
        characterOthersOutput.value=fields.character;
        setOthersOutput.value=fields.set;
        cardNumberOutput.value=fields.cardNumber;
        rarityOutput.value=fields.rarity;
        yearOutput.value=fields.year;
        gradeOthersOutput.value=fields.grade;
        certNumberOutput.value=fields.cert;
        applyFieldVisibility(fields);
      }
      syncTitleCount();
      copyBtn.disabled=!fullPostText().trim();
      prepareBtn.disabled=!fullPostText().trim();
    }

    function setSelection(value){
      selectedCard=null;
      selectedGiveaway=null;

      const raw=String(value||"");
      if(raw.startsWith("card:")){
        const id=raw.slice(5);
        selectedCard=selectableCards.find(card=>String(card.id)===id)||null;
        if(selectedCard) detailsInput.value=appContext.defaultCarousellProductDetails(selectedCard,languageInput.value);
      }else if(raw.startsWith("giveaway:")){
        const id=raw.slice(9);
        selectedGiveaway=selectableGiveaways.find(g=>String(g.id)===id)||null;
        if(selectedGiveaway) detailsInput.value=appContext.defaultCarousellGiveawayProductDetails(selectedGiveaway);
      }

      manualPhotoUrls=null;
      photoHashes={};
      photoSelectionSettled=!selectedCard;
      renderSelected();
      regenerate({refreshTitle:true});
      if(selectedCard) refreshPhotoHashes(selectedCard);
      else syncDownloadButton();
    }

    select.addEventListener("change",()=>setSelection(select.value));

    [searchInput,sourceFilter,gameFilter,statusFilter,typeFilter].forEach(input=>{
      input.addEventListener("input",renderCarousellCardOptions);
      input.addEventListener("change",renderCarousellCardOptions);
    });

    sourceFilter.addEventListener("change",()=>{
      if(sourceFilter.value==="giveaway"){
        gameFilter.value="";
        statusFilter.value="";
        typeFilter.value="";
      }
      renderCarousellCardOptions();
    });

    renderCarousellCardOptions();
    const requestedCardId=appContext.safeCardId(appContext.currentHashParams().get("card"));
    if(requestedCardId && selectableCards.some(card=>String(card.id)===requestedCardId)){
      const requestedValue=`card:${requestedCardId}`;
      select.value=requestedValue;
      setSelection(requestedValue);
    }

    openCardBtn.addEventListener("click",()=>{
      if(openCardBtn.disabled) return;
      if(selectedGiveaway){
        if(typeof appContext.openGiveawayDetails==="function"){
          appContext.openGiveawayDetails(selectedGiveaway.id);
        }else{
          location.hash="#/giveaway";
        }
        return;
      }
      if(selectedCard) appContext.openDetailsModal(selectedCard);
    });

    detailsInput.addEventListener("input",()=>regenerate({refreshTitle:!selectedCard && !selectedGiveaway}));
    detailsInput.addEventListener("change",()=>regenerate({refreshTitle:!selectedCard && !selectedGiveaway}));
    languageInput.addEventListener("change",()=>{
      // Regenerate only the automatically supplied details; never overwrite a
      // seller's manual description just because they change template language.
      if(selectedCard) detailsInput.value=appContext.defaultCarousellProductDetails(selectedCard,languageInput.value);
      regenerate();
    });
    titleOutput.addEventListener("input",()=>{
      syncTitleCount();
      copyBtn.disabled=!fullPostText().trim();
      prepareBtn.disabled=!fullPostText().trim();
    });
    [characterOthersOutput,setOthersOutput,cardNumberOutput,rarityOutput,yearOutput,gradeOthersOutput,certNumberOutput].forEach(input=>{
      input?.addEventListener("input",()=>syncTitleCount());
    });

    copyTitleBtn.addEventListener("click",()=>{
      appContext.copyPlainText(titleOutput.value,"Carousell MY title copied");
    });
    copyCharacterOthersBtn.addEventListener("click",()=>{
      appContext.copyPlainText(characterOthersOutput.value,"Carousell character copied");
    });
    copySetOthersBtn.addEventListener("click",()=>{
      appContext.copyPlainText(setOthersOutput.value,"Carousell set copied");
    });
    copyCardNumberBtn.addEventListener("click",()=>{
      appContext.copyPlainText(cardNumberOutput.value,"Carousell card number copied");
    });
    copyRarityBtn.addEventListener("click",()=>{
      appContext.copyPlainText(rarityOutput.value,"Carousell rarity copied");
    });
    copyYearBtn.addEventListener("click",()=>{
      appContext.copyPlainText(yearOutput.value,"Carousell year copied");
    });
    copyGradeOthersBtn.addEventListener("click",()=>{
      appContext.copyPlainText(gradeOthersOutput.value,"Carousell grade copied");
    });
    copyCertNumberBtn.addEventListener("click",()=>{
      appContext.copyPlainText(certNumberOutput.value,"Carousell cert number copied");
    });

    savePhotoSelectionBtn?.addEventListener("click",()=>{
      if(!selectedCard || !appContext.requireOwner("save Carousell photo selection")) return;
      const urls=selectedImages();
      appContext.saveCarousellPhotoSelection(selectedCard, urls);
      manualPhotoUrls=urls;
      appContext.showToast("Carousell photo selection saved in this browser");
      renderPhotoPicker();
    });
    resetPhotoSelectionBtn?.addEventListener("click",()=>{
      if(!selectedCard || !appContext.requireOwner("reset Carousell photo selection")) return;
      appContext.clearCarousellPhotoSelection(selectedCard);
      manualPhotoUrls=null;
      appContext.showToast("Carousell photo selection reset to auto-pick");
      renderPhotoPicker();
      syncDownloadButton();
    });

    copyBtn.addEventListener("click",()=>{
      appContext.copyPlainText(fullPostText(),"Carousell post copied");
    });

    async function downloadSelectedImages(progressCallback){
      if(selectedGiveaway){
        return await appContext.downloadCarousellGiveawayImagesZip(selectedGiveaway,progressCallback);
      }
      if(selectedCard){
        return await appContext.downloadSingleCardImagesZip(selectedCard, progressCallback, {
          includeInventoryQr:false,
          useLogoOnlyPhotos:true,
          selectDisplayedImages:()=>selectedImages()
        });
      }
      return {added:0,failed:[]};
    }

    downloadBtn.addEventListener("click",async()=>{
      if((!selectedCard && !selectedGiveaway) || !appContext.requireOwner("download Carousell listing images")) return;
      if(selectedCard && !photoSelectionSettled){
        appContext.showToast("Preparing photo selection…");
        return;
      }
      const images=selectedImages();
      if(!images.length){
        appContext.showToast("No images available");
        return;
      }

      zipDownloadInProgress=true;
      downloadBtn.disabled=true;
      downloadBtn.textContent="Preparing ZIP…";
      try{
        const result=await downloadSelectedImages((done,total)=>{
          downloadBtn.textContent=`Preparing ${done}/${total}`;
        });
        appContext.showToast(
          result?.failed?.length
            ? `Carousell ZIP downloaded · ${result.added} included · ${result.failed.length} skipped`
            : "Carousell images ZIP downloaded"
        );
      }catch(error){
        console.error("Carousell image ZIP error:",error);
        appContext.showToast("Could not create image ZIP");
      }finally{
        zipDownloadInProgress=false;
        syncDownloadButton();
        syncPhotoCountNote();
      }
    });

    prepareBtn.addEventListener("click",async()=>{
      if(!appContext.requireOwner("prepare Carousell post")) return;
      if(!fullPostText().trim()){
        appContext.showToast("No Carousell post to prepare");
        return;
      }

      const old=prepareBtn.textContent;
      prepareBtn.disabled=true;
      copyBtn.disabled=true;
      copyTitleBtn.disabled=true;
      copyCharacterOthersBtn.disabled=true;
      prepareBtn.textContent="Preparing…";

      try{
        const copied=await appContext.copyPlainText(fullPostText(),"Carousell post copied");
        if(!copied) throw new Error("Could not copy Carousell post");

        if((selectedCard||selectedGiveaway) && selectedImages().length){
          prepareBtn.textContent="Creating image ZIP…";
          await downloadSelectedImages();
          appContext.showToast("Carousell post ready · text copied + image ZIP downloaded");
        }else{
          appContext.showToast("Carousell post copied");
        }
      }catch(error){
        console.error("Prepare Carousell post error:",error);
        appContext.showToast("Could not fully prepare Carousell post");
      }finally{
        prepareBtn.textContent=old;
        regenerate();
        syncDownloadButton();
        syncPhotoCountNote();
      }
    });

    const params=appContext.currentHashParams();
    const requestedGiveaway=String(params.get("giveaway")||"").trim();
    if(requestedGiveaway){
      const match=selectableGiveaways.find(g=>String(g.id)===requestedGiveaway);
      if(match){
        select.value=`giveaway:${match.id}`;
        setSelection(select.value);
        return;
      }
    }

    const requestedCard=appContext.safeCardId(params.get("card"));
    if(requestedCard){
      const match=selectableCards.find(card=>String(card.id)===requestedCard);
      if(match){
        select.value=`card:${requestedCard}`;
        setSelection(select.value);
        return;
      }
    }

    regenerate({refreshTitle:true});
  }

  Object.assign(appContext,{defaultCarousellProductDetails,carousellGiveawayImages,defaultCarousellGiveawayProductDetails,downloadCarousellGiveawayImagesZip,getCarousellPostPrefs,saveCarousellPostPrefs,buildCarousellPostText,carousellListingTitle,carousellGiveawayTitle,carousellTitleFromText,carousellCharacterOthers,carousellGiveawayCharacterOthers,carousellCharacterOthersFromText,carousellSetOthers,carousellSetOthersFromText,carousellCardNumber,carousellCardNumberFromText,carousellRarity,carousellRarityFromText,carousellYearField,carousellGradeOthers,carousellGradeOthersFromText,carousellCertNumber,carousellCertNumberFromText,carousellSgTitlePreview,carousellListingFields,carousellGiveawayListingFields,carousellIsSlab,isCarousellLotCard,carousellAutoPickPhotos,carousellListingPhotos,saveCarousellPhotoSelection,clearCarousellPhotoSelection,savedCarousellPhotoSelection,downloadCarousellListingImagesZip,carousellFullPostText,CAROUSELL_TITLE_LIMIT,CAROUSELL_CHARACTER_OTHERS_LIMIT,CAROUSELL_PHOTO_LIMIT,CAROUSELL_SET_OTHERS_LIMIT,CAROUSELL_GAME_OTHERS_LIMIT,CAROUSELL_CARD_NUMBER_LIMIT,CAROUSELL_YEAR_LIMIT,CAROUSELL_RARITY_LIMIT,CAROUSELL_GRADE_OTHERS_LIMIT,CAROUSELL_CERT_NUMBER_LIMIT,CAROUSELL_PHOTO_SELECTION_KEY,CAROUSELL_PHOTO_HASH_TIMEOUT_MS,renderCarousellPostGeneratorPage,ebayListingTitle,ebayItemSpecifics,ebayListingDescription,renderEbayListingGeneratorPage});
}
