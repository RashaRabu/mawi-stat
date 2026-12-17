import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {onRequest} from './functions/api/stats.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('schema.sql','utf8'))
const env={SYNC_KEY:'x'.repeat(32),DB:{
 prepare(sql){const s=db.prepare(sql); return {bind:(...v)=>()=>s.run(...v),all:()=>({results:s.all()})}},
 batch:ops=>ops.forEach(f=>f())
}}
globalThis.caches={default:{match(){},put(){}}}
const call=(path='',opts={})=>onRequest({env,request:new Request('https://example.org/api/stats'+path,opts),waitUntil(){}})
const post=rows=>call('',{method:'POST',headers:{Authorization:'Bearer '+env.SYNC_KEY},body:JSON.stringify(rows)})
const a={id:crypto.randomUUID(),name:'Mawi',updated:1,kills:8,deaths:0,seconds:18000,money:400,shards:52}
const b={...a,id:crypto.randomUUID(),name:'Beta',shards:51}
assert.equal((await call('',{method:'POST'})).status,401)
assert.equal((await post([{...a,shards:'5K'}])).status,400)
assert.equal((await post([a,b])).status,204)
await post([{...a,updated:3,shards:null}])
await post([{...a,updated:2,shards:1}])
const top=await (await call()).json()
assert.equal(top.players[0].overall,10000)
assert.equal(top.players[0].shards,52)
assert.equal(top.players[1].places.kills,1)
assert.equal((await (await call('?player=mawi')).json()).kd,8)
assert.equal((await (await call('?by=spawners')).json()).total,0)
assert.equal((await call('?player=no')).status,404)
console.log('OK')
