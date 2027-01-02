import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {onRequest} from './functions/api/stats.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('schema.sql','utf8'))
const env={SYNC_KEY:'x'.repeat(32),DB:{
 prepare(sql){const s=db.prepare(sql); return {bind:(...v)=>Object.assign(()=>s.run(...v),{all:()=>({results:s.all(...v)})}),all:()=>({results:s.all()})}},
 batch:ops=>ops.forEach(f=>f())
}}
globalThis.caches={default:{match(){},put(){}}}
const call=async(path='',opts={})=>{
 const jobs=[]
 const response=await onRequest({env,request:new Request('https://example.org/api/stats'+path,opts),waitUntil:task=>jobs.push(task)})
 await Promise.all(jobs)
 return response
}
const post=rows=>call('',{method:'POST',headers:{Authorization:'Bearer '+env.SYNC_KEY},body:JSON.stringify(rows)})
const a={id:crypto.randomUUID(),name:'Mawi',updated:1,kills:8,deaths:0,seconds:18000,money:400,shards:52}
const b={...a,id:crypto.randomUUID(),name:'Beta',shards:51}
assert.equal((await call('',{method:'POST'})).status,401)
assert.equal((await post([{...a,shards:'5K'}])).status,400)
assert.equal((await post([a,b])).status,204)
const saveTop=(names,key=env.SYNC_KEY)=>call('?view=top-donatur',{method:'POST',headers:{Authorization:'Bearer '+key},body:JSON.stringify(names)})
const topList=async (q='')=>(await call('?view=smp&by=top-donatur'+q)).json()
assert.equal((await topList()).total,0)
assert.equal((await saveTop(['Beta'],'wrong')).status,401)
assert.equal((await saveTop(['Beta','OfflineMissing','mawi'])).status,204)
assert.deepEqual((await topList()).players.map(p=>p.name),['Beta','Mawi'])
assert.equal((await topList('&q=mawi')).players[0].position,2)
for(const bad of [['Beta','BETA'],[' '],{},[1000],null])assert.equal((await saveTop(bad)).status,400)
assert.equal((await topList()).total,2)
assert.equal((await saveTop(['Mawi','Beta'])).status,204)
assert.equal((await topList()).players[0].name,'Mawi')
assert.equal((await saveTop([])).status,204)
assert.equal((await topList()).total,0)
console.log('Top Donatur order, auth, filtering, replacement and clearing passed')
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

// The first sync fixes the WIB baseline, including tied positions.
assert.equal(cleared.places.overall,1)
assert.equal(cleared.kd,8)
assert.equal(cleared.change.overall,0)
assert.ok(cleared.since>0)
assert.equal((await call('?by=teams')).status,400)
await post([{...a,team:'Peach',updated:8},{...b,team:'§epeach',updated:9,kills:11,deaths:2,money:500,shards:90,votes:20}])
const teams=await (await smp('by=teams')).json()
assert.equal(teams.total,1)
assert.equal(teams.teams[0].members.length,2)
assert.equal(teams.teams[0].kills,19)
assert.equal(teams.teams[0].points,120)
assert.equal(teams.teams[0].representative.name,teams.teams[0].members[0].name)
assert.equal('id' in teams.teams[0].representative,false)
assert(!('id' in teams.teams[0].members[0]))
const leaders=await (await smp('by=overall')).json()
assert.equal(leaders.players[0].change.overall,1)
assert.equal(leaders.players[1].change.overall,-1)
assert.equal(leaders.players[1].change.kills,-1)
assert.equal(leaders.players[1].change.votes,null)
assert.equal(leaders.players[0].since,cleared.since)
assert.equal((await (await smp('by=kd')).json()).players[0].name,'Mawi')
await post([{...b,updated:10,team:'No Team'}])
assert.equal((await (await smp('by=teams')).json()).teams[0].members.length,1)
console.log('Teams, K/D, rank gains, losses and ties OK')

