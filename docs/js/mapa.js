// Mapa da viagem (Leaflet + OpenStreetMap) e a rota animada.
import { esc, fmtDia, waze, ordenar } from './util.js';
import { ic } from './icones.js';

const LF = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet';
let L, mapa, camada, rota = [], pontos = [], anim = 0, dono = null;

function carregar() {
  if (window.L) return Promise.resolve(window.L);
  return new Promise((ok, erro) => {
    const c = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: LF + '.css', crossOrigin: '' });
    const s = Object.assign(document.createElement('script'), { src: LF + '.js', crossOrigin: '' });
    s.onload = () => ok(window.L); s.onerror = erro;
    document.head.append(c, s);
  });
}
export const montado = id => dono === id && !!mapa;
export function desmontar() { cancelAnimationFrame(anim); anim = 0; mapa?.remove(); mapa = null; dono = null; assinatura = ''; }

let globo;
export async function montarMundo(el, pts) {
  L = await carregar();
  if (!el.isConnected) return;
  globo?.remove();
  globo = L.map(el, { zoomControl: false, worldCopyJump: true, minZoom: 1 }).setView([5, -30], 1);
  globo.attributionControl.setPrefix(false);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(globo);
  for (const p of pts) if (p.lat != null) L.marker([p.lat, p.lng], { title: p.nome, icon: L.divIcon({ className: `pinho ${p.tipo}`, html: ic(p.tipo === 'fui' ? 'pino' : 'coracao'), iconSize: [28, 28], iconAnchor: [14, 26] }) }).bindPopup(`<strong>${esc(p.nome.split(',')[0])}</strong>`).addTo(globo);
  const b = pts.filter(p => p.lat != null).map(p => [p.lat, p.lng]);
  if (b.length) globo.fitBounds(b, { padding: [40, 40], maxZoom: 6, animate: false });
}

export function agrupar(itens) {
  const r = [];
  itens.filter(i => ['roteiro', 'estadia'].includes(i.tipo) && i.dia && i.local?.lat != null).sort(ordenar).forEach((i, n) => {
    const k = `${i.local.lat},${i.local.lng}`, g = r.find(x => x.k === k);
    if (g) g.itens.push({ ...i, n: n + 1 }); else r.push({ k, lat: i.local.lat, lng: i.local.lng, itens: [{ ...i, n: n + 1 }] });
  });
  return r;
}
function sequencia(itens) {
  const s = [];
  for (const i of itens.filter(x => ['roteiro', 'estadia'].includes(x.tipo) && x.dia && x.local?.lat != null).sort(ordenar)) {
    const u = s[s.length - 1];
    if (!u || u.local.lat !== i.local.lat || u.local.lng !== i.local.lng) s.push(i);
  }
  return s;
}
function curva(a, b, lado) {
  const dx = b[1] - a[1], dy = b[0] - a[0], c = [(a[0] + b[0]) / 2 + dx * 0.14 * lado, (a[1] + b[1]) / 2 - dy * 0.14 * lado], r = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, u = 1 - t;
    r.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return r;
}
let assinatura = '';
export async function montar(el, id, itens) {
  L = await carregar();
  if (!el.isConnected) return;
  desmontar();
  dono = id;
  mapa = L.map(el, { zoomControl: false, attributionControl: true }).setView([-14, -45], 4);
  mapa.attributionControl.setPrefix(false);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(mapa);
  camada = L.layerGroup().addTo(mapa);
  atualizar(itens);
}
export function atualizar(itens) {
  if (!mapa) return;
  const ass = JSON.stringify(sequencia(itens).map(i => [i.id, i.local, i.dia, i.hora, i.texto])) + agrupar(itens).length;
  if (ass === assinatura || anim) return;
  assinatura = ass;
  camada.clearLayers();
  pontos = sequencia(itens);
  rota = pontos.slice(1).map((p, i) => curva([pontos[i].local.lat, pontos[i].local.lng], [p.local.lat, p.local.lng], i % 2 ? -1 : 1));
  rota.forEach(r => {
    L.polyline(r, { color: '#fff', weight: 8, opacity: 0.9 }).addTo(camada);
    L.polyline(r, { color: '#a9655c', weight: 4, dashArray: '2 10', lineCap: 'round' }).addTo(camada);
  });
  for (const g of agrupar(itens)) {
    const ns = g.itens.map(i => i.n), rot = ns.length > 1 ? `${ns[0]}+` : ns[0];
    L.marker([g.lat, g.lng], { title: g.itens[0].texto, icon: L.divIcon({ className: 'pino', html: `<b>${rot}</b>`, iconSize: [38, 46], iconAnchor: [19, 44], popupAnchor: [0, -40] }) })
      .bindPopup(g.itens.map(i => `<div class="balao"><small>${esc(fmtDia(i.dia))}${i.diaFim && i.diaFim !== i.dia ? ' a ' + esc(fmtDia(i.diaFim)) : ''}${i.hora ? ' · ' + esc(i.hora) : ''}</small><strong>${esc(i.texto)}</strong></div>`).join('')
        + `<a class="bt mini" href="${esc(waze(g.itens[0].local))}" target="_blank" rel="noopener">${ic('navegar')} Abrir no Waze</a>`)
      .addTo(camada);
  }
  enquadrar(false);
}
function limites() { return L.latLngBounds(pontos.map(p => [p.local.lat, p.local.lng])); }
export function enquadrar(suave = true) {
  if (!mapa || !pontos.length) return;
  mapa.fitBounds(limites(), { padding: [54, 70], maxZoom: 13, animate: suave });
}

