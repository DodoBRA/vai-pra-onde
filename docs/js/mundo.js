// Mapa de onde já fomos, passaporte com carimbos e selos. Tudo é calculado das viagens visíveis e dos lugares marcados,
// então uma viagem privada nunca conta no passaporte visto por outra pessoa.
import { esc, hoje, passou, fmtPeriodo, plural, semAcento, reais } from './util.js';
import { ic } from './icones.js';
import { S, pessoa, itens, privada } from './estado.js';
import { carimbo, carimboDe, meio, destino } from './embarque.js';
import { guardado, metaDe, trilho } from './reservas.js';

// ---------- Brasil ----------
export const UFS = { 11: ['RO', 'Rondônia'], 12: ['AC', 'Acre'], 13: ['AM', 'Amazonas'], 14: ['RR', 'Roraima'], 15: ['PA', 'Pará'], 16: ['AP', 'Amapá'], 17: ['TO', 'Tocantins'], 21: ['MA', 'Maranhão'], 22: ['PI', 'Piauí'], 23: ['CE', 'Ceará'], 24: ['RN', 'Rio Grande do Norte'], 25: ['PB', 'Paraíba'], 26: ['PE', 'Pernambuco'], 27: ['AL', 'Alagoas'], 28: ['SE', 'Sergipe'], 29: ['BA', 'Bahia'], 31: ['MG', 'Minas Gerais'], 32: ['ES', 'Espírito Santo'], 33: ['RJ', 'Rio de Janeiro'], 35: ['SP', 'São Paulo'], 41: ['PR', 'Paraná'], 42: ['SC', 'Santa Catarina'], 43: ['RS', 'Rio Grande do Sul'], 50: ['MS', 'Mato Grosso do Sul'], 51: ['MT', 'Mato Grosso'], 52: ['GO', 'Goiás'], 53: ['DF', 'Distrito Federal'] };
const NOMES = new Map(Object.entries(UFS).flatMap(([k, [s, n]]) => [[semAcento(n), k], [semAcento(s), k]]));
// Nomes de todos os países em português, para reconhecer "Puerto Iguazú, Argentina" mesmo colada na fronteira.
const PAISES = new Set();
try {
  const nomes = new Intl.DisplayNames(['pt-BR'], { type: 'region', fallback: 'none' }), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const a of A) for (const b of A) { const n = nomes.of(a + b); if (n && a + b !== 'BR') PAISES.add(semAcento(n)); }
} catch { /* navegador antigo: usa só o contorno */ }
let desenho = null, formas = null;
export const brasilPronto = () => !!formas;
export const contornos = () => (formas || []).map(f => ({ id: f.id, d: f.getAttribute('d') }));
export async function carregarBrasil() {
  if (formas) return;
  desenho = await (await fetch('img/brasil.svg')).text();
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = desenho.slice(desenho.indexOf('<svg'));
  document.body.append(d);
  formas = [...d.querySelectorAll('path')];
}
const dentro = (lat, lng) => {
  for (const f of formas) { const p = f.ownerSVGElement.createSVGPoint(); p.x = lng * 1e4; p.y = lat * 1e4; if (f.isPointInFill(p)) return f.id; }
};
const memo = new Map();
// Descobre estado e país. O contorno é simplificado, então cidades na praia procuram o estado mais próximo.
export function onde(l) {
  const partes = l.nome.split(',').map(x => x.trim()), fim = semAcento(partes[partes.length - 1]);
  if (l.pais && semAcento(l.pais) !== 'brasil') return { pais: l.pais };
  if (partes.length > 1 && PAISES.has(fim)) return { pais: partes[partes.length - 1] };
  const uf = partes.map(x => NOMES.get(semAcento(x))).reverse().find(Boolean), br = fim === 'brasil' || uf || partes.length === 1;
  if (br && uf) return { uf, pais: 'Brasil' };
  if (l.lat == null || !formas) return { pais: br ? 'Brasil' : partes[partes.length - 1] };
  const k = `${l.lat},${l.lng}`;
  if (!memo.has(k)) {
    let id = dentro(l.lat, l.lng);
    if (!id && br) for (let r = 0.05; r < 0.6 && !id; r += 0.05) for (let a = 0; a < 6.28 && !id; a += 0.39) id = dentro(l.lat + r * Math.sin(a), l.lng + r * Math.cos(a));
    memo.set(k, id || null);
  }
  const id = memo.get(k);
  return id ? { uf: id, pais: 'Brasil' } : { pais: br ? 'Brasil' : partes[partes.length - 1] };
}

