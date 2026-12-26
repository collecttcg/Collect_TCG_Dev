/* Collect TCG Development service worker.
   Cache names are versioned to the release. HTML navigations bypass the cache
   so availability, sold status and prices are never served stale. Cross-origin
   Supabase, API, auth and mutation requests are never cached. */
const CACHE="collect-tcg-dev-pwa-2026-12-26-v01";
const PRECACHE=[
  "./collect-tcg-manifest.webmanifest",
  "./assets/shop-logo.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-512-maskable.png",
  "./assets/apple-touch-icon.png"
];

function isCacheableStatic(url){
  if(url.origin!==self.location.origin) return false;
  return /\.(?:css|js|png|svg|webp|webmanifest|ico)$/i.test(url.pathname);
}

function isHtmlNavigation(request){
  if(request.mode==="navigate") return true;
  const accept=request.headers.get("accept")||"";
  return request.method==="GET" && accept.includes("text/html");
}

self.addEventListener("install",event=>{
  event.waitUntil(
    caches.open(CACHE).then(cache=>cache.addAll(PRECACHE)).then(()=>self.skipWaiting())
  );
});

self.addEventListener("activate",event=>{
  event.waitUntil(
    caches.keys().then(keys=>Promise.all(
      keys.filter(key=>key.startsWith("collect-tcg-dev-pwa-") && key!==CACHE).map(key=>caches.delete(key))
    )).then(()=>self.clients.claim())
  );
});

self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET" && request.method!=="HEAD") return;

  const url=new URL(request.url);
  // Never cache Supabase, auth, REST, Edge Functions, or any other origin.
  if(url.origin!==self.location.origin) return;
  if(/supabase\.co$/i.test(url.hostname)) return;

  // HTML navigations, including hash-route entry pages, SEO card pages,
  // analytics-exclude pairing links and insights_excluded install markers,
  // always go to the network. Query and hash parameters are never stripped.
  if(isHtmlNavigation(request)) return;

  if(!isCacheableStatic(url)) return;

  event.respondWith(
    caches.open(CACHE).then(async cache=>{
      const cached=await cache.match(request);
      const networked=fetch(request).then(response=>{
        if(response && response.ok && response.type==="basic"){
          cache.put(request,response.clone());
        }
        return response;
      }).catch(()=>cached);
      if(cached){
        networked.catch(()=>{});
        return cached;
      }
      return networked;
    })
  );
});
