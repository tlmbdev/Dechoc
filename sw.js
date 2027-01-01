/*! Le Petit Déchoc — © 2026 Dr Théodore Lombe — tous droits réservés.
   Toute reproduction, copie, extraction ou réutilisation, totale ou partielle,
   du code ou du contenu est interdite sans autorisation écrite (art. L122-4 CPI). */
/* Le Petit Déchoc — service worker. À CHAQUE déploiement : incrémenter C (et APP_V dans index.html). */
const C="pdl-v36",A=["./","index.html","config.js","account.js","spe.js","patch.js","ide.js","depart.js","scores.js","sim.js","ecg.js","cases.js","smur.js","recos2.js","news.js","ordo.js","chrono.js","pedia.js","manifest.json","icon.png","icon-192.png","icon-512.png","icon-maskable-512.png"];
/* cache:"reload" : contourne le cache HTTP (GitHub Pages max-age=600) pour ne jamais capturer d'anciens fichiers */
/* OPT : fichiers facultatifs, mis en cache s'ils existent, sans bloquer l'installation (v30 : ide.js est passé dans A) */
const OPT=["supabase.js"];/* v35 : supabase-js (MIT), copié dans dist par build/build.mjs ; absent de l'arborescence source */
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A.map(u=>new Request(u,{cache:"reload"}))).then(()=>Promise.all(OPT.map(u=>fetch(new Request(u,{cache:"reload"})).then(r=>r.ok?c.put(u,r):0).catch(()=>0)))))));
/* v32 : à l'activation on purge TOUS les anciens caches de l'appli (pdl-* : versions source lisibles v1→v31 ; pdlf-* : ancienne version Formation) puis on prend le contrôle. Le localStorage (favoris, réglages) n'est pas touché. */
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith("pdl")).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* pas de skipWaiting automatique : la page affiche « Nouvelle version disponible » et envoie "skip" au toucher */
self.addEventListener("message",e=>{if(e.data==="skip")self.skipWaiting()});
self.addEventListener("fetch",e=>{const q=e.request;if(q.method!=="GET"||new URL(q.url).origin!==location.origin)return;
 e.respondWith(q.mode==="navigate"?caches.match("index.html").then(r=>r||fetch(q)):caches.match(q,{ignoreSearch:true}).then(r=>r||fetch(q)))});
