import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const call=(path='/health',init={})=>worker.fetch(new Request('https://example.test'+path,init));
test('health is read-only and AI disabled',async()=>{const r=await call();assert.equal(r.status,200);assert.equal((await r.json()).contextualAI,false);assert.equal(r.headers.get('cache-control'),'no-store');});
test('official origin allowed',async()=>{const r=await call('/health',{headers:{Origin:'https://fulvioleitepr-cyber.github.io'}});assert.equal(r.headers.get('access-control-allow-origin'),'https://fulvioleitepr-cyber.github.io');});
test('foreign origin rejected',async()=>{const r=await call('/health',{headers:{Origin:'https://evil.test'}});assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-origin'),null);});
test('no document processing',async()=>{assert.equal((await call('/health',{method:'POST',body:'test'})).status,405);assert.equal((await call('/review')).status,404);});
test('preflight permits GET only',async()=>{const headers={Origin:'https://fulvioleitepr-cyber.github.io','Access-Control-Request-Method':'GET'};assert.equal((await call('/health',{method:'OPTIONS',headers})).status,204);headers['Access-Control-Request-Method']='POST';assert.equal((await call('/health',{method:'OPTIONS',headers})).status,405);});
test('health schema and response content type',async()=>{
 const r=await call(); assert.equal(r.headers.get('content-type'),'application/json; charset=utf-8');
 assert.deepEqual(await r.json(),{service:'logos-backend',status:'ok',apiVersion:1,contextualAI:false});
});
test('CORS is not credentials and denies lookalike origins',async()=>{
 for(const origin of ['null','https://fulvioleitepr-cyber.github.io.evil.test','http://fulvioleitepr-cyber.github.io']){
  const r=await call('/health',{headers:{Origin:origin}});assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-origin'),null);
 }
 const r=await call('/health',{headers:{Origin:'https://fulvioleitepr-cyber.github.io'}});
 assert.equal(r.headers.get('access-control-allow-credentials'),null);
 assert.equal(r.headers.get('vary'),'Origin');
});
test('all other methods and routes are closed',async()=>{
 for(const method of ['POST','PUT','PATCH','DELETE','HEAD']) assert.equal((await call('/health',{method})).status,405);
 for(const path of ['/','/review','/v1/review','/health/']) assert.equal((await call(path)).status,404);
});


test('preflight rejects missing origin and headers that imply document or credential transmission',async()=>{
 const method='Access-Control-Request-Method',requested='Access-Control-Request-Headers';
 for(const headers of [{[method]:'GET'},{Origin:'https://fulvioleitepr-cyber.github.io',[method]:'GET',[requested]:'authorization, content-type'}]){
  const r=await call('/health',{method:'OPTIONS',headers});
  assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-headers'),null);assert.equal(r.headers.get('access-control-allow-credentials'),null);
 }
});