// ---------- visitas ----------
const rad = x => x * Math.PI / 180;
export function km(a, b) {
  const s = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
}
const foi = v => v.carimbo || passou(v);
const lugaresDa = v => [v.destino, v.destino2, v.destino3, ...itens(v.id, 'roteiro').filter(i => i.dia).sort((a, b) => a.dia.localeCompare(b.dia)).map(i => i.local)].filter(l => l?.lat != null);
export function dados(quem) {
  const vs = (S.viagens || []).filter(v => foi(v) && (!quem || (v.pessoas || []).includes(quem))), marcados = S.lugares.filter(l => l.tipo === 'fui' && (!quem || (l.quem || []).includes(quem)));
  const sonhos = S.lugares.filter(l => l.tipo === 'sonho' && (!quem || (l.quem || []).includes(quem))), casa = S.familia.casa;
  const pontos = [], ufs = new Set(), paises = new Set(), cidades = new Set();
  const soma = l => { const o = onde(l); if (o.uf) ufs.add(o.uf); paises.add(o.pais); const c = semAcento(l.nome.split(',')[0]); if (!cidades.has(c)) { cidades.add(c); pontos.push(l); } };
  let total = 0;
  for (const v of vs) {
    const ls = lugaresDa(v); ls.forEach(soma);
    const rota = casa?.lat != null ? [casa, ...ls, casa] : ls;
    for (let i = 1; i < rota.length; i++) total += km(rota[i - 1], rota[i]);
  }
  for (const l of marcados) { soma(l.local); if (casa?.lat != null) total += 2 * km(casa, l.local); }
  if (!vs.length && !marcados.length) paises.clear();
  return { viagens: vs, marcados, sonhos, pontos, ufs, paises, cidades: cidades.size, km: Math.round(total) };
}

