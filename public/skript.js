'use strict';
const $ = selector => document.querySelector(selector);
const rp = n => 'Rp' + n.toLocaleString('id-ID');
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths = {
  cart:'M1 2h4l1 3h17l-3 11H7L4 5H1zm9 16a2 2 0 1 0 0 4 2 2 0 1 0 0-4m8 0a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
  user:'M12 2a5 5 0 1 0 0 10 5 5 0 1 0 0-10M3 22a9 8 0 0 1 18 0Z',
  info:'M12 1a2.4 2.4 0 1 0 0 4.8A2.4 2.4 0 1 0 12 1M8 8h6v11h3v3H7v-3h3v-8H8Z',
  gift:'M2 8h20v5h-9V8h-2v5H2zm2 6h7v8H4zm9 0h7v8h-7zM12 5C9-2 1 2 5 7l2 1h10l2-1c4-5-4-9-7-2M7 4q2-1 3 2-5 0-3-2m10 0q2 2-3 2 1-3 3-2',
  trash:'M8 2h8v2h6v3H2V4h6zM4 9h16l-2 13H6z',
  close:'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z',
  back:'M14 4l3 3-5 5 5 5-3 3-8-8z',
  swap:'M1 8l6-6v4h11v4H7v4zm22 8-6 6v-4H6v-4h11v-4z'
};
const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${paths[id]}"/></svg>`;
function pixel(rows, palette) {
  return `<svg class="pixel" aria-hidden="true" shape-rendering="crispEdges" viewBox="0 0 ${rows[0].length} ${rows.length}">${rows.map((line,y)=>[...line].map((c,x)=>palette[c]?`<path fill="${palette[c]}" d="M${x} ${y}h1v1h-1z"/>`:'').join('')).join('')}</svg>`;
}
const tree = pixel([
'.......y.......','......yyy......','.......y.......','......ggd......','.....wgggd.....','....wwgggrd....','.....ggydd.....','....grggggd....','...wgggggbdd...','..wwwggddddd...','....ggggggd....','...ggybgggrd...','..wggggggggdd..','.wwwgrggyddddd.','ggggggddddddddd','......ttt......','......ttt......'
],{y:'#ffcd36',w:'#f5ffff',g:'#46bc47',d:'#158039',r:'#ff5248',t:'#995725',b:'#55e7ff'});
function productArt(p) {
  if(p.foto) return `<img src="${esc(p.foto)}" alt="">`;
  if(p.type==='miscellaneous'){
    const shapes={
      map:['.tttttttttttt.','.tbbbbbbbbbbt.','.twwwbbbbbyyt.','.tbbbbbbbyyyt.','.tbbbbbbbbbwt.','.tbbbwbbbbbbt.','.tbbwaybbbwbt.','.tbwaaatbwaat.','.tbaaaatatatt.','.taaatttatttt.','.tttttttttttt.','.twwwwwwwwwwt.','.tttttttttttt.'],
      plan:['..ttttttttttt.','.twwwwwwwwwtwt','.taaaaaaaaattt','.taaaawaaaat..','.taaawwwaaat..','.taawwwwwaat..','.tawawawawat..','.taawwwwwaat..','.taaaaaaaaat..','.twwwwwwwwwt..','twwwwwwwwwwt..','tttttttttttt..','..............'],
      pick:['.........oo...','....oooooyto..','...owwwwwaoo..','..oaaaaaaawao.','..oooooaytowo.','......oytoowo.','.....oyto.oao.','....oyto..oao.','...oyto...oao.','..oyto....oo..','.oyto.........','oyto..........','.oo...........'],
      cage:['.oooooooooooo.','oaaaaaaaaaaaao','oadodododododo','odooyddddoyodo','oadoowwwwwoodo','ododwwwwwwwodo','oadowooowowodo','ododwowowowodo','oadodwwwwwdodo','ododowowowoodo','oadodododododo','oaaaaaaaaaaaao','.oooooooooooo.'],
      heart:['..............','..ooo....ooo..','.owwyo..owwyo.','owwaayooaaaayo','owaaaaaaaaaayo','oaaaaaaaaaayyo','.oaaaaaaaayyo.','..oaaaaaayyo..','...oaaaayyo...','....oaayyo....','.....oyyo.....','......oo......','..............']
    };
    return pixel(shapes[p.icon],{a:p.warna,o:'#171828',w:'#fff5d4',y:'#dc892b',t:'#91512b',b:'#55b4ee',d:'#344267'});
  }
  const cape = ['...yyyyyyyyyyyyyy...','..yyoaaaaaaaaaaoyy..','...yoaaaaaaaaaaoy...','....oaaaaaaaaaao....','....oaaaaaaaaaao....','....oaaaawwaaaao....','....oawaawwaawao....','....oawwwwwwwwao....','....oaayyyyyyaao....','....oaaaaaaaaaao....','....oaaaaaaaaaao....','....oaaaaaaaaaao....','....oaaaaaaaaooo....','....oaaaaaooo.......','....oaaooo..........','....ooo.............'];
  const key = ['...........aaaa.','..........ayyyaa','.........aya..ya','.........ay...ya','.........aya..ya','........ayyyyyya','.......ayaaaaaa.','......aya.......','.....aya........','....aya.........','...ayaaa........','..aya.aaa.......','.ayaaa.a........','aaya.aa.........','.aaa............','..aa............'];
  return pixel(p.type==='keys'?key:cape,{a:p.warna,o:'#0007',w:'#fff8d0',y:'#ffd36a'});
}
const categories = {
  ranks:['RANKS','Pilih rank untuk melihat fitur, permission dan isi kit.'],
  shards:['SHARDS','Top up shards untuk membeli item dan upgrade di dalam game.'],
  keys:['CRATE KEYS','Pilih crate dan jumlah key yang kamu mau.'],
  leaderboard:['Leaderboard','Peringkat pemain MawiSMP'],
  miscellaneous:['Miscellaneous','Map Art, schematic, pickaxe, spawner dan donasi untuk tim MawiSMP.']
};
const rules = 'Pastikan nickname dan produk yang dibeli sudah benar. Pembelian yang telah diproses tidak dapat di-refund, kecuali karena kesalahan pihak MawiSMP atau ketentuan hukum. Pembelian tidak memberikan kekebalan terhadap peraturan server. Dengan membeli, kamu dianggap menyetujui ketentuan tersebut.';
const read = key => { try { return JSON.parse(localStorage.getItem('mawi2_'+key)); } catch { return null; } };
const save = (key,v) => { try {localStorage.setItem('mawi2_'+key,JSON.stringify(v));} catch {} };
const validUser = u => u && ['Java','Bedrock'].includes(u.edition) && typeof u.nick==='string' &&
  (u.edition==='Java'?/^[a-zA-Z0-9_]{3,16}$/:/^[\p{L}\p{N}_ .-]{1,24}$/u).test(u.nick) && u.nick.trim();
