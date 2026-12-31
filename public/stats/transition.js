'use strict';
// Use elapsed wall time so a busy frame never extends the count.
window.mawiTransition=(()=>{
 const loader=document.getElementById('loader');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const number=document.createElement('span');
 loader.replaceChildren(number);
 let frame;
 function start(done){
   cancelAnimationFrame(frame);
   const startTime=performance.now();
   loader.classList.remove('done');
   number.textContent='1';
   function count(time){
     const elapsed=Math.max(0,time-startTime);
     const value=reduced.matches?100:Math.min(100,1+Math.floor(elapsed*99/320));
     number.textContent=String(value);
     if(value<100){frame=requestAnimationFrame(count);return}
     loader.classList.add('done');
     done?.();
   }
   if(reduced.matches)count(startTime);
   else frame=requestAnimationFrame(count);
 }
 window.addEventListener('pageshow',event=>{if(event.persisted)start()});
 return start;
})();
