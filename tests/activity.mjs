import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {onRequest} from '../functions/api/stats.js'
import {periods} from '../activity.js'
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
assert.equal((await call('summary=1')).summary.report.kills,0)
time+=120000
assert.equal(periods().day,'d2026-02-01')
assert.equal(periods().week,'w2026-01-26')
const up={...a,updated:time,streak:4,bestStreak:4,money:200,shards:25,kills:14,seconds:9100}
const c={...b,id:crypto.randomUUID(),name:'New',deaths:0,firstJoin:time-2000,updated:time,kills:1,streak:0,bestStreak:0,seconds:2}
assert.equal(await call('',[up,c]),204)
assert.equal(await call('',[a]),204)
assert.equal(await call('',[{...up,bestStreak:2}]),400)
let result=await call('summary=1&by=money&me=Alex&q=New')
assert.equal(result.mine.position,2)
assert.equal(result.mine.target.score,200)
assert.deepEqual(result.summary.report,{kills:3,deaths:0,money:560,joined:1,active:2})
assert.equal(result.summary.gainers[0].value,20)
assert.equal(result.summary.gainers[1].value,0)
assert.equal((await call('by=teams&me=Demo')).mine.name,'SMP')
let player=await call('player=Demo')
assert.equal(player.bestStreak,4)
assert.equal('wrapped' in player,false)
assert.equal('month' in player,false)
assert.deepEqual(Object.keys(result.summary.periods).sort(),['day','lastWeek','week'])
time+=86400000
assert.equal(periods().week,'w2026-02-02')
assert.equal(await call('',[{...up,updated:time,streak:0,deaths:5,kills:15}]),204)
result=await call('summary=1')
assert.equal(result.summary.previous[0].value,2)
assert.equal(result.summary.champions[0].value,1)
assert.equal(result.summary.report.deaths,1)
assert.equal(result.summary.report.joined,0)
player=await call('player=Demo')
assert.equal(player.streak,0)
assert.equal(player.bestStreak,4)
assert.equal(db.prepare("SELECT count(*) n FROM activity_start WHERE period LIKE 'm%'").get().n,0)
assert.ok(!JSON.stringify(result).includes(a.id))
console.log('WIB rollovers, net gains, report, champions, streaks, race and replay checks passed')

const late={...b,id:crypto.randomUUID(),name:'Late',updated:time,shards:null}
assert.equal(await call('',[late]),204)
for(const [i,n] of [20000,20100].entries())assert.equal(await call('',[{...late,updated:time+i+1,shards:n}]),204)
assert.equal((await call('summary=1')).summary.gainers.find(g=>g.key==='shards').value,100)
db.close()
Date.now=clock
