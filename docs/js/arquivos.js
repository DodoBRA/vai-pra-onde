// Arquivos: envio com compressão, cópia offline no aparelho e visualizador de fotos e PDFs.
import { esc, $, $$ } from './util.js';
import { ic } from './icones.js';
import { aviso } from './folha.js';

const CACHE = 'vpo-arquivos';
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
const base = new URL('__arquivos/', document.baseURI).href;
const chave = c => base + c.split('/').map(encodeURIComponent).join('/');
const urls = new Map();
export const offline = new Set();
let nuvem;

export async function iniciar(n) {
  nuvem = n;
  try {
    for (const r of await (await caches.open(CACHE)).keys()) offline.add(decodeURIComponent(r.url.slice(base.length)));
  } catch { /* navegador sem Cache API: funciona só online */ }
}
async function guardar(caminho, blob) {
  try {
    await (await caches.open(CACHE)).put(chave(caminho), new Response(blob, { headers: { 'Content-Type': blob.type || 'application/octet-stream' } }));
    offline.add(caminho);
    return true;
  } catch { return false; }
}
export async function obter(caminho) {
  const r = await caches.open(CACHE).then(c => c.match(chave(caminho))).catch(() => null);
  if (r) return r.blob();
  const b = await nuvem.baixar(caminho);
  await guardar(caminho, b);
  return b;
}
export async function baixarParaOffline(caminho) { await obter(caminho); return offline.has(caminho); }
export async function esquecer(caminho) {
  offline.delete(caminho);
  if (urls.has(caminho)) { URL.revokeObjectURL(urls.get(caminho)); urls.delete(caminho); }
  await caches.open(CACHE).then(c => c.delete(chave(caminho))).catch(() => {});
}
// Remove deste aparelho os arquivos de viagens que esta pessoa não pode mais ver.
export async function limparSemAcesso(ids) {
  for (const c of [...offline]) if (c.startsWith('viagens/') && !ids.has(c.split('/')[1])) await esquecer(c);
}
export async function limparTudo() { offline.clear(); await caches.delete(CACHE); }

export async function encolher(arq, max = 1600, q = 0.82) {
  try {
    const bmp = await createImageBitmap(arq, { imageOrientation: 'from-image' });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
    return b || arq;
  } catch { return arq; }
}

export async function enviar(vid, id, arq, { foto = false, progresso } = {}) {
  if (!navigator.onLine) throw new Error('sem-internet');
  if (arq.size > 40e6) throw new Error('grande');
  const imagem = arq.type.startsWith('image/');
  if (!imagem && arq.type !== 'application/pdf') throw new Error('tipo');
  const blob = imagem ? await encolher(arq, foto ? 1440 : 2000, foto ? 0.78 : 0.8) : arq;
  if (blob.size > 8e6) throw new Error('grande');
  const ext = blob.type === 'application/pdf' ? 'pdf' : 'jpg';
  const caminho = `viagens/${vid}/${id}-${Date.now().toString(36)}.${ext}`;
  await nuvem.enviar(caminho, blob, progresso);
  await guardar(caminho, blob);
  const r = { caminho, nome: arq.name || 'arquivo', mime: blob.type, tam: blob.size };
  if (foto) {
    const mini = await encolher(blob, 480, 0.75);
    r.mini = caminho.replace(/\.jpg$/, '-mini.jpg');
    await nuvem.enviar(r.mini, mini);
    await guardar(r.mini, mini);
  }
  return r;
}
export const erroEnvio = e => ({
  'sem-internet': 'Sem internet: envie o arquivo quando voltar o sinal.',
  grande: 'Arquivo muito grande (limite de 8 MB).',
  cheio: 'O espaço grátis para fotos e PDFs acabou. Apague alguns para enviar outros.',
  cota: 'O limite grátis de hoje acabou. Tente de novo amanhã.',
  tipo: 'Só dá para enviar PDF ou foto.',
}[e.message] || 'Não deu para enviar o arquivo. Tente de novo.');
export async function apagar(arq) {
  for (const c of [arq?.caminho, arq?.mini].filter(Boolean)) {
    await esquecer(c);
    await nuvem.apagarArquivo(c);
  }
}

