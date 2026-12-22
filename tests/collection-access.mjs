import {registerInventoryShell} from '../dev/src/features/inventory/page-shell.js';
import assert from 'node:assert/strict';
import {register as auth} from '../dev/src/services/auth.js';
import {register as filter} from '../dev/src/features/inventory/filtering.js';
import {register as related} from '../dev/src/features/cards/related.js';
import {register as nav} from '../dev/src/app/navigation.js';
import {register as routing} from '../dev/src/app/routing.js';
import {register as repository,initialize} from '../dev/src/features/cards/repository.js';
for(const mobile of [false,true]){
  globalThis.window={matchMedia:q=>({matches:q.includes('max-width')?mobile:!mobile})};
  globalThis.document={querySelectorAll:()=>[],getElementById:()=>null};
  for(const state of ['public','unverified','owner','preview']){
    if(mobile && state==='preview')continue;
    globalThis.location={hash:'#/collection?q=test'};
    const nfs={id:'nfs',name:'Ace',game:'One Piece',availability:'Collection (NFS)'};
    const a={ownerSession:state==='public'?null:{},ownerVerified:['owner','preview'].includes(state),ownerBuyerPreview:state==='preview',
      cards:[nfs],$:()=>null,detailsOverlay:{hidden:true},openOwnerLoginFromUrl(){},view:{classList:{add(){},remove(){}}}};
    for(const register of [auth,filter,related,nav,routing,repository]) register(a);
    initialize(a);
    registerInventoryShell(a);
    const empty=a.inventoryNoResultsHTML({scope:"inventory",activeCount:1});
    assert.equal(empty.includes("#/collection"),state==="owner");
    Object.assign(a,{updateSidebarFooter(){},restoreReturnScrollIfReady(){},renderInventoryPage(scope){a.scope=scope;}});
    const owner=state==='owner';
    assert.equal(a.isLiveLifecycle(nfs),owner);
    assert.equal(a.isLiveLifecycle({...nfs,availability:'Available'}),true);
    assert.equal(a.isLiveLifecycle({...nfs,lifecycle_status:'draft'}),false);
    assert.equal(a.shouldHighlightMore('about'),false);
    assert.equal(a.shouldHighlightMore('collection'),true);
    a.router();
    assert.equal(a.scope,owner?'collection':undefined);
    if(!owner){
      assert.equal(location.hash,'#/inventory');
      assert.deepEqual(a.getRelatedCards({...nfs,id:'source'}),[]);
    }
  }
}
console.log('Collection visibility, route and suggestion checks passed');
