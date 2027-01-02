import {careerOps,loadCareers} from '../../activity.js'
import {identity,resolveSkin,platformFor} from '../../skins.js'
const fields = ['id','name','updated','kills','deaths','seconds','rank','team','money','shards','spawners']
const monthPattern=/^[0-9]{4}-(0[1-9]|1[0-2])$/
const stats = ['votes','kills','deaths','seconds','money','shards','spawners','kd']
const weights = { kills:25, kd:20, money:20, shards:15, seconds:10 }
const natural = n => Number.isSafeInteger(n) && n>=0
function valid(p) {
  return p && typeof p.id==='string' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(p.id)
    && typeof p.name==='string' && p.name.length>0 && p.name.length<=64
    && ['updated','kills','deaths','seconds'].every(k=>natural(p[k]))
    && ['rank','team'].every(k=>p[k]==null || typeof p[k]==='string' && p[k].length<=96)
    && ['money','shards'].every(k=>p[k]==null || Number.isFinite(p[k]) && Math.abs(p[k])<=Number.MAX_SAFE_INTEGER)
    && (p.platform==null || ['Java','Bedrock'].includes(p.platform))
    && (p.skin==null || typeof p.skin==='string' && /^[0-9a-f]{32,64}$/.test(p.skin))
    && (p.votes==null || natural(p.votes))
    && (p.monthlyVotes==null || natural(p.monthlyVotes) && typeof p.voteMonth==='string' && monthPattern.test(p.voteMonth))
    && (p.firstJoin==null || natural(p.firstJoin) && p.firstJoin>0 && p.firstJoin<=p.updated)
    && (p.streak==null && p.bestStreak==null || natural(p.streak) && natural(p.bestStreak) && p.bestStreak>=p.streak)
    && (p.shards==null || p.shards>=0) && (p.spawners==null || natural(p.spawners))
}
async function sync(request,env) {
  if (!env.SYNC_KEY || env.SYNC_KEY.length<32 || request.headers.get('Authorization')!=='Bearer '+env.SYNC_KEY)
    return new Response(null,{status:401})
  const data = await request.json().catch(()=>null)
  const view=new URL(request.url).searchParams.get('view')
  if(view==='custom-groups'){
    if(!Array.isArray(data)||data.some(n=>typeof n!=='string'||!n.trim()||n.length>96||/[\x00-\x1f§]/.test(n)))
      return new Response(null,{status:400})
    const names=[...new Set(data.map(n=>n.trim().toLowerCase()))]
    await env.DB.batch([env.DB.prepare('INSERT OR REPLACE INTO custom_groups(id,names) VALUES(1,?)').bind(JSON.stringify(names))])
    return new Response(null,{status:204})
  }
  if(view==='top-donatur'){
    if(!Array.isArray(data)||data.some(n=>typeof n!=='string'||!n.trim()||n.length>64||/[\x00-\x1f§]/.test(n)))
      return new Response(null,{status:400})
    const names=data.map(n=>n.trim().toLowerCase())
    if(new Set(names).size!==names.length)return new Response(null,{status:400})
    await env.DB.batch([env.DB.prepare('INSERT OR REPLACE INTO top_donors(id,names) VALUES(1,?)').bind(JSON.stringify(names))])
    return new Response(null,{status:204})
  }
  if(!Array.isArray(data) || !data.length || data.length>40 || !data.every(valid))
    return new Response(null,{status:400})
  const changes=fields.slice(1).map(k=>k+'=coalesce(excluded.'+k+',players.'+k+')')
  const stmt=env.DB.prepare('INSERT INTO players ('+fields+') VALUES ('+fields.map(()=>'?')+
    ') ON CONFLICT(id) DO UPDATE SET '+changes+' WHERE excluded.updated>players.updated')
  const extra=env.DB.prepare(`
    INSERT INTO player_extra(id,updated,platform,skin,votes,months) VALUES(?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET updated=excluded.updated,
      platform=coalesce(excluded.platform,player_extra.platform),
      skin=coalesce(excluded.skin,player_extra.skin),
      votes=coalesce(excluded.votes,player_extra.votes),
      months=json_patch(player_extra.months,excluded.months)
    WHERE excluded.updated>player_extra.updated`)
  const ops=data.flatMap(p=>[
    stmt.bind(...fields.map(k=>p[k]??null)),
    extra.bind(p.id,p.updated,p.platform??null,p.skin??null,p.votes??null,
      JSON.stringify(p.monthlyVotes==null?{}:{[p.voteMonth]:p.monthlyVotes}))
  ])
  await env.DB.batch([...careerOps(env.DB,data),...ops])
  return new Response(null,{status:204})
}
function order(rows,key) {
  const sorted=rows.filter(p=>p[key]!=null).sort((a,b)=>b[key]-a[key] || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
  let place=1
  sorted.forEach((p,i)=>{
    if(i && p[key]!==sorted[i-1][key]) place=i+1
    p.places[key]=place
  })
  return sorted
}
function rank(rows) {
  for(const p of rows) {
    p.kd=p.kills/Math.max(1,p.deaths)
    p.places={}
    p.overall=null
  }
  const boards={}
  const index=new Map(rows.map((p,i)=>[p,i]))
  const positions=key=>order(rows,key).map(p=>index.get(p))
  for(const key of stats) boards[key]=positions(key)
  for(const p of rows) {
    if(p.seconds<18000 || p.money==null || p.shards==null) continue
    p.overall=Math.round(Object.entries(weights).reduce((sum,[key,w])=>
      sum+w*(1-(p.places[key]-1)/Math.max(1,boards[key].length-1)),0)*10000/90)
  }
  boards.overall=positions('overall')
  for(const p of rows){
    p.months=JSON.parse(p.months||'{}')
    p.shopPoints=smpKeys.reduce((sum,k)=>sum+(p[k]>0?(rows.length===1?1:rows.length-p.places[k]):0),0)
    p.points=20*p.shopPoints/Math.max(1,rows.length-1)
  }
  boards.shopPoints=positions('shopPoints')
  return {rows,boards}
}
// Capture once after an authenticated sync. Keep reads and the old API working
// while an existing Worker is waiting for the next sync to create rank_start.
const categories=['shopPoints','kills','money','shards','seconds','votes','kd']
const wibDay=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10)
async function trackDay(db,rows,day,write) {
  const load=async()=> (await db.prepare('SELECT recorded,positions FROM rank_start WHERE day = ?').bind(day).all()).results
  let parts=await load()
  if(!parts.length && write && rows.length){
    const started=Date.now()
    const insert=db.prepare('INSERT OR IGNORE INTO rank_start(day,part,recorded,positions) VALUES(?,?,?,?)')
    const ops=[]
    for(let i=0;i<rows.length;i+=4000){
      const chunk=rows.slice(i,i+4000).map(p=>[p.id,...categories.map(k=>p.places[k]??null)])
      ops.push(insert.bind(day,ops.length,started,JSON.stringify(chunk)))
    }
    ops.push(db.prepare('DELETE FROM rank_start WHERE day < ?').bind(day))
    await db.batch(ops)
    parts=await load()
  }
  if(!parts.length) return null
  const prior=new Map()
  for(const part of parts) for(const positions of JSON.parse(part.positions)) prior.set(positions[0],positions)
  for(const p of rows){
    const old=prior.get(p.id)
    if(old) p.change=categories.map((k,i)=>old[i+1]==null||p.places[k]==null?null:old[i+1]-p.places[k])
  }
  return parts[0].recorded
}
// Rebuild once per cache window at an active edge, including on plugin sync.
// Store indices so all boards share a single copy of every profile.
async function snapshot(origin,env,warmOnly=false) {
  const day=wibDay()
  const key=new Request(origin+'/_internal/standings-v11-'+day)
  const cache=caches.default
  const hit=await cache.match(key)
  if(hit && (!warmOnly || hit.headers.has('X-Baseline'))) return warmOnly ? null : hit.json()
  const rows=(await env.DB.prepare('SELECT p.*, e.platform, e.skin, e.votes, e.months FROM players p LEFT JOIN player_extra e ON p.id=e.id').all()).results
  const data=rank(rows)
  data.customGroups=await loadCustomGroups(env.DB)
  data.updated=rows.reduce((latest,p)=>Math.max(latest,p.updated),0)
  try { await loadCareers(env.DB,rows) }
  catch(error) {
    if(!/no such table: player_career/i.test(error.message))console.warn('Career data unavailable')
  }
  try {
    data.since=await trackDay(env.DB,rows,day,warmOnly)
  } catch(error) {
    if(!/no such table: rank_start/i.test(error.message)) console.warn('Rank history unavailable')
  }
  try {
    await cache.put(key,Response.json(data,{headers:{'Cache-Control':'public, max-age=30',...(data.since?{'X-Baseline':'1'}:{})}}))
  } catch { console.warn('Ranking cache unavailable') }
  return data
}
// Keep the original API's overall formula intact. The shop uses five equal categories.
const smpKeys=['kills','money','shards','seconds','votes']
// Find the next strictly higher score before search filtering or pagination.
function race(list,index,value,position){
  if(index<0)return null
  const p=list[index],score=value(p)
  let i=index-1
  while(i>=0&&value(list[i])===score)i--
  return {name:p.name,position:position(p),score,updated:p.updated,
    target:i<0?null:{name:list[i].name,score:value(list[i]),position:position(list[i])}}
}
// Membership follows the last primary group synced by LuckPerms, independent of payments.
const supporterRanks=['custom','mawi','gucci','rolex','dior','nike','crocs']
async function loadCustomGroups(db){
  // Retain the previous two categories until the first successful LuckPerms sync.
  // An explicit empty list means the server removed all custom parents.
  try {
    const {results}=await db.prepare('SELECT names FROM custom_groups WHERE id=1').all()
    if(results.length)return JSON.parse(results[0].names)
  } catch(error) {
    if(!/no such table: custom_groups/i.test(error.message))throw error
  }
  return ['mawilodon','dominus']
}
function supporterRank(player,customGroups){
  const group=(player.rank||'').replace(/§[0-9a-fklmnorx]/gi,'').trim().toLowerCase()
  if(customGroups.has(group))return 'custom'
  return supporterRanks.includes(group)?group:null
}
async function topDonors(db,rows){
  let names
  try{
    const result=await db.prepare('SELECT names FROM top_donors WHERE id=1').all()
    names=JSON.parse(result.results[0]?.names||'[]')
  }catch(error){
    if(/no such table: top_donors/i.test(error.message))return []
    throw error
  }
  // A name that matches several UUIDs must never link to a random account.
  const index=new Map()
  for(const p of rows){
    const key=p.name.toLowerCase()
    index.set(key,index.has(key)?null:p)
  }
  return names.map(name=>index.get(name)).filter(Boolean)
}
async function shopView({rows,boards,since,updated,customGroups},q,origin,db) {
  const inherited=new Set(customGroups)
  const error=(status,message)=>Response.json({error:message},{status})
  const by=q.get('by')||'overall'
  const month=q.get('month')
  if(month && (!monthPattern.test(month)||by!=='votes'))return error(400,'Bulan tidak valid')
  const me=(q.get('me')||'').trim().toLowerCase()
  const own=me?rows.filter(p=>p.name.toLowerCase()===me):[]
  const publicRow=p=>({
    firstJoin:p.firstJoin,streak:p.streak,bestStreak:p.bestStreak,
    name:p.name,rank:p.rank,supporterRank:supporterRank(p,inherited),team:p.team,platform:platformFor(p),skin:p.skin,updated:p.updated,
    skinLookup:!p.skin && !!identity(p),
    money:p.money,shards:p.shards,kills:p.kills,deaths:p.deaths,seconds:p.seconds,
    votes:p.votes,monthlyVotes:month?p.months[month]??null:undefined,
    points:p.points,kd:p.kd,since:since??null,
    places:Object.fromEntries(categories.map((k,i)=>[i?k:'overall',p.places[k]??null])),
    change:Object.fromEntries(categories.map((k,i)=>[i?k:'overall',p.change?.[i]??null]))
  })
  if(q.has('skin') || q.has('player') || q.has('search')){
    if(q.has('skin')){
      const name=q.get('skin')
      const found=rows.filter(p=>p.name===name)
      if(found.length!==1)return error(found.length?409:404,'Profil tidak ditemukan atau ambigu')
      return resolveSkin(origin,found[0])
    }
    const exact=q.has('player')
    const term=q.get(exact?'player':'search').trim().toLowerCase()
    if(!term||term.length>64)return error(400,'Nama tidak valid')
    const match=p=>p.name.toLowerCase()===term
    if(exact){
      const found=rows.filter(match)
      if(found.length>1)return error(409,'Nama tidak unik')
      return found.length?Response.json(publicRow(found[0])):error(404,'Pemain belum tersinkron')
    }
    const found=rows.filter(p=>p.name.toLowerCase().includes(term))
      .sort((a,b)=>Number(match(b))-Number(match(a))||a.name.localeCompare(b.name))
    return Response.json({players:found.slice(0,10).map(publicRow)})
  }
  // Filter after ranking, before pagination. Search never renumbers results.
  const filter=(q.get('q')||'').trim().toLowerCase()
  if(filter.length>96)return error(400,'Pencarian terlalu panjang')
  const page=Math.max(1,parseInt(q.get('page'),10)||1)
  const limit=by==='votes'?10:25
  const offset=(page-1)*limit
  const matches=name=>name.toLowerCase().includes(filter)
  if(by==='top-donatur'){
    const selected=await topDonors(db,rows)
    const list=selected.map((p,i)=>({p,position:i+1})).filter(({p})=>matches(p.name))
    return Response.json({by,page,updated,total:list.length,
      players:list.slice(offset,offset+limit).map(({p,position})=>({...publicRow(p),position}))
    },{headers:{'Cache-Control':'no-store'}})
  }
  if(by==='donors'){
    const tier=(q.get('tier')||'').toLowerCase()
    if(tier&&!supporterRanks.includes(tier))return error(400,'Rank tidak valid')
    const counts=Object.fromEntries(supporterRanks.map(k=>[k,0]))
    const members=[]
    for(const p of rows){
      const group=supporterRank(p,inherited)
      if(!group)continue
      counts[group]++
      if((!tier||tier===group)&&matches(p.name))members.push({p,group})
    }
    members.sort((a,b)=>supporterRanks.indexOf(a.group)-supporterRanks.indexOf(b.group)
      ||a.p.name.localeCompare(b.p.name)||a.p.id.localeCompare(b.p.id))
    return Response.json({by,page,updated,counts,total:members.length,
      players:members.slice(offset,offset+limit).map(({p})=>publicRow(p))})
  }
  if(by==='teams'){
    // Group everyone in the snapshot before limiting the leaderboard.
    const teams=new Map()
    for(const i of boards.shopPoints){
      const p=rows[i]
      const name=(p.team||'').replace(/§[0-9a-fklmnorx]/gi,'').trim()
      if(/^(?:-|none|null|no[ _]?team|tidak ada|belum ada|%.*%)?$/i.test(name))continue
      const key=name.toLowerCase()
      if(!teams.has(key))teams.set(key,{name,score:0,kills:0,members:[]})
      const t=teams.get(key)
      t.score+=p.shopPoints
      t.kills+=p.kills
      t.members.push(p)
    }
    const list=[...teams.values()].sort((a,b)=>b.score-a.score||b.kills-a.kills||a.name.localeCompare(b.name))
    list.forEach((t,i)=>t.position=i+1)
    const mine=own.length===1?race(list,list.findIndex(t=>t.members.includes(own[0])),t=>t.points,t=>t.position):null
    const result=filter?list.filter(t=>matches(t.name)||t.members.some(p=>matches(p.name))):list
    return Response.json({by,page,updated,mine,total:result.length,teams:result.slice(offset,offset+limit).map(t=>({
      position:t.position,
      representative:t.position<=3?publicRow(t.members[0]):undefined,
      name:t.name,kills:t.kills,points:20*t.score/Math.max(1,rows.length-1),
      members:t.members.map(p=>({name:p.name,points:p.points,rank:p.rank}))
    }))})
  }
  const metric=by==='overall'?'shopPoints':by
  let list=boards[metric].map(i=>rows[i])
  if(month)list=rows.filter(p=>p.months[month]!=null)
    .sort((a,b)=>b.months[month]-a.months[month]||a.name.localeCompare(b.name))
  const months=by==='votes'?[...new Set(rows.flatMap(p=>Object.keys(p.months)))].sort().reverse().slice(0,3):undefined
  const positions=month?new Map(list.map((p,i)=>[p,i+1])):null
  const position=p=>(month?positions.get(p):p.places[metric])??null
  const mine=own.length===1?race(list,list.indexOf(own[0]),p=>month?p.months[month]:by==='overall'?p.points:p[metric],position):null
  if(filter){
    list=list.filter(p=>matches(p.name))
    // Missing placeholders do not earn a place, but the profile still exists.
    if(q.get('includeUnranked')==='1'){
      const missing=rows.filter(p=>position(p)===null && matches(p.name))
        .sort((a,b)=>a.name.localeCompare(b.name))
      list=list.concat(missing)
    }
  }
  return Response.json({by,page,months,updated,mine,total:list.length,players:list.slice(offset,offset+limit).map(p=>({
    ...publicRow(p),position:position(p)
  }))})
}