let user = read('user');
if(!validUser(user)) user = null;
let cart = read('cart');
if(!Array.isArray(cart)) cart = [];
let products, route, notice, returnToCart=false;
const modal = $('dialog');
const find = id => products.find(p=>p.id===id);
const go = page => location.hash==='#'+page ? render() : location.hash=page;
const label = p => p.type==='ranks' ? p.nama+' · '+(p.hari?p.hari+' hari':p.durasi||'Permanen') : p.nama;
function tell(s) {
  clearTimeout(notice);
  if(modal.open){const alert = modal.querySelector(".feedback"); if(alert){alert.textContent=s;alert.scrollIntoView?.({block:"nearest"});return;}}
  $('#toast').textContent=s;
  notice=setTimeout(()=>$('#toast').textContent='',2700);
}
function header() {
  $('header').innerHTML=`<a class="brand" href="#home"><img src="${esc(STORE.logo)}" alt="">MawiSMP</a>
    <nav><a href="#cart" aria-label="Keranjang, ${cart.length} produk" title="Keranjang">${icon('cart')}${cart.length?`<b>${cart.length}</b>`:''}</a>
    <a href="#account" aria-label="Akun Minecraft" title="${esc(user?.nick||'Login')}">${icon('user')}</a></nav>`;
  if(user){
    const btn=$('header a[href="#account"]');
    MawiStats.avatar(btn);
    btn.onclick=e=>{e.preventDefault();MawiStats.own(btn)};
  }
}
function wordmark(){
  const letters={
    M:['1100011','1110111','1111111','1011101','1001001','1000001','1000001'],
    A:['1111111','1111111','1001001','1110111','1100011','1101011','1100011'],
    W:['1001001','1001001','1101011','1101011','1111111','1110111','1100011'],
    I:['11','11','11','11','11','11','11'],
    S:['11111','11000','11000','11111','00011','00011','11111'],
    P:['11111','11011','11011','11111','11000','11000','11000']
  };
  function line(word,x,y,fill,shadow) {
    let path='';
    for(const letter of word){
      const rows=letters[letter];
      rows.forEach((row,i)=>[...row].forEach((value,j)=>{if(value==='1')path+='M'+(x+j)+' '+(y+i)+'h1v1h-1Z';}));
      x+=rows[0].length+0.65;
    }
    return `<path d="${path}" transform="translate(0 1.1)" stroke="#080808" stroke-width="1.15"/>
      <path d="${path}" stroke="#080808" stroke-width="1.15"/>
      <path d="${path}" transform="translate(0 .65)" fill="${shadow}"/><path d="${path}" fill="${fill}"/>`;
  }
  return `<a class="wordmark" href="#home" aria-label="MawiSMP"><svg viewBox="0 0 27 18">
    <defs><pattern id="stripe" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="3" height="3" fill="#c9f600"/><rect width="1" height="3" fill="#afe100"/></pattern></defs>
    ${line('MAWI',1,1,'url(#stripe)','#556600')}${line('SMP',4.35,9,'#fff3d6','#bbb29c')}</svg></a>`;
}
function footer() {
  $('footer').innerHTML=`${STORE.footerLogo?`<a class="wordmark" href="#home" aria-label="MawiSMP"><img src="${esc(STORE.footerLogo)}" alt="MawiSMP" width="704" height="410"></a>`:wordmark()}
   <p><strong>MawiSMP</strong> • All Rights Reserved.</p>
   <div><a href="#tutorial">Tutorial Beli</a><a href="#rules">Rules</a><a href="${STORE.vote}" target="_blank" rel="noopener">Vote</a>
   <a href="${STORE.discord}" target="_blank" rel="noopener">Discord</a><a href="${STORE.channel}" target="_blank" rel="noopener">WhatsApp</a><button data-action="copy">Copy IP</button></div>`;
}
function saleBanner() {
  const flash = products.filter(p=>p.flash);
  if(!flash.length) return '';
  const offer = rankDiscountLabel(products);
  const subtitle = flash.map(p=>p.nama+' '+rp(p.harga)).join(' • ');
  const duration = flash.every(p=>p.hari===flash[0].hari)?' · '+flash[0].hari+' HARI':'';
  return `<a href="#ranks" class="box event">
    <div class="promo">${tree}<div>
      <h1>${esc(STORE.event.judul)}</h1>
      ${offer?`<strong class="rank-discount">${esc(offer)}</strong>`:''}
      <strong>${esc(subtitle+duration)}</strong>
    </div></div>
    <div class="countdown" role="timer" aria-label="Sisa waktu promo">${['Hari','Jam','Menit','Detik'].map(unit=>`<div><b>00</b><small>${unit}</small></div>`).join('')}</div>
  </a>`;
}
function home() {
  return saleBanner()+`<section class="grid categories">${Object.entries(categories).map(([id,[title]],i)=>
    `<a class="category" href="${id==='leaderboard'?'./leaderboard.html':'#'+id}"><div class="photo" style="--x:${i%2*100}%;--y:${Math.floor(i/2)*100}%;${STORE.covers[id]?`background-image:url('${esc(STORE.covers[id])}');background-size:cover;background-position:center`:''}"></div><div class="caption"><h2>${title}</h2>Click to view</div></a>`).join('')}</section>
    <section class="grid notes"><article class="box"><h2>Informasi</h2><p>Kami terus menjaga server tetap online dan mengembangkan fitur baru. Setiap pembelian di toko ini membantu tim MawiSMP membiayai operasional server. Terima kasih sudah ikut mendukung kami!</p></article>
    <article class="box"><h2>Rules pembelian</h2><p>${rules}</p><a class="link terms-link" href="#rules">Ketentuan rank</a></article></section>`;
}
function tick() {
  const now = Date.now();
  if(stateKey(now)!==lastState) {render();tell('Periode promo berubah. Cek kembali harga pesanan.');return;}
  const t = Math.max(0,Math.ceil((Date.parse(STORE.event.selesai)-now)/1000));
  const times=[Math.floor(t/86400),Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60];
  document.querySelectorAll('.countdown b').forEach((el,i)=>el.textContent=String(times[i]).padStart(2,'0'));
}
const heading = (title,desc='',offer='')=>`<section class="box heading"><a aria-label="Kembali ke toko" href="#home">${icon('back')}</a><h1>${esc(title)}</h1>
  ${offer?`<strong class="rank-discount">${esc(offer)}</strong>`:''}
  ${desc?`<p>${esc(desc)}</p>`:''}</section>`;
