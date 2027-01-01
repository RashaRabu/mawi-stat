// Hitung ulang dari katalog tiap kali keranjang dibuka atau checkout.
function available(period, now = Date.now()) {
  return (!period.mulai || now >= Date.parse(period.mulai)) &&
    (!period.selesai || now < Date.parse(period.selesai));
}
function catalog(now = Date.now()) {
  const event = STORE.event;
  const offers = event.aktif && available(event, now) ? event.promo.map(p => ({
    ...STORE.ranks.find(r => r.id === p.rank), bonusBeli: null, ...p, flash: true
  })) : [];
  return [
    ...[...offers, ...STORE.ranks].map(p => ({...p, type:'ranks'})),
    ...STORE.shards.map(p => ({...p, type:'shards', nama:(p.jumlah+p.bonus).toLocaleString('id-ID')+' Shards'})),
    ...STORE.miscellaneous.map(p=>({terjual:0,...p,type:'miscellaneous'})),
    ...STORE.keys.map(p => ({...p, type:'keys', nama:p.nama+' Key'}))
  ];
}
function discount(p, now = Date.now()) {
  const d = STORE.diskon;
  return p.nominal || p.flash || p.harga == null || !available(d,now) ? 0 :
    Math.min(100, Math.max(0, d.semua, d[p.type], p.diskon || 0));
}
function rankDiscountLabel(products, now = Date.now()) {
  const rates = products.filter(p=>p.type==='ranks' && !p.flash && !p.hari && p.harga>0)
    .map(p=>discount(p,now));
  const max = Math.max(0,...rates);
  if(!max) return '';
  return rates.every(rate=>rate===max)
    ? `Diskon ${max}% untuk semua rank permanen`
    : `Diskon hingga ${max}% untuk rank permanen`;
}
function quantityStep(p) {
  return p.type==='keys' ? (p.kelipatan ?? 1) : 1;
}
function keyPrice(p, qty) {
  const step = quantityStep(p);
  if(qty % step !== 0) throw Error('Jumlah key harus kelipatan '+step);
  if(!p.paket.length) return qty/step*p.harga;
  // Kombinasi paket termurah untuk jumlah persis yang dipilih.
  const costs = [0];
  for(let i=step; i<=qty; i+=step) {
    let cost = costs[i-step] + p.harga;
    for(const [amount, price] of p.paket) {
      if(amount <= i && amount % step === 0) cost = Math.min(cost, costs[i-amount]+price);
    }
    costs[i]=cost;
  }
  return costs[qty];
}
function canUpgradeRank(p) {
  return STORE.upgradeRank === true && p.type==='ranks' && STORE.ranks.findIndex(r=>r.id===p.id)>0;
}
function rankRewards(p, from) {
  if(p.type!=='ranks' || !p.bonusBeli) return [];
  const previous=(from && STORE.ranks.find(r=>r.id===from).bonusBeli) || {};
  return Object.entries(p.bonusBeli).map(([id,amount])=>[id,amount-(previous[id]||0)])
    .filter(([,amount])=>amount>0);
}
function quote(p, qty=quantityStep(p), from='', now=Date.now()) {
  if(!Number.isInteger(qty) || qty<1 || qty>(p.nominal?999999999:999) || (p.type==='ranks' && qty!==1)) throw Error('Jumlah tidak valid');
  let base = p.harga*qty, bonus = 0;
  if(from) {
    // Pesanan lama tidak boleh berubah menjadi pembelian baru dengan harga penuh.
    if(!canUpgradeRank(p)) throw Error('Pilihan rank tidak tersedia');
    const ranks = STORE.ranks.map(r=>r.id);
    if(!ranks.includes(from) || ranks.indexOf(from)>=ranks.indexOf(p.id)) throw Error('Upgrade tidak valid');
    base -= STORE.ranks.find(r=>r.id===from).harga;
  }
  if(p.type==='keys') {
    base = keyPrice(p,qty);
    bonus = p.bonus.filter(([n])=>n<=qty).sort((a,b)=>b[0]-a[0])[0]?.[1] || 0;
  }
  const pct = discount(p,now);
  return {base, pct, total:Math.round(base*(100-pct)/100), bonus, rewards:rankRewards(p,from)};
}
