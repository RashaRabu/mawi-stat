import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {onRequest} from '../functions/api/stats.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('schema.sql','utf8'))
const env={SYNC_KEY:'z'.repeat(32),DB:{
 prepare(sql){const s=db.prepare(sql); return {bind:(...v)=>Object.assign(()=>s.run(...v),{all:()=>({results:s.all(...v)})}),all:()=>({results:s.all()})}},
 batch:ops=>ops.forEach(f=>f())
}}
globalThis.caches={default:{match(){},put(){}}}
const get=async query=>(await onRequest({env,request:new Request('https://example.org/api/stats?'+query)})).json()
const post=(payload,key=env.SYNC_KEY)=>onRequest({env,request:new Request('https://example.org/api/stats?view=donations',{
  method:'POST',headers:{Authorization:'Bearer '+key},body:JSON.stringify({actor:'Console',name:'.Steve',action:'add',amount:20000,...payload})
})})
const clock=Date.now
let now=Date.parse('2026-01-31T16:59:00Z')
Date.now=()=>now
const player=db.prepare('INSERT INTO players(id,name,updated,kills,deaths,seconds) VALUES(?,?,0,0,0,0)')
for(const name of ['.Steve','Alex','dup','DUP'])player.run(crypto.randomUUID(),name)
assert.equal((await post({},'wrong')).status,401)
for(const amount of [-1,0,1.2,'10000',1000000000])assert.equal((await post({amount})).status,400)
for(const name of ['dup','missing'])assert.equal((await post({name})).status,409)
assert.equal((await post({ref:'WA-ABC'})).status,200)
assert.equal((await post({ref:'wa-abc',name:'Alex'})).status,409)
assert.equal((await post({})).status,409)
now+=120000
assert.equal((await post({amount:100000})).status,200)
assert.equal((await post({amount:200000,name:'Alex'})).status,200)
const board='view=smp&by=donors&me=.Steve'
const hidden=await get(board)
assert.equal(hidden.mine.score,null)
assert.equal(hidden.players[1].donation,null)
assert.equal(hidden.players[1].donor.badge,'Supporter')
assert.doesNotMatch(JSON.stringify(hidden),/120000|200000|WA-ABC|Console/)
assert.equal((await get('player=.Steve')).donor,undefined)
assert.equal((await post({action:'show'})).status,200)
assert.equal((await get('view=smp&player=.Steve')).donor.badge,'Silver Sponsor')
assert.equal((await get(board+'&month=2026-01')).mine.score,20000)
assert.equal((await get(board+'&month=2026-02')).mine.score,100000)
assert.equal((await get(board+'&q=steve')).players[0].position,2)
assert.equal((await post({action:'remove',amount:120001})).status,409)
assert.equal((await post({action:'remove',amount:50000})).status,200)
assert.equal((await get(board)).mine.score,70000)
assert.match(await (await post({action:'history'})).text(),/WA-ABC/)
assert.match(await (await post({action:'check'})).text(),/70.000/)
assert.equal((await post({action:'hide'})).status,200)
assert.equal((await get(board)).mine.score,null)
Date.now=clock
console.log('Donation auth, ledger, privacy, search, WIB rollover and duplicate checks passed')
