/* Le Petit Déchoc — service worker. À CHAQUE déploiement : incrémenter C (et APP_V dans index.html). */
const C="pdl-v19",A=["./","index.html","spe.js","patch.js","depart.js","sim.js","ecg.js","cases.js","smur.js","recos.js","ordo.js","manifest.json","icon.png","icon-192.png","icon-512.png","icon-maskable-512.png"];
/* cache:"reload" : contourne le cache HTTP (GitHub Pages max-age=600) pour ne jamais capturer d'anciens fichiers */
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A.map(u=>new Request(u,{cache:"reload"}))))));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* pas de skipWaiting automatique : la page affiche « Nouvelle version disponible » et envoie "skip" au toucher */
self.addEventListener("message",e=>{if(e.data==="skip")self.skipWaiting()});
self.addEventListener("fetch",e=>{const q=e.request;if(q.method!=="GET"||new URL(q.url).origin!==location.origin)return;
 e.respondWith(q.mode==="navigate"?caches.match("index.html").then(r=>r||fetch(q)):caches.match(q,{ignoreSearch:true}).then(r=>r||fetch(q)))});
