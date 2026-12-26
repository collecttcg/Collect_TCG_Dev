/** Module: app/startup. Shared dependencies are explicit on appContext. */
export function register(appContext){
function renderAppLoadingState(force=false){
    if(!appContext.view || (!force && appContext.view.children.length)) return;

    appContext.view.innerHTML=`
      <div class="catalogue-load-state" role="status" aria-live="polite">
        <div class="catalogue-load-spinner" aria-hidden="true"></div>
        <strong>Loading collection…</strong>
        <span>Fetching the latest listings.</span>
      </div>
    `;
  }

function renderCatalogueLoadError(){
    if(!appContext.view) return;

    appContext.view.innerHTML=`
      <div class="catalogue-load-state catalogue-load-error" role="alert">
        <div class="empty-icon">!</div>
        <strong>Inventory temporarily unavailable</strong>
        <span>We could not load the catalogue. Your local favorites and settings were not changed.</span>
        <button type="button" class="btn-primary" data-retry-catalogue>Retry</button>
      </div>
    `;
  }

async function reloadCatalogueFromUi(){
    appContext.renderAppLoadingState(true);

    const [cardsResult]=await Promise.all([
      appContext.loadCards(),
      appContext.loadGiveaways(),
      appContext.loadShowcases()
    ]);

    if(!cardsResult){
      appContext.renderCatalogueLoadError();
      return false;
    }

    appContext.router();
    return true;
  }

async function startApp(){
    appContext.renderAppLoadingState();

    // A Card Overview → Post Generator new-tab launch carries only a random
    // handoff nonce in the URL. Before owner-route gating runs, securely obtain
    // the already-authenticated Supabase session from the same-origin opener.
    // Access/refresh tokens are passed only through same-origin postMessage and
    // are never placed in the URL.
    appContext.applyAnalyticsExclusionInstallMarker();

    const ownerPostHandoffRequested=
      appContext.currentRoute()==="fb-tools" && !!appContext.currentOwnerPostHandoffNonce();

    // Restore the browser-persisted Supabase session first. This is the normal
    // path for both refreshes of owner-only pages and same-origin new tabs.
    // Do not mutate the requested hash while authentication is resolving; the
    // central router below is the single fail-closed owner-route gate.
    await appContext.refreshOwnerSession();

    // The explicit same-origin handoff is only a fallback when the new tab did
    // not restore the persisted owner session. Avoid calling setSession with a
    // duplicate refresh token when normal browser session restoration worked.
    let ownerPostHandoffSucceeded=false;
    if(ownerPostHandoffRequested && !appContext.isOwnerMode()){
      ownerPostHandoffSucceeded=await appContext.receiveOwnerPostGeneratorHandoff();
    }

    // Restore/check persistent personal-device exclusion before any analytics
    // event can be recorded, then consume any supplied exclusion link/QR.
    // This grants no Owner Mode permissions. Installed PWAs can arrive with a
    // non-secret insights_excluded marker when browser storage is isolated.
    appContext.applyAnalyticsExclusionInstallMarker();
    await appContext.consumeAnalyticsExclusionLinkIfPresent();
    await appContext.consumeAnalyticsExclusionQrIfPresent();
    appContext.syncAnalyticsExclusionPwaInstallState();

    // Record an anonymous session before the normal Website Visit so
    // later Qualified Views can contribute to Browsing Depth.
    if(!appContext.isOwnerMode() && !appContext.isAnalyticsExcludedDevice() && !appContext.isDevelopmentAnalyticsTestSession()){
      await appContext.recordAnalyticsSession();
      appContext.startSessionDurationTracking();
      appContext.recordWebsiteVisit();
    }

    appContext.openOwnerLoginFromUrl();
    const initialRoute=appContext.currentRoute();
    const directCardEntry=String(initialRoute||"").startsWith("card/");

    // Direct SEO/shared card entries only need the card catalogue before the
    // requested Card Details can render. Giveaways/showcases are unrelated to
    // that first paint, so load them afterward instead of extending the card's
    // loading screen.
    let cardsLoaded=false;
    if(directCardEntry){
      cardsLoaded=await appContext.loadCards();
    }else{
      [cardsLoaded]=await Promise.all([
        appContext.loadCards(),
        appContext.loadGiveaways(),
        appContext.loadShowcases()
      ]);
    }

    if(!cardsLoaded){
      appContext.renderCatalogueLoadError();
      appContext.updateSidebarFooter();
      return;
    }

    // If this was a secure Post Generator handoff, owner mode must still be
    // established here before the first owner-only route render.
    if(ownerPostHandoffSucceeded && !appContext.isOwnerMode()){
      console.warn("Owner Post Generator handoff lost owner state before routing.");
      appContext.showToast("Could not open Post Generator as owner");
      return;
    }

    // Single initial route render. loadCards no longer calls router internally.
    appContext.router();

    if(directCardEntry){
      Promise.allSettled([
        appContext.loadGiveaways(),
        appContext.loadShowcases()
      ]).catch(()=>{});
    }
  }

function collectTcgDevPwaRoot(){
    const path=String(globalThis.location?.pathname||"/");
    if(path==="/Collect_TCG_Dev/dev" || path.startsWith("/Collect_TCG_Dev/dev/")){
      return "/Collect_TCG_Dev/dev/";
    }
    return "/";
  }

  function isStandaloneDisplay(){
    try{
      const media=globalThis.matchMedia || globalThis.window?.matchMedia;
      if(media?.("(display-mode: standalone)")?.matches) return true;
      if(media?.("(display-mode: fullscreen)")?.matches) return true;
    }catch{}
    return globalThis.navigator?.standalone===true;
  }

  function isIosInstallBrowser(){
    const ua=String(globalThis.navigator?.userAgent||"");
    const iOS=/iPad|iPhone|iPod/.test(ua) || (globalThis.navigator?.platform==="MacIntel" && globalThis.navigator?.maxTouchPoints>1);
    const webkit=/WebKit/i.test(ua);
    const otherIosBrowser=/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
    return iOS && webkit && !otherIosBrowser;
  }

  function pwaInstallDismissed(){
    try{return appContext.localStorage.getItem("collect_tcg_pwa_dismissed_v1")==="1";}
    catch{return false;}
  }

  function hidePwaInstallBanner(){
    const banner=appContext.$("pwaInstallBanner");
    if(banner) banner.hidden=true;
  }

  function showPwaInstallBanner(mode){
    if(isStandaloneDisplay() || pwaInstallDismissed()){
      hidePwaInstallBanner();
      return;
    }
    const banner=appContext.$("pwaInstallBanner");
    if(!banner) return;
    banner.dataset.mode=mode;
    const copy=appContext.$("pwaInstallCopy") || banner.querySelector(".pwa-install-copy span");
    const installBtn=appContext.$("pwaInstallBtn");
    if(mode==="ios"){
      if(copy) copy.textContent="Tap Share → Add to Home Screen.";
      if(installBtn) installBtn.textContent="Got it";
    }else{
      if(copy) copy.textContent="Open the catalogue faster from your Home Screen.";
      if(installBtn) installBtn.textContent="Install";
    }
    banner.hidden=false;
  }

async function registerDevServiceWorker(){
    if(!("serviceWorker" in navigator)) return null;
    const root=collectTcgDevPwaRoot();
    try{
      return await navigator.serviceWorker.register(root+"sw.js",{scope:root});
    }catch(error){
      console.warn("Could not register Collect TCG service worker:",error);
      return null;
    }
  }

async function removeLegacyAppRefreshCaches(){
    const root=collectTcgDevPwaRoot();
    const currentWorker=new URL(root+"sw.js",location.origin).href;
    try{
      if("serviceWorker" in navigator){
        const registrations=await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map(registration=>{
          const script=registration.active?.scriptURL || registration.waiting?.scriptURL || registration.installing?.scriptURL || "";
          const scopePath=new URL(registration.scope).pathname;
          if(scopePath.includes("/insights/")) return Promise.resolve();
          if(script===currentWorker) return Promise.resolve();
          if(scopePath===root || scopePath.startsWith(root) || !script){
            return registration.unregister();
          }
          return Promise.resolve();
        }));
      }
    }catch(error){
      console.warn("Could not unregister legacy service worker:",error);
    }

    try{
      if("caches" in window){
        const keys=await caches.keys();
        await Promise.all(keys.filter(key=>{
          if(key.startsWith("collect-tcg-insights-")) return false;
          if(key==="collect-tcg-dev-pwa-2026-12-26-v02") return false;
          return true;
        }).map(key=>caches.delete(key)));
      }
    }catch(error){
      console.warn("Could not clear legacy app caches:",error);
    }
  }

  Object.assign(appContext,{renderAppLoadingState,renderCatalogueLoadError,reloadCatalogueFromUi,startApp,removeLegacyAppRefreshCaches,registerDevServiceWorker,collectTcgDevPwaRoot,isStandaloneDisplay,isIosInstallBrowser,showPwaInstallBanner,hidePwaInstallBanner});
}

