'use strict';
const $=id=>document.getElementById(id);
// 2026 MMDD dates from the annual record. June 25 and 28 follow the Shanghai cast sheet.
const schedule=[
 ["《花木兰》", "花木兰", {"西安": ["0313", "0314"]}],
 ["《赵氏孤儿》", "程妻", {"上海": ["0530"]}],
 ["《雌雄》", "沈不疑", {"北京": ["0613", "1213"], "上海": ["0625", "0628"]}],
 ["《风声》", "李宁玉", {"上海": ["0904", "0913", "0914", "0916", "0918", "0919", "0921", "0923", "0924", "0925", "0926", "0929", "1001", "1003", "1004"], "北京": ["1025", "1028", "1101", "1103", "1104", "1108"]}],
 ["美拉德·音乐节", "苗梦初", {"上海": ["1106"]}],
 ["爵妙人生·音乐会", "苗梦初", {"上海": ["1128"]}],
 ["《嫌疑人X的献身》", "花冈靖子", {"上海": ["1220", "1224"]}]
];
const shows=schedule.map(([title,role,dates])=>[title,role,Object.fromEntries(
 Object.entries(dates).map(([city,days])=>[city,days.length])
)]);
const annualTotal=shows.reduce((sum,[,,limits])=>sum+Object.values(limits).reduce((a,b)=>a+b,0),0);
const key='with-quinn-2026-v1',N=shows.length,mod=n=>((n%N)+N)%N;
let data;
try{data=JSON.parse(localStorage.getItem(key))}catch{}
function migrate(saved){
 const old=saved?.[2];
 if(old&&old.上海===undefined&&old.北京>0){
  const total=Math.min(4,Number(old.北京));
  old.北京=Math.min(2,total);old.上海=total-old.北京;
  if(total<4)$('hint').textContent='《雌雄》已拆分京沪场次，请核对两地记录';
 }
}
migrate(data);
const records=shows.map(([, ,limits],i)=>Object.fromEntries(Object.entries(limits).map(([c,max])=>[c,Math.min(max,Math.max(0,parseInt(data?.[i]?.[c])||0))])));
const count=i=>Object.values(records[i]).reduce((a,b)=>a+b,0);
function totals(){
 const cities=new Set();let sum=0,works=0;
 records.forEach((row,i)=>{sum+=count(i);if(count(i))works++;for(const c in row)if(row[c])cities.add(c)});
 return [sum,cities.size,works];
}
function persist(){
 try{localStorage.setItem(key,JSON.stringify(records))}catch{}
 const [sum]=totals();$('summary').disabled=!sum;
 $('progress').textContent=sum+'/'+annualTotal;
}
persist();
const images=shows.map(([title,role],i)=>[0,1].map(side=>{
 const img=new Image();img.draggable=false;
 img.alt=title+(side?' · '+role:'');img.src='./images/'+i+side+'.webp';
 img.onerror=()=>{img.onerror=null;img.src='./images/'+i+(1-side)+'.webp';img.dataset.failed='1'};
 const pos=[.5,i===2&&!side?.1:.5];
 img.style.objectPosition=pos.map(v=>v*100+'%').join(' ');

 return img;
}));
const stage=$('stage'),ring=$('ring'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

let offset=0,width,step,drag,frame,current=-1;

let reverse=false;
function flipRing(){
 const front=Math.round(offset);
 if(offset!==front)move(front,200);
 else cancelAnimationFrame(frame);
 reverse=!reverse;
 stage.setAttribute('aria-pressed',String(reverse));
 stage.setAttribute('aria-label',reverse?'当前为剧照，轻点整环切换海报':'当前为海报，轻点整环切换剧照');
 // The camera stays fixed. Each pair of neighbours follows the centre.
 tiles.forEach((tile,i)=>{
  const lag=Math.abs(mod(i-front+N/2)-N/2);
  const sides=tile.firstChild;
  sides.style.transitionDelay=reduce?'0ms':lag*105+'ms';
  sides.style.transform=reverse?'rotateY(180deg)':'rotateY(0deg)';
 });
}
stage.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)flipRing()}};
const tiles=images.map((pair,i)=>{
 const tile=document.createElement('div');tile.className='tile';
 const face=document.createElement('span');face.className='sides';
 pair.forEach((img,side)=>{
  const panel=document.createElement('span');
  panel.className='face';
  panel.append(img);face.append(panel);
 });
 tile.append(face);
 ring.append(tile);return tile;
});
function resize(){
 width=Math.min(stage.clientWidth*.369,stage.clientHeight*.36,218);
 step=width*1.02;
 tiles.forEach(tile=>Object.assign(tile.style,{width:width+'px',height:width*4/3+'px',left:-width/2+'px',top:-width*2/3+'px'}));
 draw();
}
function draw(){

 const R=N*step/(2*Math.PI);
 stage.style.perspective=width*2.45+'px';
 const index=mod(Math.round(offset));
 tiles.forEach((tile,i)=>{
  const d=mod(i-offset+N/2)-N/2,a=d*2*Math.PI/N;
  const depth=(1-Math.cos(a))/2;
  tile.style.transform='rotateY('+a+'rad) translateZ('+R+'px)';
  const distance=Math.abs(d);
  const focus=Math.min(1,Math.max(0,(distance-.12)/.84));
  const blur=focus*focus*(3-2*focus)*Math.min(2.2,width*.009)+depth*2;

  for(const panel of tile.firstChild.children){
   panel.style.setProperty('--blur',blur.toFixed(2)+'px');
   panel.style.opacity=1-.72*depth-.13*focus;
  }
 });
 if(index!==current){
  current=index;
  $('name').textContent=shows[index][0];
  $('role').textContent=shows[index][1];
  renderCounts(index);
 }
}
function paint(){
 tiles.forEach((tile,i)=>tile.classList.toggle('lit',count(i)>0));
}
paint();
function move(end,ms=560){
 cancelAnimationFrame(frame);
 const start=performance.now(),from=offset;
 function tick(now){
  const t=reduce?1:Math.min(1,(now-start)/ms);
  offset=from+(end-from)*(1-(1-t)**3);
  draw();
  if(t<1)frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
}
new ResizeObserver(resize).observe(stage);resize();
stage.onpointerdown=e=>{
 if(drag||e.button!==0)return;
 cancelAnimationFrame(frame);stage.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,origin:e.clientX,t:e.timeStamp,v:0,moved:false};
};
stage.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return;
 const dx=e.clientX-drag.x;offset-=dx/step;
 if(Math.abs(e.clientX-drag.origin)>5)drag.moved=true;
 drag.v=.35*drag.v+.65*dx/Math.max(8,e.timeStamp-drag.t);
 drag.x=e.clientX;drag.t=e.timeStamp;draw();
};
stage.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;
 const {moved,v,t}=drag;drag=null;
 if(!moved){flipRing();return}
 const glide=e.timeStamp-t<90?Math.max(-3,Math.min(3,v*260/step)):0;
 move(Math.round(offset-glide),Math.min(1100,460+Math.abs(glide)*180));
};
stage.onpointercancel=()=>{drag=null;move(Math.round(offset))};
document.onkeydown=e=>{
 if(document.querySelector('dialog[open]')||e.target.tagName==='INPUT')return;
 if(e.key==='ArrowLeft')move(Math.round(offset)-1);
 if(e.key==='ArrowRight')move(Math.round(offset)+1);
 if(e.key==='Enter'&&e.target===document.body)flipRing();
};
for(const dialog of document.querySelectorAll('dialog')){
 dialog.querySelector('.close').onclick=()=>dialog.close();
 dialog.onclick=e=>{const r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()};
}
function renderCounts(i){
 const limits=shows[i][2];
 $('counts').replaceChildren();
 for(const [city,max] of Object.entries(limits)){
  const row=document.createElement('div');row.className='counter';
  row.innerHTML='<span>'+city+'</span><button aria-label="减少'+city+'场次">−</button><input inputmode="numeric" aria-label="'+city+'场次，共'+max+'场"><em>/'+max+'</em><button aria-label="增加'+city+'场次">+</button>';
  const [,minus,input,,plus]=row.children;
  function set(n,blank=false){
   const x=records[i][city]=Math.max(0,Math.min(max,Math.trunc(+n)||0));
   if(i===2)$('hint').textContent='';input.value=blank?'':x;minus.disabled=!x;plus.disabled=x===max;persist();paint();
  }
  input.onfocus=()=>input.select();input.oninput=()=>set(input.value,input.value==='');
  input.onblur=()=>set(input.value);minus.onclick=()=>set(records[i][city]-1);plus.onclick=()=>set(records[i][city]+1);
  input.value=records[i][city];minus.disabled=!records[i][city];plus.disabled=records[i][city]===max;$('counts').append(row);
 }
}
// Poster coordinates are in pixels on a 3:4 canvas.
function compose(ids){
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1600;
 const ctx=canvas.getContext('2d'),[sum,cities,works]=totals();
 const ink='#faf5ec',gray='#e8cda3',white='#fff';
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function text(s,x,y,size,weight=500,color=ink,align='left',limit=1080){
  ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Helvetica Neue",Arial,"PingFang SC",sans-serif';
  ctx.textAlign=align;ctx.fillText(s,x,y,limit);
 }
 const glow=ctx.createRadialGradient(230,380,0,230,380,1160);
 glow.addColorStop(0,'#382b1c');glow.addColorStop(.56,'#18140f');glow.addColorStop(1,'#080807');
 rect(0,0,1200,1600,glow);
 const signature=$('signature').value.trim();
 const heading=(signature?signature+' with':'With')+' Quinn 2026 on stage';
 let size=76;
 do{
  ctx.font='italic '+size+'px Georgia,"Times New Roman","PingFang SC",serif';
  if(ctx.measureText(heading).width<=1080)break;
  size-=2;
 }while(size>=32);
 ctx.fillStyle=gray;
 ctx.fillText(heading,56,116,1088);
 const layouts=[
  [],[[0,0,1088,954]],
  [[0,0,537,954],[551,0,537,954]],
  [[0,0,708,954],[722,0,366,470],[722,484,366,470]]
 ];
 let cells=layouts[works];
 if(!cells){
  cells=[];
  [Math.floor(works/2),Math.ceil(works/2)].forEach((n,row)=>{
   const w=(1088-14*(n-1))/n;
   for(let col=0;col<n;col++)cells.push([col*(w+14),row*484,w,470]);
  });
 }
 ids.forEach((i,k)=>{
  const [left,top,w,h]=cells[k],x=left+56,y=top+176;
  const img=images[i][1],[title,role]=shows[i];
  const iw=img.naturalWidth,ih=img.naturalHeight;
  const scale=Math.min(iw/w,ih/h);
  const sw=w*scale,sh=h*scale;
  const xFocus=[.46,.55,.5,.53,.48,.54,.50][i];
  const sx=Math.max(0,Math.min(iw-sw,iw*xFocus-sw/2));
  const sy=(ih-sh)*[.24,.025,.12,.015,.21,.035,.05][i];
  ctx.save();ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,18);else ctx.rect(x,y,w,h);
  ctx.clip();
  ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);
  const bottom=y+h,fade=ctx.createLinearGradient(0,bottom-Math.min(310,h*.45),0,bottom);
  fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,'rgba(0,0,0,.85)');
  rect(x,y,w,h,fade);
  const bigger=h>500,pad=bigger?32:19;
  text(title,x+pad,bottom-(bigger?83:59),bigger?51:34,600,white,'left',w-2*pad);
  text(role+'  /  '+count(i)+' 场',x+pad,bottom-(bigger?34:20),bigger?32:25,500,white,'left',w-2*pad);
  ctx.restore();
 });
 const wish=$('wish').value.trim();
 const baseline=wish?1240:1305;
 text('这一年，和苗梦初相见了 '+sum+' 次',56,baseline,62,600);
 text('一起走过了 '+cities+' 座城市，见证了 '+works+' 部作品的现场',56,baseline+80,41,400,gray);
 if(wish){
  const chars=Array.from(wish);
  const lines=[wish];
  if(chars.length>19){
   let cut=Math.ceil(chars.length/2);
   for(let j=8;j<chars.length-5;j++){
    if('，。！？、；：,'.includes(chars[j])){cut=j+1;break}
   }
   while('，。！？、；：,'.includes(chars[cut])&&cut<18)cut++;
   lines.splice(0,1,chars.slice(0,cut).join(''),chars.slice(cut).join(''));
  }
  lines.forEach((line,i)=>text((i?'':'“')+line+(i===lines.length-1?'”':''),56,1441+i*66,48,400,ink));
 }
 return canvas.toDataURL('image/png');
}
let selected=[];
function refreshPoster(){
 $('save').href=$('poster').src=compose(selected);
}
function updateMessage(event){
 if(event.isComposing)return;
 const wish=$('wish');
 const chars=Array.from(wish.value).slice(0,25);
 if(wish.value!==chars.join(''))wish.value=chars.join('');
 $('limit').textContent=chars.length+'/25';
 refreshPoster();
}
for(const field of [$('signature'),$('wish')]){
 field.oninput=updateMessage;
 field.oncompositionend=updateMessage;
}
$('summary').onclick=async()=>{
 selected=shows.map((_,i)=>i).filter(count);
 if(!selected.length)return;
 $('summary').disabled=true;
 try{
  await Promise.all(selected.map(i=>images[i][1].decode()));
  if(selected.some(i=>images[i][1].dataset.failed))throw Error('missing image');
  refreshPoster();
  $('result').querySelector('p').textContent='也可以长按海报保存';
  $('result').showModal();
 }catch{$('hint').textContent='图片加载失败，请重试'}
 finally{$('summary').disabled=false}
};
