// Estúdio: imagens prontas para os stories e a câmera com filtros e molduras. Tudo é desenhado no aparelho.
import { $, $$, hoje, difDias, fmtDia, fmtPeriodo, plural } from './util.js';
import { ic, caminhos } from './icones.js';
import { S, pessoa } from './estado.js';
import { aviso } from './folha.js';
import { destino, meio } from './embarque.js';
import { dados, selos, contornos, carregarBrasil } from './mundo.js';
import { urlDe } from './arquivos.js';

const TEMAS = { papel: { nome: 'Papel', f: '#f4efe6', c: '#fbf8f2', t: '#1e3f44', d: '#a9655c', s: '#5a6a66', l: '#d3c7b2' }, noite: { nome: 'Atlântico', f: '#1e3f44', c: '#28555a', t: '#fbf8f2', d: '#ddbb5f', s: '#c9d6d2', l: '#4b7075' }, coral: { nome: 'Pôr do sol', f: '#a9655c', c: '#b8776d', t: '#fbf8f2', d: '#f3e7be', s: '#f5dfd8', l: '#cf9a90' } };
const T = 'Fraunces, Georgia, serif', M = '"Courier Prime", monospace', C = '"DM Sans", sans-serif';
const fontes = () => Promise.all([`600 90px ${T}`, `italic 500 90px ${T}`, `700 40px ${M}`, `500 40px ${C}`].map(f => document.fonts.load(f, 'Aá9').catch(() => {})));
const imagem = src => new Promise((ok, x) => { const i = new Image(); i.onload = () => ok(i); i.onerror = x; i.src = src; });
const cobre = (g, i, x, y, w, h, fy = 0.4) => { const k = Math.max(w / i.width, h / i.height), a = w / k, b = h / k; g.drawImage(i, (i.width - a) / 2, (i.height - b) * fy, a, b, x, y, w, h); };
const caixa = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
const rotulo = (g, txt, x, y, cor, tam = 30, alinha = 'center') => { g.font = `700 ${tam}px ${M}`; g.fillStyle = cor; g.textAlign = alinha; const t = txt.toUpperCase(); try { g.letterSpacing = '5px'; } catch { /* sem suporte */ } g.fillText(t, x, y); try { g.letterSpacing = '0px'; } catch { /* idem */ } };
function cabe(g, txt, x, y, larg, tam, cor, estilo = '600') { let s = tam; do { g.font = `${estilo} ${s}px ${T}`; s -= 4; } while (g.measureText(txt).width > larg && s > 30); g.fillStyle = cor; g.fillText(txt, x, y); return s; }
function icone(g, nome, x, y, tam, cor, giro = 0) { g.save(); g.translate(x, y); g.rotate(giro); g.scale(tam / 24, tam / 24); g.translate(-12, -12); g.strokeStyle = cor; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; for (const d of caminhos(nome)) g.stroke(new Path2D(d)); g.restore(); }
function selo(g, x, y, { titulo, sub, nome, cor, raio = 150, giro = -0.13 }) {
  g.save(); g.translate(x, y); g.rotate(giro); g.strokeStyle = g.fillStyle = cor; const q = raio / 150; g.lineWidth = 7 * q; g.beginPath(); g.ellipse(0, 0, raio * 1.35, raio, 0, 0, 7); g.stroke(); g.lineWidth = 2.5 * q; g.setLineDash([9 * q, 8 * q]); g.beginPath(); g.ellipse(0, 0, raio * 1.35 - 17 * q, raio - 17 * q, 0, 0, 7); g.stroke(); g.setLineDash([]);
  icone(g, nome, 0, -raio * 0.44, raio * 0.36, cor, nome === 'aviao' ? Math.PI / 4 : 0); g.textAlign = 'center'; let s = raio * 0.32; do { g.font = `700 ${s}px ${M}`; s -= 2; } while (g.measureText(titulo.toUpperCase()).width > raio * 2.05); g.fillText(titulo.toUpperCase(), 0, raio * 0.15); g.font = `700 ${raio * 0.15}px ${M}`; g.fillText(sub.toUpperCase(), 0, raio * 0.42); g.restore();
}
function base(tema, w = 1080, h = 1920) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = tema.f; g.fillRect(0, 0, w, h); g.strokeStyle = tema.l; g.globalAlpha = 0.28; g.lineWidth = 1.5; for (let i = 90; i < Math.max(w, h); i += 90) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.globalAlpha = 1;
  return [c, g];
}
const assina = async (g, t) => { const i = await imagem('img/icone-192.png').catch(() => null); if (i) { g.save(); caixa(g, 490, 1720, 100, 100, 26); g.clip(); g.drawImage(i, 490, 1720, 100, 100); g.restore(); } rotulo(g, 'Vai pra onde?', 540, 1862, t.s, 26); };
const capaDe = async v => { try { return await imagem(v.capa?.arq ? await urlDe(v.capa.arq.caminho) : `img/capa-${['praia', 'aviao', 'carro', 'cruzeiro'].includes(v.capa?.padrao) ? v.capa.padrao : 'carro'}.jpg`); } catch { return imagem('img/capa-carro.jpg'); } };

