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
async function call(path='',rows){
 const jobs=[]
 const opts=rows?{method:'POST',headers:{Authorization:'Bearer '+env.SYNC_KEY},body:JSON.stringify(rows)}:{}
 const r=await onRequest({env,request:new Request('https://example.org/api/stats?view=smp&'+path,opts),waitUntil:t=>jobs.push(t)})
 await Promise.all(jobs)
 return rows?r.status:r.json()
}
let time=Date.parse('2026-01-31T16:59:00Z')
const clock=Date.now
Date.now=()=>time
const a={id:crypto.randomUUID(),name:'Demo',updated:time,firstJoin:time-50*86400000,streak:2,bestStreak:3,kills:12,deaths:4,seconds:9000,money:180,shards:45,votes:20,team:'SMP'}
const b={...a,name:'Alex',id:crypto.randomUUID(),team:'ABC'}
assert.equal(await call('',[a,b]),204)
assert.equal((await call()).updated,time)
time+=120000
const up={...a,updated:time,streak:4,bestStreak:4,money:200,shards:25,kills:14,seconds:9100}
const c={...b,id:crypto.randomUUID(),name:'New',deaths:0,firstJoin:time-2000,updated:time,kills:1,streak:0,bestStreak:0,seconds:2}
assert.equal(await call('',[up,c]),204)
assert.equal(await call('',[a]),204)
assert.equal(await call('',[{...up,bestStreak:2}]),400)
let result=await call('summary=1&by=money&me=Alex&q=New')
assert.equal(result.mine.position,2)
assert.equal(result.mine.target.score,200)
assert.equal(result.updated,time)
assert.equal('summary' in result,false)
assert.equal((await call('by=teams&me=Demo')).mine.name,'SMP')
let player=await call('player=Demo')
assert.equal(player.bestStreak,4)
assert.equal('wrapped' in player,false)
assert.equal('month' in player,false)
time+=86400000
assert.equal(await call('',[{...up,updated:time,streak:0,deaths:5,kills:15}]),204)
result=await call('by=teams')
assert.equal(result.updated,time)
player=await call('player=Demo')
assert.equal(player.streak,0)
assert.equal(player.bestStreak,4)
assert.ok(!JSON.stringify(result).includes(a.id))
console.log('Last sync, streaks, race and replay checks passed')

const late={...b,id:crypto.randomUUID(),name:'Late',updated:time,shards:null}
assert.equal(await call('',[late]),204)
for(const [i,n] of [20000,20100].entries())assert.equal(await call('',[{...late,updated:time+i+1,shards:n}]),204)
assert.equal((await call('player=Late')).shards,20100)
db.close()
Date.now=clock
