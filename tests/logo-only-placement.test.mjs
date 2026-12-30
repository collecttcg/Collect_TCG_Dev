import test from "node:test";
import assert from "node:assert/strict";
import {register as registerImages, initialize as initializeImages} from "../dev/src/features/media/images.js";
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

function paintCard(image, x, y, w, h){
  fillRect(image, x, y, w, h, [214,186,92]);
  fillRect(image, x+18, y+18, w-36, h-36, [36,92,188]);
  fillRect(image, x+40, y+70, w-80, 70, [220,60,50]);
  fillRect(image, x, y, w, 10, [18,18,20]);
  fillRect(image, x, y+h-10, w, 10, [18,18,20]);
  fillRect(image, x, y, 10, h, [18,18,20]);
  fillRect(image, x+w-10, y, 10, h, [18,18,20]);
}

function addWeaveAndGlare(image){
  for(let y=0; y<image.height; y++){
    for(let x=0; x<image.width; x++){
      const i=(y*image.width+x)*4;
      const weave=((x%6<2)||(y%6<2)) ? 18 : -8;
      const glare=Math.exp(-(((y-image.height*0.72)/180)**2 + ((x-image.width*0.22)/140)**2)) * 90;
      image.data[i]=Math.max(0, Math.min(255, image.data[i] + weave + glare));
      image.data[i+1]=Math.max(0, Math.min(255, image.data[i+1] + weave + glare));
      image.data[i+2]=Math.max(0, Math.min(255, image.data[i+2] + weave + glare));
    }
  }
}

function addWoodGrain(image){
  for(let y=0; y<image.height; y++){
    for(let x=0; x<image.width; x++){
      const i=(y*image.width+x)*4;
      const grain=Math.round(Math.sin(y/7)*10 + Math.sin((x+y)/18)*8);
      image.data[i]=Math.max(0, Math.min(255, image.data[i] + grain));
      image.data[i+1]=Math.max(0, Math.min(255, image.data[i+1] + grain));
      image.data[i+2]=Math.max(0, Math.min(255, image.data[i+2] + grain));
    }
  }
}

function overlaps(plan, x, y, w, h){
  return plan.x < x + w && plan.x + plan.width > x && plan.y < y + h && plan.y + plan.height > y;
}

const logo={width:900,height:900};

test("empty dark-mat corners place the logo in a clear corner without changing dimensions", ()=>{
  const ctx=imageContext();
  const image=makeImage(900,1200,[24,25,28]);
  paintCard(image, 250, 280, 400, 640);
  const plan=ctx.planLogoOnlyPlacement(image, logo);
  assert.equal(plan.mode, "corner");
  assert.equal(plan.stripHeight, 0);
  assert.equal(plan.outputWidth, 900);
  assert.equal(plan.outputHeight, 1200);
  assert.equal(plan.scale, 1);
  assert.equal(overlaps(plan, 250, 280, 400, 640), false);
});

test("textured woven mat with glare still finds an open corner", ()=>{
  const ctx=imageContext();
  const image=makeImage(900,1200,[22,22,24]);
  addWeaveAndGlare(image);
  paintCard(image, 250, 280, 400, 640);
  const plan=ctx.planLogoOnlyPlacement(image, logo);
  assert.equal(plan.mode, "corner");
  assert.equal(plan.outputWidth, 900);
  assert.equal(plan.outputHeight, 1200);
  assert.equal(overlaps(plan, 250, 280, 400, 640), false);
});

test("light desk and warm wood backgrounds place the logo without assuming a black mat", ()=>{
  const ctx=imageContext();
  const light=makeImage(900,1200,[236,236,232]);
  paintCard(light, 250, 280, 400, 640);
  const lightPlan=ctx.planLogoOnlyPlacement(light, logo);
  assert.equal(lightPlan.mode, "corner");
  assert.equal(lightPlan.outputWidth, 900);
  assert.equal(lightPlan.outputHeight, 1200);
  assert.equal(overlaps(lightPlan, 250, 280, 400, 640), false);

  const wood=makeImage(900,1200,[168,122,74]);
  addWoodGrain(wood);
  paintCard(wood, 250, 280, 400, 640);
  const woodPlan=ctx.planLogoOnlyPlacement(wood, logo);
  assert.equal(woodPlan.mode, "corner");
  assert.equal(woodPlan.outputWidth, 900);
  assert.equal(woodPlan.outputHeight, 1200);
  assert.equal(overlaps(woodPlan, 250, 280, 400, 640), false);
});

