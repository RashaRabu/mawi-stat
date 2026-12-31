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

// Store API: only publish display fields, use the current team, preserve missing
// placeholders on partial scans and keep total votes apart from monthly values.
const smp=async path=>call('?view=smp&'+path)
assert.equal((await post([{...a,monthlyVotes:1}])).status,400)
assert.equal((await post([{...a,skin:'https://example.net/fake'}])).status,400)
assert.equal((await post([{...a,updated:4,team:'Peach',platform:'Bedrock',rank:'mawi',votes:13,voteMonth:'2026-11',monthlyVotes:11}])).status,204)
const sample=await (await smp('search=aw')).json()
assert.equal(sample.players[0].team,'Peach')
assert.equal(sample.players[0].platform,'Bedrock')
assert.equal(sample.players[0].points,100)
assert.equal('id' in sample.players[0],false)
await post([{...a,updated:5,team:'',votes:15,voteMonth:'2026-12',monthlyVotes:2}])
await post([{...a,updated:4,team:'Stale',votes:17}])
await post([{...a,updated:6,team:null}])
const cleared=await (await smp('player=MAWI')).json()
assert.equal(cleared.team,'')
assert.equal(cleared.votes,15)
assert.equal(cleared.rank,'mawi')
assert.equal((await (await smp('by=votes&month=2026-11')).json()).players[0].monthlyVotes,11)
assert.equal((await (await smp('by=votes&month=2026-12')).json()).players[0].monthlyVotes,2)
assert.equal((await smp('by=votes&month=2026-15')).status,400)
assert.equal((await smp('player=unknown')).status,404)
assert.equal((await smp('search=')).status,400)
assert.equal((await smp('skin=unknown')).status,404)
assert.equal((await smp('skin=Mawi')).status,200)
await post([{...a,updated:7,skin:'a'.repeat(64)}])
assert.deepEqual(await (await smp('skin=Mawi')).json(),{skin:'a'.repeat(64)})
assert.equal((await (await smp('player=Mawi')).json()).skinLookup,false)
console.log('SMP OK: team updates, profile, search, points, votes')

// A full cache window serves multiple categories without touching D1 again.
const cache=new Map()
globalThis.caches={default:{
  match:key=>cache.get(key.url)?.clone(),
  put:(key,value)=>cache.set(key.url,value)
}}
db.exec("BEGIN")
const insert=db.prepare("INSERT INTO players(id,name,updated,kills,deaths,seconds,money,shards) VALUES(?,?,1,?,1,20000,10,10)")
for(let i=0;i<9998;i++) insert.run(crypto.randomUUID(),'User'+i,i)
db.exec("COMMIT")
const second=await (await call('?by=kills&page=2')).json()
assert.equal(second.total,10000)
assert.equal(second.players[0].kills,9972)
const cached=[...cache.values()][0]
const stored=await cached.clone().json()
assert.equal(stored.boards.kills.length,10000)
assert.equal(stored.rows[stored.boards.kills[0]].places.kills,1)
assert.equal((await (await smp('by=overall')).json()).players.length,25)
assert.equal((await (await smp('search=User123')).json()).players[0].name,'User123')
db.close()
assert.equal((await (await call('?by=seconds')).json()).total,10000)
assert.equal((await (await call('?player=user9997')).json()).places.kills,1)
console.log('Ranking OK: 10000 profiles, cached pagination and lookup')

// Skin requests don't expose the UUID and never resolve offline names to strangers.
const {identity,resolveSkin,platformFor}=await import('./skins.js')
const origin='https://shop.example.org'
const originalFetch=globalThis.fetch
let requests=0
const texture='b'.repeat(64)
const bed={id:'00000000-0000-0000-0009-000000000001',platform:null}
const online={id:crypto.randomUUID(),platform:'Java'}
const profile=online.id.replaceAll('-','')
const textureData=url=>btoa(JSON.stringify({textures:{SKIN:{url}}}))
let javaUrl='http://textures.minecraft.net/texture/'+texture
globalThis.fetch=async (url,options)=>{
  assert.equal(options.redirect,"manual")
  requests++
  if(url.endsWith(profile))return Response.json({id:profile,properties:[{name:'textures',value:textureData(javaUrl)}]})
  return Response.json({hash:'c'.repeat(64),texture_id:texture})
}
const load=async p=>(await resolveSkin(origin,p)).json()
assert.equal(platformFor(bed),'Bedrock')
assert.equal(platformFor({...online,name:'Player1',platform:null}),'Java')
assert.equal(platformFor({...online,name:'.Player1',platform:null}),null)
assert.equal(platformFor({...online,platform:'Bedrock'}),'Bedrock')
assert.equal(identity(bed).id,'2533274790395905')
assert.deepEqual(await load({...bed,skin:'a'.repeat(64)}),{skin:'a'.repeat(64)})
assert.deepEqual(await load({id:'12345678-1234-3000-b000-000000000001'}),{skin:null})
assert.equal(requests,0)
assert.deepEqual(await load(bed),{skin:texture})
assert.deepEqual(await load(bed),{skin:texture})
assert.deepEqual(await load(online),{skin:texture})
assert.equal(requests,2)
cache.clear()
javaUrl='https://evil.example/'+texture
assert.deepEqual(await load(online),{skin:null,issue:'unavailable'})
cache.clear()
globalThis.fetch=async()=>{throw Error('timeout')}
assert.deepEqual(await load(bed),{skin:null,issue:'fetch-failed'})
globalThis.fetch=originalFetch
console.log('Skin OK: server priority, offline UUIDs, Floodgate, Mojang, validation, cache and failures')
