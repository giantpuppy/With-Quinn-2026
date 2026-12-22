// Only compact previews enter the 3D scene. No canvas work in the carousel.
const stills=new Map();
function loadStill(i){
 if(stills.has(i))return stills.get(i);
 const request=new Promise(resolve=>{
  const img=new Image();
  const timer=setTimeout(()=>done(false),2200);
  function done(ok){
   clearTimeout(timer);
   img.onload=img.onerror=null;
   resolve(ok?img:null);
  }
  img.onload=()=>done(img.naturalWidth>0);
  img.onerror=()=>done(false);
  img.src='./images/'+i+'1.webp';
 }).then(img=>{
  if(!img)stills.delete(i);
  return img;
 });
 stills.set(i,request);
 return request;
}
function prepareFace(panel,img){
 const id=img.dataset.key;
 panel.style.backgroundImage='url("'+preview[id].soft+'")';
 panel.style.setProperty('--fog','url("'+preview[id].fog+'")');
 panel.append(img);
}

function makePreview(title,role,i,side){
 const id=String(i)+side;
 const img=new Image();
 img.dataset.key=id;
 img.draggable=false;
 img.alt=title+(side?' · '+role:'');
 img.decoding='async';
 img.fetchPriority=i===0&&!side?'high':'auto';

  let retry=false;
  img.onerror=()=>{
   if(!retry){retry=true;img.classList.add('local');img.src='./images/'+id+'.webp';return}

  };
  img.onload=()=>{
   const ready=()=>img.classList.add('decoded');
   if(typeof img.decode==='function')img.decode().then(ready,ready);
   else ready();
  };
  img.src=preview[id].clear;
 return img;
}
const images=shows.map(([title,role],i)=>[0,1].map(side=>makePreview(title,role,i,side)));
let posterSources=[];
async function preparePoster(ids){
 const sources=await Promise.all(ids.map(async i=>{
  const full=await loadStill(i);
  if(full)return full;
  const small=images[i][1];
  if(!small.naturalWidth){
   small.src=preview[i+'1'].clear;
   if(small.decode)await small.decode();
  }
  if(!small.naturalWidth)throw Error('unavailable still');
  return small;
 }));
 posterSources=sources;
 return sources.some((img,k)=>img===images[ids[k]][1]);
}