test("edge-hugging close-ups use the open mat side instead of a poisoned global border sample", ()=>{
  const ctx=imageContext();
  const leftOpen=makeImage(900,1200,[30,30,32]);
  addWeaveAndGlare(leftOpen);
  paintCard(leftOpen, 360, 300, 540, 900);
  const leftPlan=ctx.planLogoOnlyPlacement(leftOpen, logo);
  assert.equal(leftPlan.mode, "corner");
  assert.ok(leftPlan.corner === "tl" || leftPlan.corner === "bl");
  assert.equal(overlaps(leftPlan, 360, 300, 540, 900), false);

  const rightOpen=makeImage(900,1200,[30,30,32]);
  addWeaveAndGlare(rightOpen);
  paintCard(rightOpen, 0, 300, 540, 900);
  const rightPlan=ctx.planLogoOnlyPlacement(rightOpen, logo);
  assert.equal(rightPlan.mode, "corner");
  assert.ok(rightPlan.corner === "tr" || rightPlan.corner === "br");
  assert.equal(overlaps(rightPlan, 0, 300, 540, 900), false);
});

test("logo scales down when the normal size cannot fit a clear corner", ()=>{
  const ctx=imageContext();
  const image=makeImage(900,1200,[28,29,32]);
  paintCard(image, 210, 250, 500, 760);
  const plan=ctx.planLogoOnlyPlacement(image, logo);
  assert.equal(plan.mode, "corner");
  assert.ok(plan.scale <= 1);
  assert.equal(plan.outputWidth, 900);
  assert.equal(plan.outputHeight, 1200);
  assert.equal(overlaps(plan, 210, 250, 500, 760), false);
});

test("occupied corners leave the photo unwatermarked and keep original dimensions", ()=>{
  const ctx=imageContext();
  const image=makeImage(1200,900,[22,23,26]);
  paintCard(image, 20, 18, 360, 410);
  paintCard(image, 420, 18, 360, 410);
  paintCard(image, 820, 18, 360, 410);
  paintCard(image, 20, 470, 360, 410);
  paintCard(image, 420, 470, 360, 410);
  paintCard(image, 820, 470, 360, 410);
  const plan=ctx.planLogoOnlyPlacement(image, logo);
  assert.equal(plan.mode, "none");
  assert.equal(plan.stripHeight, 0);
  assert.equal(plan.outputWidth, 1200);
  assert.equal(plan.outputHeight, 900);
  assert.equal(plan.corners.every(corner=>corner.pass===false), true);
});

test("replanning from the clean original never adds a strip or stacks placement", ()=>{
  const ctx=imageContext();
  const image=makeImage(1200,900,[22,23,26]);
  paintCard(image, 20, 18, 360, 410);
  paintCard(image, 420, 18, 360, 410);
  paintCard(image, 820, 18, 360, 410);
  paintCard(image, 20, 470, 360, 410);
  paintCard(image, 420, 470, 360, 410);
  paintCard(image, 820, 470, 360, 410);
  const first=ctx.planLogoOnlyPlacement(image, logo);
  const second=ctx.planLogoOnlyPlacement(image, logo);
  assert.equal(first.mode, "none");
  assert.deepEqual(
    {mode:first.mode, outputHeight:first.outputHeight, outputWidth:first.outputWidth, stripHeight:first.stripHeight},
    {mode:second.mode, outputHeight:second.outputHeight, outputWidth:second.outputWidth, stripHeight:second.stripHeight}
  );
});

