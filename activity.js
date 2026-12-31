// All reporting windows use Asia/Jakarta (UTC+7, no DST).
const DAY=86400000, offset=25200000
const date=t=>new Date(t).toISOString().slice(0,10)
export function periods(time=Date.now()){
 const local=time+offset, d=new Date(local)
 const monday=local-((d.getUTCDay()+6)%7)*DAY
 const month=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)
 return {day:'d'+date(local),week:'w'+date(monday),month:'m'+date(month),
   lastWeek:'w'+date(monday-7*DAY),lastMonth:'m'+date(month-1).slice(0,7)+'-01'}
}
const start=key=>Date.parse(key.slice(1)+'T00:00:00+07:00')
const counters=['kills','deaths','seconds','votes']
const keys=[...counters,'money','shards']
// These statements run BEFORE the player upserts in the same D1 transaction.
// One baseline per active account and period. Replays never move a baseline.
export function activityOps(db,rows){
 const now=Date.now(), t=periods(now)
 const payload=JSON.stringify(rows.map(({id,updated,firstJoin,streak,bestStreak,kills,deaths,seconds,money,shards,votes})=>
  ({id,updated,firstJoin,streak,bestStreak,kills,deaths,seconds,money,shards,votes})))
 const extract=k=>"json_extract(j.value,'$."+k+"')"
 const source=` FROM json_each(?) j LEFT JOIN players p ON p.id=${extract('id')}
  LEFT JOIN player_extra e ON e.id=p.id WHERE (p.id IS NULL OR ${extract('updated')}>p.updated)`
 const ops=[t.day,t.week,t.month].map(period=>{
  const opening=keys.map(k=>{
   const old=k==='votes'?'e.votes':'p.'+k
   const fresh=counters.includes(k)?`CASE WHEN ${extract('firstJoin')} >= ${start(period)} THEN 0 END,`:''
   return `COALESCE(${fresh}${old},${extract(k)})`
  })
  return db.prepare(`INSERT INTO activity_start(period,id,recorded,${keys})
   SELECT ?,${extract('id')},?,${opening} ${source}
   ON CONFLICT(period,id) DO UPDATE SET money=coalesce(money,excluded.money),
    shards=coalesce(shards,excluded.shards),votes=coalesce(votes,excluded.votes)
   WHERE (money IS NULL AND excluded.money IS NOT NULL)
      OR (shards IS NULL AND excluded.shards IS NOT NULL)
      OR (votes IS NULL AND excluded.votes IS NOT NULL)`).bind(period,now,payload)
 })
 if(rows.some(r=>r.firstJoin!=null||r.streak!=null)){
  ops.push(db.prepare(`INSERT INTO player_career(id,first_join,streak,best)
   SELECT ${extract('id')},${extract('firstJoin')},${extract('streak')},${extract('bestStreak')} ${source}
   ON CONFLICT(id) DO UPDATE SET first_join=coalesce(excluded.first_join,first_join),
   streak=coalesce(excluded.streak,streak), best=coalesce(max(best,excluded.best),excluded.best,best)
   WHERE (excluded.first_join IS NOT NULL AND first_join IS NOT excluded.first_join)
   OR (excluded.streak IS NOT NULL AND (streak IS NOT excluded.streak OR best<excluded.best))`).bind(payload))
 }
 return ops
}
export function pruneActivity(db){
 const t=periods()
 return ['day','lastWeek','lastMonth'].map(k=>db.prepare('DELETE FROM activity_start WHERE period>=? AND period<?').bind(t[k][0],t[k]))
}
function delta(from,to){
 if(!from||!to)return null
 const out={}
 for(const k of keys){
  const x=to[k],y=from[k]
  out[k]=x==null||y==null||counters.includes(k)&&x<y?null:Math.round((x-y)*100)/100
 }
 return out
}
function winners(entries,metrics){
 return metrics.map(key=>{
  let value=0,names=[]
  for(const [name,stats] of entries){
   const n=stats?.[key]
   if(!(n>0)||n<value)continue
   if(n>value){value=n;names=[]}
   names.push(name)
  }
  return {key,value,names:names.sort()}
 })
}
export async function activity(db,rows){
 const t=periods()
 const history=(await db.prepare('SELECT * FROM activity_start WHERE period IN (?,?,?,?,?)').bind(...Object.values(t)).all()).results
 const records=new Map(history.map(h=>[h.period+h.id,h]))
 const career=new Map((await db.prepare('SELECT * FROM player_career').all()).results.map(p=>[p.id,p]))
 const today=[],week=[],previous=[]
 const report={kills:0,deaths:0,money:null,joined:null,active:0}
 let updated=0
 for(const p of rows){
  const get=k=>records.get(t[k]+p.id)
  const c=career.get(p.id)
  p.firstJoin=c?.first_join??null
  p.streak=c?.streak??null
  p.bestStreak=c?.best??null
  updated=Math.max(updated,p.updated)
  if(p.money!=null)report.money=(report.money??0)+p.money
  if(p.firstJoin!=null)report.joined=(report.joined??0)+Number(p.firstJoin>=start(t.day)&&p.firstJoin<start(t.day)+DAY)
  const day=delta(get('day'),p)
  if(day){
   report.active++
   report.kills+=day.kills??0
   report.deaths+=day.deaths??0
   today.push([p.name,day])
  }
  week.push([p.name,delta(get('week'),p)])
  previous.push([p.name,delta(get('lastWeek'),get('week')||p)])
  p.wrapped={current:delta(get('month'),p),previous:delta(get('lastMonth'),get('month')||p)}
 }
 const metrics=['kills','seconds','votes','money','shards']
 return {periods:t,updated,report,gainers:winners(today,['money','shards']),
  champions:winners(week,metrics),previous:winners(previous,metrics)}
}