function action(name, ico, text, id='',extra='') {
  return `<button type="button" class="btn ${extra}" data-action="${name}" data-id="${id}" aria-label="${esc(text)}" title="${esc(text)}">${icon(ico)}</button>`;
}
function price(p,q,exact=false) {
  if(p.nominal&&!exact)return '<strong class="price">Nominal bebas</strong>';
  if(p.harga==null) return '<strong class="price">Hubungi admin</strong>';
  return `<strong class="price">${q.pct?`<s>${rp(q.base)}</s> `:''}${rp(q.total)}</strong>`;
}
const buttons=p=>p.nominal?'<button type="button" class="btn donate-btn" data-action="buy" data-id="'+p.id+'">Isi nominal</button>':action('buy','cart','Beli '+p.nama,p.id)+action('gift','gift','Gift '+p.nama,p.id);
function keyChoices(p) {
  const step=quantityStep(p);
  return p.paket.length ? p.paket.map(([n])=>n) : [1,2,3,5].map(n=>n*step);
}
function productMeta(p) {
  if(p.meta)return p.meta;
  if(p.type==='ranks') return p.hari ? p.hari+' hari' : p.durasi||'Permanen';
  if(p.type==='keys') {
    const count=quantityStep(p);
    return count===1 ? 'Per key · Pilih jumlah' : 'Per '+count+' key · Pilih jumlah';
  }
  return p.bonus ? 'Termasuk bonus '+p.bonus.toLocaleString('id-ID') : 'Top up';
}
function listing(type) {
  const best = Math.max(...products.map(p=>p.terjual));
  return heading(...categories[type],type==='ranks'?rankDiscountLabel(products):'')+`<section class="grid products">${products.filter(p=>p.type===type).map(p=>{
    const q=quote(p);
    const upgrade=canUpgradeRank(p);
    return `<article class="box product ${p.nominal?'donation':''}">
      <div class="ribbons">${best>0 && p.terjual===best?'<small>Paling banyak di beli</small>':''}${p.flash?'<small>Flash Sale</small>':q.pct?`<small>−${q.pct}%</small>`:''}</div>
      <button class="art" data-action="info" data-id="${p.id}" aria-label="Lihat ${esc(p.nama)}">${productArt(p)}</button>
      <h2>${esc(p.nama)}</h2>
      <span class="meta">${esc(productMeta(p))}</span>
      ${price(p,q)}
      <div class="actions">${action('info','info','Info '+p.nama,p.id)}${buttons(p)}</div>
      ${upgrade?`<button class="link" data-action="upgrade" data-id="${p.id}">${icon('swap')} Upgrade rank</button>`:''}
    </article>`;
  }).join('')}</section>`;
}
function popup(title,body) {
  modal.innerHTML=`<div class="modal-inner"><div class="modal-top">${action('close','close','Tutup','','red close')}<h2 id="modal-title">${esc(title)}</h2></div>${body}<p role="alert" class="feedback"></p></div>`;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
}
function benefitList(title, items, variant='') {
  if (!items.length) return '';
  return `<section class="benefits ${variant}">
    <h3>${title}</h3>
    <ul>${items.map(item=>`<li>${item}</li>`).join('')}</ul>
  </section>`;
}

