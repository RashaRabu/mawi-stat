const fields = ['id','name','updated','kills','deaths','seconds','rank','team','money','shards','spawners']
const stats = ['kills','deaths','seconds','money','shards','spawners','kd']
const weights = { kills:25, kd:20, money:20, shards:15, seconds:10 }
const natural = n => Number.isSafeInteger(n) && n>=0
function valid(p) {
  return p && typeof p.id==='string' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(p.id)
    && typeof p.name==='string' && p.name.length>0 && p.name.length<=64
    && ['updated','kills','deaths','seconds'].every(k=>natural(p[k]))
    && ['rank','team'].every(k=>p[k]==null || typeof p[k]==='string' && p[k].length<=96)
    && ['money','shards'].every(k=>p[k]==null || Number.isFinite(p[k]) && Math.abs(p[k])<=Number.MAX_SAFE_INTEGER)
    && (p.shards==null || p.shards>=0) && (p.spawners==null || natural(p.spawners))
}
async function sync(request,env) {
  if (!env.SYNC_KEY || env.SYNC_KEY.length<32 || request.headers.get('Authorization')!=='Bearer '+env.SYNC_KEY)
    return new Response(null,{status:401})
  const data = await request.json().catch(()=>null)
  if(!Array.isArray(data) || !data.length || data.length>40 || !data.every(valid))
    return new Response(null,{status:400})
  const changes=fields.slice(1).map(k=>k+'=coalesce(excluded.'+k+',players.'+k+')')
  const stmt=env.DB.prepare('INSERT INTO players ('+fields+') VALUES ('+fields.map(()=>'?')+
    ') ON CONFLICT(id) DO UPDATE SET '+changes+' WHERE excluded.updated>players.updated')
  await env.DB.batch(data.map(p=>stmt.bind(...fields.map(k=>p[k]??null))))
  return new Response(null,{status:204})
}
function order(rows,key) {
  const sorted=rows.filter(p=>p[key]!=null).sort((a,b)=>b[key]-a[key] || a.id.localeCompare(b.id))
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
  const counts={}
  for(const key of stats) counts[key]=order(rows,key).length
  for(const p of rows) {
    if(p.seconds<18000 || p.money==null || p.shards==null) continue
    p.overall=Math.round(Object.entries(weights).reduce((sum,[key,w])=>
      sum+w*(1-(p.places[key]-1)/Math.max(1,counts[key]-1)),0)*10000/90)
  }
  return order(rows,'overall')
}
export async function onRequest({request,env,waitUntil}) {
  if(request.method==='POST') return sync(request,env)
  if(request.method!=='GET') return new Response(null,{status:405})
  const url=new URL(request.url)
  const q=url.searchParams
  const key=q.get('by')||'overall'
  if(![...stats,'overall'].includes(key)) return new Response(null,{status:400})
  const cacheKey=new Request(url.origin+'/api/stats?snapshot=1')
  const cache=caches.default
  const hit=await cache.match(cacheKey)
  let rows
  if(hit) rows=await hit.json()
  else {
    rows=(await env.DB.prepare('SELECT * FROM players').all()).results
    waitUntil(cache.put(cacheKey,Response.json(rows,{headers:{'Cache-Control':'public, max-age=300'}})))
  }
  const best=rank(rows)
  if(q.has('player')) {
    const term=q.get('player').toLowerCase()
    const p=rows.find(p=>p.id===term || p.name.toLowerCase()===term)
    return Response.json(p??null,{status:p?200:404})
  }
  const list=key==='overall'?best:order(rows,key)
  const page=Math.max(1,parseInt(q.get('page'),10)||1)
  return Response.json({by:key,total:list.length,page,players:list.slice((page-1)*25,page*25)})
}
