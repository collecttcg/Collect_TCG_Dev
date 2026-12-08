import test from "node:test";
import assert from "node:assert/strict";
import {register as registerImages, initialize as initializeImages} from "../dev/src/features/media/images.js";
import {register as registerEditor} from "../dev/src/features/owner/editor.js";
import {register as registerCatalogue} from "../dev/src/services/catalogue.js";
import {register as registerMaintenance} from "../dev/src/features/owner/image-maintenance.js";

function imageContext(){
  const ctx={
    requireOwner(){ return true; },
    isOwnerMode(){ return false; },
    ownerSession:{user:{id:"owner-1"}},
    newCardImageVariantKey(){ return "variant-key"; },
    cardImageVariantsSupported:true
  };
  registerImages(ctx);
  initializeImages(ctx);
  return ctx;
}

function pending(label){
  return `data:image/jpeg;base64,${label}`;
}

test("explicit per-photo styles are saved and a null style stays null", async ()=>{
  const ctx=imageContext();
  const uploads=[];
  ctx.uploadPendingCardImage=async(source,index)=>{
    uploads.push({source,index});
    return {url:`https://cdn.example/card-images/owner-1/file-${index}.jpg`,path:`owner-1/file-${index}.jpg`};
  };

  const prepared=await ctx.prepareCardImagesForStorage({
    images:[pending("WEB"),pending("FULL"),"https://cdn.example/card-images/owner-1/legacy.jpg",pending("CLEAN")],
    imageCleanSources:[pending("C0"),pending("C1"),"https://cdn.example/card-images/owner-1/clean-legacy.jpg",pending("CLEAN")],
    imageWatermarkedSources:[pending("WEB"),pending("FULL"),"https://cdn.example/card-images/owner-1/legacy.jpg",null],
    imageVariantKeys:["a","b","c","d"],
    imageWatermarkStates:[true,true,true,false],
    imageWatermarkModes:["website","full","unknown","original"]
  });

  assert.deepEqual(prepared.variantRecords.map(row=>row.watermark_style),[
    "website","full",null,null
  ]);
  assert.deepEqual(prepared.variantRecords.map(row=>row.active_variant),[
    "watermarked","watermarked","watermarked","original"
  ]);
  assert.equal(prepared.variantRecords[2].watermarked_url,"https://cdn.example/card-images/owner-1/legacy.jpg");
  assert.equal(uploads.some(row=>String(row.source).includes("legacy")),false);
  assert.equal(ctx.watermarkChoiceLabel("unknown"),"Watermarked");
  assert.equal(ctx.watermarkRenderStyle("unknown"),"");
  assert.equal(ctx.watermarkRenderStyle("website"),"website");
  assert.equal(ctx.watermarkRenderStyle("full"),"full");
  assert.equal(ctx.watermarkStyleToSave("unknown",true),null);
  assert.equal(ctx.watermarkStyleToSave("website",false),null);
});

test("reopening Edit restores website, full and unknown without inventing Logo + CTA + QR", async ()=>{
  const ctx=imageContext();
  registerEditor(ctx);
  const websiteUrl="https://cdn.example/card-images/website.jpg";
  const fullUrl="https://cdn.example/card-images/full.jpg";
  const legacyUrl="https://cdn.example/card-images/legacy.jpg";
  const clean=["https://cdn.example/clean-1.jpg","https://cdn.example/clean-2.jpg","https://cdn.example/clean-3.jpg"];
  ctx.fetchOwnerPrivateMeta=async()=>({tags:[],notes:"",holding_strategy:null,failed:false});
  ctx.fetchOwnerCardImageVariants=async()=>[
    {image_key:"a",original_url:clean[0],watermarked_url:websiteUrl,watermark_style:"website"},
    {image_key:"b",original_url:clean[1],watermarked_url:fullUrl,watermark_style:"full"},
    {image_key:"c",original_url:clean[2],watermarked_url:legacyUrl,watermark_style:null}
  ];
  ctx.getImages=()=>[websiteUrl,fullUrl,legacyUrl];
  ctx.fieldsTemplate=()=>"";
  ctx.populateFields=()=>{};
  ctx.splitFacebookListingNote=()=>({url:"",notes:""});
  ctx.wireGameCombobox=()=>{};
  ctx.wireSoldDateField=()=>{};
  ctx.wireAvailabilityPriceState=()=>{};
  ctx.wireGradingControls=()=>{};
  ctx.captureEditReturnScroll=()=>{};
  ctx.resetEditSubmitButton=()=>{};
  ctx.$=()=>({value:""});
  ctx.overlay={hidden:true};
  ctx.editFormState={};
  let wiredModes=null;
  ctx.wireImageControls=(_prefix,state)=>{ wiredModes=state.imageWatermarkModes.slice(); };

  await ctx.openEditModal({id:"lot-1",grading:[]});

  assert.deepEqual(wiredModes,["website","full","unknown"]);
  assert.deepEqual(wiredModes.map(ctx.watermarkChoiceLabel),[
    "CTA + QR only",
    "Logo + CTA + QR",
    "Watermarked"
  ]);
});

