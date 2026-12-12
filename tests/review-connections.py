from shutil import which
from playwright.sync_api import sync_playwright
import pathlib
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=which('google-chrome') or which('chromium'),args=['--no-sandbox'])
 for w in (390,1280):
  p=b.new_page(viewport={'width':w,'height':900})
  p.set_content('<main></main>')
  p.add_script_tag(content=pathlib.Path('dev/src/features/content/reviews.js').read_text().replace('export function register','function register'))
  for mode in ['public','expired','recover','network','partial','empty','ok','denied']:
   res=p.evaluate("""async mode=>{
   let calls=0,renew=0;
   const view=document.querySelector('main'),a={view,REVIEW_COUNTRIES:[],publicReviews:[],ownerReviewSubmissions:[],currentRoute:()=>'reviews',isOwnerMode:()=>mode!=='public',escapeHtml:String,$:id=>document.getElementById(id),applyOwnerMode(){},supabaseClient:{from(){return this},select(){return this},order(){return this},range(){return {data:[]}},auth:{async refreshSession(){renew++;return {data:{session:mode!=='expired'}}}},functions:{async invoke(name,{body}){
   if(body.action!=='status')throw Error('unexpected action');
   calls++;
   if(mode==='network')throw Error('offline');
   if(mode==='expired'||mode==='denied'||mode==='recover'&&calls===1)return {error:{context:{status:403}}};
   return {data:{accounts:Array.from({length:mode==='empty'?0:mode==='partial'?3:5},(_,i)=>({account:'collect_tcg_'+(i+1),connected:i!==4}))}}
   }}}};
   register(a);a.loadPublicReviews=a.loadOwnerReviewSubmissions=async()=>{};
   await a.renderReviewsPage();
   const btns=[...view.querySelectorAll('[data-ebay-connect]')];
   return [calls,renew,btns.length,view.innerText.includes('Not connected'),view.innerText.includes('Sign back in'),!!document.getElementById('syncEbayFeedbackDevBtn'),view.innerText.includes('eBay Account Connections'),btns.some(e=>e.getBoundingClientRect().right>innerWidth)]
   }""",mode)
   ok=mode in ['recover','ok']
   assert res==[0 if mode=='public' else 2 if mode in ['recover','denied'] else 1,int(mode in ['recover','denied','expired']),5 if ok else 0,ok,mode in ['expired','denied'],ok,mode!='public',False],(mode,res)
  print(w,'passed')