export async function onRequest(context) {
  const {request,env}=context
  if(!env.DB)return Response.json({error:'Binding DB belum aktif'},{status:503})
  const response=await handle(context)
  if(request.method==='GET' && env.STORE_ORIGIN)
    response.headers.set('Access-Control-Allow-Origin',env.STORE_ORIGIN)
  return response
}
async function handle({request,env,waitUntil}) {
  if(request.method==='POST') {
    const result=await sync(request,env)
    if(result.ok) waitUntil(snapshot(new URL(request.url).origin,env,true))
    return result
  }
  if(request.method!=='GET') return new Response(null,{status:405})
  const url=new URL(request.url)
  const q=url.searchParams
  // Purchases use the last synced row even while leaderboard snapshots are cached.
  if(q.get('view')==='rank'){
    const name=q.get('player')?.trim()
    if(!name || name.length>64)return new Response(null,{status:400})
    const {results}=await env.DB.prepare(
      'SELECT p.id,p.name,p.rank,p.updated,e.platform FROM players p LEFT JOIN player_extra e ON p.id=e.id WHERE p.name=? COLLATE NOCASE LIMIT 2'
    ).bind(name).all()
    if(results.length!==1)return new Response(null,{status:results.length?409:404})
    const p=results[0]
    return Response.json({name:p.name,rank:p.rank,updated:p.updated,platform:platformFor(p)},
      {headers:{'Cache-Control':'no-store'}})
  }
  const key=q.get('by')||'overall'
  if(!(['teams','donors','top-donatur'].includes(key) && q.get('view')==='smp') && ![...stats,'overall'].includes(key)) return new Response(null,{status:400})
  const data=await snapshot(url.origin,env)
  if(q.get('view')==='smp')return shopView(data,q,url.origin,env.DB)
  const {rows,boards}=data
  if(q.has('player')) {
    const term=q.get('player').toLowerCase()
    const p=rows.find(p=>p.id===term || p.name.toLowerCase()===term)
    return Response.json(p??null,{status:p?200:404})
  }
  const list=boards[key]
  const page=Math.max(1,parseInt(q.get('page'),10)||1)
  return Response.json({by:key,total:list.length,page,players:list.slice((page-1)*25,page*25).map(i=>rows[i])})
}
