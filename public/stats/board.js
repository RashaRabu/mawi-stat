'use strict';
(()=>{
const {modal,accountSession,request,esc,art,categories,icon,place,keyFor,points,money}=MawiStats;
const $=sel=>document.querySelector(sel);
const tier=$('#tier'),period=$('#period'),notice=$('#notice');
const categoriesBar=$('#categories'),rows=$('#rows'),query=$('#find input');
const tabIndex=()=>{
 if(location.hash==='#top-donatur')history.replaceState(null,'','#donors');
 const key=location.hash==='#vote'?'votes':location.hash.slice(1);
 return Math.max(0,categories.findIndex(([k])=>k===key));
};
let active=tabIndex(),ranking=[],leaders=[],revision=0;
const monthLabel=v=>new Date(v+'-01T00:00:00Z').toLocaleDateString('id-ID',{month:'long',year:'numeric',timeZone:'Asia/Jakarta'});
const votes=p=>period.value?p.monthlyVotes:p.votes;
function fmt(p,k,unit=false){
 if(k==='overall')return points(p.points)+(unit?' poin':'');
 if(k==='time')return unit?p.time.replace('j ',' jam ').replace(/m$/,' mnt'):p.time;
 if(p[k]==null)return '—';
 if(k==='kd')return MawiStats.kdText(p.kd);
 if(k==='money')return money(p.money);
 return p[k].toLocaleString('id-ID')+(unit?' '+k:'');
}
const tag=p=>'<span class="tag" style="--rc:'+p.rc+'">'+esc(p.rank)+'</span>';
const medal=i=>['gold','silver','bronze'][i]||'';
const arrow='<span aria-hidden="true" class="arrow"></span>';
function renderPodium(key,teams){
 $('#podium').innerHTML=leaders.map((p,i)=>{
  const team=teams?.[i];
  const total=key==='top-donatur'?'Top Donatur':team?points(team.points)+' poin':key==='votes'?votes(p)+' vote':fmt(p,key,true);
  const position=team?.position??p.position??i+1;
  const caption=team?'Wakil · '+p.name:p.team;
  return `<div class="place ${medal(i)}" style="--rank:${p.rc}">
   <button class="scene" aria-label="Putar selebrasi ${esc(p.name)}" title="Klik untuk selebrasi"><canvas aria-hidden="true"></canvas></button>
   <span class="num" aria-hidden="true">${position}</span>
   <button class="desc" data-player="${esc(p.name)}" aria-label="Lihat profil ${esc(p.name)}${team?', wakil '+esc(team.name):''}, peringkat ${position}, ${esc(total)}">
     <span class="place-info">${team?'':tag(p)}<span class="teamline">${esc(caption)}</span></span>
     <strong>${esc(team?.name??p.name)}</strong>
     <span class="card-score">${art(key)}${esc(total)}</span>${arrow}
   </button>
  </div>`;
 }).join('');
 $('#podium').querySelectorAll('.scene').forEach((scene,i)=>{
  scene.onclick=skinView(scene.querySelector('canvas'),leaders[i],2,'podium');
 });
}

const supporters=$('#supporters');
function moreSupporters(data){
 const start=data.page===1?3:0;
 for(const p of data.players.slice(start)){
   const button=document.createElement('button');
   button.innerHTML='<b>#'+p.position+'</b> '+esc(p.name);
   button.onclick=()=>MawiStats.show(p,button);
   supporters.append(button);
 }
 if(data.page*25<data.total){
   const next=document.createElement('button');
   next.textContent='Lihat donatur lainnya';
   next.onclick=async()=>{
     next.disabled=true;
     try{
       const result=await request({by:'top-donatur',page:data.page+1});
       if(!next.isConnected)return;
       next.remove();
       moreSupporters(result);
     }catch{next.disabled=false;next.textContent='Coba lagi'}
   };
   supporters.append(next);
 }
 supporters.hidden=!supporters.childElementCount;
}
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
let playing=[],cheerTimers=[];
function stopEntry(){
 for(const timer of cheerTimers)clearTimeout(timer);
 cheerTimers=[];
 for(const animation of playing)animation.cancel();
 playing=[];
}
function playEntry(){
 stopEntry();
 if(reduceMotion.matches||!Element.prototype.animate)return;
 const ease='cubic-bezier(.21,.75,.26,1)';
 function move(node,keys,duration,delay=0,easing=ease){
   playing.push(node.animate(keys,{duration,delay,easing,fill:'backwards'}));
 }
 function lift(node,delay,y=24,duration=420){
   move(node,[{opacity:0,transform:'translateY('+y+'px)'},{opacity:1,transform:'translateY(0)'}],duration,delay);
 }
 const ribbon=(el,t)=>move(el,[
   {transform:'translateY(-102%)'},
   {transform:'translateY(0) scaleY(1.12)',offset:.68},
   {transform:'translateY(-4%)',offset:.85},
   {transform:'translateY(0)'}],350,t,'ease-out');
 const podium=$('#podium');
 podium.querySelectorAll('.place').forEach((card,i)=>{
   const skin=card.querySelector('canvas'), label=card.querySelector('.desc'), medal=card.querySelector('.num');
    const t=30+i*110;
    if(matchMedia('(max-width:720px)').matches)lift(card,t,18,340);
    else move(card,[{clipPath:'polygon(0 0,-2% 0,-30% 100%,0 100%)'},
      {clipPath:'polygon(0 0,130% 0,100% 100%,0 100%)'}],510,t,'cubic-bezier(.42,0,.16,1)');
    move(skin,[{transform:'translateX(52%)',opacity:0},{transform:'translateX(0)',opacity:1}],490,t+210);
    const scene=card.querySelector('.scene');
    // Replay for each newly mounted podium. Don't restart on search/paging.
    const delay=ms=>new Promise(done=>cheerTimers.push(setTimeout(done,ms)));
    // Give a slow texture a short head start without holding up the page.
    Promise.all([delay(t+360),Promise.race([skin.skinReady,delay(t+1050)])]).then(()=>{
      if(scene.isConnected&&!reduceMotion.matches&&!modal.open)scene.onclick();
    });
    move(label,[{transform:'translateX(-28px)',opacity:0},{transform:'translateX(0)',opacity:1}],365,t+145);
    ribbon(medal,t+175);
 });
 lift($('#standings .listbar'),385,14,360);
 lift($('#columns'),440,12,320);
 document.querySelectorAll('#rows > :nth-child(-n+6)').forEach((el,i)=>lift(el,470+i*48,15,320));
}
reduceMotion.addEventListener('change',stopEntry);

$('#compare').onclick=e=>MawiStats.compare(null,null,e.currentTarget);
const baseline=document.createElement('p');
baseline.id='baseline';
$('#columns').before(baseline);
const progress=(p,k)=>k==='votes'&&period.value?'':MawiStats.movement(p,k);
function teamBoard(teams){
 $('#columns').replaceChildren();
 query.placeholder='Cari team atau anggota…';
 query.setAttribute('aria-label','Cari team atau anggota');
 $('#missing').textContent='Team atau anggota tidak ditemukan.';
 rows.innerHTML=teams.map((t,i)=>`<details class="team-row ${medal((t.position??i+1)-1)}">
   <summary><b class="shield">${t.position??i+1}</b><span><strong>${esc(t.name)}</strong>
   <small>${t.members.length} anggota · ${t.kills.toLocaleString('id-ID')} kills</small></span>
   <b>${points(t.points)} <small>poin</small></b></summary>
   <div>${t.members.map(m=>`<button type="button" data-member="${esc(m.name)}"><b>${esc(m.name)}</b>
    <span>${points(m.points)} poin ›</span></button>`).join('')}</div></details>`).join('');
}
rows.addEventListener('click',async e=>{
 const btn=e.target.closest('[data-member]');
 if(!btn||btn.disabled)return;
 btn.disabled=true;
 const state=btn.querySelector('span'),old=state.textContent;
 state.textContent='Memuat…';
 try{
  const p=await request({player:btn.dataset.member});
  if(btn.isConnected)MawiStats.show(p,btn);
  state.textContent=old;
 }catch{state.textContent='Coba lagi'}
 finally{btn.disabled=false}
});
const ready=new Promise(resolve=>window.mawiTransition(resolve));
// Skip expensive skin decoding for rows outside the current viewport.
const portraits=new WeakMap();
const visibleRows=window.IntersectionObserver&&new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting||!target.isConnected)continue;
  visibleRows.unobserve(target);
  const item=portraits.get(target);
  if(item){portraits.delete(target);skinView(target,item.p,item.mode,item.portrait??true)}
 }
},{rootMargin:'100px'});
const personal=$('#personal');
const ranks=[...STORE.ranks].reverse();
for(const r of ranks)tier.add(new Option(r.nama,r.id));
tier.onchange=()=>loadList();
function directory(data){
  $('#columns').hidden=true;
  $('#playersTitle').textContent=data.total.toLocaleString('id-ID')+' pemain';
  const selected=tier.selectedOptions[0].text;
  if(!data.total&&!query.value.trim()){
    $('.empty').hidden=true;
    rows.innerHTML='<p class="no-members">'+(tier.value?'Belum ada pemain '+esc(selected)+'.':'Belum ada pemain dengan rank Crocs sampai Custom.')+'</p>';
    return;
  }
  const sections=[];
  for(const r of ranks){
    const players=ranking.filter(p=>p.supporterRank===r.id);
    if(!players.length)continue;
    sections.push(`<section class="members" style="--tone:${r.warna}">
      <h3>${esc(r.nama)}</h3>
      <div class="member-grid">${players.map(p=>`<button class="member" data-player="${esc(p.name)}" aria-label="Lihat profil ${esc(p.name)}">
        <canvas aria-hidden="true"></canvas>
        <strong>${esc(p.name)}</strong>
        ${r.id==='custom'&&p.rank.toLowerCase()!=='custom'?'<small>'+esc(p.rank)+'</small>':''}
      </button>`).join('')}</div></section>`);
  }
  rows.innerHTML=sections.join('');
  const byName=new Map(ranking.map(p=>[p.name,p]));
  rows.querySelectorAll('canvas').forEach(cv=>{
    const p=byName.get(cv.parentElement.dataset.player);
    if(!visibleRows){skinView(cv,p,2,'directory');return}
    portraits.set(cv,{p,mode:2,portrait:'directory'});
    visibleRows.observe(cv);
  });
}
const metricLabels={kills:'Kills',money:'Uang',shards:'Shards',seconds:'Playtime',votes:'Vote'};
const local=n=>n.toLocaleString('id-ID',{maximumFractionDigits:3});
const dateWIB=n=>new Date(n).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' WIB';
function quantity(k,n){
 if(n==null)return '—';
 if(k==='money')return money(n);
 if(k==='seconds')return (n>=3600?Math.floor(n/3600)+'j ':'')+(n>=60?Math.floor(n/60)%60+'m ':'')+(n%60||!n?n%60+'d':'');
 if(k==='overall'||k==='teams')return local(n)+' poin';
 if(k==='kd')return local(n)+' K/D';
 return local(n)+' '+(metricLabels[k]||'');
}
function personalCard(mine,key,user){
 personal.hidden=!user;
 if(!user)return;
 if(!mine){
  personal.innerHTML='<b>'+esc(user.nick)+'</b><p>'+(key==='teams'?'Team belum masuk peringkat.':'Belum ada peringkat untuk kategori ini.')+'</p>';
  return;
 }
 const k=keyFor(key), {score,position,target}=mine;
 let goal='Kamu di posisi pertama!';
 if(target){
  const delta=target.score-score;
  const exact=k==='money'?'$'+local(delta):quantity(k,delta);
  const show=(delta<.001&&['kd','overall','teams'].includes(k))?'kurang dari 0,001':exact;
  goal='Tambah '+show+' untuk menyamai '+esc(target.name)+' (#'+target.position+').';
  if(k==='kd')goal='Target K/D '+local(target.score)+' untuk menyamai '+esc(target.name)+'.';
  if(k==='teams'||k==='overall')goal='Selisih '+show+' dari '+esc(target.name)+' (#'+target.position+').';
 }
 personal.innerHTML=`<div class="race-top"><strong>#${position}</strong><div><small>${key==='teams'?'Team kamu':'Peringkat kamu'}</small>
 <b>${esc(mine.name)}</b></div><b>${quantity(k,score)}</b></div>
 <div class="race-track"><i style="width:${target?Math.max(0,Math.min(100,100*score/Math.max(target.score,.00001))):100}%"></i></div>
 <p>${goal}</p>${mine.updated?'<small>Sinkron akun · '+dateWIB(mine.updated)+'</small>':''}`;
}
$('#refresh-stats').onclick=()=>renderBoard();

