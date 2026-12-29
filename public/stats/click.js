// Keep the existing navigation, popup, and clipboard handlers synchronous.
(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(!Element.prototype.animate)return;
 const effects=new WeakMap();
 const held=new Map();
 const control=e=>e.composedPath().find(node=>node instanceof HTMLElement &&
  node.matches('a[href],button:enabled,summary,.editions label'));
 const scaleFor=el=>el.offsetWidth>300 ? .98 : el.offsetWidth>135 ? .96 : .92;
 function press(el){
  effects.get(el)?.cancel();
  const amount=scaleFor(el);
  const motion=el.animate([{scale:'1'},{scale:String(amount)}],
    {duration:85,easing:'ease-out',fill:'forwards'});
  effects.set(el,motion);
 }
 function release(id){
  const el=held.get(id);
  if(!el)return;
  held.delete(id);
  const anim=effects.get(el);
  const start=getComputedStyle(el).scale;
  anim?.cancel();
  if(!el.isConnected||reduced.matches)return;
  effects.set(el,el.animate([{scale:start},{scale:'1.015',offset:.68},{scale:'1'}],
   {duration:215,easing:'ease-out'}));
 }
 function reset(){for(const id of held.keys())release(id)}
 addEventListener('blur',reset);
 reduced.addEventListener('change',reset);
 document.addEventListener('pointerdown',e=>{
  const el=control(e);
  if(!el||reduced.matches||e.button!==0||!e.isPrimary)return;
  release(e.pointerId);
  held.set(e.pointerId,el);
  press(el);
 },true);
 for(const name of ['pointerup','pointercancel'])document.addEventListener(name,e=>release(e.pointerId),true);
 document.addEventListener('click',e=>{
  const el=control(e);
  if(!el||reduced.matches||e.button!==0)return;
  // A short tap or keyboard activation also gets a visible response.
  const size=scaleFor(el);
  const start=getComputedStyle(el).scale;
  effects.get(el)?.cancel();
  effects.set(el,el.animate([{scale:start},{scale:String(size),offset:.24},
   {scale:'1.018',offset:.7},{scale:'1'}],{duration:245,easing:'ease-out'}));
  if(!el.closest('footer,#categories'))return;
  const rect=el.getBoundingClientRect();
  const x=e.detail?e.clientX:rect.left+rect.width/2;
  const y=e.detail?e.clientY:rect.top+rect.height/2;
  const accent=getComputedStyle(el).getPropertyValue('--lime').trim()||'#95ef50';
  const burst=document.createElement('span');
  burst.setAttribute('aria-hidden','true');
  burst.style.cssText='position:fixed;inset:0;z-index:40;overflow:hidden;pointer-events:none';
  document.body.append(burst);
  const motions=[];
  for(let i=0;i<8;i++){
   const dot=document.createElement('i'),side=[5,4,6,3][i%4];
   const angle=Math.PI*(i/4+.07),distance=i%2?28:39;
   dot.style.cssText='position:absolute;left:'+x+'px;top:'+y+'px;width:'+side+'px;height:'+side+'px;background:'+(i%3?accent:'#fff');
   burst.append(dot);
   const shift=n=>'translate('+Math.round(n*Math.cos(angle))+'px,'+Math.round(n*Math.sin(angle))+'px)';
   motions.push(dot.animate([{transform:shift(6),opacity:1},
    {transform:shift(distance*.8),opacity:1,offset:.55},
    {transform:shift(distance)+' scale(.25)',opacity:0}],
    {duration:355,easing:'ease-out',fill:'forwards'}).finished);
  }
  Promise.allSettled(motions).then(()=>burst.remove());
 },true);
})();