// ---------- selos ----------
const REGIOES = { 1: 'N', 2: 'NE', 3: 'SE', 4: 'S', 5: 'CO' };
export function selos(quem) {
  const d = dados(quem), vs = d.viagens, fora = [...d.paises].filter(p => p !== 'Brasil').length, cont = (n, m) => ({ n: Math.min(n, m), m });
  const meios = m => vs.filter(v => meio(v) === m).length, todos = S.familia.pessoas.length, regioes = new Set([...d.ufs].map(u => REGIOES[u[0]])).size;
  const praias = vs.reduce((s, v) => s + itens(v.id, 'passeio').filter(i => i.cat === 'praia').length, 0), fotos = vs.reduce((s, v) => s + itens(v.id, 'foto').length, 0);
  const minhas = (S.viagens || []).filter(v => (v.pessoas || []).includes(quem));
  const mala = minhas.some(v => { const m = itens(v.id, 'mala').filter(i => i.pessoa === quem); return m.length >= 5 && m.every(i => i.feito); });
  return [
    ['Primeiro carimbo', 'carimbo', '#a9655c', cont(vs.length + d.marcados.length, 1)], ['5 viagens', 'mala', '#53698a', cont(vs.length, 5)], ['10 viagens', 'estrela', '#9a7a22', cont(vs.length, 10)],
    ['Nas nuvens', 'aviao', '#53698a', cont(meios('aviao'), 1)], ['Pé na estrada', 'carro', '#a9655c', cont(meios('carro'), 1)], ['Marinheiro', 'navio', '#1e3f44', cont(meios('navio'), 1)],
    ['3 estados', 'mapa', '#3f7d72', cont(d.ufs.size, 3)], ['Brasil afora', 'mapa', '#9a7a22', cont(d.ufs.size, 10)], ['Cinco regiões', 'navegar', '#3f7d72', cont(regioes, 5)], ['Brasil inteiro', 'estrela', '#1e3f44', cont(d.ufs.size, 27)],
    ['Primeiro país', 'mundo', '#a9655c', cont(fora, 1)], ['3 países', 'mundo', '#53698a', cont(fora, 3)],
    ['10 mil km', 'troca', '#3f7d72', cont(d.km, 10000)], ['Volta ao mundo', 'mundo', '#9a7a22', cont(d.km, 40075)],
    ['Pé na areia', 'clima', '#9a7a22', cont(praias, 5)], ['Todos juntos', 'pessoas', '#a9655c', cont(vs.filter(v => todos > 1 && (v.pessoas || []).length === todos).length, 1)],
    ['Mala fechada', 'mala', '#3f7d72', cont(mala ? 1 : 0, 1)], ['Cofrinho cheio', 'porco', '#a9655c', cont(minhas.some(v => metaDe(v) && guardado(v) >= metaDe(v)) ? 1 : 0, 1)],
    ['Álbum cheio', 'diario', '#53698a', cont(fotos, 20)], ['Sonho realizado', 'coracao', '#a9655c', cont(d.marcados.filter(l => l.eraSonho).length, 1)],
  ].map(([nome, icone, cor, c]) => ({ nome, icone, cor, ...c, ok: c.n >= c.m }));
}
let nSelo = 0;
function arteSelo(s) {
  const id = `s${nSelo++ % 1e4}`, pontas = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return `<circle cx="${(50 + 43 * Math.cos(a)).toFixed(1)}" cy="${(50 + 43 * Math.sin(a)).toFixed(1)}" r="6.2"/>`; }).join('');
  return `<svg class="arte" viewBox="0 0 100 100" aria-hidden="true"><g fill="${s.cor}">${pontas}<circle cx="50" cy="50" r="43"/></g><circle cx="50" cy="50" r="38.500" fill="#fbf8f2"/><circle cx="50" cy="50" r="23.500" fill="${s.cor}"/><path id="${id}" d="M50 50m-29 0a29 29 0 1 1 58 0a29 29 0 1 1 -58 0" fill="none"/><text fill="${s.cor}"><textPath href="#${id}" textLength="176">${esc((s.nome + ' ✦ ').repeat(s.nome.length > 11 ? 1 : 2).toUpperCase())}</textPath></text><svg x="37" y="37" width="26" height="26" viewBox="0 0 24 24" color="#fbf8f2">${ic(s.icone).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></svg>`.replace('color="#fbf8f2">', 'fill="none" stroke="#fbf8f2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#fbf8f2">');
}

// ---------- telas ----------
export const NAV = [['', 'casa', 'Viagens'], ['cofrinho', 'porco', 'Cofrinho'], null, ['mundo', 'mundo', 'Mundo'], ['passaporte', 'passaporte', 'Passaporte']];
export const navegacaoGeral = tela => `<nav class="abas gerais">${NAV.map(n => n ? `<a href="#/${n[0]}" ${n[0] === tela ? 'aria-current="page"' : ''}>${ic(n[1])}<span>${n[2]}</span></a>` : `<button class="centro" data-a="nova-viagem" aria-label="Nova viagem">${ic('mais')}</button>`).join('')}</nav>`;
const topo = (rot, titulo) => `<header class="titulao"><span class="rot">${rot}</span><h1>${titulo}</h1></header>`;
const postar = q => `<button class="bt mini mel" data-a="stories" data-id="${q}">${ic('enviar')} Fazer story</button>`;
const gente = (sel, todos) => `<div class="gente">${todos ? `<button data-a="ver-pessoa" data-id="" aria-pressed="${!sel}"><span>Todos</span></button>` : ''}${S.familia.pessoas.map(p => `<button data-a="ver-pessoa" data-id="${esc(p.id)}" aria-pressed="${p.id === sel}"><span class="bola" style="--cor:${esc(p.cor || '#7b8ca3')}">${esc(p.nome[0])}</span><span>${esc(p.nome)}</span></button>`).join('')}</div>`;

