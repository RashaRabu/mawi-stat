// Run before player upserts so delayed samples cannot overwrite a newer streak.
export function careerOps(db,rows){
 const changes=rows.filter(r=>r.firstJoin!=null||r.streak!=null)
 if(!changes.length)return []
 const payload=JSON.stringify(changes.map(({id,updated,firstJoin,streak,bestStreak})=>
  ({id,updated,firstJoin,streak,bestStreak})))
 const extract=k=>"json_extract(j.value,'$."+k+"')"
 const source=` FROM json_each(?) j LEFT JOIN players p ON p.id=${extract('id')}
  WHERE (p.id IS NULL OR ${extract('updated')}>p.updated)`
 return [db.prepare(`INSERT INTO player_career(id,first_join,streak,best)
   SELECT ${extract('id')},${extract('firstJoin')},${extract('streak')},${extract('bestStreak')} ${source}
   ON CONFLICT(id) DO UPDATE SET first_join=coalesce(excluded.first_join,first_join),
   streak=coalesce(excluded.streak,streak), best=coalesce(max(best,excluded.best),excluded.best,best)
   WHERE (excluded.first_join IS NOT NULL AND first_join IS NOT excluded.first_join)
   OR (excluded.streak IS NOT NULL AND (streak IS NOT excluded.streak OR best<excluded.best))`).bind(payload)]
}

export async function loadCareers(db,rows){
 const career=new Map((await db.prepare('SELECT * FROM player_career').all()).results.map(p=>[p.id,p]))
 for(const p of rows){
  const c=career.get(p.id)
  p.firstJoin=c?.first_join??null
  p.streak=c?.streak??null
  p.bestStreak=c?.best??null
 }
}