test("manual Move watermark bounds still honor an explicit owner position", ()=>{
  const ctx=imageContext();
  const canvas={width:1000, height:1400};
  const moved=ctx.logoWatermarkBounds(canvas, logo, {x:0.1, y:0.8});
  const auto=ctx.logoWatermarkBounds(canvas, logo, null, {mode:"corner", x:40, y:50, width:200, height:200});
  const skipped=ctx.logoWatermarkBounds(canvas, logo, null, {mode:"none", x:0, y:0, width:0, height:0});
  assert.ok(moved.x < 200);
  assert.ok(moved.y > 900);
  assert.equal(auto.x, 40);
  assert.equal(auto.y, 50);
  assert.ok(skipped.x > 600);
});

test("error comparison filenames and Original-marked photos skip Logo-only downloads", ()=>{
  const ctx=imageContext();
  assert.equal(ctx.isErrorComparisonImageSource("Hyper-Battle-Pre-Errata-Error-Comparison.png"), true);
  assert.equal(ctx.isErrorComparisonImageSource("https://cdn.example/error-comparison/photo.jpg"), true);
  assert.equal(ctx.isErrorComparisonImageSource("https://cdn.example/card.jpg"), false);
  const errorCard={name:"ERROR STRAW HAT CREW",series:"1st Stage",images:["https://cdn.example/front.jpg","https://cdn.example/generic-last.jpg"]};
  assert.equal(ctx.isErrorComparisonImageSource("https://cdn.example/generic-last.jpg", errorCard), true);
  assert.equal(ctx.isErrorComparisonImageSource("https://cdn.example/front.jpg", errorCard), false);
  assert.equal(ctx.isErrorComparisonImageSource("https://cdn.example/generic-last.jpg", {name:"NAMI",series:"1st Stage",images:errorCard.images}), false);
  assert.equal(ctx.shouldSkipLogoOnlyDownload("https://cdn.example/original.jpg", "https://cdn.example/original.jpg", {active_variant:"original"}), true);
  assert.equal(ctx.shouldSkipLogoOnlyDownload("https://cdn.example/Hyper-Battle-Pre-Errata-Error-Comparison.png", "https://cdn.example/display.jpg", {active_variant:"watermarked"}), true);
  assert.equal(ctx.shouldSkipLogoOnlyDownload("https://cdn.example/original.jpg", "https://cdn.example/logo.jpg", {active_variant:"watermarked"}), false);
  const slab={format:"Graded", grading:[{company:"PSA", grade:"10", cert:"156757773"}]};
  assert.equal(ctx.isPsaCertScanImageSource("https://cdn.example/psa-cert-scan.jpg", slab), true);
  assert.equal(ctx.isPsaCertScanImageSource("https://cdn.example/156757773-cert.jpg", slab), true);
  assert.equal(ctx.isPsaCertScanImageSource("https://cdn.example/nami-front.jpg", slab), false);
  assert.equal(ctx.isPsaCertScanImageSource("https://cdn.example/psa-cert-scan.jpg", {format:"Raw", grading:[]}), false);
});

test("photo editor, bulk tools and eBay downloads keep Logo-only auto-placement wiring", ()=>{
  const images=readFileSync(new URL("../dev/src/features/media/images.js", import.meta.url), "utf8");
  const forms=readFileSync(new URL("../dev/src/features/owner/forms.js", import.meta.url), "utf8");
  const details=readFileSync(new URL("../dev/src/features/cards/details.js", import.meta.url), "utf8");
  const marketplace=readFileSync(new URL("../dev/src/features/social/posts-marketplace.js", import.meta.url), "utf8");
  assert.match(images, /planLogoOnlyPlacement/);
  assert.match(images, /applyAutoLogoOnlyWatermark/);
  assert.match(images, /LOGO_ONLY_MIN_SCALE/);
  assert.doesNotMatch(images, /mode === "margin"/);
  assert.doesNotMatch(images, /LOGO_ONLY_MAT_FALLBACK/);
  assert.match(forms, /logoOnlyAutoBoundsForSource/);
  assert.match(forms, /Logo only all photos/);
  assert.match(details, /shouldSkipLogoOnlyDownload/);
  assert.match(marketplace, /useLogoOnlyPhotos:true/);
});
