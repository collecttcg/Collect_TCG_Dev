import test from 'node:test';
import assert from 'node:assert/strict';
import {previewPop,savePop} from '../dev/src/features/owner/psa-entry.js';
import {register} from '../dev/src/features/owner/psa.js';
function fixture(){
  const cards=['a','b'].map(id=>({id,name:'Example',grading:[{company:'PSA',grade:'10',cert:'00123',pop_count:32,pop_higher:1},{company:'PSA',grade:'9',cert:'987',pop_count:8}]}));
  const app={cards,isOwnerMode:()=>true,getCardById:id=>cards.find(c=>c.id===id),replaceCardInMemory:c=>cards[cards.findIndex(x=>x.id===c.id)]=c};
  register(app);
  const rows=cards.map(c=>({id:c.id,updated_at:'original',grading:c.grading.map(({cert,...g})=>g),grading_private:c.grading.map(({cert})=>({cert}))}));
  const writes=[];
  app.supabaseClient={rpc:()=>({select:()=>({in:()=>({data:rows})})}),from:()=>({update:payload=>{
    writes.push(payload);
    const filters={};
    return {eq(k,v){filters[k]=v;return this;},select(){return this;},maybeSingle(){assert.ok(filters.grading);assert.equal(filters.updated_at,'original');return {data:{id:filters.id,updated_at:payload.updated_at}};}};
  }})};
  return {app,rows,writes};
}
test('two certs across repeated listings, one write per card, no cert disclosure',async()=>{
  const {app,writes}=fixture();
  const plan=previewPop(app,'Cert,POP,Higher\n00123,42,0\n987\t9\t43');
  assert.equal(plan.rows.length,4);
  assert.equal(writes.length,0);
  assert.equal(await savePop(app,plan,()=>true),2);
  assert.equal(writes.length,2);
  assert.doesNotMatch(JSON.stringify(writes),/"cert"/);
  assert.equal(app.cards[1].grading[0].cert,'00123');
  assert.equal(app.cards[0].grading[0].pop_higher,0);
  assert.equal(app.cards[1].grading[1].pop_count,9);
});
test('reject incomplete, duplicate, unknown and invalid rows and lost owner access',async()=>{
  const {app,writes}=fixture();
  for(const s of ['', '00123,2,','00123,1,0\n00123,3,0','987,2,3\n777,2,1','00123,-1,0','00123,2.3,1','00123,1,234,0'])assert.throws(()=>previewPop(app,s));
  const plan=previewPop(app,'987,0,0');
  app.isOwnerMode=()=>false;
  assert.throws(()=>previewPop(app,'987,0,0'));
  await assert.rejects(savePop(app,plan,()=>true));
  assert.equal(writes.length,0);
});
test('stale certificate, mismatched counts and failed updates leave previous counts intact',async()=>{
  const {app,rows,writes}=fixture();
  const plan=previewPop(app,'00123,45,0');
  rows[0].grading_private[0].cert='333';
  rows[1].grading[0].pop_count=87;
  assert.equal(await savePop(app,plan,()=>true),0);
  assert.equal(writes.length,0);
  rows[1].grading[0].pop_count=32;
  app.supabaseClient.from=()=>{throw Error('offline')};
  assert.equal(await savePop(app,plan,()=>true),0);
  assert.equal(app.cards[1].grading[0].pop_count,32);
});