/** State and event initialization; called in preserved startup order. */
export function initialize(appContext,runtime){
  appContext.siteLogo = document.querySelector(".shop-logo");

if(appContext.siteLogo){
    appContext.siteLogo.addEventListener("error", ()=>{
      appContext.siteLogo.style.display = "none";
      const logoLink = appContext.siteLogo.closest(".logo-click-target");
      if(logoLink) logoLink.style.display = "none";
    }, { once:true });
  }

appContext.view.addEventListener("click",e=>{
    if(e.target.closest("[data-retry-catalogue]")){
      appContext.reloadCatalogueFromUi();
    }
  });

  appContext.deferredInstallPrompt = null;

if(appContext.isStandaloneDisplay()){
    appContext.hidePwaInstallBanner();
  }else if(appContext.isIosInstallBrowser()){
    appContext.showPwaInstallBanner("ios");
  }

window.addEventListener("beforeinstallprompt",e=>{
    e.preventDefault();
    appContext.deferredInstallPrompt=e;
    appContext.showPwaInstallBanner("android");
  });

appContext.$("pwaInstallDismiss")?.addEventListener("click",()=>{
    appContext.hidePwaInstallBanner();
    try{appContext.localStorage.setItem("collect_tcg_pwa_dismissed_v1","1");}catch{}
  });

appContext.$("pwaInstallBtn")?.addEventListener("click",async()=>{
    const banner=appContext.$("pwaInstallBanner");
    if(banner?.dataset.mode==="ios" || !appContext.deferredInstallPrompt){
      appContext.hidePwaInstallBanner();
      if(banner?.dataset.mode!=="ios"){
        appContext.showToast("Use your browser's Add to Home Screen option");
      }
      return;
    }
    appContext.deferredInstallPrompt.prompt();
    try{await appContext.deferredInstallPrompt.userChoice;}catch{}
    appContext.deferredInstallPrompt=null;
    appContext.hidePwaInstallBanner();
  });

window.addEventListener("appinstalled",()=>{
    appContext.deferredInstallPrompt=null;
    appContext.hidePwaInstallBanner();
  });

try{
    window.matchMedia("(display-mode: standalone)").addEventListener("change",event=>{
      if(event.matches) appContext.hidePwaInstallBanner();
    });
  }catch{}

appContext.setupCardImageRecovery();

appContext.setupMobileMoreMenu();

appContext.setupMobilePullToRefresh();

appContext.removeLegacyAppRefreshCaches().then(()=>appContext.registerDevServiceWorker()).finally(()=>appContext.startApp());
}