test("variant upsert writes watermark_style and leaves unknown as null", async ()=>{
  const ctx=imageContext();
  registerCatalogue(ctx);
  ctx.safeCardId=value=>String(value||"");
  ctx.safeHttpUrl=value=>value||"";
  let upserted=null;
  ctx.supabaseClient={
    from(){
      return {
        select(){ return this; },
        eq(){ return Promise.resolve({data:[],error:null}); },
        upsert(rows){
          upserted=rows;
          return Promise.resolve({error:null});
        }
      };
    }
  };

  const result=await ctx.saveOwnerCardImageVariants("lot-1",[
    {image_key:"a",original_url:"https://cdn.example/c1.jpg",watermarked_url:"https://cdn.example/w1.jpg",active_variant:"watermarked",watermark_style:"website"},
    {image_key:"b",original_url:"https://cdn.example/c2.jpg",watermarked_url:"https://cdn.example/w2.jpg",active_variant:"watermarked",watermark_style:"unknown"},
    {image_key:"c",original_url:"https://cdn.example/c3.jpg",watermarked_url:"https://cdn.example/w3.jpg",active_variant:"original",watermark_style:"full"}
  ]);

  assert.equal(result.ok,true);
  assert.deepEqual(upserted.map(row=>row.watermark_style),[ "website", null, null ]);
});

test("bulk reapply uses the saved style and does not add a corner logo to an unknown photo", async ()=>{
  const ctx=imageContext();
  registerMaintenance(ctx);
  const calls=[];
  ctx.ensureCardImagesLoaded=async()=>{};
  ctx.getImages=card=>card.images;
  ctx.safeHttpUrl=value=>value||"";
  ctx.cardStoragePathFromUrl=()=>"";
  ctx.removeCardStoragePaths=async()=>true;
  ctx.applyWebsiteWatermarkToCardImageSource=async()=>{ calls.push("website"); return pending("WEB"); };
  ctx.applyWatermarkToCardImageSource=async()=>{ calls.push("full"); return pending("FULL"); };
  ctx.uploadPendingCardImage=async()=>({url:"https://cdn.example/new.jpg",path:"owner-1/new.jpg"});
  ctx.isPendingCardImage=value=>String(value||"").startsWith("data:");
  let saved=null;
  ctx.saveOwnerCardImageVariants=async(_id,records)=>{ saved=records; return {ok:true,staleUrls:[]}; };
  ctx.saveMigratedCardImageUrls=async(_id,images)=>({images,updated_at:"2026-12-08T00:00:00.000Z"});
  ctx.fetchOwnerCardImageVariants=async()=>[
    {image_key:"a",original_url:"https://cdn.example/clean-a.jpg",watermarked_url:"https://cdn.example/web.jpg",active_variant:"watermarked",watermark_style:"website"},
    {image_key:"b",original_url:"https://cdn.example/clean-b.jpg",watermarked_url:"https://cdn.example/legacy.jpg",active_variant:"watermarked",watermark_style:null}
  ];

  const card={
    id:"lot-1",
    images:["https://cdn.example/web.jpg","https://cdn.example/legacy.jpg"]
  };
  const result=await ctx.reapplyCardWatermarkVariants(card);

  assert.equal(result.ok,true);
  assert.deepEqual(calls,["website"]);
  assert.equal(saved[0].watermark_style,"website");
  assert.equal(saved[1].watermark_style,null);
  assert.equal(saved[1].watermarked_url,"https://cdn.example/legacy.jpg");
  assert.equal(card.images[1],"https://cdn.example/legacy.jpg");
});
