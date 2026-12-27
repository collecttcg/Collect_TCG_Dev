/** Module: features/media/images. Shared dependencies are explicit on appContext. */
export function register(appContext){
function isNearWhiteBackgroundPixel(r, g, b, a){
    if(a <= 8) return true;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return max >= 236 && min >= 224 && (max - min) <= 24;
  }

function createTransparentWatermarkLogo(source){
    const width = source.naturalWidth || source.width || 0;
    const height = source.naturalHeight || source.height || 0;
    if(!width || !height) return source;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently:true });
    ctx.imageSmoothingEnabled = true;
    if("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, width, height);

    let imageData;
    try{
      imageData = ctx.getImageData(0, 0, width, height);
    }catch(err){
      console.warn("Could not analyse watermark logo background; using the original logo.", err);
      return source;
    }

    const data = imageData.data;
    const total = width * height;
    const visited = new Uint8Array(total);
    const queue = new Uint32Array(total);
    let head = 0;
    let tail = 0;

    function tryEnqueue(x, y){
      if(x < 0 || y < 0 || x >= width || y >= height) return;
      const idx = y * width + x;
      if(visited[idx]) return;
      const offset = idx * 4;
      if(!appContext.isNearWhiteBackgroundPixel(data[offset], data[offset + 1], data[offset + 2], data[offset + 3])) return;
      visited[idx] = 1;
      queue[tail++] = idx;
    }

    for(let x = 0; x < width; x++){
      tryEnqueue(x, 0);
      tryEnqueue(x, height - 1);
    }
    for(let y = 0; y < height; y++){
      tryEnqueue(0, y);
      tryEnqueue(width - 1, y);
    }

    while(head < tail){
      const idx = queue[head++];
      const x = idx % width;
      const y = (idx - x) / width;
      tryEnqueue(x - 1, y);
      tryEnqueue(x + 1, y);
      tryEnqueue(x, y - 1);
      tryEnqueue(x, y + 1);
    }

    for(let idx = 0; idx < total; idx++){
      if(!visited[idx]) continue;
      const offset = idx * 4;
      data[offset + 3] = 0;
    }

    ctx.clearRect(0, 0, width, height);
    ctx.putImageData(imageData, 0, 0);
    return canvas;
  }

function loadWatermarkLogo(){
    if(appContext.watermarkLogoPromise) return appContext.watermarkLogoPromise;

    appContext.watermarkLogoPromise = new Promise((resolve,reject)=>{
      const logo = new Image();
      logo.onload = ()=>{
        try{
          resolve(appContext.createTransparentWatermarkLogo(logo));
        }catch(err){
          console.warn("Could not convert watermark logo to transparency; using the original logo.", err);
          resolve(logo);
        }
      };
      logo.onerror = ()=>{
        appContext.watermarkLogoPromise = null;
        reject(new Error("watermark logo unavailable"));
      };
      logo.src = appContext.CARD_WATERMARK_LOGO;
    });

    return appContext.watermarkLogoPromise;
  }


function loadWebsiteWatermarkBanner(){
    if(appContext.websiteWatermarkBannerPromise) return appContext.websiteWatermarkBannerPromise;

    appContext.websiteWatermarkBannerPromise = new Promise((resolve,reject)=>{
      const banner = new Image();
      banner.onload = ()=>resolve(banner);
      banner.onerror = ()=>{
        appContext.websiteWatermarkBannerPromise = null;
        reject(new Error("website watermark banner unavailable"));
      };
      banner.src = appContext.CARD_WATERMARK_BANNER;
    });

    return appContext.websiteWatermarkBannerPromise;
  }

function createWebsiteWatermarkQrCanvas(text,size=256){
    if(!text || typeof document==="undefined" || typeof QRCode!=="function") return null;

    const holder=document.createElement("div");
    holder.setAttribute("aria-hidden","true");
    holder.style.cssText="position:fixed;left:-10000px;top:-10000px;width:1px;height:1px;overflow:hidden;pointer-events:none;";
    document.body.appendChild(holder);

    try{
      new QRCode(holder,{
        text:String(text),
        width:size,
        height:size,
        colorDark:"#000000",
        colorLight:"#ffffff",
        correctLevel:QRCode.CorrectLevel.M
      });

      const source=holder.querySelector("canvas");
      if(!source) return null;

      const copy=document.createElement("canvas");
      copy.width=source.width;
      copy.height=source.height;
      const copyCtx=copy.getContext("2d");
      if(!copyCtx) return null;
      copyCtx.drawImage(source,0,0);
      return copy;
    }catch(error){
      console.warn("Could not generate website watermark QR code:",error);
      return null;
    }finally{
      holder.remove();
    }
  }

