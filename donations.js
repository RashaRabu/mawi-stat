const rupiah=n=>'Rp'+n.toLocaleString('id-ID')
const reply=(message,status=200)=>new Response(message,{status,headers:{'Cache-Control':'no-store'}})
const wib=time=>new Date(time+7*3600000).toISOString()
const refPattern=/^[A-Z0-9_-]{3,48}$/

// Invoked only by the authenticated Minecraft admin command.
export async function administer(request,db) {
  const input=await request.json().catch(()=>null)
  const {action,name,actor,amount,page=1}=input||{}
  if(!['add','remove','check','history','hide','show'].includes(action) ||
     ![name,actor].every(s=>typeof s==='string' && /^[^\s\x00-\x1f§]{1,64}$/.test(s)))
    return reply('Perintah tidak valid.',400)
  const {results}=await db.prepare('SELECT id,name FROM players WHERE name=? COLLATE NOCASE LIMIT 2').bind(name).all()
  if(results.length!==1)return reply(results.length?'Nama ambigu. Cek UUID pemain.':'Pemain belum tersinkron. Coba /mawistat sync.',409)
  const player=results[0],id=player.id,now=Date.now()
  const total=async()=>rupiah((await db.prepare('SELECT COALESCE(SUM(amount),0) balance FROM donations WHERE player_id=?').bind(id).all()).results[0].balance)
  if(action==='check')return reply(player.name+' • Total '+await total())
  if(action==='history'){
    if(!Number.isSafeInteger(page)||page<1||page>100000)return reply('Halaman tidak valid.',400)
    const list=await db.prepare('SELECT * FROM donations WHERE player_id=? ORDER BY created DESC,rowid DESC LIMIT 5 OFFSET ?').bind(id,(page-1)*5).all()
    return reply(player.name+' • Riwayat '+page+' (WIB)\n'+(list.results.map(row=>
      wib(row.created).slice(0,16).replace('T',' ')+' '+row.ref+' '+(row.amount<0?'-':'+')+rupiah(Math.abs(row.amount))+' • '+row.actor
    ).join('\n')||'Tidak ada transaksi.'))
  }
  if(action==='show'||action==='hide'){
    const show=action==='show'
    await db.batch([db.prepare('INSERT OR REPLACE INTO donor_settings(player_id,show_amount) VALUES (?,?)').bind(id,Number(show))])
    return reply(player.name+' • Nominal semua periode '+(show?'ditampilkan.':'disembunyikan.'))
  }
  if(!Number.isSafeInteger(amount)||amount<1||amount>999999999)return reply('Isi nominal 1–999999999 rupiah.',400)
  const manual=input.ref==null
  const ref=manual?'MAN-'+crypto.randomUUID().toUpperCase():String(input.ref).toUpperCase()
  if(!refPattern.test(ref))return reply('ID 3–48 karakter. Gunakan huruf, angka, - atau _.',400)
  const delta=action==='add'?amount:-amount
  // One atomic statement protects both the balance and the order ID under parallel requests.
  const inserted=await db.prepare(`
    INSERT OR IGNORE INTO donations(ref,player_id,amount,month,created,actor)
    SELECT ?,?,?,?,?,?
    WHERE (? > 0 OR (SELECT COALESCE(SUM(amount),0) FROM donations WHERE player_id=?) >= ?)
    AND (?=0 OR NOT EXISTS (SELECT 1 FROM donations WHERE player_id=? AND amount=? AND created>=?))
    RETURNING ref`).bind(ref,id,delta,wib(now).slice(0,7),now,actor,delta,id,amount,Number(manual),id,delta,now-300000).all()
  if(!inserted.results.length){
    const prior=await db.prepare('SELECT ref FROM donations WHERE ref=?').bind(ref).all()
    if(prior.results.length)return reply('ID sudah tercatat. Tidak dihitung lagi. Cek riwayat.',409)
    return reply('Total tidak cukup atau nominal sama dalam 5 menit. Cek riwayat dan gunakan ID unik untuk transaksi berbeda.',409)
  }
  return reply(player.name+' • '+(delta<0?'-':'+')+rupiah(amount)+' • Total '+await total()+' • '+ref)
}

// Keep amounts out of public player records, including the legacy API.
export async function loadDonations(db){
  const {results}=await db.prepare(`
    SELECT d.player_id,d.month,SUM(d.amount) amount,s.show_amount
    FROM donations d LEFT JOIN donor_settings s ON d.player_id=s.player_id
    GROUP BY d.player_id,d.month`).all()
  const data={}
  for(const row of results){
    const p=data[row.player_id]??={total:0,visible:row.show_amount===1,months:{}}
    p.total+=row.amount
    p.months[row.month]=row.amount
  }
  return data
}
function badge(amount){
  if(amount>=1000000)return 'Legend'
  if(amount>=500000)return 'Diamond Elite Supporter'
  if(amount>=250000)return 'Gold Patron'
  if(amount>=100000)return 'Silver Sponsor'
  if(amount>=20000)return 'Bronze Supporter'
  return 'Supporter'
}
export function supporter(p){
  if(!p||p.total<=0)return null
  return {badge:p.visible?badge(p.total):'Supporter',amount:p.visible?p.total:null}
}
export function donorBoard(rows,data,month,current){
  const months=new Set([current]),list=[]
  for(const p of rows){
    const donor=data[p.id]
    if(!donor)continue
    for(const key of Object.keys(donor.months))months.add(key)
    const amount=month?donor.months[month]:donor.total
    if(amount>0)list.push({p,amount,visible:donor.visible})
  }
  list.sort((a,b)=>b.amount-a.amount||a.p.name.localeCompare(b.p.name))
  return {months:[...months].sort().reverse(),list:list.map(({p,amount,visible},i)=>({
    p,position:i+1,donation:visible?amount:null
  }))}
}
