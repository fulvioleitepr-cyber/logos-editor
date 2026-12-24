import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const call=(path='/health',init={})=>worker.fetch(new Request('https://example.test'+path,init));
test('health is read-only and AI disabled',async()=>{const r=await call();assert.equal(r.status,200);assert.equal((await r.json()).contextualAI,false);assert.equal(r.headers.get('cache-control'),'no-store');});
test('official origin allowed',async()=>{const r=await call('/health',{headers:{Origin:'https://fulvioleitepr-cyber.github.io'}});assert.equal(r.headers.get('access-control-allow-origin'),'https://fulvioleitepr-cyber.github.io');});
test('foreign origin rejected',async()=>{const r=await call('/health',{headers:{Origin:'https://evil.test'}});assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-origin'),null);});
test('no document processing',async()=>{assert.equal((await call('/health',{method:'POST',body:'test'})).status,405);assert.equal((await call('/review')).status,404);});
test('preflight permits GET only',async()=>{const headers={Origin:'https://fulvioleitepr-cyber.github.io','Access-Control-Request-Method':'GET'};assert.equal((await call('/health',{method:'OPTIONS',headers})).status,204);headers['Access-Control-Request-Method']='POST';assert.equal((await call('/health',{method:'OPTIONS',headers})).status,405);});