function mapaBrasil(d) {
  if (!formas) return '<div class="gira" aria-label="Carregando"></div>';
  const sonho = new Set(d.sonhos.map(l => onde(l.local).uf).filter(Boolean));
  return `<svg class="brasil" viewBox="-74.4 -5.8 40.6 40.1" role="img" aria-label="${plural(d.ufs.size, 'estado visitado', 'estados visitados')}"><g transform="scale(0.0001,-0.0001)">${formas.map(f => `<path d="${f.getAttribute('d')}" class="${d.ufs.has(f.id) ? 'foi' : sonho.has(f.id) ? 'quer' : ''}"><title>${UFS[f.id]?.[1] || ''}</title></path>`).join('')}</g>
    ${d.pontos.filter(p => onde(p).uf).map(p => `<circle cx="${p.lng}" cy="${-p.lat}" r=".5"/>`).join('')}</svg>`;
}
export function mundo() {
  const q = S.pessoaMundo || '', d = dados(q), cartao = (icone, n, t, c) => `<div class="picote conta-selo ${c}">${ic(icone)}<b>${n}</b><span>${t}</span></div>`;
  const linha = l => `<li><button class="gasto" data-a="editar-lugar" data-id="${l.id}"><span class="icone ${l.tipo === 'fui' ? 'verde' : 'rosa'}">${ic(l.tipo === 'fui' ? 'pino' : 'coracao')}</span><span>${esc(l.local.nome.split(',')[0])}<small>${esc([l.local.nome.split(',').slice(1).join(',').trim(), l.ano].filter(Boolean).join(' · '))}</small></span><small>${esc((l.quem || []).map(p => pessoa(p).nome[0]).join(' '))}</small></button></li>`;
  return `<main class="pagina inicio">${topo('Nosso atlas', 'O mundo da <em>família</em>')}${gente(q, true)}
    <div class="contas">${cartao('mapa', `${d.ufs.size}<small>/27</small>`, 'Estados', 'c1')}${cartao('mundo', d.paises.size, d.paises.size === 1 ? 'País' : 'Países', 'c2')}${cartao('casa', d.cidades, d.cidades === 1 ? 'Cidade' : 'Cidades', 'c3')}${cartao('aviao', d.km.toLocaleString('pt-BR'), 'Km', 'c4')}</div>
    ${S.familia.casa?.lat == null ? `<button class="alerta" data-a="marcar-casa">${ic('casa')}<span>Marque onde fica a casa de vocês para contar os quilômetros.</span></button>` : ''}
    <section class="bloco"><header><div class="alterna"><button data-a="ver-mapa" data-id="brasil" aria-pressed="${S.mapaMundo !== 'mundo'}">Brasil</button><button data-a="ver-mapa" data-id="mundo" aria-pressed="${S.mapaMundo === 'mundo'}">Mundo</button></div><button class="bt mini" data-a="novo-lugar">${ic('mais')} Lugar</button></header>
      ${S.mapaMundo === 'mundo' ? '<div id="mapa-mundo"></div>' : mapaBrasil(d)}<p class="legendinha"><i class="foi"></i>Já fomos <i class="quer"></i>Sonhamos</p>${postar('mundo')}</section>
    ${d.sonhos.length ? `<h2 class="secao">Sonhos</h2><ul class="lista">${d.sonhos.map(linha).join('')}</ul>` : ''}${d.marcados.length ? `<h2 class="secao">Marcados no mapa</h2><ul class="lista">${d.marcados.map(linha).join('')}</ul>` : ''}
    ${!d.sonhos.length && !d.marcados.length ? '<p class="legenda">As viagens que já terminaram entram sozinhas. Em “+ Lugar” dá para marcar lugares de antes do app e os que vocês sonham conhecer.</p>' : ''}</main>${navegacaoGeral('mundo')}`;
}
export function pontosMundo() { const d = dados(S.pessoaMundo); return [...d.pontos.map(l => ({ ...l, tipo: 'fui' })), ...d.sonhos.map(l => ({ ...l.local, tipo: 'sonho' }))]; }

