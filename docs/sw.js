// Mude VERSAO a cada publicação: é isso que faz os celulares pegarem a versão nova.
const VERSAO = 'v9';
const CASCA = `vpo-casca-${VERSAO}`;
const FONTES = 'vpo-fontes';
const FB = 'https://www.gstatic.com/firebasejs/12.6.0/';
const NPM = 'https://cdn.jsdelivr.net/npm/';

const LOCAIS = [
  './', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/config.js', 'js/util.js', 'js/icones.js', 'js/folha.js', 'js/arquivos.js',
  'js/nuvem.js', 'js/cofre.js', 'js/estado.js', 'js/acoes.js', 'js/secoes.js', 'js/mapa.js', 'js/clima.js', 'js/modelos.js', 'js/embarque.js', 'js/cambio.js', 'js/reservas.js', 'js/mundo.js', 'js/postais.js', 'js/estudio.js', 'js/dinheiro.js',
  'img/splash.jpg', 'img/capa-carro.jpg', 'img/capa-praia.jpg', 'img/capa-aviao.jpg', 'img/capa-cruzeiro.jpg',
  'img/favicon.png', 'img/brasil.svg', 'img/icone-192.png',
];
const EXTERNOS = [
  FB + 'firebase-app.js', FB + 'firebase-auth.js', FB + 'firebase-firestore.js',
  NPM + 'leaflet@1.9.4/dist/leaflet.js', NPM + 'leaflet@1.9.4/dist/leaflet.css',
  NPM + 'pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs', NPM + 'pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CASCA);
    await c.addAll([...LOCAIS.map(u => new Request(u, { cache: 'reload' })), ...EXTERNOS]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('vpo-casca-') && k !== CASCA) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  if (r.mode === 'navigate' && u.href.startsWith(self.registration.scope)) {
    e.respondWith(caches.match('./', { cacheName: CASCA }).then(x => x || fetch(r)));
    return;
  }
  if (u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com') {
    e.respondWith((async () => {
      const c = await caches.open(FONTES);
      const ja = await c.match(r);
      if (ja) return ja;
      const nova = await fetch(r);
      if (nova.ok) c.put(r, nova.clone());
      return nova;
    })());
    return;
  }
  if (u.origin === location.origin || EXTERNOS.includes(u.href)) {
    e.respondWith(caches.match(r, { cacheName: CASCA }).then(x => x || fetch(r)));
  }
  // O resto (Firestore, mapa, clima) vai direto para a rede.
});
