// Keep one complete, verified document for this project only.
const bucket='with-quinn-2026-pages-v1';
const home=new URL('./',self.location.href).href;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{
 if(event.data!=='warm' || !event.source || event.source.url!==home)return;
 event.waitUntil(caches.open(bucket).then(async cache=>{
  if(!await cache.match(home))await update(cache,"force-cache");
 }).catch(()=>{}));
});
async function update(cache,mode="no-cache"){
 const response=await fetch(home,{cache:mode});
 if(!response.ok)throw Error('offline');
 const html=await response.clone().text();
 if(!html.includes('const embedded=')||!html.trimEnd().endsWith('</html>'))throw Error('incomplete');
 await cache.put(home,response.clone());
 return response;
}
self.addEventListener('fetch',event=>{
 if(event.request.mode!=='navigate'||event.request.method!=='GET'||event.request.url!==home)return;
 const cache=caches.open(bucket);
 const fresh=cache.then(update);
 event.waitUntil(fresh.catch(()=>{}));
 event.respondWith(cache.then(async store=>{
  const previous=await store.match(home);
  if(!previous)return fresh;
  return Promise.race([fresh.catch(()=>previous),new Promise(resolve=>setTimeout(()=>resolve(previous),750))]);
 }).catch(()=>fetch(event.request)));
});
