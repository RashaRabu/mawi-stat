'use strict';
// Use the same 3D renderer as the profile, in a stable pose, for a 4:5 PNG.
window.mawiCard=async function(p,host,stats,overall){
 const avatar=document.createElement('canvas');
 avatar.hidden=true;
 host.append(avatar);
 skinView(avatar,p,3,true);
 try{
  await Promise.all([document.fonts.ready,Promise.race([avatar.skinReady,new Promise(done=>setTimeout(done,8500))])]);
  const cv=document.createElement('canvas');
  cv.width=1080;cv.height=1350;
  const c=cv.getContext('2d');
  const rect=(x,y,w,h,color,r=0)=>{
   c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  };
  function text(value,x,y,size,color='#fff',width=940,weight=700){
   c.fillStyle=color;c.font=weight+' '+size+'px Poppins,sans-serif';
   c.fillText(value,x,y,width);
  }
  rect(0,0,1080,1350,'#17191e');
  const glow=c.createRadialGradient(800,375,12,800,375,645);
  glow.addColorStop(0,p.rc+'bb');glow.addColorStop(1,p.rc+'00');
  rect(0,0,1080,940,glow);
  for(let y=0;y<12;y++)for(let x=y%2;x<18;x+=2)rect(64*x,64*y,64,64,'#ffffff08');
  c.fillStyle='#17191e';c.beginPath();c.moveTo(0,602);c.lineTo(1080,735);c.lineTo(1080,940);c.lineTo(0,940);c.fill();
  rect(64,70,30,30,'#a3f652');rect(94,100,18,18,'#64ac39');
  text('MawiSMP',134,117,63,'#fff',460,800);
  text('PLAYER CARD',740,110,36,p.rc,300);
  text(p.name,64,300,72,'white',515,800);
  text(p.rank.toUpperCase(),68,370,44,p.rc,460);
  text([p.platform,p.team].filter(Boolean).join('  /  '),68,430,35,'#d4d7df',450,500);
  text('OVERALL',68,560,32,'#c3c9ce');
  text(overall,60,695,130,p.rc,484,900);
  c.imageSmoothingEnabled=false;
  c.drawImage(avatar,470,130,630,663);
  stats.forEach(([label,value],i)=>{
   const x=62+(i%3)*325,y=820+Math.floor(i/3)*183;
   rect(x,y,305,162,'#282c32',17);
   text(label,x+25,y+57,31,'#c1cad5',264,500);
   text(value,x+24,y+120,46,'#fff',252,800);
  });
  rect(65,1220,950,3,'#ffffff24');
  text(STORE.ip,65,1297,40,'#a3f652',450);
  text(new Date(p.updated).toLocaleDateString('id-ID',{dateStyle:'long',timeZone:'Asia/Jakarta'}),620,1297,30,'#c1cad5',390,500);
  return await new Promise((resolve,reject)=>cv.toBlob(blob=>blob?resolve(blob):reject(Error()),'image/png'));
 }finally{avatar.remove()}
};
