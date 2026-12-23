// Owner-supplied counts only. Keep private certs out of public grading JSON.
export function previewPop(app,text){
  if(!app.isOwnerMode()) throw Error("Owner mode required.");
  const updates=new Map();
  const lines=text.trim().split(/\r?\n/);
  for(const [index,line] of lines.entries()){
    if(!line.trim()) continue;
    const cells=line.split(line.includes("\t")?"\t":",").map(s=>s.trim());
    if(!index && /^cert,pop,(pop )?higher$/i.test(cells.join(","))) continue;
    const [cert,pop,higher]=cells;
    if(cells.length!==3 || !/^\d+$/.test(cert) ||
       ![pop,higher].every(v=>/^\d+$/.test(v) && Number.isSafeInteger(Number(v)))){
      throw Error("Row "+(index+1)+" needs cert, POP and Higher as whole numbers without thousands separators.");
    }
    if(updates.has(cert)) throw Error("Duplicate certificate on row "+(index+1)+". Enter each cert once.");
    updates.set(cert,{pop_count:Number(pop),pop_higher:Number(higher)});
  }
  if(!updates.size) throw Error("Enter at least one certificate and both counts.");
  const matched=new Set(), cards=new Map(), rows=[];
  for(const entry of app.psaPopEntries()){
    const change=updates.get(entry.cert);
    if(!change) continue;
    const card=app.getCardById(entry.cardId);
    const grade=card?.grading?.[entry.gradeIndex];
    if(!grade || app.normalizePsaCertInput(grade.cert)!==entry.cert) throw Error("Listing changed. Reload and retry.");
    matched.add(entry.cert);
    if(!cards.has(card.id)) cards.set(card.id,{card,changes:new Map()});
    cards.get(card.id).changes.set(entry.gradeIndex,change);
    rows.push([entry.cardName+" · PSA "+grade.grade,entry.cert,
      (entry.pop??"—")+" → "+change.pop_count,(entry.higher??"—")+" → "+change.pop_higher]);
  }
  for(const cert of updates.keys()) if(!matched.has(cert)) throw Error("No PSA listing matches cert "+cert+". Check the number and any leading zeros.");
  return {cards,rows};
}

export async function savePop(app,plan,active){
  if(!active() || !app.isOwnerMode()) throw Error("Owner mode required.");
  const {data,error}=await app.supabaseClient.rpc("get_owner_cards").select("id,grading,grading_private,updated_at").in("id",[...plan.cards.keys()]);
  if(error || !Array.isArray(data)) throw Error("Could not verify current listings. No changes saved.");
  const fresh=new Map(data.map(row=>[row.id,row]));
  let saved=0;
  for(const [id,{card,changes}] of plan.cards){
    if(!active() || !app.isOwnerMode()) break;
    const row=fresh.get(id);
    if(!row?.updated_at || !Array.isArray(row.grading) || app.getCardById(id)!==card) continue;
    const same=[...changes.keys()].every(i=>{
      const old=card.grading[i], current=row.grading[i];
      return current && String(current.company).trim().toUpperCase()==="PSA" &&
        app.normalizePsaCertInput(row.grading_private?.[i]?.cert)===app.normalizePsaCertInput(old.cert) &&
        ["grade","pop_count","pop_higher","pop_updated_at"].every(k=>(current[k]??null)===(old[k]??null));
    });
    if(!same) continue;
    const stamp=new Date().toISOString();
    const apply=(grade,i)=>changes.has(i)?{...grade,...changes.get(i),pop_updated_at:stamp}:grade;
    const grading=row.grading.map(apply);
    try{
      const result=await app.supabaseClient.from("cards").update({grading,updated_at:stamp})
        .eq("id",id).eq("updated_at",row.updated_at).eq("grading",JSON.stringify(row.grading))
        .select("id,updated_at").maybeSingle();
      if(result.error || result.data?.id!==id) continue;
      saved++;
      if(app.isOwnerMode() && app.getCardById(id)===card){
        app.replaceCardInMemory({...card,grading:card.grading.map(apply),updated_at:result.data.updated_at});
      }
    }catch{ break; }
  }
  return saved;
}

export function mountPopEntry(app){
  const panel=app.view.querySelector("[data-pop-entry]");
  if(!panel || !app.isOwnerMode()) return;
  const input=panel.querySelector("textarea"), review=panel.querySelector("[data-review]");
  const save=panel.querySelector("[data-save]"), output=panel.querySelector("[role=status]");
  let plan=null;
  function reset(){
    plan=null;
    save.hidden=true;
    save.disabled=true;
    output.replaceChildren();
  }
  reset();
  input.addEventListener("input",reset);
  app.view.querySelectorAll("[data-enter-pop]").forEach(button=>button.addEventListener("click",()=>{
    if(!app.isOwnerMode() || input.disabled) return;
    reset();
    const cert=button.dataset.enterPop;
    input.value+=(input.value.trim()?"\n":"")+cert+",";
    input.focus();
    input.setSelectionRange(input.value.length,input.value.length);
    input.scrollIntoView({block:"center"});
  }));
  review.onclick=()=>{
    reset();
    try{
      plan=previewPop(app,input.value);
      output.textContent=plan.cards.size+" listing(s) matched. Review POP and Higher before saving.";
      for(const [name,cert,pop,higher] of plan.rows){
        const row=document.createElement("p");
        row.textContent=name+" · "+cert+" · POP "+pop+" · Higher "+higher;
        output.append(row);
      }
      save.hidden=false;
      save.disabled=false;
    }catch(err){ output.textContent=err.message; }
  };
  save.onclick=async()=>{
    if(!plan || save.disabled || !app.isOwnerMode()) return;
    const current=plan;
    reset();
    input.disabled=review.disabled=true;
    output.textContent="Saving…";
    try{
      const saved=await savePop(app,current,()=>panel.isConnected);
      if(!panel.isConnected || !app.isOwnerMode()) return;
      if(saved===current.cards.size){
        app.renderBulkPsaPopPage();
        app.showToast("POP saved for "+saved+" listing(s)");
      }else output.textContent=saved+" of "+current.cards.size+" listings confirmed. Reload and review before retrying.";
    }catch{ output.textContent="Could not verify or save listings. Reload and try again."; }
    finally{ input.disabled=review.disabled=false; }
  };
}