async function renderBoard(){
 const token=++revision;
 clearTimeout(searchTimer);
 query.value='';
 leaders=[];
 $('.empty').hidden=true;
 pager.hidden=true;
 stopEntry();
 const [key,label,title,desc]=categories[active];
 const isVote=key==='votes',isDirectory=key==='donors';
 tier.hidden=!isDirectory;
 tier.disabled=true;
 document.title=isDirectory?title+' • MawiSMP':'Leaderboard • MawiSMP';
 categoriesBar.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===active));
 $('#title').textContent=title;
 $('#description').textContent=desc;
 $('#board').dataset.mode=key;
 $('#rules').hidden=key!=='overall';
 $('#board').classList.toggle('voting',isVote);
 period.hidden=!isVote;$('#description').hidden=isVote;
 $('#standings').hidden=true;
 $('#podium').replaceChildren();
 supporters.replaceChildren();supporters.hidden=true;
 visibleRows?.disconnect();rows.replaceChildren();
 notice.hidden=false;
 notice.textContent='Memuat statistik…';
 const user=accountSession.read();
 const params={by:keyFor(key)};
 if(user&&!isDirectory)params.me=MawiStats.ownName(user);
 if(isDirectory&&tier.value)params.tier=tier.value;
 personal.hidden=true;
 $('#sync-time').textContent='';
 $('#refresh-stats').disabled=true;
 if(isVote&&period.value)params.month=period.value;
 try{
  const [data,featured]=await Promise.all([request(params),
    isDirectory?request({by:'top-donatur'}).catch(()=>null):null,ready]);
  if(token!==revision)return;
  $('#refresh-stats').disabled=false;
  $('#sync-time').textContent=data.updated?'Sinkron terbaru · '+dateWIB(data.updated):'';
  if(!isDirectory)personalCard(data.mine,key,user);
  baseline.hidden=true;
  $('#voteCaption').hidden=true;
  if(isDirectory){
    tier.disabled=false;
    notice.hidden=!!featured;
    if(!featured)notice.textContent='Top Donatur belum bisa dimuat. Tekan Perbarui untuk mencoba lagi.';
    else if(featured.players.length){
      leaders=featured.players.slice(0,3);
      renderPodium('top-donatur');
      moreSupporters(featured);
    }
    $('#standings').hidden=false;
    query.placeholder='Cari nama pemain…';
    query.setAttribute('aria-label','Cari nama pemain');
    $('#missing').textContent='Nama tidak ditemukan di rank ini.';
  }else if(key==='teams'){
    if(!data.teams.length){notice.textContent='Belum ada team yang tersinkron.';return}
    notice.hidden=true;
    $('#standings').hidden=false;
    leaders=data.teams.slice(0,3).map(t=>t.representative).filter(Boolean);
    renderPodium(key,data.teams);
  }else{
    query.placeholder='Cari semua pemain…';
    ranking=data.players;
    if(isVote){
      period.replaceChildren(new Option('Total vote',''));
      for(const m of data.months||[])if(/^\d{4}-\d\d$/.test(m))period.add(new Option(monthLabel(m),m));
      period.value=params.month||'';
    }
    notice.hidden=ranking.length>0;
    if(!ranking.length)notice.textContent='Belum ada data untuk kategori ini. Cari nama untuk melihat profil.';
    $('#standings').hidden=false;
    if(ranking[0]?.since && !(isVote&&period.value)){
     baseline.hidden=false;
     baseline.textContent='Perubahan posisi sejak '+new Date(ranking[0].since).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB';
    }
    $('#voteCaption').hidden=!isVote;
    $('#voteCaption').textContent=period.value?'Jumlah vote selama '+monthLabel(period.value)+'.':'Jumlah vote sepanjang waktu.';
    query.setAttribute('aria-label','Cari semua pemain di kategori ini');
    $('#missing').textContent='Pemain tidak ditemukan di kategori ini.';
    leaders=ranking.slice(0,3);
    renderPodium(key);
  }
  drawList(data);
  await ready;
  if(token!==revision)return;
  playEntry();
 }catch(e){
  if(token!==revision)return;
  notice.hidden=false;
  $('#refresh-stats').disabled=false;
  notice.innerHTML='Statistik server belum tersedia. <button>Coba lagi</button>';
  notice.querySelector('button').onclick=renderBoard;
 }
}
const pager=$('#pager');
let searchTimer, currentPage=1;
function drawList(data){
  const [key,label]=categories[active];
  const isVote=key==='votes',limit=isVote?10:25;
  const total=data.total, page=data.page||1, pages=Math.ceil(total/limit);
  currentPage=page;
  const noun=key==='teams'?'team':'pemain';
  const start=(page-1)*limit;
  $('#playersTitle').textContent=query.value.trim()?total+' '+noun+' ditemukan':
   page===1?'Top '+Math.min(limit,total)+' '+noun:'Peringkat '+(start+1)+'–'+Math.min(start+limit,total);
  $('#matches').textContent=total+' '+noun+' ditemukan.';
  $('.empty').hidden=total>0||!query.value.trim();
  $('#columns').hidden=!total;
  if(!total&&!query.value.trim())$('#playersTitle').textContent='Cari pemain';
  pager.hidden=pages<=1;
  $('#prev').disabled=page<=1;
  $('#next').disabled=page>=pages;
  $('#page').textContent=page+' / '+pages+' · '+total+' '+noun;
  if(key==='teams'){ranking=[];teamBoard(data.teams);return}
  ranking=data.players;
  if(key==='donors'){directory(data);return}
  const pending=p=>`<button class="row pending-stat" data-player="${esc(p.name)}">
    <span aria-label="Belum berperingkat">—</span><canvas aria-hidden="true"></canvas>
    <strong>${esc(p.name)}</strong><small>Belum ada data</small>${arrow}</button>`;
  const position=(p,i)=>p.position??p.places[keyFor(key)]??start+i+1;
  const others=key==='overall'?categories.slice(1,6):categories.slice(1,6).filter(([k])=>k!==key).slice(0,2);
  if(isVote){
   $('#columns').innerHTML='<span>Posisi</span><span>Pemain</span><span class="value">Vote</span>';
   rows.innerHTML=ranking.map((p,i)=>p.position===null?pending(p):`<button class="row cols ${medal(position(p,i)-1)}" data-player="${esc(p.name)}">
    <span class="v-number">${position(p,i)}</span>
    <span class="person"><canvas aria-hidden="true"></canvas><strong>${esc(p.name)}</strong></span>
    <span class="v-count">${art('votes')}<b>${esc(votes(p))}</b> vote ${progress(p,key)}</span>${arrow}</button>`).join('');
  }else{
 $('#columns').innerHTML='<span>Posisi</span><span>Player</span>'+others.map((c,i)=>'<span class="more '+(i?'last':'')+'">'+(c[0]==='votes'?'Total vote':c[1])+'</span>').join('')+'<span class="value">'+(key==='overall'?'Poin':label)+'</span>';
 rows.innerHTML=ranking.map((p,i)=>p.position===null?pending(p):`
  <button class="row cols ${medal(position(p,i)-1)}" data-player="${esc(p.name)}">
  <span class="badge"><b>${position(p,i)}.</b><canvas aria-hidden="true"></canvas></span>
  <span class="person"><strong>${esc(p.name)}</strong><span>${tag(p)} ${progress(p,key)}</span></span>
  ${others.map(([k],j)=>'<span class="more '+(j?'last':'')+'">'+(key==='overall'?place(p,k):esc(fmt(p,k)))+'</span>').join('')}
  <span class="value">${esc(fmt(p,key))}</span>${arrow}</button>`).join('');
  }
  rows.querySelectorAll('canvas').forEach((cv,i)=>{
    const mode=isVote?0:2;
    if(!visibleRows){skinView(cv,ranking[i],mode,true);return}
    cv.width=mode?28:9;cv.height=mode?19:9;
    portraits.set(cv,{p:ranking[i],mode});
    visibleRows.observe(cv);
  });
}
function loadList(page=1,delay=0,open=false){
 const token=++revision;
 clearTimeout(searchTimer);
 const key=categories[active][0];
 const params={by:keyFor(key),page,q:query.value.trim()};
 if(key==='votes'&&period.value)params.month=period.value;
 if(key==='donors'){if(tier.value)params.tier=tier.value}
 else if(params.q && key!=='teams')params.includeUnranked=1;
 $('#playersTitle').textContent='Memuat…';
 $('.empty').hidden=true;
 pager.hidden=true;
 visibleRows?.disconnect();rows.replaceChildren();
 searchTimer=setTimeout(async()=>{
  try{
   const data=await request(params);
   if(token!==revision)return;
   drawList(data);
   if(open && data.total===1){
     const first=rows.firstElementChild;
     (first.querySelector('summary,[data-player]')||first).click();
   }
  }catch{
   if(token!==revision)return;
   $('#playersTitle').textContent='Gagal memuat peringkat';
   $('#matches').textContent='Pencarian gagal.';
   const retry=document.createElement('button');
   retry.textContent='Coba lagi';
   retry.onclick=()=>loadList(page);
   rows.replaceChildren(retry);
  }
 },delay);
}
function goToPage(n){
 $('#standings').scrollIntoView({block:'start'});
 loadList(n);
}
$('#prev').onclick=()=>goToPage(currentPage-1);
$('#next').onclick=()=>goToPage(currentPage+1);
period.onchange=renderBoard;
function selectTab(i){
 active=i;query.value='';
 history.replaceState(null,'','#'+categories[i][0]);
 renderBoard();
}
categoriesBar.innerHTML=categories.map(([key,label],i)=>`<button data-idx="${i}" data-key="${key}">${art(key)}${label}</button>`).join('');
categoriesBar.onclick=e=>{
 const btn=e.target.closest('button');
 if(!btn || active===+btn.dataset.idx)return;
 selectTab(+btn.dataset.idx);
 categoriesBar.scrollTo({left:btn.offsetLeft-categoriesBar.offsetLeft-(categoriesBar.clientWidth-btn.offsetWidth)/2,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
};
window.addEventListener('hashchange',()=>{active=tabIndex();query.value='';renderBoard()});
query.oninput=()=>loadList(1,220);
$('#clear').onclick=()=>{query.value='';loadList();query.focus()};
$('#find').onsubmit=e=>{e.preventDefault();loadList(1,0,true)};
$('#find').insertAdjacentHTML('afterbegin',icon('search'));
$('#board').onclick=e=>{
 const button=e.target.closest('[data-player]');
 if(!button)return;
 const p=(button.closest('#podium')?leaders:ranking).find(p=>p.name===button.dataset.player);
 if(p)MawiStats.show(p,button);
};
const my=$('.my');
function sync(){
 my.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12 2a5 5 0 1 0 0 10 5 5 0 1 0 0-10M3 22a9 8 0 0 1 18 0Z"/></svg>';
 my.title='Login Minecraft';my.setAttribute('aria-label',my.title);
 MawiStats.avatar(my);
}
my.onclick=()=>MawiStats.own(my);
accountSession.watch(()=>{MawiStats.hide();sync();renderBoard()});
window.addEventListener('mawi-logout',()=>{sync();personal.hidden=true;personal.replaceChildren()});
$('#cart').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M1 2h4l1 3h17l-3 11H7L4 5H1zm9 16a2 2 0 1 0 0 4 2 2 0 1 0 0-4m8 0a2 2 0 1 0 0 4 2 2 0 1 0 0-4"/></svg>';
sync();
renderBoard();
ready.then(()=>{
 if(new URLSearchParams(location.search).has('me')){
  history.replaceState(null,'',location.pathname+location.hash);
  if(accountSession.read())MawiStats.own(my);
 }
});
  $('footer').innerHTML=`${STORE.footerLogo?`<a class="wordmark" href="./index.html#home" aria-label="MawiSMP"><img src="${esc(STORE.footerLogo)}" alt="MawiSMP" width="704" height="410"></a>`:''}
   <p><strong>MawiSMP</strong> • All Rights Reserved.</p>
   <div><a href="./index.html#tutorial">Tutorial Beli</a><a href="./index.html#rules">Rules</a><a href="${STORE.vote}" target="_blank" rel="noopener">Vote</a>
   <a href="${STORE.discord}" target="_blank" rel="noopener">Discord</a><a href="${STORE.channel}" target="_blank" rel="noopener">WhatsApp</a><button data-action="copy">Copy IP</button></div>`;
$('footer button').onclick=async()=>{
 try{
   await navigator.clipboard.writeText(STORE.ip);
   $('#toast').textContent='IP disalin · '+STORE.ip;
   setTimeout(()=>$('#toast').textContent='',2200);
 }catch{window.prompt('Salin IP server',STORE.ip)}
};
})();
