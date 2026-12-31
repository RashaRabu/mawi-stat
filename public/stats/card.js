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
  const ink='#11151d',accent=p.rc;
  const gradient=c.createLinearGradient(120,0,960,1350);
  gradient.addColorStop(0,accent+'ab');
  gradient.addColorStop(.54,accent+'26');
  gradient.addColorStop(1,accent+'90');
  rect(0,0,1080,1350,ink);
  rect(0,0,1080,1350,gradient);
  rect(12,12,1056,1326,ink,24);
  c.save();
  c.beginPath();c.roundRect(12,12,1056,1326,24);c.clip();
  rect(12,12,1056,1326,accent+'0b');
  // Split the hero diagonally, keeping the name on the dark half.
  c.beginPath();c.moveTo(705,0);c.lineTo(1080,0);c.lineTo(1080,750);
  c.lineTo(423,659);c.closePath();c.fillStyle=accent+'3d';c.fill();
  const glow=c.createRadialGradient(790,405,0,790,405,530);
  glow.addColorStop(0,accent+'ba');glow.addColorStop(1,accent+'00');
  rect(0,0,1080,940,glow);
  for(let y=0;y<12;y++)for(let x=y%2;x<18;x+=2)rect(64*x,64*y,64,64,'#ffffff08');
  c.beginPath();c.moveTo(0,600);c.lineTo(1080,750);c.lineTo(1080,980);c.lineTo(0,980);c.closePath();
  c.fillStyle=ink;c.fill();c.fillStyle=accent+'0b';c.fill();
  c.beginPath();c.moveTo(423,659);c.lineTo(1080,750);c.lineWidth=6;c.strokeStyle=accent;c.stroke();
  c.restore();
  rect(64,70,30,30,accent);rect(94,100,18,18,accent+'88');
  text('MawiSMP',134,117,63,'#fff',460,800);
  rect(701,59,315,73,ink+'dc',13);
  text('PLAYER CARD',734,108,34,accent,252);
  text(p.name,64,291,72,'white',516,800);
  c.font='800 36px Poppins,sans-serif';
  const rank=p.rank.toUpperCase();
  rect(67,319,Math.min(430,c.measureText(rank).width)+48,65,accent,10);
  text(rank,91,365,36,ink,430,800);
  text([p.platform,p.team].filter(Boolean).join('  /  '),68,444,35,'#dce2ec',450,500);
  text('OVERALL',68,560,32,'#dce2ec');
  text(overall,60,695,130,accent,484,900);
  c.imageSmoothingEnabled=false;
  c.save();c.shadowColor='#0008';c.shadowBlur=25;c.shadowOffsetY=19;
  c.drawImage(avatar,470,130,630,663);c.restore();
  stats.forEach(([label,value],i)=>{
   const x=62+(i%3)*325,y=820+Math.floor(i/3)*183;
   rect(x,y,305,162,accent+'30',17);
   rect(x+2,y+2,301,158,'#181d26',15);
   rect(x+2,y+2,301,158,accent+'11',15);
   text(label,x+25,y+57,31,accent,264,600);
   text(value,x+24,y+120,46,'#fff',252,800);
  });
  rect(65,1220,950,3,accent+'45');
  text(STORE.ip,65,1297,40,accent,450);
  text(new Date(p.updated).toLocaleDateString('id-ID',{dateStyle:'long',timeZone:'Asia/Jakarta'}),620,1297,30,'#c1cad5',390,500);
  return await new Promise((resolve,reject)=>cv.toBlob(blob=>blob?resolve(blob):reject(Error()),'image/png'));
 }finally{avatar.remove()}
};