const MODELOS = {
  contagem: { nome: 'Contagem', async faz(t, v) {
    const [c, g] = base(t), n = difDias(hoje(), v.inicio), i = await capaDe(v), m = meio(v), dentro = n <= 0 && hoje() <= v.fim;
    rotulo(g, dentro ? 'Em viagem' : n > 0 ? 'Próximo embarque' : 'Já fomos', 540, 190, t.d, 36); g.textAlign = 'center';
    if (n > 0) { g.font = `600 330px ${T}`; g.fillStyle = t.t; g.fillText(n, 540, 500); g.font = `italic 500 92px ${T}`; g.fillStyle = t.d; g.fillText(n === 1 ? 'dia para embarcar' : 'dias para embarcar', 540, 610); }
    else { cabe(g, dentro ? `Dia ${1 - n}` : 'Voltamos', 540, 440, 900, 220, t.t); g.font = `italic 500 92px ${T}`; g.fillStyle = t.d; g.fillText(dentro ? `de ${difDias(v.inicio, v.fim) + 1}, aproveitando` : 'com saudade', 540, 570); }
    g.fillStyle = t.c; caixa(g, 90, 700, 900, 940, 56); g.fill(); g.save(); caixa(g, 90, 700, 900, 940, 56); g.clip(); cobre(g, i, 90, 700, 900, 560); g.restore();
    g.textAlign = 'left'; const a = v.de || 'Casa', b = v.para || destino(v); cabe(g, a, 140, 1380, 300, 92, t.t); g.textAlign = 'right'; cabe(g, b, 940, 1380, 400, 92, t.t); g.strokeStyle = t.d; g.lineWidth = 5; g.setLineDash([16, 13]); g.beginPath(); g.moveTo(410, 1350); g.lineTo(530, 1350); g.stroke(); g.setLineDash([]); icone(g, m, 470, 1300, 62, t.d, m === 'aviao' ? Math.PI / 4 : 0);
    g.strokeStyle = t.l; g.lineWidth = 4; g.setLineDash([14, 12]); g.beginPath(); g.moveTo(130, 1450); g.lineTo(950, 1450); g.stroke(); g.setLineDash([]); g.fillStyle = t.f; for (const x of [90, 990]) { g.beginPath(); g.arc(x, 1450, 32, 0, 7); g.fill(); }
    rotulo(g, 'Ida', 140, 1520, t.s, 28, 'left'); rotulo(g, fmtDia(v.inicio), 140, 1572, t.t, 40, 'left'); rotulo(g, 'Volta', 470, 1520, t.s, 28, 'left'); rotulo(g, fmtDia(v.fim), 470, 1572, t.t, 40, 'left');
    g.fillStyle = t.t; let x = 790; for (const w of [5, 3, 9, 3, 5, 12, 3, 7, 3, 5, 10, 4, 3, 8]) { g.fillRect(x, 1500, w, 88); x += w + 5; } return assina(g, t).then(() => c); } },
  mundo: { nome: 'Nosso mundo', geral: true, async faz(t) {
    const [c, g] = base(t), d = dados(''); g.textAlign = 'center'; g.font = `italic 500 100px ${T}`; g.fillStyle = t.d; g.fillText('o nosso', 540, 260); g.font = `600 190px ${T}`; g.fillStyle = t.t; g.fillText('mundo', 540, 420);
    g.save(); g.translate(540, 900); g.scale(21, 21); g.translate(54, -14); g.scale(1e-4, -1e-4); g.lineWidth = 1200; g.strokeStyle = t.f; for (const f of contornos()) { const p = new Path2D(f.d); g.fillStyle = d.ufs.has(f.id) ? t.d : t.l; g.fill(p); g.stroke(p); } g.restore();
    const q = [[d.ufs.size, 'Estados'], [d.paises.size, d.paises.size === 1 ? 'País' : 'Países'], [d.km.toLocaleString('pt-BR'), 'Km']]; q.forEach(([n, r], i) => { const x = 200 + i * 340; g.textAlign = 'center'; cabe(g, String(n), x, 1520, 300, 120, t.t); rotulo(g, r, x, 1580, t.s, 30); }); await assina(g, t); return c; } },
  passaporte: { nome: 'Passaporte', geral: true, async faz(t) {
    const [c, g] = base(t), q = S.pessoaPass || S.eu, d = dados(q), n = d.viagens.length + d.marcados.length, tintas = t === TEMAS.papel ? ['#a9655c', '#53698a', '#3f7d72', '#9a7a22'] : [t.t, t.d];
    rotulo(g, 'Passaporte', 540, 200, t.d, 44); g.textAlign = 'center'; cabe(g, pessoa(q).nome, 540, 340, 900, 150, t.t); g.font = `italic 500 62px ${T}`; g.fillStyle = t.s; g.fillText(`${plural(n, 'carimbo', 'carimbos')} e ${plural(selos(q).filter(s => s.ok).length, 'selo', 'selos')}`, 540, 440);
    g.fillStyle = t.c; caixa(g, 80, 520, 920, 1130, 50); g.fill(); const l = [...d.viagens.map(v => ({ titulo: destino(v), sub: fmtPeriodo(v.inicio, v.fim).replace(/ de (\d{4})$/, ' $1'), nome: meio(v) })), ...d.marcados.map(x => ({ titulo: x.local.nome.split(',')[0], sub: String(x.ano || 'já fui'), nome: 'pino' }))].slice(0, 8);
    if (!l.length) { g.font = `italic 500 60px ${T}`; g.fillStyle = t.s; g.fillText('O primeiro carimbo', 540, 1060); g.fillText('está chegando', 540, 1140); }
    l.forEach((s, i) => { const col = l.length > 3 ? i % 2 : 0, lin = l.length > 3 ? Math.floor(i / 2) : i; selo(g, l.length > 3 ? 310 + col * 460 : 540, (l.length > 3 ? 690 : 1085 - (l.length - 1) * 165) + lin * (l.length > 3 ? 265 : 330), { ...s, cor: tintas[i % tintas.length], raio: l.length > 3 ? 122 : 150, giro: [-0.13, 0.1, 0.06, -0.08][i % 4] }); }); await assina(g, t); return c; } },
};
const arquivo = (c, nome, q = 0.92) => new Promise(ok => c.toBlob(b => ok(new File([b], nome, { type: 'image/jpeg' })), 'image/jpeg', q));
export async function salvar(f) {
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {});
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); aviso('Imagem salva nos downloads');
}
function janela(titulo, miolo, pe) {
  const d = document.createElement('dialog'); d.className = 'folha cheia estudio';
  d.innerHTML = `<form novalidate onsubmit="return false"><header><h2>${titulo}</h2><button type="button" class="redondo" data-x aria-label="Fechar">${ic('fechar')}</button></header><div class="corpo">${miolo}</div><footer>${pe}</footer></form>`;
  document.body.append(d); d.showModal();
  const fim = () => { d.close(); d.remove(); };
  d.addEventListener('cancel', e => { e.preventDefault(); fim(); }); d.addEventListener('click', e => { if (e.target.closest('[data-x]')) fim(); });
  return [d, fim];
}
export async function stories(v, qual) {
  const mods = Object.entries(MODELOS).filter(([, m]) => v || m.geral); let mod = qual || mods[0][0], tema = 'papel', c, vez = 0;
  const ficha = (n, l, at) => `<div class="fichas">${l.map(([k, t]) => `<label><input type="radio" name="${n}" value="${k}" ${k === at ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
  const [d] = janela('Para os <em>stories</em>', `<div class="tela-story"><div class="gira"></div></div>${ficha('mod', mods.map(([k, m]) => [k, m.nome]), mod)}${ficha('tema', Object.entries(TEMAS).map(([k, t]) => [k, t.nome]), tema)}`, `<button type="button" class="bt cheio coral" data-salva>${ic('enviar')} Compartilhar ou salvar</button>`);
  await Promise.all([fontes(), carregarBrasil().catch(() => {})]);
  const faz = async () => { const eu = ++vez, x = await MODELOS[mod].faz(TEMAS[tema], v); if (eu !== vez) return; c = x; $('.tela-story', d)?.replaceChildren(c); };
  d.addEventListener('change', e => { if (e.target.name === 'mod') mod = e.target.value; if (e.target.name === 'tema') tema = e.target.value; faz(); });
  $('[data-salva]', d).onclick = async () => { if (c) salvar(await arquivo(c, `vai-pra-onde-${mod}.jpg`)); };
  await faz();
}

// ---------- câmera ----------
// Cada filtro: brilho, contraste, saturação, tom quente, desbotado, grão, vinheta
const FILTROS = { natural: ['Natural', 0, 1, 1, 0, 0, 0, 0], sol: ['Sol', 8, 1.06, 1.12, 16, 0, 0, 0.1], praia: ['Praia', 10, 1.02, 1.1, -10, 10, 0, 0], filme: ['Filme', 4, 0.94, 0.88, 9, 22, 13, 0.22], retro: ['Retrô', 2, 0.92, 0.7, 26, 26, 10, 0.3], sepia: ['Sépia', 4, 1, 0.12, 34, 14, 8, 0.25], pb: ['P&B', 0, 1.14, 0, 0, 6, 10, 0.2], noite: ['Noite', -6, 1.12, 0.92, -18, 8, 5, 0.32] };
const MOLDURAS = { nenhuma: 'Sem moldura', branca: 'Branca', selo: 'Selo', instantanea: 'Instantânea', filme: 'Rolo de filme' };
const CORTES = { retrato: ['4:5', 1080, 1350], quadro: ['1:1', 1080, 1080], story: ['9:16', 1080, 1920] };
function filtrar(g, w, h, [, br, co, sa, qu, de, gr, vi]) {
  if (!br && co === 1 && sa === 1 && !qu && !de && !gr && !vi) return;
  const im = g.getImageData(0, 0, w, h), p = im.data, k = 255 - de; let n = 7;
  for (let i = 0, j = 0; i < p.length; i += 4, j++) {
    let r = p[i], v = p[i + 1], b = p[i + 2]; const l = 0.3 * r + 0.59 * v + 0.11 * b;
    r = l + (r - l) * sa; v = l + (v - l) * sa; b = l + (b - l) * sa;
    let m = br; if (gr) { n = (n * 16807) % 2147483647; m += (n / 2147483647 - 0.5) * gr * 2; }
    let s = 1; if (vi) { const x = (j % w) / w - 0.5, y = Math.floor(j / w) / h - 0.5; s = 1 - vi * Math.max(0, (x * x + y * y) * 2.6 - 0.25); }
    p[i] = (((r - 128) * co + 128 + m + qu) * k / 255 + de) * s; p[i + 1] = (((v - 128) * co + 128 + m + qu * 0.28) * k / 255 + de) * s; p[i + 2] = (((b - 128) * co + 128 + m - qu * 0.8) * k / 255 + de) * s;
  }
  g.putImageData(im, 0, 0);
}
export function revelar(i, o, v, esc1 = 1) {
  const [, W, H] = CORTES[o.corte], w = Math.round(W * esc1), h = Math.round(H * esc1), k = w / 1080, f = document.createElement('canvas'), c = document.createElement('canvas'), mold = o.moldura;
  const m = { nenhuma: [0, 0, 0, 0], branca: [44, 44, 44, 44], selo: [96, 96, 96, 96], instantanea: [60, 60, 230, 60], filme: [0, 96, 0, 96] }[mold].map(x => Math.round(x * k));
  f.width = w - m[1] - m[3]; f.height = h - m[0] - m[2]; const a = f.getContext('2d', { willReadFrequently: true }); cobre(a, i, 0, 0, f.width, f.height, 0.42); filtrar(a, f.width, f.height, FILTROS[o.filtro]);
  c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = { selo: '#1e3f44', filme: '#17181a' }[mold] || '#fbf8f2'; g.fillRect(0, 0, w, h);
  if (mold === 'selo') { const b = 30 * k, x = m[3] - b, y = m[0] - b, L = f.width + 2 * b, A = f.height + 2 * b, r = 15 * k; g.fillStyle = '#fbf8f2'; g.fillRect(x, y, L, A); g.fillStyle = '#1e3f44'; const furo = (q, z) => { g.beginPath(); g.arc(q, z, r, 0, 7); g.fill(); }; const nx = Math.round(L / (r * 2.9)), ny = Math.round(A / (r * 2.9)); for (let q = 0; q <= nx; q++) { furo(x + L * q / nx, y); furo(x + L * q / nx, y + A); } for (let q = 0; q <= ny; q++) { furo(x, y + A * q / ny); furo(x + L, y + A * q / ny); } }
  if (mold === 'filme') { g.fillStyle = '#f4efe6'; for (let y = 22 * k; y < h; y += 92 * k) for (const x of [26 * k, w - 70 * k]) { caixa(g, x, y, 44 * k, 54 * k, 9 * k); g.fill(); } }
  g.drawImage(f, m[3], m[0]);
  if (mold === 'instantanea') { g.textAlign = 'center'; cabe(g, o.legenda || (v ? destino(v) : ''), w / 2, h - 95 * k, w * 0.84, 84 * k, '#1e3f44', 'italic 500'); }
  if (o.carimbo && v) { const r = 118 * k, x = w - m[1] - r * 1.5 - 24 * k, y = h - m[2] - r - 36 * k; g.save(); g.globalAlpha = 0.86; g.fillStyle = '#fbf8f2'; g.translate(x, y); g.rotate(-0.13); g.beginPath(); g.ellipse(0, 0, r * 1.38, r * 1.04, 0, 0, 7); g.fill(); g.restore(); selo(g, x, y, { titulo: destino(v), sub: fmtDia(hoje()), nome: meio(v), cor: '#a9655c', raio: r }); }
  return c;
}
export async function camera(v, aoGuardar) {
  const o = { filtro: 'filme', moldura: 'nenhuma', corte: 'retrato', carimbo: false, legenda: '' }; let i, prev, vez = 0;
  const fichas = (n, l) => `<div class="fichas rola">${Object.entries(l).map(([k, t]) => `<label><input type="radio" name="${n}" value="${k}" ${o[n] === k ? 'checked' : ''}><span>${Array.isArray(t) ? t[0] : t}</span></label>`).join('')}</div>`;
  const [d, fim] = janela('Câmera de <em>viagem</em>', `<div class="tela-foto"><div class="vazio">${ic('diario')}<h3>Dê cara de diário à sua foto</h3><p>Filtros de filme, molduras e o carimbo da viagem. A foto não sai do celular.</p></div></div>
    <div class="acoes"><label class="bt fraco">${ic('diario')} Tirar foto<input type="file" accept="image/*" capture="environment" hidden></label><label class="bt fraco">${ic('mais')} Galeria<input type="file" accept="image/*" hidden></label></div>
    <div class="ajustes" hidden>${fichas('filtro', FILTROS)}${fichas('moldura', MOLDURAS)}${fichas('corte', CORTES)}<div class="campo"><label for="c-leg">Legenda da moldura instantânea</label><input id="c-leg" name="legenda" maxlength="30" value=""></div>${v ? `<div class="fichas"><label><input type="checkbox" name="carimbo"><span>${ic('carimbo')} Carimbo da viagem</span></label></div>` : ''}</div>`,
    `<div class="acoes" style="margin:0"><button type="button" class="bt fraco" data-salva disabled>${ic('enviar')} Salvar</button>${v ? `<button type="button" class="bt coral" data-guarda disabled>${ic('diario')} Pôr no diário</button>` : ''}</div>`);
  fontes();
  const faz = () => { if (!i) return; const eu = ++vez; requestAnimationFrame(() => { if (eu !== vez) return; prev = revelar(i, o, v, 0.5); $('.tela-foto', d)?.replaceChildren(prev); }); };
  d.addEventListener('input', e => { if (e.target.name === 'legenda') { o.legenda = e.target.value; faz(); } });
  d.addEventListener('change', async e => {
    const t = e.target;
    if (t.type === 'file') { if (!t.files[0]) return; try { const u = URL.createObjectURL(t.files[0]); i = await imagem(u); URL.revokeObjectURL(u); } catch { return aviso('Esta foto não abriu. Tente outra.', 'erro'); } $('.ajustes', d).hidden = false; $$('footer button', d).forEach(b => { b.disabled = false; }); }
    else if (t.name === 'carimbo') o.carimbo = t.checked; else if (t.name in o) o[t.name] = t.value;
    faz();
  });
  const pronta = () => arquivo(revelar(i, o, v), `foto-${Date.now()}.jpg`);
  $('[data-salva]', d).onclick = async () => salvar(await pronta());
  if (v) $('[data-guarda]', d).onclick = async e => { e.currentTarget.disabled = true; const f = await pronta(); fim(); aoGuardar(f, o.legenda); };
}
