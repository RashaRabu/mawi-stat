'use strict';
window.skinView=(()=>{
const face=[
'HHHhHHhH','HhhHhHHH','hhHHhFhh','hFhFFFFh','FWiFFiWF','FFsFFsFF','sFFmmFFs','FsFFFFsF'
];
const hair=[
'HHhHHhhH','hHHhhHHH','HHhhHHhH','hhHHhHHh','HhhHhHHH','FhFhhHHh','FFsHHhhH','FFhhHHhH'
];
const topMap=[
'hHHhhHHh','HHhHHhhH','hHHhHHHH','HHhhHhhH','hHHHHhHH','hhHHhhHH','HHhhHHhh','HHHHhHHH'
];
const hood=[
'kaAAAAak','aBkkkkBa','AkkddkkA','AkkddkkA','akKddKka','kkdkkdkk','kkkaakkk','kkAKKAkk','kkaAAakk','kdaaaadk','kddddddk','KKkkkkKK'
];
const back=[
'KKkkkkKK','kaAAAAak','kkaAAakk','KkkkkkkK','kAddddAk','kAAddAAk','kdAAAAdk','kddAAddk','kkdAAdkk','kkddddkk','kkddddkk','KKkkkkKK'
];
const arm=['kkak','kaAA','kkak','kkkk','dkdk','kdkd','AAaa','aABB','kkkk','dkkd','FsFF','FFss'];
const pants=['dddd','DddD','dDDD','dddD','ddDd','Dddd','dkdk','dddd','Dddd','kaak','WwwW','wWww'];
function texture(rows,pal,shade){
 const cv=document.createElement('canvas');cv.width=rows[0].length;cv.height=rows.length;
 const c=cv.getContext('2d');
 rows.forEach((r,y)=>[...r].forEach((v,x)=>{c.fillStyle=pal[v]||pal.k;c.fillRect(x,y,1,1)}));
 c.fillStyle='rgba(0,0,0,'+shade+')';c.fillRect(0,0,cv.width,cv.height);return cv;
}
// One request per player for the podium, rows, profile, and account icon.
const lookups=new Map();
async function resolveTexture(p){
 if(p.texture || !p.skinLookup)return {skin:p.texture,model:p.model};
 const saved=lookups.get(p.name);
 if(saved && saved.until>Date.now())return saved.promise;
 const url=new URL(STORE.statsUrl,location.href);
 url.searchParams.set('view','smp');
 url.searchParams.set('skin',p.name);
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),7500);
 const promise=fetch(url,{credentials:'omit',signal:controller.signal})
  .then(r=>r.ok?r.json():null)
  .catch(()=>null).finally(()=>clearTimeout(timeout));
 if(lookups.size>=100)lookups.delete(lookups.keys().next().value);
 lookups.set(p.name,{promise,until:Date.now()+120000});
 return promise;
}
// Distinct Mawi hoodies for players with no available texture.
function hoodie(p){
 let seed=0;
 for(const char of p.name)seed=(seed*31+char.codePointAt(0))>>>0;
 const hue=seed%360;
 return {A:'hsl('+hue+' 80% 62%)',a:'hsl('+hue+' 65% 42%)',B:'hsl('+hue+' 90% 78%)',
   k:'hsl('+hue+' 32% 23%)',K:'hsl('+hue+' 35% 32%)',i:'hsl('+hue+' 54% 30%)',
   H:'hsl('+(seed%42)+' 38% '+(9+(seed>>8&31))+'%)',h:'hsl('+(seed%42)+' 40% '+(17+(seed>>8&31))+'%)'};
}
// SkinsRestorer often supplies only a hash. Check the padding in both arm
// textures, including the opaque black/white padding used by some editors.
const models=new Map();
function armModel(img,hash,model){
 if(img.height===32)return 'classic';
 if(model==='slim'||model==='classic')return model;
 if(models.has(hash))return models.get(hash);
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d');
 ctx.drawImage(img,0,0);
 const pixels=ctx.getImageData(0,0,64,64).data;
 function padding(x,y,w,h){
   let color;
   for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
     const k=4*(j*64+i);
     if(!pixels[k+3])continue;
     const v=pixels[k];
     if((v!==0&&v!==255)||pixels[k+1]!==v||pixels[k+2]!==v||pixels[k+3]!==255)return false;
     if(color!==undefined&&color!==v)return false;
     color=v;
   }
   return true;
 }
 const slim=[[40,16],[32,48]].every(([x,y])=>
   padding(x+10,y,2,4)&&padding(x+14,y+4,2,12)&&
   (!pixels[4*((y+4)*64+x+14)+3]||!padding(x,y+4,14,12)));
 const result=slim?'slim':'classic';
 if(models.size>=200)models.delete(models.keys().next().value);
 models.set(hash,result);
 return result;
}
// Only load texture hashes, never arbitrary URLs.
const atlases=new Map();
async function loadAtlas(p,objects,cv,refresh){
 const {skin:hash,model}=await resolveTexture(p)??{};
 if(!cv.isConnected || typeof hash!=='string'||!/^[a-f0-9]{32,64}$/.test(hash))return;
 const img=new Image();
 img.referrerPolicy='no-referrer';
 img.crossOrigin='anonymous';
 img.src='https://textures.minecraft.net/texture/'+hash;
 await img.decode();
  if(!cv.isConnected || img.width!==64||![32,64].includes(img.height))return;
  const modern=img.height===64;
  const layout=armModel(img,hash,model);
  if(layout==='slim'){
    for(const part of objects)if(part.armSide){
      // Keep the inner edge against the torso. Width also drives all six UV
      // regions below, for both the base layer and the sleeves.
      part.w=3;
      part.x-=part.armSide*.5;
      part.y+=.5;
    }
  }
  // Head, torso, right arm/leg, left arm/leg and their outer layers.
  const coords=[[0,0,32,0],[16,16,16,32],[40,16,40,32],[0,16,0,32],
   modern?[32,48,48,48]:[40,16],modern?[16,48,0,48]:[0,16]];
  // Use only immutable face textures across portraits, never the pose.
  const key=hash+layout;
  const atlas=atlases.get(key)||[];
  objects.forEach((part,n)=>{
   if(atlas[n]){Object.assign(part,atlas[n]);return}
   const {faces,w,d,h}=part;
   const [x,y,u,v]=coords[n];
   const regions=[[d,d],[d+w,d],[2*d+w,d],[0,d],[d,0],[d+w,0]];
   // Minecraft inflates the hat by half a pixel per side, clothing by a quarter.
   // A 64x32 skin only supplies a second layer for the head.
   if(modern||n===0)part.outer={inflate:n===0 ? 0.5 : 0.25,faces:[]};
   faces.forEach((face,i)=>{
    const [dx,dy]=regions[i],width=(i===1||i===3)?d:w,height=i>3?d:h;
    function paint(canvas,sx,sy){
     canvas.width=width;canvas.height=height;
     const c=canvas.getContext('2d');
     if(!modern&&n>=4){c.translate(width,0);c.scale(-1,1)}
     c.drawImage(img,sx+dx,sy+dy,width,height,0,0,width,height);
     // Preserve empty and translucent pixels in the outer skin.
     c.globalCompositeOperation='source-atop';
     c.fillStyle='rgba(0,0,0,'+[0,.21,.1,.18,0,.35][i]+')';
     c.fillRect(0,0,width,height);
    }
    paint(face,x,y);
    if(part.outer){
     const overlay=document.createElement('canvas');
     paint(overlay,u,v);
     part.outer.faces.push(overlay);
    }
   });
   atlas[n]={faces,outer:part.outer};
  });
  if(atlases.size>=12&&!atlases.has(key))atlases.delete(atlases.keys().next().value);
  atlases.set(key,atlas);
  cv.dataset.skin='minecraft';
  cv.dataset.model=layout;
  refresh();
}
function skinView(cv,p,mode,portrait=false) {
 const podium=portrait==='podium';
 const pal={F:p.skin,s:p.shade,m:'#a65e46',H:p.hair,h:p.hair2,i:p.eye,A:p.a,a:p.b,B:p.c,W:'#fffdf1',w:'#b7bfcb',k:'#323646',K:'#45495a',d:'#212333',D:'#181a26',...hoodie(p)};
 const full=mode===1||mode===3;
 const size=full?[38,40]:mode===2?[28,19]:[9,9];
 const context=cv.getContext('2d');const scale=portrait===true&&!full?5:portrait?12:full?16:23;cv.width=size[0]*scale;cv.height=size[1]*scale;
 let yaw=mode===0?0:mode===3?(p.faceRight ? .62:-.48):-.39;
 const pitch=mode===0?0:mode===3?.18:mode===2?.1:.16;
 const box=(x,y,z,w,h,d,front,side,top,rear,tilt=0,turn=0)=>{
    const flat=front.map(r=>r.slice(0,d));
    const faces=[front,side||flat,rear||side||front,side||flat,top||Array(d).fill(front[0]),Array(d).fill(front[h-1])];
    return {x,y,z,w,h,d,tilt,turn,faces:faces.map((f,i)=>texture(f,pal,[0,.21,.1,.18,0,.35][i]))};
 };
 const top=face.map((r,i)=>p.cut?.[i]||r);
 if(p.hat){top[0]='aaaaaaaa';top[1]='AAABBAAA';top[2]='aAaaaaAa';}
 const objects=[box(0,-10,0,8,8,8,top,hair,p.hat?Array(8).fill('aAAAAAAa'):topMap,topMap,0,mode===2?.19:full?.15:0)];
 if(full||mode===2){
    objects.push(box(0,0,0,8,12,4,hood,null,null,back));
    for(const sign of [-1,1]){
      objects.push({...box(sign*6.3,-.1,-sign*.75,4,12,4,arm,arm,null,arm,sign*.14),armSide:sign});
      objects.push(box(sign*2.13,12,-sign*.69,4,12,4,pants,pants,null,pants,-sign*.102));
    }
 }
 const {sin,cos}=Math;
 const corners=[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]];
 const faceIdx=[[0,1,3],[1,5,2],[5,4,6],[4,0,7],[4,5,0],[3,2,7]];
 // Pose the cuboids in model space before projecting the whole figure.
 let lastPose;
 function render(lift=0,jump=0,burst=0) {
    lastPose=[lift,jump,burst];
    // Pull back from the chest-up crop to keep both hands in the podium.
    const zoom=podium?1-.21*Math.min(1,lift/1.45)-.044*jump:1;
    const c=context;c.resetTransform();c.clearRect(0,0,cv.width,cv.height);c.imageSmoothingEnabled=false;
    const world=objects.map(o=>{
      const side=o.armSide||0;
      const roll=side*lift;
      const tilt=side?o.tilt*(1-lift/2.8):o.tilt;
      const pt=(i,j,k,pad=0)=>{
        let X=i*(o.w/2+pad),Y=j*(o.h/2+pad),Z=k*(o.d/2+pad);
        if(roll){
          // Pivot two pixels below the top of each arm, at shoulder height.
          const dy=Y+4;
          const dx=X*cos(roll)+dy*sin(roll);
          Y=dy*cos(roll)-X*sin(roll)-4-.44*lift;
          X=dx;
        }
        const yt=Y*cos(tilt)-Z*sin(tilt)+o.y-jump,zt=Y*sin(tilt)+Z*cos(tilt);
        const x=X*cos(o.turn)+zt*sin(o.turn)+o.x,z=zt*cos(o.turn)-X*sin(o.turn)+o.z;
        const center=full?2:mode===2?-5.9:-10;
        const u=x*cos(yaw)+z*sin(yaw),v=z*cos(yaw)-x*sin(yaw);
        const screenY=size[1]/2+(yt-center)*cos(pitch)+v*sin(pitch);
        return [(size[0]/2+u*zoom)*scale,(size[1]+(screenY-size[1])*zoom)*scale,v*cos(pitch)-(yt-center)*sin(pitch)];
      };
      return {o,depth:pt(0,0,0)[2],pt};
    });
    for(const {o,pt} of world.sort((a,b)=>a.depth-b.depth)){
      // Keep the shell on its own limb through rotations and shoulder lifts.
      // Its far faces can show through gaps around the edges of the base.
      const base=corners.map(([i,j,k])=>pt(i,j,k));
      const shell=o.outer&&corners.map(([i,j,k])=>pt(i,j,k,o.outer.inflate));
      function drawFaces(pts,faces,side){
        faceIdx.forEach(([i,j,k],f)=>{
          const [x,y]=pts[i],[xx,yy]=pts[j],[xxx,yyy]=pts[k];
          if(side*((xx-x)*(yyy-y)-(yy-y)*(xxx-x))<=.01)return;
          const t=faces[f];
          c.setTransform((xx-x)/t.width,(yy-y)/t.width,(xxx-x)/t.height,(yyy-y)/t.height,x,y);
          c.drawImage(t,-.012,-.012,t.width+.024,t.height+.024);
        });
      }
      if(shell)drawFaces(shell,o.outer.faces,-1);
      drawFaces(base,o.faces,1);
      if(shell)drawFaces(shell,o.outer.faces,1);
    }
    if(burst>0 && burst<1){
      c.resetTransform();
      c.globalAlpha=Math.min(1,(1-burst)*3,burst*12);
      for(const side of [-1,1]){
        for(let i=0;i<5;i++){
          const x=size[0]/2+side*(podium?7+(1+i*1.25)*burst:9.5+(2+i*1.36)*burst);
          const y=podium?3+((i-2)*2.5-3)*burst+7*burst*burst:6+((i-2)*4-5)*burst+10*burst*burst;
          const w=(i%2?.65:.96)*scale;
          c.fillStyle=['#fff','#ffe162',p.a,'#abf563','#fff'][i];
          c.fillRect(Math.round(x*scale),Math.round(y*scale),w,w);
        }
      }
      c.globalAlpha=1;
    }
 }
 render();
 cv.dataset.skin='mawi';
 cv.skinReady=loadAtlas(p,objects,cv,()=>render(...lastPose)).catch(()=>{});
 if(!mode||portrait===true)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const tau=2*Math.PI;
 let pointer=null,frame=0,resetTimer=0,dragged=false;
 function stop(){
   cancelAnimationFrame(frame);
   clearTimeout(resetTimer);
   frame=0;resetTimer=0;
 }
 function celebrate(){
   if(frame||resetTimer)return;
   if(reduced.matches){
     render(2.72);
     resetTimer=setTimeout(()=>{resetTimer=0;render()},740);
     return;
   }
   const from=yaw%tau;
   const facing=mode===3?-.48:-.39;
   const finish=from+tau+Math.atan2(sin(facing-from),cos(facing-from));
   const start=performance.now();
   function pose(now){
     if(!cv.isConnected){stop();return}
     const t=Math.max(0,now-start);
     if(t>=1770||reduced.matches){
       frame=0;yaw=facing;render();return;
     }
     const phase=(a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a)));
     const smooth=(a,b)=>{const u=phase(a,b);return u*u*(3-2*u)};
     const hop=(a,b)=>{const u=phase(a,b);return 4*u*(1-u)};
     // One spin, a two-handed cheer, then a small second pump.
     yaw=from-.16*smooth(0,105)+(finish-from+.16)*smooth(105,830);
     const arms=.33*hop(90,790)+2.78*smooth(705,1000)
       -.35*hop(1030,1280)-2.78*smooth(1430,1770);
     const jump=1.32*hop(160,710)+1.92*hop(865,1160)+.78*hop(1205,1400);
     render(arms,jump,phase(935,1440));
     frame=requestAnimationFrame(pose);
   }
   frame=requestAnimationFrame(pose);
 }
 if(podium)return celebrate;
 function rotate(amount){stop();yaw=(yaw+amount)%tau;render()}
 cv.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
   dragged=false;
   cv.setPointerCapture(e.pointerId);
 };
 cv.onpointermove=e=>{
   if(pointer?.id!==e.pointerId)return;
   const dx=e.clientX-pointer.x;
   if(!dragged&&Math.hypot(dx,e.clientY-pointer.y)<6)return;
   dragged=true;pointer.x=e.clientX;
   rotate(dx*.023);
 };
 cv.onlostpointercapture=()=>{pointer=null};
 cv.onpointercancel=()=>{pointer=null;dragged=true};
 // A tap opens the profile through the enclosing button. A drag only rotates.
 if(portrait==='directory'){
   cv.onclick=e=>{if(dragged&&e.detail!==0)e.stopPropagation();dragged=false};
   return;
 }
 cv.onclick=e=>{if(!dragged||e.detail===0)celebrate();dragged=false};
 cv.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)celebrate()}
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();rotate(e.key==='ArrowLeft'?-.28:.28)}
 };
 cv.parentElement.querySelector('.turn').onclick=()=>rotate(Math.PI/4);
}

return skinView;
})();
