import test from "node:test";
import assert from "node:assert/strict";
import {register as registerImages, initialize as initializeImages} from "../../dev/src/features/media/images.js";
import {readFileSync} from "node:fs";

function imageContext(){
  const ctx={
    requireOwner(){ return true; },
    isOwnerMode(){ return true; }
  };
  registerImages(ctx);
  initializeImages(ctx);
  return ctx;
}

function makeImage(width, height, fill=[26,27,30]){
  const data=new Uint8ClampedArray(width*height*4);
  for(let i=0;i<width*height;i++){
    data[i*4]=fill[0];
    data[i*4+1]=fill[1];
    data[i*4+2]=fill[2];
    data[i*4+3]=255;
  }
  return {width,height,data};
}

function fillRect(image, x, y, w, h, color){
  const x0=Math.max(0,x);
  const y0=Math.max(0,y);
  const x1=Math.min(image.width, x+w);
  const y1=Math.min(image.height, y+h);
  for(let py=y0; py<y1; py++){
    for(let px=x0; px<x1; px++){
      const i=(py*image.width+px)*4;
      image.data[i]=color[0];
      image.data[i+1]=color[1];
      image.data[i+2]=color[2];
      image.data[i+3]=255;
    }
  }
}

const logo={width:900,height:900};

test("empty dark-mat corners place the logo in the top-right without a margin strip", ()=>{
  const ctx=imageContext();
  const image=makeImage(900,1200,[24,25,28]);
  fillRect(image, 250, 280, 400, 640, [214,186,92]);
  const plan=ctx.planLogoOnlyPlacement(image, logo);
  assert.equal(plan.mode, "corner");
  assert.equal(plan.corner, "tr");
  assert.equal(plan.stripHeight, 0);
  assert.equal(plan.outputWidth, 900);
  assert.equal(plan.outputHeight, 1200);
  assert.ok(plan.x + plan.width < 900);
  assert.ok(plan.y >= 0);
  const cardRight=650;
  const cardTop=280;
  const overlapsCard = plan.x < cardRight && plan.x + plan.width > 250 && plan.y < 920 && plan.y + plan.height > cardTop;
  assert.equal(overlapsCard, false);
});

test("occupied corners fall back to a slim bottom margin and keep the original photo size", ()=>{
  const ctx=imageContext();
  const image=makeImage(1200,900,[22,23,26]);
  fillRect(image, 20, 18, 360, 410, [196,154,72]);
  fillRect(image, 420, 18, 360, 410, [188,148,70]);
  fillRect(image, 820, 18, 360, 410, [200,160,80]);
  fillRect(image, 20, 470, 360, 410, [190,150,74]);
  fillRect(image, 420, 470, 360, 410, [184,146,68]);
  fillRect(image, 820, 470, 360, 410, [198,158,78]);
  const plan=ctx.planLogoOnlyPlacement(image, logo);
  assert.equal(plan.mode, "margin");
  assert.ok(plan.stripHeight > plan.height);
  assert.equal(plan.outputWidth, 1200);
  assert.equal(plan.outputHeight, 900 + plan.stripHeight);
  assert.ok(plan.y >= 900);
  assert.ok(plan.y + plan.height <= plan.outputHeight);
  assert.equal(plan.corners.every(corner=>corner.pass===false), true);
});

test("replanning from the clean original never stacks a second margin strip", ()=>{
  const ctx=imageContext();
  const image=makeImage(1200,900,[22,23,26]);
  fillRect(image, 20, 18, 360, 410, [196,154,72]);
  fillRect(image, 420, 18, 360, 410, [188,148,70]);
  fillRect(image, 820, 18, 360, 410, [200,160,80]);
  fillRect(image, 20, 470, 360, 410, [190,150,74]);
  fillRect(image, 420, 470, 360, 410, [184,146,68]);
  fillRect(image, 820, 470, 360, 410, [198,158,78]);
  const first=ctx.planLogoOnlyPlacement(image, logo);
  const second=ctx.planLogoOnlyPlacement(image, logo);
  assert.deepEqual(
    {mode:first.mode, outputHeight:first.outputHeight, y:first.y, stripHeight:first.stripHeight},
    {mode:second.mode, outputHeight:second.outputHeight, y:second.y, stripHeight:second.stripHeight}
  );
  assert.equal(first.outputHeight, 900 + first.stripHeight);
});

test("manual Move watermark bounds still honor an explicit owner position", ()=>{
  const ctx=imageContext();
  const canvas={width:1000, height:1400};
  const moved=ctx.logoWatermarkBounds(canvas, logo, {x:0.1, y:0.8});
  const auto=ctx.logoWatermarkBounds(canvas, logo, null, {x:40, y:50, width:200, height:200});
  assert.ok(moved.x < 200);
  assert.ok(moved.y > 900);
  assert.equal(auto.x, 40);
  assert.equal(auto.y, 50);
});

test("error comparison filenames and Original-marked photos skip Logo-only downloads", ()=>{
  const ctx=imageContext();
  assert.equal(ctx.isErrorComparisonImageSource("Hyper-Battle-Pre-Errata-Error-Comparison.png"), true);
  assert.equal(ctx.isErrorComparisonImageSource("https://cdn.example/error-comparison/photo.jpg"), true);
  assert.equal(ctx.isErrorComparisonImageSource("https://cdn.example/card.jpg"), false);
  assert.equal(ctx.shouldSkipLogoOnlyDownload("https://cdn.example/original.jpg", "https://cdn.example/original.jpg", {active_variant:"original"}), true);
  assert.equal(ctx.shouldSkipLogoOnlyDownload("https://cdn.example/Hyper-Battle-Pre-Errata-Error-Comparison.png", "https://cdn.example/display.jpg", {active_variant:"watermarked"}), true);
  assert.equal(ctx.shouldSkipLogoOnlyDownload("https://cdn.example/original.jpg", "https://cdn.example/logo.jpg", {active_variant:"watermarked"}), false);
});

test("photo editor, bulk tools and eBay downloads keep Logo-only auto-placement wiring", ()=>{
  const images=readFileSync(new URL("../../dev/src/features/media/images.js", import.meta.url), "utf8");
  const forms=readFileSync(new URL("../../dev/src/features/owner/forms.js", import.meta.url), "utf8");
  const details=readFileSync(new URL("../../dev/src/features/cards/details.js", import.meta.url), "utf8");
  const marketplace=readFileSync(new URL("../../dev/src/features/social/posts-marketplace.js", import.meta.url), "utf8");
  assert.match(images, /planLogoOnlyPlacement/);
  assert.match(images, /applyAutoLogoOnlyWatermark/);
  assert.match(images, /if\(position\)/);
  assert.match(forms, /logoOnlyAutoBoundsForSource/);
  assert.match(forms, /Logo only all photos/);
  assert.match(details, /shouldSkipLogoOnlyDownload/);
  assert.match(details, /isErrorComparisonImageSource/);
  assert.match(marketplace, /useLogoOnlyPhotos:true/);
});