// Rota animada: a linha se desenha, a câmera acompanha, o pino cai no destino e o cartão conta os quilômetros.
export function animar(cartao, aoFim) {
  if (!mapa || !rota.length) return;
  cancelAnimationFrame(anim);
  mapa.closePopup();
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const km = rota.map(r => r.slice(1).reduce((s, p, i) => s + mapa.distance(r[i], p), 0) / 1000);
  const total = km.reduce((a, b) => a + b, 0);
  const tempos = km.map(k => 1500 + 2600 * Math.sqrt(k / total)), dur = tempos.reduce((a, b) => a + b, 0);
  const base = mapa.getBoundsZoom(limites(), false, L.point(54, 70)), perto = calmo ? base : Math.min(base + 1, 14);
  const feita = L.polyline([], { color: '#a9655c', weight: 6, lineCap: 'round' }).addTo(mapa);
  const viajante = L.marker(rota[0][0], { zIndexOffset: 1000, icon: L.divIcon({ className: 'viajante', html: '<img src="img/icone-192.png" alt="">', iconSize: [54, 54] }) }).addTo(mapa);
  mapa.setView(rota[0][0], perto, { animate: false });
  const suave = t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  const t0 = performance.now();
  let trecho = -1;
  const fim = parado => {
    cancelAnimationFrame(anim); anim = 0;
    feita.remove(); viajante.remove();
    if (!mapa) return;
    const u = pontos[pontos.length - 1];
    if (!parado) {
      mapa.flyToBounds(limites(), { padding: [54, 70], maxZoom: 13, duration: calmo ? 0 : 1.1 });
      const p = L.marker([u.local.lat, u.local.lng], { zIndexOffset: 2000, icon: L.divIcon({ className: 'pino chegada', html: '<b>★</b>', iconSize: [54, 64], iconAnchor: [27, 62] }) }).addTo(mapa);
      setTimeout(() => p.remove(), 5000);
      cartao(`<small>Chegamos!</small><strong>${esc(u.texto)}</strong><span>≈ ${Math.round(total).toLocaleString('pt-BR')} km em linha reta</span>`);
    } else enquadrar();
    aoFim();
  };
  const quadro = agora => {
    if (!mapa) return;
    let t = calmo ? dur : agora - t0, i = 0, antes = 0;
    while (i < rota.length && t >= tempos[i]) { t -= tempos[i]; antes += km[i]; i++; }
    if (i >= rota.length) return fim(false);
    const k = suave(t / tempos[i]), r = rota[i], x = k * (r.length - 1), n = Math.floor(x), fr = x - n;
    const p = n >= r.length - 1 ? r[r.length - 1] : [r[n][0] + (r[n + 1][0] - r[n][0]) * fr, r[n][1] + (r[n + 1][1] - r[n][1]) * fr];
    feita.setLatLngs([...rota.slice(0, i).flat(), ...r.slice(0, n + 1), p]);
    viajante.setLatLng(p);
    mapa.setView(p, perto, { animate: false });
    if (i !== trecho) {
      trecho = i;
      const a = pontos[i], b = pontos[i + 1];
      cartao(`<small>${esc(fmtDia(b.dia))}${b.hora ? ' · ' + esc(b.hora) : ''}</small><strong>${esc(a.texto)} → ${esc(b.texto)}</strong><span data-km></span>`);
    }
    const falta = total - antes - km[i] * k, el = document.querySelector('[data-km]');
    if (el) el.textContent = `Faltam ≈ ${Math.max(0, Math.round(falta)).toLocaleString('pt-BR')} km`;
    anim = requestAnimationFrame(quadro);
  };
  anim = requestAnimationFrame(quadro);
  return () => fim(true);
}