export function passaporte() {
  const ids = S.familia.pessoas.map(p => p.id), q = ids.includes(S.pessoaPass) ? S.pessoaPass : ids.includes(S.eu) ? S.eu : ids[0], d = dados(q), sl = selos(q).sort((a, b) => b.ok - a.ok), n = sl.filter(s => s.ok).length;
  const marcas = [...d.viagens.map(v => [v.inicio, carimbo(v)]), ...d.marcados.map(l => [String(l.ano || '0'), carimboDe({ semente: l.id, icone: 'pino', titulo: l.local.nome.split(',')[0], sub: l.ano || onde(l.local).pais })])].sort((a, b) => b[0].localeCompare(a[0])).map(x => x[1]);
  const volta = Math.min(100, d.km / 40075 * 100), aCarimbar = d.viagens.filter(v => !v.carimbo).length;
  return `<main class="pagina inicio">${gente(q)}<section class="capa-pass"><img src="img/icone-192.png" alt="" width="84" height="84"><span class="rot">República da nossa família</span><b>Passaporte</b><h1>${esc(pessoa(q).nome)}</h1>
      <div><span><strong>${marcas.length}</strong>${marcas.length === 1 ? 'Carimbo' : 'Carimbos'}</span><span><strong>${n}<small>/${sl.length}</small></strong>Selos</span></div>${postar('passaporte')}</section>
    <section class="bloco folha-pass"><header><span class="rot">Carimbos</span><span class="rot">Pág. 01</span></header>${marcas.length ? `<div class="marcas">${marcas.join('')}</div>` : `<div class="vazio">${ic('carimbo')}<h3>Esperando o primeiro carimbo</h3><p>Ele chega quando a primeira viagem terminar, ou marcando em Mundo um lugar onde já foram.</p></div>`}${aCarimbar ? `<p class="legenda">${plural(aCarimbar, 'viagem ainda não foi carimbada', 'viagens ainda não foram carimbadas')} à mão. Abra a viagem e toque em Carimbar.</p>` : ''}</section>
    <section class="bloco"><header><div><span class="rot">Volta ao mundo</span><h2>${d.km.toLocaleString('pt-BR')} km viajados</h2></div><span class="pilula">${Math.floor(volta)}%</span></header><div class="barra"><i style="width:${volta}%"></i></div><p class="legenda">${volta >= 100 ? 'Volta completa!' : `Faltam ${(40075 - d.km).toLocaleString('pt-BR')} km para dar uma volta na Terra.`}</p></section>
    <h2 class="secao">Coleção de <em>selos</em></h2><div class="selos">${sl.map(s => `<article class="${s.ok ? '' : 'falta'}">${arteSelo(s)}<strong>${esc(s.nome)}</strong><small>${s.ok ? 'Conquistado' : s.m > 1 ? `${s.n.toLocaleString('pt-BR')} de ${s.m.toLocaleString('pt-BR')}` : 'Bloqueado'}</small></article>`).join('')}</div></main>${navegacaoGeral('passaporte')}`;
}
export function cofres() {
  const l = (S.viagens || []).filter(v => !passou(v)).sort((a, b) => a.inicio.localeCompare(b.inicio)), soma = l.reduce((s, v) => s + guardado(v), 0);
  return `<main class="pagina inicio">${topo('Cofrinho', 'Juntando para <em>viajar</em>')}${soma ? `<p class="legenda">${reais(soma)} guardados para as próximas viagens.</p>` : ''}
    ${l.map(v => { const m = metaDe(v), g = guardado(v); return `<a class="bloco cofre" href="#/v/${v.id}/cofrinho"><span class="rot">${esc(fmtPeriodo(v.inicio, v.fim))}${privada(v) ? ' · privada' : ''}</span><h2>${esc(v.nome)}</h2>${m ? `${trilho(v)}<p>${reais(g)} de ${reais(m)}</p>` : `<p>Toque para definir a meta ${ic('seta')}</p>`}</a>`; }).join('') || `<div class="vazio">${ic('porco')}<h3>Nenhuma viagem para juntar</h3><p>Crie uma viagem e defina a meta.</p></div>`}</main>${navegacaoGeral('cofrinho')}`;
}
export { destino, hoje };
