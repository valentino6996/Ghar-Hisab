const nameV='ghar-hisab-offline-v5';
const indexURL=new URL('index.html',self.registration.scope).href;
const sdk='https://www.gstatic.com/firebasejs/11.10.0/';

self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(nameV);
 const files=[
  indexURL,
  ...['app','auth','firestore','messaging']
  .map(x=>sdk+'firebase-'+x+'.js')
 ];

 await cache.addAll(files.map(url=>
  new Request(url,{cache:'reload',mode:'cors'})
 ));

 await self.skipWaiting();
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim();

 for(const k of await caches.keys()){
  if(k.startsWith('ghar-hisab-offline-')&&k!==nameV){
   await caches.delete(k);
  }
 }
})()));

self.addEventListener('fetch',event=>{
 const r=event.request;
 if(r.method!=='GET')return;

 if(r.url.startsWith(sdk)){
  event.respondWith((async()=>{
   const c=await caches.open(nameV);
   const hit=await c.match(r.url);

   if(hit)return hit;

   const res=await fetch(r);
   if(res.ok)await c.put(r.url,res.clone());

   return res;
  })());
  return;
 }

 const url=new URL(r.url);
 url.search='';
 url.hash='';

 if(r.mode!=='navigate'||
 ![indexURL,self.registration.scope].includes(url.href))return;

 event.respondWith((async()=>{
  const c=await caches.open(nameV);

  try{
   const res=await fetch(r,{
    cache:'no-store',
    signal:AbortSignal.timeout(5000)
   });

   if(res.ok&&!res.redirected&&
   res.headers.get('content-type')?.includes('text/html')){
    await c.put(indexURL,res.clone());
    return res;
   }

   return (await c.match(indexURL))||res;

  }catch{
   return (await c.match(indexURL))||Response.error();
  }
 })());
});
