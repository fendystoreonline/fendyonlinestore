/* FENDY STORE - Service Worker Push v4 */
const CACHE_NAME="fendy-admin-pwa-v4";
const CORE=["./admin.html","./admin.js","./style.css","./manifest.webmanifest"];

self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  try{const cache=await caches.open(CACHE_NAME);await cache.addAll(CORE)}catch(e){console.warn("Cache inti dilewati:",e)}
  await self.skipWaiting();
 })());
});

self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith("fendy-admin-pwa-")&&k!==CACHE_NAME).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});

self.addEventListener("fetch",event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=="GET"||url.origin!==self.location.origin)return;
 event.respondWith((async()=>{
  try{
   const response=await fetch(request);
   if(response.ok){const cache=await caches.open(CACHE_NAME);cache.put(request,response.clone()).catch(()=>{});}
   return response;
  }catch(error){
   const cached=await caches.match(request);
   if(cached)return cached;
   if(request.mode==="navigate")return (await caches.match("./admin.html"))||Response.error();
   return Response.error();
  }
 })());
});

self.addEventListener("push",event=>{
 let data={title:"Pesanan baru masuk!",body:"Ada pesanan baru di toko.",url:"./admin.html",tag:"fendy-order"};
 try{if(event.data)data={...data,...event.data.json()}}catch(e){console.warn("Payload Push tidak valid:",e)}
 const options={
  body:data.body||"Ada pesanan baru di toko.",
  tag:data.tag||"fendy-order",
  renotify:false,
  requireInteraction:true,
  vibrate:[300,120,300,120,500],
  timestamp:Date.now(),
  data:{url:data.url||"./admin.html"},
  silent:false
 };
 event.waitUntil(self.registration.showNotification(data.title||"Pesanan baru masuk!",options));
});

self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const target=new URL(event.notification.data?.url||"./admin.html",self.location.origin).href;
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  for(const client of windows){
   if(new URL(client.url).origin===self.location.origin){
    await client.focus();
    if("navigate"in client)await client.navigate(target);
    return;
   }
  }
  await self.clients.openWindow(target);
 })());
});
