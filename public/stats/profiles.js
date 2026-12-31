'use strict';
window.MawiStats=(()=>{
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validUser = u => u && ['Java','Bedrock'].includes(u.edition) && typeof u.nick==='string' &&
  (u.edition==='Java'?/^[a-zA-Z0-9_]{3,16}$/:/^[\p{L}\p{N}_ .-]{1,24}$/u).test(u.nick) && u.nick.trim();
const accountSession=(()=>{
 const key='mawi2_user';
 function read(){
  try{
   const u=JSON.parse(localStorage.getItem(key));
   return validUser(u)?{edition:u.edition,nick:u.nick.trim()}:null;
  }catch{return null}
 }
 function write(u){
  try{
   if(!u)localStorage.removeItem(key);
   else localStorage.setItem(key,JSON.stringify({edition:u.edition,nick:u.nick}));
   return true;
  }catch{return false}
 }
 function watch(fn){
  addEventListener('storage',e=>{if(e.key===key||e.key===null)fn(read())});
  addEventListener('pageshow',e=>{if(e.persisted)fn(read())});
 }
 return {read,write,watch};
})();
const paths={
 search:'M21 21l-5.5-5.5 M18 10a8 8 0 1 0-16 0a8 8 0 1 0 16 0',
 spin:'M19 6l-4-4m4 4-4 4m4-4H8a6 6 0 0 0-6 6m3 6 4 4m-4-4 4-4m-4 4h11a6 6 0 0 0 6-6',
 rank:'M2 6l5 5 5-8 5 8 5-5-3 11H5L2 6zm4 14h12',
 platform:'M3 4h18v13H3zm9 13v4m-5 0h10',
 Bedrock:'M9 6h6c4-2 6 1 7 10 0 5-3 5-7 0H9c-4 5-7 5-7 0C3 7 5 4 9 6zm-3 5h4m-2-2v4m8-1h.1M18 10h.1',
 money:'M2 6h20v13H2zM15 12.5a3 3 0 1 0-6 0a3 3 0 0 0 6 0M6 12.5h.1m12 0h.1',
 shards:'M2 9l5-6h10l5 6-10 12L2 9zm0 0h20M10 3L8 9l4 12 4-12-2-6',
 kills:'M3 3l4 1 12 12-3 3L4 7zm10 17 7-7m-3 4 5 5M3 21l6-6m-5-2 7 7m4-12 5-5h2l-1 4-4 4',
 deaths:'M7 17a9 9 0 1 1 10 0v4H7v-4zm3 4v-3m4 3v-3M9 12a1 1 0 1 0-2 0 1 1 0 1 0 2 0m8 0a1 1 0 1 0-2 0 1 1 0 1 0 2 0',
 team:'M13 8a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM2 21v-2a5 5 0 0 1 5-4h4a5 5 0 0 1 5 4v2m0-17a4 4 0 0 1 0 8m2 3q4 1 4 6',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 6v6l4 2',
 votes:'M6 4h12v12H6zM4 12l-2 5v4h20v-4l-2-5M9 10l2 2 4-5'
};
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="currentColor"><path d="'+paths[n]+'"/></svg>';
const tiles={
 money:['...dddd...','.ddaabbd..','daaaabbbd.','dawwaaabbd','dawabbabbd','daabbbabbd','dabbaaabbd','.dbbbabbd.','..ddbbbd..','....ddd...'],
 shards:['..dddddd..','.dwwaaaad.','dwwaabaabd','dabbbaabbd','.daabaabd.','.dabbabbd.','..daabbd..','...dabd...','....dd....'],
 kills:['........dd','.......dwd','......dwbd','.....dwbd.','..d.dwbd..','..bdbbd...','...bad....','..dbbad...','.dbd..b...','dad.......'],
 deaths:['..dddddd..','.dwwwwaad.','dwwwwaaaad','dwaaaaaaad','daddaa ddad'.replace(' ',''),'dbddbbddbd','.dbbbbbbd.','..dadadad.','..dddddd..'],
 time:['...dddd...','.dda aabdd.'.replace(' ',''),'.dwwwaabd.','dawwdaabbd','dawadaabbd','daaaddabbd','daaaaaabbd','.daaaabbd.','.ddbbb bdd.'.replace(' ',''),'...dddd...'],
 votes:['....ad....','...dwad...','...daad...','dddaaaaddd','daawwaaabd','.daaaabbd.','..daabbd..','..daabbd..','.dabddbbd.','.dd....dd.'],
 team:['.ddddddddd','.dwaaabbbd','.daaaaabbd','.daaabbbbd','.daabbdddd','.ddd dd....'.replace(' ',''),'.dd.......','.dd.......','.dd.......','dddd......'],
 platform:['dddddddddd','dwaaaaaabd','daaaaaaabd','daaaaabbbd','daabbbbbbd','dbbbbbbbbd','dddddddddd','....dd....','..dddddd..']
};
const fields=[['money','Total uang','#a3ef66','#ffe053','#bd7814'],['shards','Shards','#69e2ff','#41ecff','#278acb'],['kills','Kills','#ffb771','#5ce7e6','#258597'],['deaths','Deaths','#ff827e','#e4e1dc','#99919c'],['team','Team','#aa9aff','#c587ff','#8a50d5'],['time','Playtime','#82c0ff','#f8d465','#448de5'],['votes','Total vote','#ffe271','#ffe14c','#ef982c'],['platform','Platform','#85dfae','#72ec9b','#4a9d6d']];
function pixel([key,,tone,a,b]){
 const pal={d:'#14171e',w:'#fff',a,b};
 return '<svg viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">'+tiles[key].map((r,y)=>[...r].map((p,x)=>pal[p]?'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+pal[p]+'"/>':'').join('')).join('')+'</svg>';
}
const categories=[
 ['overall','Overall','Top Player','Lima statistik, masing-masing berbobot 20%.'],
 ['kills','Kills','Top Kills','Pemain dengan kill PvP terbanyak di MawiSMP.'],
 ['money','Uang','Top Uang','Pemain dengan saldo uang tertinggi di server.'],
 ['shards','Shards','Top Shards','Pemain dengan jumlah Shards terbanyak.'],
 ['time','Playtime','Top Playtime','Pemain dengan total waktu bermain terlama.'],
 ['votes','Vote','Top Voter','']
];
tiles.overall=['.dddddddd.','ddwaaaaabd','dawaaaabbd','dbwaaabbad','.ddaaabdd.','...dabd...','....ab....','...daab...','..daaaabd.','..ddddddd.'];
const art=key=>pixel(key==='overall'?['overall','Overall','','#ffe365','#da8c25']:fields.find(f=>f[0]===key));
const host=document.createElement('mawi-profile');
document.body.append(host);
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<link rel="stylesheet" href="stats/profile.css">
<dialog id="profile" aria-label="Profil pemain">
 <div class="profile-tools">
  <form id="player-search" role="search" autocomplete="off">
   <input type="search" placeholder="Cari pemain…" maxlength="32" aria-label="Cari semua pemain" spellcheck="false" aria-controls="player-results" />
   <button type="submit" aria-label="Cari pemain"></button>
  </form>
  <button class="close" autofocus aria-label="Tutup profil">×</button>
  <div id="player-results" hidden></div>
 </div>
 <div class="profile-nav"></div>
 <main class="single"></main>
 <p class="example"></p>
</dialog>
`;
const $=sel=>root.querySelector(sel);
const modal=$('#profile'), main=$('main');

const rankColors={crocs:'#a3ec62',nike:'#7ab9ff',dior:'#ffa6dd',rolex:'#ffcf5e',gucci:'#c399ff',mawi:'#c894ff',custom:'#ffdf82'};
const clean=s=>String(s??'').replace(/§[0-9a-fklmnorx]/gi,'').trim();
function player(row){
 if(!row || typeof row.name!=='string'||!Number.isFinite(row.points)||!row.places)
   throw Error('API belum mendukung profil SMP.');
 const rank=clean(row.rank)||'—';
 const team=clean(row.team);
 const seconds=row.seconds;
 const prefix=STORE.rankCheck.prefixBedrock;
 return {
   ...row,rank,rc:rankColors[rank.toLowerCase()]||'#cfd5df',
   team:/^(?:-|none|null|no team|no_team|tidak ada|belum ada|%.*%)?$/i.test(team)?'':team,
   platform:row.platform||(prefix?(row.name.startsWith(prefix)?'Bedrock':'Java'):'—'),
   time:Math.floor(seconds/3600)+'j '+String(Math.floor(seconds/60)%60).padStart(2,'0')+'m',
   texture:row.skin,skin:'#efbd97',shade:'#cf8762',hair:'#352624',hair2:'#51332c',
   eye:'#37732b',a:'#a1ed3b',b:'#63a728',c:'#e0ff87'
 };
}
async function request(params){
 const url=new URL(STORE.statsUrl,location.href);
 for(const [key,value] of Object.entries({view:'smp',...params}))url.searchParams.set(key,value);
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),8000);
 try{
   const response=await fetch(url,{credentials:'omit',signal:controller.signal});
   if(!response.ok)throw Object.assign(Error(),{status:response.status});
   const body=await response.json();
   if(params.player)return player(body);
   if(!Array.isArray(body.players))throw Error();
   return {...body,players:body.players.map(player)};
 }finally{clearTimeout(timeout)}
}
const message=e=>e.status===404?'Pemain belum tersinkron. Cek nickname dan edisi.':
 e.status===409?'Nama pemain tidak unik. Hubungi admin.':'Statistik server belum tersedia. Coba lagi nanti.';
function ownName(u){
 const prefix=STORE.rankCheck.prefixBedrock;
 const name=u.nick.trim();
 return u.edition==='Bedrock' && prefix && !name.startsWith(prefix)?prefix+name:name;
}
const keyFor=k=>k==='time'?'seconds':k;
const place=(p,k)=>Number.isInteger(p.places[keyFor(k)])?'#'+p.places[keyFor(k)]:'—';
const points=n=>n.toLocaleString('id-ID',{maximumFractionDigits:1});
const amount=n=>'$'+n.toLocaleString('id-ID',{maximumFractionDigits:20});
function money(n){
 if(n==null)return '—';
 const suffix=['','K','M','B','T','Q'];
 let value=Math.abs(n),i=0;
 while(value>=999.995 && i<suffix.length-1){value/=1000;i++}
 return '$'+(n<0?'-':'')+value.toLocaleString('id-ID',{maximumFractionDigits:2})+suffix[i];
}
function render(p){
 const stats=fields.map(row=>{
  const [key,label,tone]=row;
  let val=p[key]==null?'—':p[key].toLocaleString('id-ID');
  if(key==='money' && p.money!=null){
   const short=money(p.money),exact=amount(p.money);
   const balance=short===exact?esc(short):`<button class="balance" aria-pressed="false" title="Lihat saldo lengkap">${esc(short)}</button>`;
   return `<div class="stat" style="--tone:${tone}"><dt>${pixel(row)+label}</dt><dd>${balance}</dd></div>`;
  }
  if(key==='time')val=val.replace('j ',' jam ').replace(/m$/,' mnt');
  if(key==='team'&&!p.team)val='Belum ada';
  return '<div class="stat" style="--tone:'+tone+'"><dt>'+pixel(row)+label+'</dt><dd>'+esc(val)+'</dd></div>';
 }).join('');
 main.innerHTML=`<section class="design v3"><article class="card"><div class="stage">
 <canvas tabindex="0" role="button" title="Ketuk untuk selebrasi · Geser untuk memutar" aria-label="Skin ${esc(p.name)}. Ketuk atau tekan Enter untuk selebrasi." class="skin"></canvas>
 <button class="turn" aria-label="Putar skin">${icon('spin')}</button></div>
 <div class="identity"><h3>${esc(p.name)}</h3><div class="meta"><span style="--rank:${p.rc}" class="rank">${icon('rank')}${esc(p.rank)}</span></div></div>
 <div class="breakdown"><div><b>Overall</b><strong>${points(p.points)} / 100</strong></div><ul>
 ${categories.slice(1).map(([k,label])=>'<li>'+art(k)+(k==='votes'?'Total vote':label)+'<b>'+place(p,k)+'</b></li>').join('')}</ul></div>
 <dl class="stats">${stats}</dl></article></section>`;
 const balance=$('.balance');
 if(balance)balance.onclick=()=>{
  const expand=balance.getAttribute('aria-pressed')!=='true';
  balance.setAttribute('aria-pressed',String(expand));
  balance.title=expand?'Singkat saldo':'Lihat saldo lengkap';
  balance.textContent=expand?amount(p.money):money(p.money);
 };
 skinView($('.skin'),p,3);
 $('.example').textContent='Sinkron terakhir · '+new Date(p.updated).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB';
}
const input=$('#player-search input'),results=$('#player-results'),close=$('.close'),nav=$('.profile-nav');
let timer,searchVersion=0,profileVersion=0,source;
function hideResults(){
 clearTimeout(timer);searchVersion++;results.hidden=true;results.replaceChildren();
}
async function search(submit=false){
 hideResults();
 const term=input.value.trim();
 if(!term)return;
 const version=searchVersion;
 results.hidden=false;
 results.textContent='Mencari…';
 try{
  const {players}=await request({search:term});
  if(version!==searchVersion)return;
  results.replaceChildren();
  if(!players.length)results.textContent='Pemain belum ditemukan.';
  for(const p of players){
   const btn=document.createElement('button');
   btn.innerHTML='<canvas aria-hidden="true"></canvas><span>'+esc(p.name)+'</span><small>'+esc(p.platform)+'</small>';
   btn.onclick=()=>show(p);results.append(btn);skinView(btn.firstChild,p,0,true);
  }
  if(submit)results.querySelector('button')?.click();
 }catch(e){if(version===searchVersion)results.textContent=message(e)}
}
$('#player-search button').innerHTML=icon('search');
input.oninput=()=>{hideResults();timer=setTimeout(search,230)};
$('#player-search').onsubmit=e=>{e.preventDefault();search(true)};
modal.addEventListener('keydown',e=>{
 if(results.hidden)return;
 if(e.key==='Escape'){e.preventDefault();hideResults();input.focus()}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();
  const btn=e.target.closest('#player-results button');
  (e.key==='ArrowDown'?(btn?btn.nextElementSibling:results.querySelector('button')):btn?.previousElementSibling||input)?.focus();
 }
});
modal.onpointerdown=e=>{if(!e.target.closest('.profile-tools'))hideResults()};
const board=!!document.querySelector('#board');
const login=board?'./index.html?from=leaderboard#account':'#account';
function show(p,button){
 if(!modal.open)source=button;
 profileVersion++;hideResults();input.value='';main.replaceChildren();$('.example').textContent='';
 const u=accountSession.read();
 if(!u)nav.innerHTML='<a href="'+login+'">Login Minecraft</a>';
 else if(p && p.name.toLowerCase()!==ownName(u).toLowerCase()){
  nav.innerHTML='<button class="mine">← Profil saya</button>';
  $('.mine').onclick=()=>own(source);
 }else{
  nav.innerHTML='<a href="'+login+'">Ganti akun</a><button class="logout">Logout</button>';
  $('.logout').onclick=()=>{
   if(!accountSession.write(null)){alert('Gagal logout.');return}
   modal.close();window.dispatchEvent(new Event('mawi-logout'));
  };
  nav.querySelector('a').onclick=()=>modal.close();
 }
 if(p)render(p);
 if(!modal.open)modal.showModal();
 document.body.style.overflow='hidden';
 close.focus({preventScroll:true});modal.scrollTop=0;
}
async function own(button){
 const u=accountSession.read();
 if(!u){location.href=login;return}
 show(null,button);
 const version=profileVersion;
 main.innerHTML='<section class="no-stats"><h3></h3><p role="status">Memuat profil…</p></section>';
 main.querySelector('h3').textContent=u.nick;
 try{
  const p=await request({player:ownName(u)});
  if(version!==profileVersion)return;
  if(p.platform!=='—'&&u.edition!==p.platform)throw {status:404};
  render(p);
 }catch(e){if(version===profileVersion)main.querySelector('p').textContent=message(e)}
}
modal.onclick=e=>{if(e.target===modal||e.target.closest('.close'))modal.close()};
modal.onclose=()=>{
 profileVersion++;hideResults();main.replaceChildren();document.body.style.overflow='';
 source?.focus({preventScroll:true});
};
async function avatar(button){
 const u=accountSession.read();
 if(!u)return;
 button.title=u.nick+' · '+u.edition;
 button.setAttribute('aria-label','Profil saya · '+u.nick);
 try{
  const p=await request({player:ownName(u)});
  if(!button.isConnected||accountSession.read()?.nick!==u.nick||(p.platform!=='—'&&p.platform!==u.edition))return;
  const head=document.createElement('canvas');
  head.style.cssText='width:32px;height:32px;image-rendering:pixelated;transform:skew(15deg)';
  button.replaceChildren(head);skinView(head,p,0,true);
 }catch{/* Keep the account icon usable while the server is offline. */}
}
return {show,own,avatar,hide:()=>modal.close(),modal,accountSession,request,esc,art,categories,icon,place,keyFor,points,money};
})();