// <img data-arq="caminho"> é preenchida depois do desenho da tela
export const img = (caminho, alt = '', cls = '') => `<img class="${cls}" data-arq="${esc(caminho)}" alt="${esc(alt)}" ${urls.has(caminho) ? `src="${urls.get(caminho)}"` : ''}>`;
export async function urlDe(caminho) {
  if (!urls.has(caminho)) { const b = await obter(caminho); if (!urls.has(caminho)) urls.set(caminho, URL.createObjectURL(b)); }
  return urls.get(caminho);
}
export function preencher(el) {
  for (const i of $$('img[data-arq]:not([src])', el)) {
    urlDe(i.dataset.arq).then(u => { i.src = u; }).catch(() => i.classList.add('falhou'));
  }
}

let pdf;
async function carregarPdf() {
  if (!pdf) {
    const m = await import(PDFJS + 'pdf.min.mjs');
    const w = await (await fetch(PDFJS + 'pdf.worker.min.mjs')).blob();
    m.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([w], { type: 'text/javascript' }));
    pdf = m;
  }
  return pdf;
}
async function desenharPdf(blob, alvo) {
  const lib = await carregarPdf();
  const doc = await lib.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false }).promise;
  alvo.innerHTML = '';
  const larg = Math.min(alvo.clientWidth - 16, 900), dpr = Math.min(devicePixelRatio || 1, 2.5);
  for (let n = 1; n <= Math.min(doc.numPages, 40) && alvo.isConnected; n++) {
    const p = await doc.getPage(n), v0 = p.getViewport({ scale: 1 });
    const v = p.getViewport({ scale: larg / v0.width * dpr });
    const c = document.createElement('canvas');
    c.width = v.width; c.height = v.height; c.style.width = larg + 'px';
    alvo.append(c);
    await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
  }
  if (doc.numPages > 40) alvo.insertAdjacentHTML('beforeend', '<p>Mostrando as 40 primeiras páginas.</p>');
}

// lista: [{ arq, titulo }]; acoes: [{ icone, texto, faz(indice, fechar) }]
export function ver(lista, i = 0, acoes = []) {
  const d = document.createElement('dialog');
  d.className = 'visor';
  d.innerHTML = `<header><button class="redondo" data-v="x" aria-label="Fechar">${ic('fechar')}</button><strong></strong>
    <button class="redondo" data-v="env" aria-label="Abrir em outro app">${ic('enviar')}</button>${acoes.map((a, k) => `<button class="redondo" data-k="${k}" aria-label="${esc(a.texto)}">${ic(a.icone)}</button>`).join('')}</header>
    <div class="palco"></div>${lista.length > 1 ? `<nav><button class="redondo" data-v="-1" aria-label="Anterior">${ic('voltar')}</button><span></span><button class="redondo" data-v="1" aria-label="Próxima">${ic('seta')}</button></nav>` : ''}`;
  document.body.append(d); d.showModal();
  const palco = $('.palco', d);
  let atual;
  const fechar = () => { d.close(); d.remove(); };
  async function mostra() {
    const eu = i, { arq, titulo } = lista[i];
    $('strong', d).textContent = titulo || arq.nome || '';
    if ($('nav span', d)) $('nav span', d).textContent = `${i + 1} de ${lista.length}`;
    palco.innerHTML = '<div class="gira" aria-label="Carregando"></div>'; atual = null;
    try {
      const b = await obter(arq.caminho);
      if (eu !== i) return;
      atual = b;
      if (arq.mime === 'application/pdf') await desenharPdf(b, palco);
      else palco.innerHTML = `<img src="${await urlDe(arq.caminho)}" alt="${esc(titulo || '')}">`;
    } catch (e) {
      console.error(e);
      if (eu === i) palco.innerHTML = `<p>${navigator.onLine ? 'Não deu para abrir este arquivo.' : 'Sem internet, e este arquivo ainda não foi baixado neste celular.'}</p>`;
    }
  }
  const anda = n => { i = (i + n + lista.length) % lista.length; mostra(); };
  async function compartilhar() {
    if (!atual) return;
    const { arq } = lista[i], f = new File([atual], arq.nome || 'arquivo', { type: arq.mime });
    if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(atual); a.download = f.name; a.click();
    aviso('Arquivo salvo nos downloads');
  }
  d.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.v === 'x') fechar();
    else if (b.dataset.v === 'env') compartilhar();
    else if (b.dataset.v) anda(+b.dataset.v);
    else acoes[+b.dataset.k].faz(i, fechar);
  });
  let x0 = null;
  palco.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  palco.addEventListener('touchend', e => {
    const dx = x0 == null ? 0 : e.changedTouches[0].clientX - x0;
    if (lista.length > 1 && Math.abs(dx) > 60 && (visualViewport?.scale || 1) < 1.1) anda(dx < 0 ? 1 : -1);
  }, { passive: true });
  mostra();
}