const rankTerms = [
  ...(STORE.upgradeRank ? [
    'Upgrade hanya berlaku dari rank permanen ke rank permanen yang lebih tinggi. Admin akan memeriksa masa berlaku rank.',
    'Diskon rank tujuan berlaku untuk selisih harga.',
    'Jika rank tujuan punya bonus pembelian, kamu hanya menerima selisihnya saat upgrade.'
  ] : []),
  'Bonus pembelian hanya diberikan satu kali.',
  'Kamu bisa klaim kit rank tertinggi yang kamu miliki. Rank Custom membuka semua kit.',
  'Command tertentu tidak bisa digunakan saat combat.',
  'Priority Join tidak menendang pemain lain.'
];
const rankTermsList=()=>`<ul class="terms-list">${rankTerms.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
const rankTermsFold=()=>`<details class="rank-terms"><summary>Ketentuan pembelian rank</summary>${rankTermsList()}</details>`;
const num=n=>n.toLocaleString('id-ID');
const rewardNames={shards:'Shards',money:'Money',common:'Common Key',primus:'Primus Key',nemesis:'Nemesis Key',baldwin:'Baldwin Key',spawner:'Spawner Key'};
function rewardText([key,amount]) {
  return (key==='money'?'$':'')+num(amount)+' '+rewardNames[key];
}
function rewardSection(q,from='') {
  if(!q.rewards.length) return '';
  const heading=from?'Selisih bonus upgrade':'Bonus pembelian';
  const items=q.rewards.map(item=>`<strong>${esc(rewardText(item))}</strong>`);
  return benefitList(heading,items,'extras rewards')+
    '<p class="bonus-note">Bonus hanya diberikan satu kali. Admin akan mengecek riwayat penerima.</p>';
}
function kitEquipment(gear) {
  if (!gear) return '';
  const {material,trim,trimMaterial,enchant:e}=gear;
  const item=(name,enchants)=>`<dt>${name}</dt><dd>${esc(enchants)}</dd>`;
  return `<details class="rank-terms kit-equipment">
    <summary>Detail armor &amp; tools</summary>
    <p>Armor trim · <strong>${esc(trim)}</strong> (${esc(trimMaterial)})</p>
    <p class="kit-shared">Semua item di bawah punya <strong>Unbreaking III</strong> dan <strong>Mending</strong>.</p>
    <h4>Armor ${esc(material)}</h4>
    <dl>
      ${item('Helmet','Protection '+e.protection)}
      ${item('Chestplate','Protection '+e.protection)}
      ${item('Leggings','Blast Protection '+e.blast)}
      ${item('Boots','Protection '+e.protection+', Feather Falling '+e.feather)}
    </dl>
    <h4>Tools ${esc(material)}</h4>
    <dl>
      ${item('Sword','Sharpness '+e.sharpness)}
      ${item('Pickaxe','Efficiency '+e.efficiency)}
    </dl>
  </details>`;
}

function kitDetails(p) {
  const command='/Kit '+p.nama;
  const photos=[].concat(p.kit || []).filter(Boolean);
  return `<section class="benefits rank-kit">
    <h3>CPVP Shulker Kit</h3>
    <div class="kit-command">
      <strong>${esc(command)}</strong>
      <button type="button" data-action="copy-kit" aria-label="Salin ${esc(command)}">Salin</button>
    </div>
    <span class="kit-status" role="status"></span>
    ${p.cooldownJam?`<p>Cooldown kit · <strong>${esc(p.cooldownJam)} jam</strong> (${p.cooldownJam/24} hari)</p>`:''}
    ${p.semuaKit?'<p>Akses ke <strong>semua kit</strong></p>':''}
    ${photos.map((src,i)=>`<a class="kit-photo" href="${esc(src)}" target="_blank" rel="noopener">
      <img class="kit" src="${esc(src)}" alt="Isi kit ${esc(p.nama)}${photos.length>1?' ('+(i+1)+')':''}">
      <span>Lihat ukuran penuh</span>
    </a>`).join('')}
    ${kitEquipment(p.gear)}
  </section>`;
}
function rankDetails(p,from='') {
  const index=STORE.ranks.findIndex(r=>r.id===(p.rank||p.id));
  const tiers=STORE.ranks.slice(0,index+1);
  const collect=field=>[...new Set(tiers.flatMap(tier=>tier[field]||[]))];
  const duration=p.hari ? `selama <strong>${esc(p.hari)} hari</strong>` : 'secara permanen';
  const intro=p.id==='custom'
    ? 'Rank Custom berlaku <strong>permanen</strong> dan mencakup semua fitur rank sebelumnya.'
    : `Rank ini memberi kamu akses ke fitur berikut ${duration}.`;
  const features=[];
  if(p.unlimited?.length) {
    features.push(`Tanpa batas · <strong>${p.unlimited.map(esc).join(', ')}</strong>`);
  }
  if(p.shardPerMenit) features.push(`<strong>${num(p.shardPerMenit)} Shards per menit</strong>`);
  if (p.limit) {
    const {auction,order,sethome}=p.limit;
    features.push(`Maksimal <strong>${auction} item di Auction House</strong>`,
      `Maksimal <strong>${order} Order</strong>`,
      `Maksimal <strong>${sethome} Sethome</strong>`);
  }
  for(const text of collect('fitur')) {
    if(text==='Exclusive Prefix' && p.fitur.includes('Custom Prefix')) continue;
    features.push(text==='Priority Join'?
      '<strong class="special">Priority Join</strong> saat server penuh <i>(tanpa menendang pemain lain)</i>':esc(text));
  }
  const commands=collect('commands').map(cmd=>`Akses <strong>${esc(cmd)}</strong>`);
  const extras=collect('extras').map(text=>`<strong>${esc(text)}</strong>`);
  const rewards=rewardSection(quote(p,1,from),from);
  return `<p class="intro">${intro}</p>
    ${benefitList('Features',features)}
    ${benefitList('Commands',commands,'commands')}
    ${commands.length?'<p class="bonus-note">Command tertentu tidak bisa digunakan saat combat.</p>':''}
    ${benefitList('Extras',extras,'extras')}
    ${kitDetails(p)}
    ${rewards || (p.flash?`<p class="bonus-note">Konfirmasi bonus pembelian rank ${esc(p.hari)} hari dengan admin.</p>`:'')}
    ${rankTermsFold()}`;
}

function info(p,from='') {
  let body='';
  if(p.type==='ranks') {
    body=rankDetails(p,from);
  } else if(p.type==='miscellaneous'){
    body='<p>'+esc(p.detail||p.nama+' berlaku sampai akhir season saat ini.')+'</p>';
  } else if(p.type==='shards') {
    body=`<h3>Isi paket</h3><p>${p.jumlah.toLocaleString('id-ID')} Shards${p.bonus?' <em>+'+p.bonus.toLocaleString('id-ID')+' bonus</em>':''}</p>
      <p>Shards masuk ke wallet di dalam game dan bisa digunakan untuk membeli item serta upgrade di MawiSMP.</p>`;
  } else {
    body=`<p>Gunakan key ini untuk membuka crate ${esc(p.nama.replace(/ Key$/,''))} di MawiSMP.</p>
    <h3>Paket key</h3>${keyChoices(p).map(n=>`<p>${n} key · ${rp(quote(p,n).total)}</p>`).join('')}
    ${p.bonus.map(([n,b])=>`<p><em>Mulai ${n} key, bonus ${b} key</em></p>`).join('')}`;
  }
  popup(from?'Upgrade '+find(from).nama+' ke '+p.nama:p.nama,`<div class="product-info">${body}
    <div class="purchase">
      ${price(p,quote(p,quantityStep(p),from))}
      ${from?'<button class="btn wide" data-action="close">Kembali ke keranjang</button>':`<div class="actions">${buttons(p)}</div>${canUpgradeRank(p)?'<button class="link upgrade-link" data-action="upgrade" data-id="'+p.id+'">'+icon('swap')+' Upgrade rank</button>':''}`}
    </div>
  </div>`);
}
function personFields(profile=null) {
  return `<div class="editions">${['Java','Bedrock'].map(e=>`<label><input name="edition" type="radio" required value="${e}" ${(profile?.edition||'Java')===e?'checked':''}><span>${e}</span></label>`).join('')}</div>
    <input type="text" name="nick" maxlength="24" placeholder="Enter your in-game username" aria-label="Nickname Minecraft" value="${esc(profile?.nick||'')}" required autocomplete="off">`;
}
function getPerson(form) {
  const u={edition:form.elements.edition.value,nick:form.elements.nick.value.trim()};
  if(validUser(u)) return u;
  tell(u.edition==='Java'?'Java perlu 3–16 huruf, angka atau garis bawah.':'Periksa lagi gamertag Bedrock.');
  form.elements.nick.focus();
  return null;
}
// Rank dari MawiStat adalah petunjuk untuk checkout. Admin tetap mengecek
// kepemilikan dan masa berlaku di LuckPerms sebelum memproses upgrade.
function lookupName(u) {
  const name=u.nick.trim();
  if(u.edition!=='Bedrock')return name;
  const prefix=STORE.rankCheck.prefixBedrock||'';
  return (name.startsWith(prefix)?'':prefix)+name.replace(/ +/g,'_');
}
const recipientKey = u => u.edition + ':' + lookupName(u).toLowerCase();
const manualCheck = 'Admin akan cek rank lewat WhatsApp sebelum pembayaran.';
const rankTier = id => STORE.ranks.findIndex(r=>r.id===id);
function rankLookup(person) {
  const cfg=STORE.rankCheck;
  if(!cfg?.url) return {manual:true, message:manualCheck};
  if(person.edition==='Bedrock'&&!cfg.prefixBedrock) return {manual:true,message:manualCheck};
  return fetchRank(lookupName(person),person.edition,cfg);
}
async function fetchRank(name, edition, cfg) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),5000);
  try {
    const url=new URL(cfg.url,location.href);
    if(cfg.url===STORE.statsUrl)url.searchParams.set('view','rank');
    url.searchParams.set('player',name);
    url.searchParams.set('edition',edition);
    const response=await fetch(url,{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(response.status===404) return {manual:true,message:'Nickname belum ditemukan. Periksa ejaan dan edisi. '+manualCheck};
    if(response.status===409)return {manual:true,message:'Ada lebih dari satu profil dengan nickname ini. '+manualCheck};
    if(!response.ok) throw Error();
    const data=await response.json();
    if(typeof data.name!=='string' || data.name.toLowerCase()!==name.toLowerCase() ||
       ((data.platform||data.edition) && (data.platform||data.edition)!==edition) || typeof data.rank!=='string') throw Error();
    const updated=Number(data.updated);
    const age=Date.now()-(updated<1e12?updated*1000:updated);
    if(!Number.isFinite(age) || updated<=0 || age < -60000)
      return {manual:true,message:'Data rank belum diperbarui. '+manualCheck};
    const stale=age>cfg.usiaMaksimalMenit*60000;
    const group=data.rank.replace(/§[0-9a-fklmnorx]/gi,'').trim().toLowerCase();
    const prefix=stale?'Rank terakhir di MawiStat · ':'Rank terdeteksi · ';
    if(cfg.tanpaRank.includes(group)) return {id:'',stale,message:prefix+'Casio. Belum ada rank berbayar.'};
    const id=Object.hasOwn(cfg.grup,group) ? cfg.grup[group] : group;
    const rank=STORE.ranks.find(r=>r.id===id);
    if(!rank) return {manual:true,message:prefix+(group||'tidak diketahui')+'. Grup perlu dicek admin.'};
    const permanent=typeof data.permanent==='boolean'?data.permanent:null;
    const suffix=permanent===true?' permanen':permanent===false?' sementara':'';
    return {id,permanent,stale,message:prefix+rank.nama+suffix};
  } catch {
    return {manual:true,message:'Data rank belum bisa dibaca. '+manualCheck};
  } finally {clearTimeout(timer);}
}
function assessRank(row, result) {
  const {p,c}=row;
  if(c.from && !canUpgradeRank(p)) return {blocked:true,message:'Pilihan rank ini tidak tersedia lagi.'};
  if(result.manual) return result;
  const source=rankTier(result.id), target=rankTier(p.rank||p.id);
  const status=msg=>result.message+' '+msg;
  if(target<0) return {manual:true,message:status(manualCheck)};
  if(result.permanent===false && !p.hari && !c.from)
    return {manual:true,message:status('Minta admin cek perpindahan ke rank permanen.')};
  if(!c.from && source===target && !p.hari && result.permanent==null)
    return {manual:true,message:status('Cek masa berlaku dulu agar rank tidak dibeli dua kali.')};
  if(source>=target) return {blocked:true,message:status(source===target?
    'Rank ini sudah dimiliki.':'Rank yang dimiliki lebih tinggi.')};
  if(c.from && result.id!==c.from)
    return {blocked:true,message:status('Rank asal upgrade tidak sesuai.')};
  if(c.from && result.permanent===false)
    return {blocked:true,message:status('Upgrade hanya untuk rank permanen.')};
  if(source>=0 && !p.hari && !c.from && result.permanent!==false && canUpgradeRank(p))
    return {offer:result.id,manual:true,message:status('Pilih upgrade untuk membayar selisih harga.')};
  if(result.stale)return {manual:true,message:status('Data lebih dari '+STORE.rankCheck.usiaMaksimalMenit+' menit. Admin perlu mengonfirmasi rank dan masa berlaku.')};
  if(c.from && result.permanent==null)
    return {manual:true,message:status('Admin perlu memastikan rank asal permanen.')};
  return result;
}
function profileRank(){
  const target=$('#profile-rank');
  if(!target||!user) return;
  Promise.resolve(rankLookup(user)).then(result=>{
    if(target.isConnected) target.textContent=result.message;
  });
}
function prepareRankChecks(rows,form) {
  const submit=form.querySelector('[type=submit]');
  const checks=rows.flatMap((row,i)=>row.p.type==='ranks'?[{
    row,person:row.c.gift||user,output:form.closest('.checkout').querySelector('#rank-'+i),i
  }]:[]);
  const rankKeys=(person,p)=>[p.rank||p.id,...(p.flash?[]:['permanen'])].map(k=>recipientKey(person)+'/'+k);
  const seen=new Set();
  function show(check,result) {
    const {person,output,i}=check;
    output.classList.toggle('blocked',!!result.blocked);
    output.textContent=displayUser(person)+' · '+result.message;
    if(result.offer && canUpgradeRank(check.row.p)) {
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='link';
      btn.textContent='Pilih upgrade dari '+find(result.offer).nama;
      btn.onclick=()=>{
        cart[i].from=result.offer;
        sync();
        drawCart();
      };
      output.append(document.createElement('br'),btn);
    }
    check.result=result;
  }
  function finish() {
    const blocked=checks.some(c=>c.result.blocked);
    const manual=checks.some(c=>c.result.manual);
    submit.disabled=blocked;
    submit.textContent=blocked?'Periksa rank di keranjang':manual?'Cek rank via WhatsApp':'Checkout via WhatsApp';
    form.querySelector('.rank-summary').textContent=blocked?'Hapus rank yang tidak sesuai atau perbaiki data penerima.':
      manual?'Total masih estimasi sampai admin mengonfirmasi rank dan harga.':'';
    return {blocked,manual,notes:checks.map(({person,result})=>displayUser(person)+' · '+result.message)};
  }
  function verify() {
    seen.clear();
    const tasks=[];
    for(const check of checks) {
      const keys=rankKeys(check.person,check.row.p);
      if(keys.some(key=>seen.has(key))) {
        show(check,{blocked:true,message:'Pilih satu rank permanen per penerima agar bonus tidak dihitung dua kali.'});
        continue;
      }
      keys.forEach(key=>seen.add(key));
      const result=rankLookup(check.person);
      const apply=value=>show(check,assessRank(check.row,value));
      if(result instanceof Promise) tasks.push(result.then(apply));
      else apply(result);
    }
    if(!tasks.length) return finish();
    submit.disabled=true;
    submit.textContent='Mengecek rank…';
    return Promise.all(tasks).then(finish);
  }
  verify();
  return verify;
}

function account() {
  return `<section class="box narrow"><h1>${user?'AKUN MINECRAFT':'PLEASE LOG IN'}</h1><p>Pilih edisi dan masukkan nickname Minecraft kamu untuk melanjutkan pembelian.</p>
    ${user?'<p class="rank-status" id="profile-rank" role="status">Mengecek rank…</p>':''}
    <form id="login">${personFields(user)}<button class="btn wide">${user?'Simpan':'Login'}</button></form>
    ${user?'<button class="link" data-action="logout">Logout</button>':''}</section>`;
}
function stepper(p,qty=quantityStep(p),index='') {
  const step=quantityStep(p);
  return `<div class="stepper" data-index="${index}"><button type="button" data-action="minus" aria-label="Kurangi jumlah">−</button>
   <input aria-label="Jumlah" name="qty" type="number" inputmode="numeric" min="${step}" step="${step}" max="${999-999%step}" required value="${qty}" ${index!==''?'readonly':''}>
   <button type="button" data-action="plus" aria-label="Tambah jumlah">+</button></div>`;
}
function orderForm(p,mode) {
  const gifting=mode==='gift';
  const upgrading=mode==='upgrade';
  const detect=upgrading || (gifting && canUpgradeRank(p));
  const guest=upgrading && !user;
  if(upgrading && !canUpgradeRank(p))return;
  popup((gifting?'Gift · ':upgrading?'Upgrade ke ':'')+label(p),`<form id="order">
    ${gifting||guest?'<h3>'+(guest?'Login Minecraft':'Nickname penerima')+'</h3>'+personFields():''}
    ${detect?`<div class="rank-lookup"><p class="source-rank" role="status"></p>
      <button type="button" class="link retry-rank" hidden>Cek ulang</button></div>
      <p class="hint"></p>`:''}
    ${quantityStep(p)>1?`<p>${quantityStep(p)} key seharga ${rp(quote(p).total)}. Pilih kelipatan ${quantityStep(p)}.</p>`:''}
    ${p.type==='keys'?`<div class="packs">${keyChoices(p).map(n=>`<button type="button" data-action="pack" data-id="${n}">${n} keys</button>`).join('')}</div>
      ${p.bonus.map(([n,b])=>`<p>Mulai ${n} key, bonus ${b} key</p>`).join('')}`:''}
    ${p.nominal?`<label>Nominal donasi (Rp)
      <input name="qty" type="number" min="1" step="1" max="999999999" inputmode="numeric" value="${cart.find(c=>c.id===p.id)?.qty??''}" placeholder="Contoh 25000" required></label>
      <p class="hint">Donasi masuk ke Top Donatur setelah admin mengonfirmasi pembayaran.</p>`:p.type!=='ranks'?stepper(p):''}<div id="quote"></div>
    <button class="btn wide">${p.harga==null?'Konsultasi via WhatsApp':'Masukkan ke keranjang'}</button>
    </form>`);
  const form=$('#order');
  const submit=form.querySelector('.btn.wide');
  const quantity=()=>Number(form.elements.qty?.value??1);
  let source='',checked='',revision=0,timer;
  const showQuote=()=>{
    const input=form.elements.qty;
    if(input && !input.validity.valid) {
      $('#quote').textContent=p.nominal?(input.value?'Isi 1–999.999.999 rupiah tanpa titik.':''):quantityStep(p)>1?`Pilih kelipatan ${input.step} dari ${input.min} sampai ${input.max}.`:'Pilih 1–999';
      return;
    }
    const q=quote(p,quantity(),source);
    const diff=source?'<div class="upgrade-math"><span>'+esc(find(source).nama)+' → '+esc(p.nama)+'</span><b>'+rp(p.harga)+' − '+rp(find(source).harga)+' = '+rp(q.base)+'</b></div>':'';
    $('#quote').innerHTML=diff+price(p,q,true)+rewardSection(q,source)+(q.bonus?`<em>+ ${q.bonus} bonus · Total ${quantity()+q.bonus} key</em>`:'');
  };
  const person=()=>gifting||guest?{edition:form.elements.edition.value,nick:form.elements.nick.value.trim()}:user;
  function detectRank(delay=0){
    const current=person(),version=++revision;
    const status=form.querySelector('.source-rank'),retry=form.querySelector('.retry-rank');
    const hint=form.querySelector('.hint');
    clearTimeout(timer);
    checked=source='';
    submit.disabled=true;
    retry.hidden=true;
    hint.textContent='';
    form.querySelector('#quote').replaceChildren();
    if(!validUser(current)){
      status.textContent='Isi nickname dan pilih edisi untuk cek rank di MawiStat.';
      return;
    }
    status.textContent='Mengecek rank '+current.nick+' di MawiStat…';
    timer=setTimeout(async()=>{
      const result=await rankLookup(current);
      if(!form.isConnected || !modal.open || version!==revision)return;
      const address=recipientKey(current);
      if(!validUser(person()) || address!==recipientKey(person()))return;
      checked=address;
      status.textContent=displayUser(current)+' · '+result.message;
      retry.hidden=false;
      const target=rankTier(p.id);
      const eligible=result.id && rankTier(result.id)<target && result.permanent!==false;
      if(eligible){
        source=result.id;
        hint.textContent=(result.stale?'Data lebih dari '+STORE.rankCheck.usiaMaksimalMenit+' menit. ':'')+
          'Estimasi upgrade. Admin akan memastikan rank asal permanen.';
      }else if(result.manual){
        if(upgrading){
          hint.textContent='Cek ulang setelah sinkronisasi atau hubungi admin untuk upgrade.';
          const link=document.createElement('a');
          link.className='link';link.textContent='Tanya admin';
          link.href=wa('Halo Admin MawiSMP! Tolong cek rank '+displayUser(current)+' untuk upgrade ke '+p.nama+'.');
          hint.append(' ',link);
          return;
        }
        hint.textContent='Harga pembelian baru. Admin akan memeriksa rank penerima sebelum pembayaran.';
      }else if(upgrading || (result.id && rankTier(result.id)>=target && result.permanent!==false)){
        hint.textContent=!result.id?'Pilih pembelian rank baru untuk Casio.':
          result.permanent===false?'Rank sementara tidak bisa di-upgrade.':
          'Pilih rank tujuan yang lebih tinggi dari '+find(result.id).nama+'.';
        return;
      }else{
        hint.textContent='Harga pembelian rank baru.';
      }
      submit.disabled=false;
      submit.textContent=guest?'Login dan masukkan ke keranjang':'Masukkan ke keranjang';
      showQuote();
    },delay);
  }
  if(detect){
    form.querySelector('.retry-rank').onclick=()=>detectRank();
    form.oninput=()=>detectRank(400);
    detectRank();
  }else{
    form.oninput=showQuote;
    showQuote();
  }
  form.onsubmit=e=>{
    e.preventDefault();
    if(submit.disabled)return;
    const current=gifting||guest?getPerson(form):user;
    if((gifting||guest)&&!current)return;
    if(detect && (!current||checked!==recipientKey(current))){detectRank();return;}
    if(upgrading&&!source)return;
    if(guest){
      if(!accountSession.write(current)){tell('Izinkan penyimpanan situs untuk login.');return;}
      user=current;
      header();
    }
    add(p,quantity(),source,gifting?current:null);
  };
}
function add(p,qty=1,from='',gift=null) {
  if(from && !canUpgradeRank(p)) return;
  if(p.harga==null) {
    modal.close();
    const recipient=gift?' untuk '+displayUser(gift):user?' untuk '+displayUser(user):'';
    location.href=wa('Halo Admin MawiSMP! Saya mau tanya harga dan fitur Rank '+p.nama+recipient+'.');
    return;
  }
  if(p.type==='ranks') {
    const address = person => person ? recipientKey(person) : 'self';
    const duplicate=cart.some(c=>{
      const other=find(c.id);
      return other?.type==='ranks' && address(c.gift||user)===address(gift||user) &&
        ((!p.flash && !other.flash) || (other.rank||other.id)===(p.rank||p.id));
    });
    if(duplicate) {tell('Sudah ada rank untuk penerima ini. Hapus dulu di keranjang untuk menggantinya.');return;}
  }
  const item=cart.find(c=>c.id===p.id && JSON.stringify(c.gift)===JSON.stringify(gift) && c.from===from);
  if(item && !p.nominal && item.qty+qty>999) {tell('Maksimal '+(999-999%quantityStep(p))+' per produk.');return;}
  if(item) item.qty=p.nominal?qty:item.qty+qty;
  else cart.push({id:p.id,qty,from,gift});
  modal.close();
  sync();
  if(route==='cart') drawCart();
  tell(p.nama+' masuk ke keranjang.');
}
function sync(){
  save('cart',cart);
  header();
}
function displayUser(u){ return u.nick+' ('+u.edition+')'; }
function wa(text){ return 'https://wa.me/'+STORE.whatsapp+'?text='+encodeURIComponent(text); }
function summarize() {
  const rows=cart.map(c=>{
    const p=find(c.id), q=quote(p,c.qty,c.from);
    const title=(c.from?'Upgrade '+find(c.from).nama+' ke ':'')+label(p);
    const detail=(p.icon==='pick'?' · '+p.meta:'')+(q.bonus?' + '+q.bonus+' bonus':'')+(c.gift?' · Gift untuk '+displayUser(c.gift):'');
    return {p,c,q,title,detail};
  });
  const subtotal=rows.reduce((s,r)=>s+r.q.base,0);
  const total=rows.reduce((s,r)=>s+r.q.total,0);
  return {rows,subtotal,total};
}
function drawCart(){
  const {rows,total,subtotal}=summarize();
  $('main').innerHTML=`<section class="box checkout">
    <h2>Checkout <em>${rp(total)}</em></h2>
    ${rows.length?rows.map(({p,c,q,title,detail},i)=>`<article class="line" data-row="${i}">
      <h3>${esc(title)}</h3>${detail?`<p>${esc(detail.replace(/^ · /,''))}</p>`:''}
      ${price(p,q,true)}${rewardSection(q,c.from)}${p.type==='ranks'?`<p id="rank-${i}" class="rank-status" role="status">${user?'Mengecek rank…':'Login untuk mengecek rank penerima.'}</p>`:p.nominal?'<button class="link" data-action="buy" data-id="'+p.id+'">Ubah nominal</button>':stepper(p,c.qty,i)}
      <div class="actions">${action('info','info','Info '+p.nama,p.id)}${action('remove','trash','Hapus '+p.nama,i,'red')}</div>
    </article>`).join(''):'<p>Keranjang masih kosong.</p>'}
    ${rows.length?`<div class="summary">Subtotal <b>${rp(subtotal)}</b>Diskon <b>−${rp(subtotal-total)}</b>Total <em>${rp(total)}</em></div>`:''}
    ${!user||!rows.length?'<a class="btn wide secondary" href="#home">Continue Shopping</a>':''}
    ${rows.length?user?`<form id="checkout"><h3>Complete purchase</h3>
      <a class="change" href="#account">${esc(displayUser(user))} · Ubah akun</a>
      <label><input type="checkbox" required><span>Saya menyetujui <button type="button" class="link" data-action="rules">aturan pembelian</button> MawiSMP.</span></label>
      <label><input type="checkbox" required>Saya berusia di atas 16 tahun atau mendapat izin wali dan setuju data pesanan digunakan untuk transaksi ini.</label>
      <label><input type="checkbox" required>Nickname ${esc(user.nick)} adalah milik saya dan data penerima sudah benar.</label>
      <p class="hint">Setelah pembayaran dikonfirmasi, total masuk ke Top Donatur atas nama pembeli, termasuk gift. Nominal tersembunyi secara default. Hubungi admin untuk mengubahnya.</p>
      <p class="rank-summary" role="status"></p>
      <a class="btn wide secondary" href="#home">Continue Shopping</a>
      <button type="submit" class="btn wide">Checkout via WhatsApp</button></form>`:'<button class="btn wide" data-action="login">Login untuk checkout</button>':''}
    </section>`;
  const form=$('#checkout');
  if(!form) return;
  const orderId='WA-'+Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
  const verify=prepareRankChecks(rows,form);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(form.querySelector('[type=submit]').disabled) return;
    const checks=verify();
    const status=checks instanceof Promise?await checks:checks;
    if(!form.isConnected || route!=='cart' || status.blocked || !form.checkValidity()) return;
    if(stateKey(Date.now())!==lastState) {tick();return;}
    if(total>999999999){tell('Total melebihi Rp999.999.999. Kurangi jumlah atau nominal donasi.');return;}
    const lines=rows.map(({p,c,q,title,detail})=>{
      const item='• '+title+(p.nominal?'':' ×'+c.qty)+detail+' — '+rp(q.total);
      if(p.flash && !q.rewards.length) return item+'\n  Mohon konfirmasi bonus promo '+p.hari+' hari.';
      if(!q.rewards.length) return item;
      const benefits=c.from?'Selisih bonus upgrade':'Bonus pembelian';
      return item+'\n  '+benefits+' (sekali) · '+q.rewards.map(rewardText).join(', ');
    });
    if(rows.some(r=>r.q.rewards.length)) lines.push('Mohon cek riwayat bonus penerima sebelum pemberian.');
    const notes=status.notes.length ? ['','Pemeriksaan rank',...status.notes] : [];
    const request=status.manual ? 'Tolong cek rank penerima dan konfirmasi harga sebelum pembayaran.' :
      'Mohon kirimkan QRIS untuk pembayaran.';
    location.href=wa(['Halo Admin MawiSMP!','ID Pesanan: '+orderId,'','Pembeli: '+MawiStats.ownName(user),'Edition: '+user.edition,'','Detail Pesanan',...lines,...notes,'','Subtotal: '+rp(subtotal),'Diskon: '+rp(subtotal-total),(status.manual?'Estimasi total: ':'Total: ')+rp(total),'',request].join('\n'));
  };
}
function tutorial() {
  return heading('TUTORIAL BELI')+`<section class="box guide">${[
    ['1. Login Minecraft','Buka ikon akun di kanan atas, pilih Java atau Bedrock, lalu isi nickname persis seperti di game.'],
    ['2. Pilih produk','Buka Ranks, Shards, Crate Keys atau Miscellaneous. Tekan ikon info untuk melihat detail.'+(STORE.upgradeRank?' Untuk upgrade, pilih rank tujuan. MawiStat mendeteksi rank asal dari nickname dan edisi kamu atau penerima gift.':'')+' Status rank pembeli atau penerima gift muncul di keranjang.'],
    ['3. Masukkan ke keranjang','Gunakan ikon keranjang untuk diri sendiri atau ikon hadiah untuk player lain. Pastikan edisi dan nickname penerima gift sudah benar.'],
    ['4. Checkout lewat WhatsApp','Buka keranjang, periksa jumlah dan total harga, lalu setujui aturan pembelian. Tekan tombol WhatsApp dan kirim pesan yang sudah disiapkan. Admin akan mengecek rank sebelum memproses pembayaran.'],
    ['5. Bayar lewat QRIS','Tunggu admin mengonfirmasi harga dan mengirim QRIS. Setelah membayar, kirim bukti pembayaran di chat yang sama. Admin akan memproses pembelianmu.']
  ].map(([q,a],i)=>`<details ${!i?'open':''}><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`;
}
let lastState;
const stateKey=now=>[STORE.event.aktif && available(STORE.event,now),available(STORE.diskon,now)].join();
function render() {
  modal.close();
  const now=Date.now();
  lastState=stateKey(now);
  route=location.hash.slice(1)||'home';
  products=catalog(now);
  const count=cart.length;
  cart=cart.filter(c=>{
    const p=find(c?.id);
    if(!p||p.harga==null||(c.gift&&(p.nominal||!validUser(c.gift)))) return false;
    try { quote(p,c.qty,c.from);return true; } catch { return false; }
  });
  if(cart.length<count) tell('Produk yang sudah tidak tersedia dikeluarkan dari keranjang.');
  sync();
  if(route==='cart') drawCart();
  else if(route==='account') {
    $('main').innerHTML=account();
    profileRank();
    $('#login').onsubmit=e=>{
      e.preventDefault();
      const u=getPerson(e.target);
      if(!u)return;
      loginDone(u);
    };
  } else if(route==='tutorial') $('main').innerHTML=tutorial();
  else if(route==='rules') $('main').innerHTML=heading('Rules pembelian',rules)+
    `<section class="box guide"><h2>Ketentuan pembelian rank</h2>${rankTermsList()}</section>`;
  else if(Object.hasOwn(categories,route)) $('main').innerHTML=listing(route);
  else $('main').innerHTML=home();
  tick();
  window.scrollTo(0,0);
}
modal.addEventListener('error',e=>{
  if(e.target.matches('img.kit')) e.target.closest('.kit-photo').remove();
},true);
document.addEventListener('click',async e=>{
  if(e.target===modal) {modal.close();return;}
  const btn=e.target.closest('[data-action]');
  if(!btn)return;
  const {action:act,id}=btn.dataset;
  const p=find(id);
  if(act==='close') modal.close();
  if(act==='copy-kit') {
    const kit=btn.closest('.rank-kit');
    const command=kit.querySelector('.kit-command strong');
    const status=kit.querySelector('.kit-status');
    try {
      await navigator.clipboard.writeText(command.textContent);
      status.textContent='Command disalin.';
    } catch {
      window.getSelection()?.selectAllChildren(command);
      status.textContent='Pilih Salin di perangkatmu untuk menyalin command.';
    }
  }
  if(act==='copy') {
    try { await navigator.clipboard.writeText(STORE.ip);tell('IP disalin · '+STORE.ip); }
    catch {popup('IP Server','<input aria-label="IP server" readonly value="'+esc(STORE.ip)+'">');$('dialog input').select();}
  }
  if(act==='info') {
    const row=btn.closest('[data-row]');
    info(p,row?cart[row.dataset.row].from:'');
  }
  if(act==='rules') popup('Rules pembelian','<p>'+rules+'</p><h3>Ketentuan pembelian rank</h3>'+rankTermsList());
  if(act==='buy'||act==='gift'||act==='upgrade') {
    if(act==='buy' && !p.nominal && p.type!=='keys') add(p);
    else orderForm(p,act);
  }
  if(act==='pack') {
    $('#order').elements.qty.value=id;
    $('#order').oninput();
  }
  if(act==='minus'||act==='plus') {
    const group=btn.closest('.stepper'),index=group.dataset.index;
    const input=group.querySelector('input');
    const step=Number(input.step);
    const count=Number(input.value)/step;
    const next=act==='plus'?Math.floor(count)+1:Math.ceil(count)-1;
    const value=Math.min(Number(input.max),Math.max(step,next*step));
    if(index==='') {input.value=value;$('#order').oninput();}
    else {cart[index].qty=value;sync();drawCart();}
  }
  if(act==='remove') {cart.splice(Number(id),1);sync();drawCart();}
  if(act==='login') {returnToCart=true;go('account');}
  if(act==='logout') {user=null;save('user',null);returnToCart=false;go('home');}
});
document.body.style.setProperty('--wall','url("'+STORE.background+'")');
const {accountSession}=MawiStats;
window.addEventListener('mawi-logout',()=>{user=null;returnToCart=false;render()});
function loginDone(u){
 if(!accountSession.write(u)){
  tell('Akun gagal disimpan. Izinkan penyimpanan situs di browser ini.');
  return;
 }
 user=u;
 if(new URLSearchParams(location.search).get('from')==='leaderboard'){
  location.replace('./leaderboard.html?me=1');
  return;
 }
 if(returnToCart||cart.length)go('cart');
 else{
  go('home');
  showAfterLoad=true;
 }
 returnToCart=false;
}
let showAfterLoad=false;
function pageReady(){
 if(showAfterLoad&&user&&route==='home')MawiStats.own($('header a[href="#account"]'));
 showAfterLoad=false;
}
accountSession.watch(u=>{
 user=u;
 MawiStats.hide();
 if(route==='account'||route==='cart')render();
 else header();
});
window.addEventListener('hashchange',()=>{
 MawiStats.hide();
 if(location.hash!=='#account'&&new URLSearchParams(location.search).get('from')==='leaderboard')
  history.replaceState(null,'',location.pathname+location.hash);
});


function loadPage(){render();window.mawiTransition(pageReady)}
window.addEventListener('hashchange', loadPage);
footer();
loadPage();
setInterval(tick,1000);