// A full cache window serves multiple categories without touching D1 again.
const cache=new Map()
globalThis.caches={default:{
  match:key=>cache.get(key.url)?.clone(),
  put:(key,value)=>cache.set(key.url,value)
}}
db.exec("BEGIN")
const insert=db.prepare("INSERT INTO players(id,name,updated,kills,deaths,seconds,money,shards) VALUES(?,?,1,?,1,20000,10,10)")
for(let i=0;i<9998;i++) insert.run(crypto.randomUUID(),'User'+i,i)
const offline='12345678-1234-3000-b000-000000000001'
db.prepare('UPDATE players SET id=?, money=NULL, shards=NULL WHERE name=?').run(offline,'User123')
db.exec("COMMIT")
const second=await (await call('?by=kills&page=2')).json()
assert.equal(second.total,10000)
assert.equal(second.players[0].kills,9972)
const cached=[...cache.values()][0]
assert.equal(cached.headers.get('Cache-Control'),'public, max-age=30')
const stored=await cached.clone().json()
assert.equal(stored.boards.kills.length,10000)
assert.equal(stored.rows[stored.boards.kills[0]].places.kills,1)
assert.equal((await (await smp('by=overall')).json()).players.length,25)
assert.equal((await (await smp('search=User123')).json()).players[0].name,'User123')
const offlineSearch=await (await smp('by=kills&q=UsEr123')).json()
const local=offlineSearch.players.find(p=>p.name==='User123')
assert.equal(local.platform,'Java')
assert.equal(local.position,9875)
assert.equal(local.skinLookup,false)
assert.equal((await (await smp('by=kills&page=395')).json()).players.at(-1).name,'User123')
assert.equal((await (await smp('by=overall&q=User123')).json()).players.some(p=>p.name==='User123'),true)
assert.equal((await (await smp('by=teams&q=mawi')).json()).teams[0].position,1)
assert.equal((await (await smp('by=votes&month=2026-12&q=mawi')).json()).players[0].position,1)
for(const category of ['money','shards','votes','votes&month=2026-12']){
  const search='by='+category+'&q=User123'
  const results=await (await smp(search+'&includeUnranked=1')).json()
  const p=results.players.find(p=>p.name==='User123')
  assert.equal(p.position,null)
  assert.equal(p.platform,'Java')
  assert.equal((await (await smp(search)).json()).players.some(p=>p.name==='User123'),false)
  assert.deepEqual(await (await smp('by='+category+'&includeUnranked=1')).json(),await (await smp('by='+category)).json())
}
console.log('Global leaderboard search and pages include offline Java accounts without a skin')
const lookup=()=>call('?view=rank&player=maWI')
assert.equal((await call('?view=rank')).status,400)
assert.equal((await call('?view=rank&player=Missing')).status,404)
assert.equal((await lookup()).headers.get('Cache-Control'),'no-store')
assert.equal((await (await lookup()).json()).rank,'mawi')
await post([{...a,updated:11,rank:'custom'}])
assert.deepEqual(await (await lookup()).json(),{name:'Mawi',rank:'custom',updated:11,platform:'Bedrock'})
assert.equal((await (await smp('player=Mawi')).json()).rank,'mawi')
db.prepare('UPDATE players SET name=? WHERE name=?').run('MAWI','User99')
assert.equal((await lookup()).status,409)
console.log('Rank lookup bypasses cached standings, hides UUIDs and rejects ambiguous names')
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
let slim=false
const textureData=url=>btoa(JSON.stringify({textures:{SKIN:{url,metadata:slim?{model:'slim'}:undefined}}}))
let javaUrl='http://textures.minecraft.net/texture/'+texture
globalThis.fetch=async (url,options)=>{
  assert.equal(options.redirect,"manual")
  requests++
  if(url.endsWith(profile))return Response.json({id:profile,properties:[{name:'textures',value:textureData(javaUrl)}]})
  return Response.json({hash:'c'.repeat(64),texture_id:texture,is_steve:slim?false:undefined})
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
assert.deepEqual(await load(online),{skin:texture,model:'classic'})
assert.equal(requests,2)
cache.clear()
slim=true
assert.deepEqual(await load(online),{skin:texture,model:'slim'})
assert.deepEqual(await load(bed),{skin:texture,model:'slim'})
assert.deepEqual(await load(bed),{skin:texture,model:'slim'})
assert.equal(requests,4)
cache.clear()
javaUrl='https://evil.example/'+texture
assert.deepEqual(await load(online),{skin:null,issue:'unavailable'})
cache.clear()
globalThis.fetch=async()=>{throw Error('timeout')}
assert.deepEqual(await load(bed),{skin:null,issue:'fetch-failed'})
globalThis.fetch=originalFetch
console.log('Skin OK: server priority, offline UUIDs, Floodgate, Mojang, validation, cache and failures')

await import('./tests/activity.mjs')