function drawWebsiteWatermarkCta(ctx,banner,bannerX,bannerY,scale){
    // The approved banner artwork contains the previous CTA as pixels. Replace
    // only that text band at render time so the logo, URL treatment, QR frame,
    // decorations, dimensions and responsive placement remain unchanged.
    const sourceX=390;
    const sourceY=35;
    const sourceW=475;
    const sourceH=28;
    const targetY=58;
    const targetH=60;
    const centerX=sourceX+(sourceW/2);
    const centerY=targetY+(targetH/2)+1;
    const label="CHECK FULL INVENTORY";

    ctx.save();
    ctx.imageSmoothingEnabled=true;
    if("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality="high";

    // Reuse the banner's own empty honeycomb texture to erase the baked CTA.
    ctx.drawImage(
      banner,
      sourceX,sourceY,sourceW,sourceH,
      bannerX+sourceX*scale,bannerY+targetY*scale,sourceW*scale,targetH*scale
    );

    const maxWidth=465*scale;
    let fontSize=44*scale;
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.font=`900 ${fontSize}px Impact, "Arial Narrow", "Roboto Condensed", Arial, sans-serif`;
    const measured=Math.max(1,ctx.measureText(label).width);
    if(measured>maxWidth){
      fontSize*=maxWidth/measured;
      ctx.font=`900 ${fontSize}px Impact, "Arial Narrow", "Roboto Condensed", Arial, sans-serif`;
    }
    ctx.shadowColor="rgba(35,18,0,0.82)";
    ctx.shadowBlur=Math.max(1,2*scale);
    ctx.shadowOffsetX=Math.max(1,2*scale);
    ctx.shadowOffsetY=Math.max(1,2*scale);
    ctx.fillStyle="#f3b52c";
    ctx.fillText(label,bannerX+centerX*scale,bannerY+centerY*scale,maxWidth);
    ctx.restore();
  }

function websiteWatermarkBounds(canvas,position){
    // The complete user-approved 1113×242 artwork is rendered as one layer.
    // Only the QR interior is regenerated so the destination remains functional.
    const sourceW=1113;
    const sourceH=242;
    const shortSide=Math.min(canvas.width,canvas.height);
    const margin=Math.max(8,Math.round(shortSide*0.012));
    // Scale the banner smoothly with the photo aspect ratio instead of using
    // a hard landscape breakpoint. Square/portrait photos retain the existing
    // 82% width target; landscape photos progressively shrink to 62% by 5:4
    // (1.25:1) and remain capped there for wider aspect ratios.
    const widthTarget=Math.round(canvas.width*0.82);
    const aspectRatio=canvas.width/canvas.height;
    const landscapeProgress=Math.max(0,Math.min(1,(aspectRatio-1)/0.25));
    const responsiveWidthRatio=0.82-(0.20*landscapeProgress);
    const responsiveWidthTarget=Math.round(canvas.width*responsiveWidthRatio);
    const heightCappedWidth=Math.round(canvas.height*0.24*sourceW/sourceH);
    const bannerWidth=Math.min(
      canvas.width-margin*2,
      Math.max(280,Math.min(widthTarget,responsiveWidthTarget,heightCappedWidth))
    );
    const bannerHeight=Math.round(bannerWidth*sourceH/sourceW);
    const maxX=Math.max(0,canvas.width-bannerWidth);
    const maxY=Math.max(0,canvas.height-bannerHeight);
    return {
      x:position ? Math.round(maxX*Math.max(0,Math.min(1,position.x))) : Math.round(maxX/2),
      y:position ? Math.round(maxY*Math.max(0,Math.min(1,position.y))) : Math.max(margin,maxY-margin),
      width:bannerWidth,
      height:bannerHeight
    };
  }

function drawWebsiteWatermark(ctx,canvas,banner,position){
    const watermarkUrl=appContext.CARD_WATERMARK_URL;
    if(!watermarkUrl || !banner) return;
    const {x:bannerX,y:bannerY,width:bannerWidth,height:bannerHeight}=websiteWatermarkBounds(canvas,position);
    const scale=bannerWidth/1113;

    ctx.save();
    ctx.imageSmoothingEnabled=true;
    if("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality="high";

    ctx.drawImage(banner,bannerX,bannerY,bannerWidth,bannerHeight);
    drawWebsiteWatermarkCta(ctx,banner,bannerX,bannerY,scale);

    const qrCanvas=createWebsiteWatermarkQrCanvas(watermarkUrl,360);
    if(qrCanvas){
      // Approved artwork QR interior: preserve its surrounding gold/black frame.
      const qrX=bannerX+885*scale;
      const qrY=bannerY+27*scale;
      const qrSize=166*scale;
      ctx.fillStyle="#ffffff";
      ctx.fillRect(qrX,qrY,qrSize,qrSize);
      ctx.drawImage(qrCanvas,qrX,qrY,qrSize,qrSize);
    }

    ctx.restore();
  }

const LOGO_ONLY_MAT_FALLBACK = Object.freeze({r:0x1a, g:0x1b, b:0x1e});
  const LOGO_ONLY_CORNER_ORDER = Object.freeze(["tr","tl","br","bl"]);

  function logoOnlyLuma(r, g, b){
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function logoOnlySaturation(r, g, b){
    return Math.max(r, g, b) - Math.min(r, g, b);
  }

  function logoOnlyColorDistance(r, g, b, mat){
    const dr = r - mat.r;
    const dg = g - mat.g;
    const db = b - mat.b;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  }

  function logoOnlyLogoMetrics(width, height, logo){
    const margin = Math.max(12, Math.round(Math.min(width, height) * 0.024));
    const targetWidth = Math.min(420, Math.max(120, Math.round(width * 0.20)));
    const ratio = logo?.naturalHeight && logo?.naturalWidth
      ? logo.naturalHeight / logo.naturalWidth
      : (logo?.height && logo?.width ? logo.height / logo.width : 1);
    const targetHeight = Math.max(1, Math.round(targetWidth * ratio));
    const offsetLeft = Math.max(14, Math.round(targetWidth * 0.10));
    const offsetDown = Math.max(16, Math.round(targetHeight * 0.20));
    return {margin, targetWidth, targetHeight, offsetLeft, offsetDown};
  }

  function logoOnlyCornerBox(width, height, metrics, corner){
    const {margin, targetWidth, targetHeight, offsetLeft, offsetDown} = metrics;
    const rightX = Math.max(margin, width - targetWidth - margin - offsetLeft);
    const leftX = Math.min(Math.max(0, width - targetWidth), margin + offsetLeft);
    const topY = Math.min(Math.max(0, height - targetHeight - margin), margin + offsetDown);
    const bottomY = Math.max(margin, height - targetHeight - margin - offsetDown);
    if(corner === "tr") return {x:rightX, y:topY, width:targetWidth, height:targetHeight, corner};
    if(corner === "tl") return {x:leftX, y:topY, width:targetWidth, height:targetHeight, corner};
    if(corner === "br") return {x:rightX, y:bottomY, width:targetWidth, height:targetHeight, corner};
    return {x:leftX, y:bottomY, width:targetWidth, height:targetHeight, corner};
  }

  function logoOnlyPixel(image, x, y){
    const i = (y * image.width + x) * 4;
    return [image.data[i], image.data[i + 1], image.data[i + 2], image.data[i + 3]];
  }

  function logoOnlyMedian(values){
    if(!values.length) return 0;
    const sorted = values.slice().sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }

  function sampleLogoOnlyMat(image){
    const width = image?.width || 0;
    const height = image?.height || 0;
    const data = image?.data;
    if(!width || !height || !data) {
      return {...LOGO_ONLY_MAT_FALLBACK, luma:logoOnlyLuma(LOGO_ONLY_MAT_FALLBACK.r, LOGO_ONLY_MAT_FALLBACK.g, LOGO_ONLY_MAT_FALLBACK.b), dark:false, count:0};
    }

    const band = Math.max(3, Math.round(Math.min(width, height) * 0.012));
    const reds = [];
    const greens = [];
    const blues = [];
    const lumas = [];
    const consider = (x, y) => {
      const [r, g, b, a] = logoOnlyPixel(image, x, y);
      if(a < 16) return;
      const luma = logoOnlyLuma(r, g, b);
      const sat = logoOnlySaturation(r, g, b);
      if(sat > 38 || luma > 92) return;
      reds.push(r);
      greens.push(g);
      blues.push(b);
      lumas.push(luma);
    };

    for(let y = 0; y < height; y++){
      for(let x = 0; x < band; x++) consider(x, y);
      for(let x = Math.max(band, width - band); x < width; x++) consider(x, y);
    }
    for(let x = band; x < width - band; x++){
      for(let y = 0; y < band; y++) consider(x, y);
      for(let y = Math.max(band, height - band); y < height; y++) consider(x, y);
    }

    if(reds.length < 24){
      return {...LOGO_ONLY_MAT_FALLBACK, luma:logoOnlyLuma(LOGO_ONLY_MAT_FALLBACK.r, LOGO_ONLY_MAT_FALLBACK.g, LOGO_ONLY_MAT_FALLBACK.b), dark:false, count:reds.length};
    }

    const mat = {
      r: Math.round(logoOnlyMedian(reds)),
      g: Math.round(logoOnlyMedian(greens)),
      b: Math.round(logoOnlyMedian(blues)),
      luma: logoOnlyMedian(lumas),
      dark: true,
      count: reds.length
    };
    return mat;
  }

  function sampleLogoOnlyCornerStrip(image, corner, mat){
    const width = image.width;
    const height = image.height;
    const band = Math.max(4, Math.round(Math.min(width, height) * 0.018));
    const spanX = Math.max(band, Math.round(width * 0.18));
    const spanY = Math.max(band, Math.round(height * 0.18));
    const x0 = corner === "tr" || corner === "br" ? width - spanX : 0;
    const x1 = corner === "tr" || corner === "br" ? width : spanX;
    const y0 = corner === "bl" || corner === "br" ? height - spanY : 0;
    const y1 = corner === "bl" || corner === "br" ? height : spanY;
    const reds = [];
    const greens = [];
    const blues = [];
    const lumas = [];
    const grads = [];
    let cardish = 0;
    let total = 0;

    const inOuterStrip = (x, y) => {
      const nearVertical = corner === "tl" || corner === "bl" ? x < band : x >= width - band;
      const nearHorizontal = corner === "tl" || corner === "tr" ? y < band : y >= height - band;
      return nearVertical || nearHorizontal;
    };

    for(let y = y0; y < y1; y++){
      for(let x = x0; x < x1; x++){
        if(!inOuterStrip(x, y)) continue;
        const [r, g, b] = logoOnlyPixel(image, x, y);
        const luma = logoOnlyLuma(r, g, b);
        const sat = logoOnlySaturation(r, g, b);
        total++;
        reds.push(r);
        greens.push(g);
        blues.push(b);
        lumas.push(luma);
        if(x > 0 && y > 0 && x < width - 1 && y < height - 1){
          const [r1, g1, b1] = logoOnlyPixel(image, x + 1, y);
          const [r0, g0, b0] = logoOnlyPixel(image, x - 1, y);
          const [r2, g2, b2] = logoOnlyPixel(image, x, y + 1);
          const [r3, g3, b3] = logoOnlyPixel(image, x, y - 1);
          const gx = logoOnlyLuma(r1, g1, b1) - logoOnlyLuma(r0, g0, b0);
          const gy = logoOnlyLuma(r2, g2, b2) - logoOnlyLuma(r3, g3, b3);
          grads.push(Math.sqrt(gx * gx + gy * gy));
        }
        const dist = logoOnlyColorDistance(r, g, b, mat);
        if(sat > 42 || luma > Math.max(88, mat.luma + 36) || dist > 46) cardish++;
      }
    }

    const local = {
      r: reds.length ? Math.round(logoOnlyMedian(reds)) : mat.r,
      g: greens.length ? Math.round(logoOnlyMedian(greens)) : mat.g,
      b: blues.length ? Math.round(logoOnlyMedian(blues)) : mat.b,
      luma: lumas.length ? logoOnlyMedian(lumas) : mat.luma,
      sat: reds.length ? logoOnlySaturation(logoOnlyMedian(reds), logoOnlyMedian(greens), logoOnlyMedian(blues)) : 0,
      gradP90: grads.length ? grads.slice().sort((a, b) => a - b)[Math.floor(grads.length * 0.9)] : 18,
      cardishRatio: total ? cardish / total : 1,
      count: total
    };
    return local;
  }

  function logoOnlyPixelOccupied(image, x, y, localMat, globalMat){
    const [r, g, b] = logoOnlyPixel(image, x, y);
    const luma = logoOnlyLuma(r, g, b);
    const sat = logoOnlySaturation(r, g, b);
    const localDist = logoOnlyColorDistance(r, g, b, localMat);
    const globalDist = logoOnlyColorDistance(r, g, b, globalMat);
    const lumaTol = Math.max(20, Math.min(34, 16 + Math.abs(localMat.luma) * 0.18));
    const colorTol = Math.max(26, Math.min(44, 22 + localMat.sat * 0.4));

    if(sat > 46 && localDist > 18) return true;
    if(luma > localMat.luma + lumaTol && luma > 54) return true;
    if(localDist > colorTol) return true;
    if(globalMat.dark && globalDist > colorTol + 10 && localDist > colorTol * 0.72 && luma > globalMat.luma + 18) return true;

    if(x > 0 && y > 0 && x < image.width - 1 && y < image.height - 1){
      const [r1, g1, b1] = logoOnlyPixel(image, x + 1, y);
      const [r0, g0, b0] = logoOnlyPixel(image, x - 1, y);
      const [r2, g2, b2] = logoOnlyPixel(image, x, y + 1);
      const [r3, g3, b3] = logoOnlyPixel(image, x, y - 1);
      const gx = logoOnlyLuma(r1, g1, b1) - logoOnlyLuma(r0, g0, b0);
      const gy = logoOnlyLuma(r2, g2, b2) - logoOnlyLuma(r3, g3, b3);
      const grad = Math.sqrt(gx * gx + gy * gy);
      const edgeCut = Math.max(38, (localMat.gradP90 || 18) * 1.85 + 16);
      if(grad > edgeCut && (localDist > 14 || sat > 28 || Math.abs(luma - localMat.luma) > 16)) return true;
    }
    return false;
  }

  function evaluateLogoOnlyCorner(image, metrics, corner, globalMat){
    const box = logoOnlyCornerBox(image.width, image.height, metrics, corner);
    const pad = Math.max(18, Math.round(Math.max(metrics.targetWidth, metrics.targetHeight) * 0.18));
    const x0 = Math.max(0, box.x - pad);
    const y0 = Math.max(0, box.y - pad);
    const x1 = Math.min(image.width, box.x + box.width + pad);
    const y1 = Math.min(image.height, box.y + box.height + pad);
    const local = sampleLogoOnlyCornerStrip(image, corner, globalMat);
    const darkCorner = local.luma <= 84 && local.sat <= 42 && local.cardishRatio <= 0.18;
    if(!darkCorner){
      return {corner, box, pad, pass:false, score:0, occupiedRatio:1, local};
    }

    const width = x1 - x0;
    const height = y1 - y0;
    const occupied = new Uint8Array(Math.max(0, width * height));
    let occupiedCount = 0;
    let deviation = 0;
    let total = 0;

    for(let y = y0; y < y1; y++){
      for(let x = x0; x < x1; x++){
        const idx = (y - y0) * width + (x - x0);
        const [r, g, b] = logoOnlyPixel(image, x, y);
        deviation += logoOnlyColorDistance(r, g, b, local);
        total++;
        if(logoOnlyPixelOccupied(image, x, y, local, globalMat)) occupied[idx] = 1;
      }
    }

    const dilated = new Uint8Array(occupied.length);
    for(let y = 0; y < height; y++){
      for(let x = 0; x < width; x++){
        if(!occupied[y * width + x]) continue;
        for(let oy = -2; oy <= 2; oy++){
          for(let ox = -2; ox <= 2; ox++){
            const nx = x + ox;
            const ny = y + oy;
            if(nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
            dilated[ny * width + nx] = 1;
          }
        }
      }
    }
    for(let i = 0; i < dilated.length; i++) if(dilated[i]) occupiedCount++;

    const occupiedRatio = total ? occupiedCount / total : 1;
    const meanDeviation = total ? deviation / total : 255;
    const pass = occupiedRatio <= 0.0035;
    const score = (1 - occupiedRatio) * 100 - meanDeviation;
    return {corner, box, pad, pass, score, occupiedRatio, meanDeviation, local};
  }

  function planLogoOnlyPlacement(image, logo){
    const width = image?.width || 0;
    const height = image?.height || 0;
    const metrics = logoOnlyLogoMetrics(width, height, logo);
    const mat = sampleLogoOnlyMat(image);
    const corners = LOGO_ONLY_CORNER_ORDER.map(corner => evaluateLogoOnlyCorner(image, metrics, corner, mat));
    const preferred = corners[0];
    const passing = corners.filter(item => item.pass);
    let chosen = null;
    if(preferred?.pass) chosen = preferred;
    else if(passing.length){
      chosen = passing.slice().sort((a, b) => b.score - a.score)[0];
    }

    if(chosen){
      return {
        mode: "corner",
        corner: chosen.corner,
        x: chosen.box.x,
        y: chosen.box.y,
        width: metrics.targetWidth,
        height: metrics.targetHeight,
        stripHeight: 0,
        outputWidth: width,
        outputHeight: height,
        mat,
        corners
      };
    }

    const padY = Math.max(metrics.margin, Math.round(metrics.targetHeight * 0.18));
    const stripHeight = metrics.targetHeight + padY * 2;
    const fill = mat.dark ? {r:mat.r, g:mat.g, b:mat.b} : {...LOGO_ONLY_MAT_FALLBACK};
    const stripBox = logoOnlyCornerBox(width, height, metrics, "tr");
    return {
      mode: "margin",
      corner: "strip",
      x: stripBox.x,
      y: height + padY,
      width: metrics.targetWidth,
      height: metrics.targetHeight,
      stripHeight,
      outputWidth: width,
      outputHeight: height + stripHeight,
      mat: fill,
      corners
    };
  }

  function isErrorComparisonImageSource(source){
    let text = String(source || "");
    try{ text = decodeURIComponent(text); }catch{}
    text = text.toLowerCase();
    return text.includes("error-comparison") || text.includes("hyper-battle-pre-errata-error-comparison");
  }

  function shouldSkipLogoOnlyDownload(source, displayed, variant){
    if(isErrorComparisonImageSource(source) || isErrorComparisonImageSource(displayed)) return true;
    if(variant && variant.active_variant === "original") return true;
    return false;
  }

  function readLogoOnlyImageData(canvas){
    const ctx = canvas.getContext("2d", {willReadFrequently:true, alpha:false});
    if(!ctx) throw new Error("canvas unavailable");
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }

  function applyAutoLogoOnlyWatermark(canvas, logo){
    const image = readLogoOnlyImageData(canvas);
    const plan = planLogoOnlyPlacement(image, logo);
    let output = canvas;
    if(plan.mode === "margin"){
      output = document.createElement("canvas");
      output.width = plan.outputWidth;
      output.height = plan.outputHeight;
      const outCtx = output.getContext("2d", {alpha:false});
      if(!outCtx) throw new Error("canvas unavailable");
      outCtx.fillStyle = `rgb(${plan.mat.r},${plan.mat.g},${plan.mat.b})`;
      outCtx.fillRect(0, 0, output.width, output.height);
      outCtx.drawImage(canvas, 0, 0);
      appContext.drawLogoWatermark(outCtx, output, logo, null, plan);
    }else{
      const ctx = canvas.getContext("2d", {alpha:false});
      appContext.drawLogoWatermark(ctx, canvas, logo, null, plan);
    }
    output.logoOnlyPlacement = plan;
    return output;
  }

  async function logoOnlyAutoBoundsForSource(source, logo, maxDim = 1800){
    const img = appContext.isPendingCardImage(source)
      ? await appContext.loadImageFromDataUrl(source)
      : (await appContext.loadImageElementFromSource(source)).img;
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if(!w || !h) throw new Error("invalid image dimensions");
    if(w > h && w > maxDim){
      h = Math.round(h * maxDim / w);
      w = maxDim;
    }else if(h >= w && h > maxDim){
      w = Math.round(w * maxDim / h);
      h = maxDim;
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", {alpha:false, willReadFrequently:true});
    if(!ctx) throw new Error("canvas unavailable");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return planLogoOnlyPlacement(ctx.getImageData(0, 0, w, h), logo);
  }

function logoWatermarkBounds(canvas, logo, position, autoPlacement){
    const metrics = logoOnlyLogoMetrics(canvas.width, canvas.height, logo);
    const defaultBox = logoOnlyCornerBox(canvas.width, canvas.height, metrics, "tr");
    const maxX = Math.max(0, canvas.width - metrics.targetWidth);
    const maxY = Math.max(0, canvas.height - metrics.targetHeight);
    const clamp = value => Math.max(0, Math.min(1, Number(value) || 0));
    if(position){
      return {
        x: Math.round(maxX * clamp(position.x)),
        y: Math.round(maxY * clamp(position.y)),
        width: metrics.targetWidth,
        height: metrics.targetHeight
      };
    }
    if(autoPlacement && Number.isFinite(autoPlacement.x) && Number.isFinite(autoPlacement.y)){
      return {
        x: Math.round(autoPlacement.x),
        y: Math.round(autoPlacement.y),
        width: autoPlacement.width || metrics.targetWidth,
        height: autoPlacement.height || metrics.targetHeight
      };
    }
    return {
      x: defaultBox.x,
      y: defaultBox.y,
      width: metrics.targetWidth,
      height: metrics.targetHeight
    };
  }

function drawLogoWatermark(ctx, canvas, logo, position, autoPlacement){
    // The watermark logo is preprocessed into a transparent canvas so its white background is removed.
    if(!logo) return;
    const {x, y, width: targetWidth, height: targetHeight} = logoWatermarkBounds(canvas, logo, position, autoPlacement);
    const glowBlur = Math.max(12, Math.round(targetWidth * 0.10));
    const lift = Math.max(3, Math.round(targetWidth * 0.018));

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";

    if("filter" in ctx){
      ctx.filter = `drop-shadow(0 ${lift}px ${glowBlur}px rgba(0,0,0,0.42)) saturate(1.34) contrast(1.12) brightness(1.06)`;
    }else{
      ctx.shadowColor = "rgba(0,0,0,0.42)";
      ctx.shadowBlur = glowBlur;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = lift;
    }

    ctx.globalAlpha = 0.94;
    ctx.drawImage(logo, x, y, targetWidth, targetHeight);

    // Add a subtle second pass so the colors feel more vibrant and the mark pops a little more.
    if("filter" in ctx){
      ctx.filter = "saturate(1.20) contrast(1.04) brightness(1.03)";
    }else{
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    }
    ctx.globalAlpha = 0.28;
    ctx.drawImage(logo, x, y, targetWidth, targetHeight);
    ctx.restore();
  }

function drawWatermark(ctx, canvas, logo, banner, position){
    appContext.drawLogoWatermark(ctx, canvas, logo);
    appContext.drawWebsiteWatermark(ctx, canvas, banner, position);
  }

function shouldApplySoldDownloadWatermark(card){
    return appContext.canonicalAvailability(card?.availability) === "Sold";
  }

async function drawSoldDownloadWatermark(ctx, canvas){
    const ribbonSize = Math.round(Math.min(canvas.width * 0.515, canvas.height * 0.385));
    if(!appContext.soldDownloadRibbonPromise){
      appContext.soldDownloadRibbonPromise = new Promise((resolve,reject)=>{
        const ribbon = new Image();
        ribbon.onload = ()=>resolve(ribbon);
        ribbon.onerror = ()=>{
          appContext.soldDownloadRibbonPromise = null;
          reject(new Error("SOLD ribbon unavailable"));
        };
        ribbon.src = new URL("../../../assets/sold-download-ribbon.png", import.meta.url).href;
      });
    }
    const ribbon = await appContext.soldDownloadRibbonPromise;
    // The red ribbon spans roughly 412 pixels. Include the full shadow in the crop.
    const cropSize = 548;
    const drawSize = ribbonSize * cropSize / 412;
    ctx.drawImage(ribbon, 0, 0, cropSize, cropSize, 0, 0, drawSize, drawSize);
  }

function canvasToBlob(canvas, quality = 0.96, type = "image/jpeg"){
    return new Promise((resolve,reject)=>{
      canvas.toBlob(blob=>{
        if(blob) resolve(blob);
        else reject(new Error("Could not create image blob"));
      }, type, quality);
    });
  }

async function loadImageElementFromSource(src){
    const blob = await appContext.imageSourceToBlob(src);
    const objectUrl = URL.createObjectURL(blob);

    try{
      const img = await new Promise((resolve,reject)=>{
        const image = new Image();
        image.onload = ()=>resolve(image);
        image.onerror = ()=>reject(new Error("Could not decode image"));
        image.src = objectUrl;
      });
      return {img, originalBlob: blob};
    }finally{
      setTimeout(()=>URL.revokeObjectURL(objectUrl), 0);
    }
  }

async function renderSoldDownloadBlob(src, card, maxDim = 2400, quality = 0.96){
    const {img} = await appContext.loadImageElementFromSource(src);

    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if(!w || !h) throw new Error("invalid image dimensions");

    if(w > h && w > maxDim){
      h = Math.round(h * maxDim / w);
      w = maxDim;
    }else if(h >= w && h > maxDim){
      w = Math.round(w * maxDim / h);
      h = maxDim;
    }

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", {alpha:false});
    if(!ctx) throw new Error("canvas unavailable");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0,0,w,h);
    ctx.imageSmoothingEnabled = true;
    if("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);

    if(appContext.shouldApplySoldDownloadWatermark(card)){
      await appContext.drawSoldDownloadWatermark(ctx, canvas);
    }

    return appContext.canvasToBlob(canvas, quality, "image/jpeg");
  }

async function renderCardImage(img, maxDim = 1800, quality = 0.94, applyWatermark = false, position){
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if(!w || !h) throw new Error("invalid image dimensions");

    if(w > h && w > maxDim){
      h = Math.round(h * maxDim / w);
      w = maxDim;
    }else if(h >= w && h > maxDim){
      w = Math.round(w * maxDim / h);
      h = maxDim;
    }

    let canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", {alpha:false, willReadFrequently:true});
    if(!ctx) throw new Error("canvas unavailable");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0,0,w,h);
    ctx.imageSmoothingEnabled = true;
    if("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);

    if(applyWatermark){
      if(!appContext.requireOwner("apply image watermark")){
        throw new Error("Owner login required");
      }

      if(applyWatermark==="website"){
        const banner = await appContext.loadWebsiteWatermarkBanner();
        appContext.drawWebsiteWatermark(ctx, canvas, banner, position);
      }else if(applyWatermark==="logo"){
        const logo = await appContext.loadWatermarkLogo();
        if(position){
          appContext.drawLogoWatermark(ctx, canvas, logo, position);
        }else{
          canvas = appContext.applyAutoLogoOnlyWatermark(canvas, logo);
        }
      }else{
        const [logo,banner] = await Promise.all([
          appContext.loadWatermarkLogo(),
          appContext.loadWebsiteWatermarkBanner()
        ]);
        appContext.drawWatermark(ctx, canvas, logo, banner, position);
      }
    }

    return canvas.toDataURL("image/jpeg", quality);
  }

async function renderWatermarkedImage(img, maxDim = 1800, quality = 0.94){
    return appContext.renderCardImage(img,maxDim,quality,true);
  }

async function rotateCardImageSource(source, quarterTurns = 1, quality = 0.94){
    if(!appContext.requireOwner("rotate card image")) throw new Error("Owner login required");

    const turns=((Number(quarterTurns)||0)%4+4)%4;
    if(turns===0) return source;

    const {img}=await appContext.loadImageElementFromSource(source);
    const sourceW=img.naturalWidth||img.width;
    const sourceH=img.naturalHeight||img.height;
    if(!sourceW || !sourceH) throw new Error("invalid image dimensions");

    const swap=turns%2===1;
    const canvas=document.createElement("canvas");
    canvas.width=swap ? sourceH : sourceW;
    canvas.height=swap ? sourceW : sourceH;

    const ctx=canvas.getContext("2d",{alpha:false});
    if(!ctx) throw new Error("canvas unavailable");

    ctx.fillStyle="#ffffff";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.imageSmoothingEnabled=true;
    if("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality="high";

    ctx.save();
    ctx.translate(canvas.width/2,canvas.height/2);
    ctx.rotate(turns*Math.PI/2);
    ctx.drawImage(img,-sourceW/2,-sourceH/2,sourceW,sourceH);
    ctx.restore();

    return canvas.toDataURL("image/jpeg",quality);
  }

function loadImageFromDataUrl(dataUrl){
    return new Promise((resolve,reject)=>{
      const img = new Image();
      img.onload = ()=>resolve(img);
      img.onerror = ()=>reject(new Error("decode failed"));
      img.src = dataUrl;
    });
  }

function normalizedImageMime(value){
    const mime=String(value||"").trim().toLowerCase();
    return mime==="image/jpg" ? "image/jpeg" : mime;
  }

function imageExtensionMatchesMime(file,mime){
    const ext=String(file?.name||"").split(".").pop()?.toLowerCase()||"";
    const expected={
      "image/jpeg":new Set(["jpg","jpeg"]),
      "image/png":new Set(["png"]),
      "image/webp":new Set(["webp"]),
      "image/gif":new Set(["gif"])
    };
    return !!expected[mime]?.has(ext);
  }

async function verifyImageDecodes(file){
    // MIME and filename are attacker-controlled metadata. Decode the bytes too.
    // createImageBitmap avoids executing active content and works on modern
    // iOS Safari / Android Chrome; Image is a compatibility fallback.
    if(typeof createImageBitmap==="function"){
      const bitmap=await createImageBitmap(file);
      const valid=bitmap.width>0 && bitmap.height>0;
      try{ bitmap.close(); }catch{}
      if(!valid) throw new Error("invalid image dimensions");
      return true;
    }

    const objectUrl=URL.createObjectURL(file);
    try{
      await new Promise((resolve,reject)=>{
        const img=new Image();
        img.onload=()=>img.naturalWidth>0 && img.naturalHeight>0
          ? resolve()
          : reject(new Error("invalid image dimensions"));
        img.onerror=()=>reject(new Error("image decode failed"));
        img.src=objectUrl;
      });
      return true;
    }finally{
      URL.revokeObjectURL(objectUrl);
    }
  }

async function validateOwnerImageFile(file,{
    allowedMimes=appContext.SAFE_GENERIC_IMAGE_MIMES,
    maxBytes=appContext.GENERIC_OWNER_IMAGE_MAX_BYTES
  }={}){
    if(!file) throw new Error("No image selected");
    if(file.size<=0) throw new Error("Image file is empty");
    if(file.size>maxBytes) throw new Error(`Image is too large (max ${Math.round(maxBytes/1024/1024)} MB)`);

    const mime=appContext.normalizedImageMime(file.type);
    if(!allowedMimes.has(mime)) throw new Error("Unsupported image format");
    if(!appContext.imageExtensionMatchesMime(file,mime)) throw new Error("Image filename does not match its format");

    await appContext.verifyImageDecodes(file);
    return mime;
  }

async function resizeImageFile(file, maxDim = 1800, quality = 0.94, applyWatermark = false){
    if(!appContext.requireOwner("process card image")) throw new Error("Owner login required");
    if(!file) throw new Error("no file");
    await appContext.validateOwnerImageFile(file,{
      allowedMimes:appContext.SAFE_CARD_IMAGE_MIMES,
      maxBytes:appContext.CARD_IMAGE_MAX_BYTES
    });

    const dataUrl = await new Promise((resolve,reject)=>{
      const reader = new FileReader();
      reader.onerror = ()=>reject(new Error("read failed"));
      reader.onload = ()=>resolve(reader.result);
      reader.readAsDataURL(file);
    });

    const img = await appContext.loadImageFromDataUrl(dataUrl);
    return appContext.renderCardImage(img, maxDim, quality, applyWatermark);
  }

async function processCardImageUrl(url, maxDim = 1800, quality = 0.94, applyWatermark = false, position){
    if(!appContext.requireOwner("process card image URL")) throw new Error("Owner login required");

    let parsed;
    try{
      parsed = new URL(url, location.href);
      if(!["http:","https:"].includes(parsed.protocol)){
        throw new Error("unsupported URL");
      }
    }catch{
      throw new Error("invalid image URL");
    }

    const response = await appContext.fetch(parsed.href, {
      method:"GET",
      mode:"cors",
      credentials:"omit",
      referrerPolicy:"no-referrer"
    });
    if(!response.ok) throw new Error("image fetch failed");

    const contentType = String(response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if(contentType === "image/svg+xml") throw new Error("unsupported image type");
    if(contentType && !contentType.startsWith("image/") && contentType !== "application/octet-stream"){
      throw new Error("unsupported image type");
    }

    const blob = await response.blob();
    if(blob.size > appContext.CARD_IMAGE_MAX_BYTES) throw new Error("image too large");

    const objectUrl = URL.createObjectURL(blob);
    try{
      const img = await new Promise((resolve,reject)=>{
        const image = new Image();
        image.onload = ()=>resolve(image);
        image.onerror = ()=>reject(new Error("decode failed"));
        image.src = objectUrl;
      });
      return await appContext.renderCardImage(img,maxDim,quality,applyWatermark,position);
    }finally{
      URL.revokeObjectURL(objectUrl);
    }
  }

async function applyWatermarkToCardImageSource(source, maxDim = 1800, quality = 0.94, position){
    if(!appContext.requireOwner("apply image watermark")) throw new Error("Owner login required");

    if(appContext.isPendingCardImage(source)){
      const img=await appContext.loadImageFromDataUrl(source);
      return appContext.renderCardImage(img,maxDim,quality,true,position);
    }

    return appContext.processCardImageUrl(source,maxDim,quality,true,position);
  }

async function applyWebsiteWatermarkToCardImageSource(source, maxDim = 1800, quality = 0.94, position){
    if(!appContext.requireOwner("apply website watermark")) throw new Error("Owner login required");

    if(appContext.isPendingCardImage(source)){
      const img=await appContext.loadImageFromDataUrl(source);
      return appContext.renderCardImage(img,maxDim,quality,"website",position);
    }

    return appContext.processCardImageUrl(source,maxDim,quality,"website",position);
  }

async function applyLogoWatermarkToCardImageSource(source, maxDim = 1800, quality = 0.94, position){
    if(!appContext.requireOwner("apply logo watermark")) throw new Error("Owner login required");

    if(appContext.isPendingCardImage(source)){
      const img=await appContext.loadImageFromDataUrl(source);
      return appContext.renderCardImage(img,maxDim,quality,"logo",position);
    }

    return appContext.processCardImageUrl(source,maxDim,quality,"logo",position);
  }

async function renderLogoOnlyDownloadBlob(source, position, maxDim = 1800, quality = 0.94){
    if(!appContext.requireOwner("download logo-only listing photos")) throw new Error("Owner login required");
    if(appContext.isErrorComparisonImageSource(source)){
      return appContext.imageSourceToBlob(source);
    }
    const dataUrl=await appContext.applyLogoWatermarkToCardImageSource(source,maxDim,quality,position);
    return appContext.dataUrlToImageBlob(dataUrl);
  }

async function watermarkImageUrl(url, maxDim = 1800, quality = 0.94){
    return appContext.processCardImageUrl(url,maxDim,quality,true);
  }

async function applyPsaPrivacyMaskToCardImageSource(source,quality=0.94){
    if(!appContext.requireOwner("hide PSA label information")) throw new Error("Owner login required");

    const img=appContext.isPendingCardImage(source)
      ? await appContext.loadImageFromDataUrl(source)
      : await new Promise(async(resolve,reject)=>{
          try{
            const response=await appContext.fetch(source,{
              method:"GET",mode:"cors",credentials:"omit",referrerPolicy:"no-referrer"
            });
            if(!response.ok) throw new Error("image fetch failed");
            const blob=await response.blob();
            const objectUrl=URL.createObjectURL(blob);
            const image=new Image();
            image.onload=()=>{ URL.revokeObjectURL(objectUrl); resolve(image); };
            image.onerror=()=>{ URL.revokeObjectURL(objectUrl); reject(new Error("decode failed")); };
            image.src=objectUrl;
          }catch(error){ reject(error); }
        });

    const canvas=document.createElement("canvas");
    canvas.width=img.naturalWidth||img.width;
    canvas.height=img.naturalHeight||img.height;

    const ctx=canvas.getContext("2d");
    if(!ctx) throw new Error("canvas unavailable");

    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    ctx.fillStyle="#000";

    for(const mask of appContext.PSA_PRIVACY_MASKS){
      ctx.fillRect(
        Math.round(canvas.width*mask.x),
        Math.round(canvas.height*mask.y),
        Math.round(canvas.width*mask.w),
        Math.round(canvas.height*mask.h)
      );
    }

    return canvas.toDataURL("image/jpeg",quality);
  }

function isPendingCardImage(value){
    return /^data:image\/(?:jpeg|jpg|png|webp);base64,/i.test(String(value||""));
  }

function dataUrlToImageBlob(dataUrl){
    const source=String(dataUrl||"");
    const match=source.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
    if(!match) throw new Error("unsupported processed image");

    const mime=match[1].toLowerCase().replace("image/jpg","image/jpeg");
    const binary=atob(match[2].replace(/\s+/g,""));
    if(binary.length>appContext.CARD_IMAGE_STORAGE_MAX_BYTES) throw new Error("processed image too large");

    const bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
    return new Blob([bytes],{type:mime});
  }

function cardStorageExtensionForMime(mime){
    if(mime==="image/png") return "png";
    if(mime==="image/webp") return "webp";
    return "jpg";
  }

function watermarkRenderStyle(mode){
    return mode==="website" ? "website" : mode==="logo" ? "logo" : mode==="full" ? "full" : "";
  }

function watermarkStyleToSave(mode,active){
    if(active!==true) return null;
    return mode==="website" ? "website" : mode==="logo" ? "logo" : mode==="full" ? "full" : null;
  }

function watermarkModeForSavedPhoto(imageUrl,stored){
    if(!stored || stored.watermarked_url!==imageUrl) return "original";
    return stored.watermark_style==="website" ? "website"
      : stored.watermark_style==="logo" ? "logo"
      : stored.watermark_style==="full" ? "full"
      : "unknown";
  }

function watermarkChoiceLabel(mode){
    return mode==="website" ? "CTA + QR only"
      : mode==="logo" ? "Logo only"
      : mode==="full" ? "Logo + CTA + QR"
      : mode==="unknown" ? "Watermarked"
      : "Original";
  }

function normalizeWatermarkMode(mode){
    if(mode==="website") return "website";
    if(mode==="logo") return "logo";
    if(mode===true || mode==="full") return "full";
    return "original";
  }

async function applyWatermarkStyleToCardImageSource(source, mode, maxDim = 1800, quality = 0.94, position){
    const style=watermarkRenderStyle(mode);
    if(style==="website") return appContext.applyWebsiteWatermarkToCardImageSource(source,maxDim,quality,position);
    if(style==="logo") return appContext.applyLogoWatermarkToCardImageSource(source,maxDim,quality,position);
    if(style==="full") return appContext.applyWatermarkToCardImageSource(source,maxDim,quality,position);
    throw new Error("Unknown watermark style");
  }

async function uploadPendingCardImage(dataUrl,index){
    if(!appContext.requireOwner("upload card image")) throw new Error("Owner login required");

    const blob=appContext.dataUrlToImageBlob(dataUrl);
    const extension=appContext.cardStorageExtensionForMime(blob.type);
    const randomPart=(crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2,12)}`)
      .replace(/[^a-zA-Z0-9-]/g,"");
    const path=`${appContext.ownerSession.user.id}/${Date.now()}-${index+1}-${randomPart}.${extension}`;

    const {error}=await appContext.supabaseClient.storage
      .from(appContext.CARD_IMAGE_STORAGE_BUCKET)
      .upload(path,blob,{
        cacheControl:"31536000",
        upsert:false,
        contentType:blob.type
      });

    if(error){
      console.error("Card image Storage upload error:",error);
      const message=String(error.message||"").toLowerCase();
      if(message.includes("bucket") || message.includes("not found")){
        throw new Error("card-images Storage bucket is not installed");
      }
      if(message.includes("row-level") || message.includes("policy") || message.includes("unauthorized")){
        throw new Error("card-images Storage permission denied");
      }
      throw new Error(`card image upload failed: ${appContext.errorText(error,"unknown Storage error").slice(0,220)}`);
    }

    const {data}=appContext.supabaseClient.storage.from(appContext.CARD_IMAGE_STORAGE_BUCKET).getPublicUrl(path);
    const publicUrl=appContext.safeHttpUrl(data?.publicUrl||"");
    if(!publicUrl){
      await appContext.supabaseClient.storage.from(appContext.CARD_IMAGE_STORAGE_BUCKET).remove([path]);
      throw new Error("card image public URL unavailable");
    }

    return {url:publicUrl,path};
  }

async function removeCardStoragePaths(paths){
    if(!appContext.isOwnerMode()) return false;
    const candidates=new Set((paths||[]).map(String).filter(Boolean));
    if(!candidates.size) return true;

    // V4 image-safety fix: a later UI/metadata error must never remove an
    // image that has already been saved or referenced by a card. Read every
    // relevant page first; if references cannot be checked, retain the files.
    try{
      const protect=url=>candidates.delete(appContext.cardStoragePathFromUrl(url));
      const scan=async(table,columns,order,visit)=>{
        const pageSize=500;
        for(let offset=0;;offset+=pageSize){
          const {data,error}=await appContext.supabaseClient.from(table).select(columns)
            .order(order,{ascending:true}).range(offset,offset+pageSize-1);
          if(error || !Array.isArray(data)) throw error||new Error("Image reference check failed");
          data.forEach(visit);
          if(!candidates.size || data.length<pageSize) return;
        }
      };

      await scan("cards",appContext.thumbnailUrlSupported ? "id,images,thumbnail_url" : "id,images","id",row=>{
        (Array.isArray(row.images)?row.images:[]).forEach(protect);
        if(row.thumbnail_url) protect(row.thumbnail_url);
      });

      if(candidates.size && appContext.cardImageVariantsSupported){
        await scan("card_image_variants","image_key,original_url,watermarked_url","image_key",row=>{
          protect(row.original_url);
          protect(row.watermarked_url);
        });
      }

      if(!candidates.size) return true;
      const {error}=await appContext.supabaseClient.storage.from(appContext.CARD_IMAGE_STORAGE_BUCKET)
        .remove([...candidates]);
      if(error) throw error;
      return true;
    }catch(error){
      console.warn("Image cleanup skipped; files retained for safety:",error);
      return false;
    }
  }

function cardStoragePathFromUrl(value){
    const raw=appContext.safeHttpUrl(value);
    if(!raw || !appContext.ownerSession?.user?.id) return "";

    try{
      const fileUrl=new URL(raw);
      const projectUrl=new URL(window.COLLECT_TCG_SUPABASE_URL);
      if(fileUrl.origin!==projectUrl.origin) return "";

      const prefix=`/storage/v1/object/public/${appContext.CARD_IMAGE_STORAGE_BUCKET}/`;
      if(!fileUrl.pathname.startsWith(prefix)) return "";

      const decoded=decodeURIComponent(fileUrl.pathname.slice(prefix.length));
      const parts=decoded.split("/").filter(Boolean);
      if(parts.length<2 || parts.some(part=>part===".." || part===".")) return "";
      if(parts[0]!==appContext.ownerSession.user.id) return "";
      return parts.join("/");
    }catch{
      return "";
    }
  }

async function prepareCardImagesForStorage(formState,onProgress){
    if(!appContext.requireOwner("save card images")) throw new Error("Owner login required");

    const originalImages=Array.isArray(formState?.images) ? formState.images.slice() : [];
    const cleanSources=Array.isArray(formState?.imageCleanSources)
      ? formState.imageCleanSources.slice(0,originalImages.length)
      : [];
    const watermarkedSources=Array.isArray(formState?.imageWatermarkedSources)
      ? formState.imageWatermarkedSources.slice(0,originalImages.length)
      : [];
    const variantKeys=Array.isArray(formState?.imageVariantKeys)
      ? formState.imageVariantKeys.slice(0,originalImages.length)
      : [];
    const states=Array.isArray(formState?.imageWatermarkStates)
      ? formState.imageWatermarkStates.slice(0,originalImages.length)
      : [];

    const modes=Array.isArray(formState?.imageWatermarkModes)
      ? formState.imageWatermarkModes.slice(0,originalImages.length)
      : [];

    while(cleanSources.length<originalImages.length) cleanSources.push(null);
    while(watermarkedSources.length<originalImages.length) watermarkedSources.push(null);
    while(variantKeys.length<originalImages.length) variantKeys.push(appContext.newCardImageVariantKey());
    while(states.length<originalImages.length) states.push(false);
    while(modes.length<originalImages.length) modes.push("");

    // Every reversible image needs a persistent clean source. For a legacy
    // photo without stored metadata, treat the currently stored image as the
    // clean source. This cannot undo a watermark that was already baked into
    // that legacy file before this feature existed.
    for(let i=0;i<originalImages.length;i++){
      if(!cleanSources[i]) cleanSources[i]=originalImages[i];
    }

    const allSources=[
      ...originalImages,
      ...cleanSources,
      ...watermarkedSources.filter(Boolean)
    ];
    const pendingUnique=[...new Set(allSources.filter(appContext.isPendingCardImage))];

    const uploadedPaths=[];
    const uploadedMap=new Map();
    let uploaded=0;

    try{
      for(let i=0;i<pendingUnique.length;i++){
        const source=pendingUnique[i];
        if(typeof onProgress==="function") onProgress(uploaded,pendingUnique.length);
        const stored=await appContext.uploadPendingCardImage(source,i);
        uploadedPaths.push(stored.path);
        uploadedMap.set(source,stored.url);
        uploaded++;
        if(typeof onProgress==="function") onProgress(uploaded,pendingUnique.length);
      }

      const resolveSource=value=>{
        if(!value) return "";
        return uploadedMap.get(value) || value;
      };

      const resolvedClean=cleanSources.map(resolveSource);
      const resolvedWatermarked=watermarkedSources.map(resolveSource);

      const resultImages=originalImages.map((image,index)=>{
        const active=states[index]===true ? "watermarked" : "original";
        if(active==="watermarked" && resolvedWatermarked[index]){
          return resolvedWatermarked[index];
        }
        return resolvedClean[index] || resolveSource(image);
      });

      const variantRecords=resultImages.map((_,index)=>{
        const active=states[index]===true && Boolean(resolvedWatermarked[index]);
        return {
          image_key:variantKeys[index] || appContext.newCardImageVariantKey(),
          original_url:resolvedClean[index],
          watermarked_url:resolvedWatermarked[index] || "",
          active_variant:active ? "watermarked" : "original",
          watermark_style:watermarkStyleToSave(modes[index],active)
        };
      });

      return {
        images:resultImages,
        originalImages,
        uploadedPaths,
        variantRecords,
        resolvedClean,
        resolvedWatermarked
      };
    }catch(error){
      await appContext.removeCardStoragePaths(uploadedPaths);
      throw error;
    }
  }

async function cleanupRemovedCardStorageImages(originalImages,currentImages,protectedVariantUrls=[]){
    if(!appContext.isOwnerMode()) return false;

    const keep=new Set(
      [...(currentImages||[]),...(protectedVariantUrls||[])]
        .map(appContext.cardStoragePathFromUrl)
        .filter(Boolean)
    );
    const removed=(originalImages||[])
      .map(appContext.cardStoragePathFromUrl)
      .filter(path=>path && !keep.has(path));

    if(!removed.length) return true;
    return appContext.removeCardStoragePaths(removed);
  }

function cardImageStorageErrorText(error){
    const message=String(error?.message||"").toLowerCase();
    if(message.includes("not installed")){
      return "Card image Storage is not installed yet. Run card-images-storage-migration.sql in Supabase, then try again.";
    }
    if(message.includes("permission")){
      return "Card image upload was blocked by Storage security policy. Check the card-images migration and owner login.";
    }
    if(message.includes("too large")){
      return "Processed image is too large for card image Storage.";
    }
    return "Could not upload the card image to Supabase Storage. Nothing was saved.";
  }

function setupCardImageRecovery(){
    const selector = '.listing-card-gallery img.thumb, .related-card-image-wrap img, ' +
      '.detail-slider-image, .detail-thumb-strip img, #imageLightboxImg, .image-lightbox-thumb';
    const states = new WeakMap();
    const fallback = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840" viewBox="0 0 600 840">' +
      '<rect width="600" height="840" fill="#1A1C22"/>' +
      '<text x="300" y="420" fill="#8C8F99" font-family="Arial,sans-serif" font-size="30" text-anchor="middle">Image unavailable</text></svg>'
    );

    document.addEventListener('error',event=>{
      const img = event.target;
      if(!(img instanceof HTMLImageElement) || !img.matches(selector)) return;
      const source = img.getAttribute('src');
      if(!source || source === fallback || !img.isConnected) return;

      let state = states.get(img);
      if(!state || state.source !== source){
        if(state) clearTimeout(state.timer);
        state = {source, retried:false, timer:null};
        states.set(img,state);
      }
      if(state.timer !== null) return;

      // Data/blob images cannot be repaired by another network request.
      const canRetry = /^https?:/i.test(img.src);
      if(!state.retried && canRetry){
        state.retried = true;
        state.timer = setTimeout(()=>{
          state.timer = null;
          // A slider may have moved on or its modal may have been removed.
          if(!img.isConnected || img.getAttribute('src') !== source || states.get(img) !== state) return;
          img.src = source;
        },700);
        return;
      }
      img.src = fallback;
    },true);

    document.addEventListener('load',event=>{
      const img = event.target;
      if(!(img instanceof HTMLImageElement)) return;
      const state = states.get(img);
      if(!state || img.getAttribute('src') === fallback) return;
      clearTimeout(state.timer);
      states.delete(img);
    },true);
  }

  Object.assign(appContext,{isNearWhiteBackgroundPixel,createTransparentWatermarkLogo,loadWatermarkLogo,loadWebsiteWatermarkBanner,drawWebsiteWatermarkCta,websiteWatermarkBounds,logoWatermarkBounds,drawWebsiteWatermark,drawLogoWatermark,drawWatermark,shouldApplySoldDownloadWatermark,drawSoldDownloadWatermark,canvasToBlob,loadImageElementFromSource,renderSoldDownloadBlob,renderCardImage,renderWatermarkedImage,rotateCardImageSource,loadImageFromDataUrl,normalizedImageMime,imageExtensionMatchesMime,verifyImageDecodes,validateOwnerImageFile,resizeImageFile,processCardImageUrl,applyWatermarkToCardImageSource,applyWebsiteWatermarkToCardImageSource,applyLogoWatermarkToCardImageSource,applyWatermarkStyleToCardImageSource,renderLogoOnlyDownloadBlob,watermarkImageUrl,applyPsaPrivacyMaskToCardImageSource,isPendingCardImage,dataUrlToImageBlob,cardStorageExtensionForMime,watermarkRenderStyle,watermarkStyleToSave,watermarkModeForSavedPhoto,watermarkChoiceLabel,normalizeWatermarkMode,uploadPendingCardImage,removeCardStoragePaths,cardStoragePathFromUrl,prepareCardImagesForStorage,cleanupRemovedCardStorageImages,cardImageStorageErrorText,setupCardImageRecovery,planLogoOnlyPlacement,sampleLogoOnlyMat,isErrorComparisonImageSource,shouldSkipLogoOnlyDownload,applyAutoLogoOnlyWatermark,logoOnlyAutoBoundsForSource,logoOnlyLogoMetrics});
}

/** State and event initialization; called in preserved startup order. */
export function initialize(appContext,runtime){
  appContext.SAFE_CARD_IMAGE_MIMES = new Set(["image/jpeg","image/png","image/webp"]);

  appContext.SAFE_GENERIC_IMAGE_MIMES = new Set(["image/jpeg","image/png","image/webp","image/gif"]);

  appContext.GENERIC_OWNER_IMAGE_MAX_BYTES = 5*1024*1024;

  appContext.PSA_PRIVACY_MASKS = [
    // Fixed positions based on the standard PSA slab framing used by Collect TCG.
    // Values are percentages of the full image so resizing preserves placement.
    {x:0.109,y:0.143,w:0.226,h:0.028},
    {x:0.604,y:0.143,w:0.286,h:0.028}
  ];

  appContext.CARD_IMAGE_STORAGE_BUCKET = "card-images";

  appContext.CARD_IMAGE_STORAGE_MAX_BYTES = 20*1024*1024;
}
