importScripts('audio.js');
// Change this version whenever app files or content change, so installed phones update.
const CACHE='umrah-journey-v2';
const FILES=["./", "index.html", "app.js", "data.js", "audio.js", "manifest.webmanifest", "assets/NotoSansMalayalam-Bold.woff2", "assets/NotoSansMalayalam-Regular.woff2", "assets/apple-touch-icon.png", "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-512.png", "assets/p18_0.jpg", "assets/p18_1.jpg", "assets/p20_0.jpg", "assets/p22_0.jpg", "assets/p23_0.jpg", "assets/p24_0.jpg", "assets/p24_1.jpg", "assets/p2_0.jpg", "assets/p5_0.jpg"];
const AUDIO=Object.values(self.UMRAH_AUDIO||{});
const fresh=u=>new Request(u,{cache:'reload'});
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(async c=>{
  await c.addAll(FILES.map(fresh));
  // A recording that fails to download must not block the app; it is fetched again when played.
  for(const u of AUDIO){if(!await c.match(u))await c.add(fresh(u)).catch(()=>{});}
  const keep=new Set(AUDIO.map(u=>new URL(u,self.registration.scope).href));
  for(const k of await c.keys())if(k.url.includes('/assets/audio/')&&!keep.has(k.url))await c.delete(k);
}).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
// Safari plays audio only if byte-range requests get a 206 reply, so cut the range from the full file.
async function audio(req){
  const c=await caches.open(CACHE);
  let res=await c.match(req.url);
  if(!res){res=await fetch(req.url);if(res.status!==200)return res;await c.put(req.url,res.clone());}
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'');
  if(!m||(!m[1]&&!m[2]))return res;
  const b=await res.blob(),n=b.size;
  const from=m[1]?+m[1]:Math.max(0,n-+m[2]),to=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;
  if(from>to)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(b.slice(from,to+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mp4','Content-Length':String(to-from+1),'Content-Range':`bytes ${from}-${to}/${n}`,'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(e.request.url.includes('/assets/audio/')){e.respondWith(audio(e.request));return;}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return res;}).catch(()=>caches.match('index.html'))));
});
