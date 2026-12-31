// Postais: a família monta, quem recebe abre por um link, sem conta. O código do link é longo e aleatório.
import { esc, $, hoje, paraData, plural } from './util.js';
import { ic } from './icones.js';
import { S, pessoa, privada } from './estado.js';
import { aviso } from './folha.js';
import { encolher, img } from './arquivos.js';
import { destino } from './embarque.js';

const CAPAS = { praia: 'Praia', aviao: 'Avião', carro: 'Estrada', cruzeiro: 'Cruzeiro' };
const CORES = ['#1e3f44', '#a9655c', '#ddbb5f', '#53698a', '#3f7d72'];
const LETRAS = { mao: 'À mão', fina: 'Elegante', maquina: 'Máquina' };
const PAPEIS = { padrao: 'Claro', kraft: 'Kraft', aereo: 'Correio aéreo' };
const data = s => paraData(s).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\.| de/g, '');
const cor = c => CORES.includes(c) ? c : CORES[0];
const de = (o, k, padrao) => Object.hasOwn(o, k) ? k : padrao; // dado que veio de fora nunca vira classe ou caminho sem conferir

export function arte(p, foto) {
  const fundo = foto ? `<img src="${esc(foto)}" alt="">` : p.foto ? img(p.foto) : Object.hasOwn(CAPAS, p.capa) ? `<img src="img/capa-${p.capa}.jpg" alt="">` : '';
  return `<div class="postal ${de(LETRAS, p.letra, 'mao')}"><div class="frente" style="background:${cor(p.capa)}">${fundo}<div class="${fundo ? 'sobre' : ''}"><small>Saudações de</small><b>${esc(p.lugar || '')}</b></div></div>
    <div class="verso ${de(PAPEIS, p.papel, 'padrao')}"><p>${esc(p.mensagem || 'Escreva sua mensagem…')}<br><br>— ${esc(p.de || '')}</p><div><span class="picote selinho"><img src="img/icone-192.png" alt=""></span><i class="marca-correio">${esc(p.lugar || '')}<b>${esc(data(p.data || hoje()))}</b></i><small>Para</small><b>${esc(p.para || 'Quem você ama')}</b></div></div></div>`;
}
export const linkDo = id => `${new URL('./', document.baseURI).href}#/p/${id}`;
export async function mandar(id, p) {
  const url = linkDo(id), texto = `${p.para ? p.para + ', c' : 'C'}hegou um postal de ${p.lugar} para você!`;
  if (navigator.share) return navigator.share({ title: 'Um postal para você', text: texto, url }).catch(() => {});
  try { await navigator.clipboard.writeText(url); aviso('Link copiado. Cole na conversa.'); } catch { prompt('Copie o link do postal:', url); }
}

// ---------- lista dentro da viagem ----------
export const postaisDe = v => S.postais.filter(p => p.viagem === v.id).sort((a, b) => b.criado - a.criado);
export function postais(v) {
  const l = postaisDe(v);
  if (!l.length) return `<div class="vazio">${ic('postal')}<h3>Mande um pedaço da viagem</h3><p>Escolha uma foto, escreva a mensagem e envie o link para quem ficou.</p></div>`;
  return l.map(p => `<article class="bloco item-postal" data-postal="${p.id}"><button class="mini-postal" data-a="virar-postal" aria-label="Virar o postal">${arte(p)}</button>
    <p><b>Para ${esc(p.para)}</b><small>${p.coracao ? `${ic('coracao', 'cheio')} Mandou um coração` : p.visto ? `${ic('certo')} Já abriu` : 'Ainda não abriu'}</small></p>
    <div class="acoes esq"><button class="bt mini" data-a="mandar-postal" data-id="${p.id}">${ic('enviar')} Enviar link</button>${p.dono === S.usuario.uid ? `<button class="bt mini fraco" data-a="apagar-postal" data-id="${p.id}">${ic('lixo')} Apagar</button>` : ''}</div></article>`).join('') + `<p class="legenda">${plural(l.length, 'postal', 'postais')} nesta viagem. Quem tem o link vê o postal, e só ele.</p>`;
}

// ---------- montar ----------
export function montar(v) {
  const p = { lugar: destino(v), para: '', mensagem: '', letra: 'mao', papel: 'padrao', capa: v.capa?.padrao && CAPAS[v.capa.padrao] ? v.capa.padrao : 'praia', de: pessoa(S.eu).nome, data: hoje() };
  let blob = null, url = '', virado = false;
  const d = document.createElement('dialog'); d.className = 'folha cheia';
  const ops = (nome, o) => `<div class="fichas">${Object.entries(o).map(([k, t]) => `<label><input type="radio" name="${nome}" value="${k}" ${p[nome] === k ? 'checked' : ''}><span class="l-${k}">${t}</span></label>`).join('')}</div>`;
  d.innerHTML = `<form novalidate><header><h2>Montar o <em>postal</em></h2><button type="button" class="redondo" data-x aria-label="Fechar">${ic('fechar')}</button></header>
    <button type="button" class="mesa" data-vira aria-label="Virar o postal"></button><div class="corpo">
    <fieldset class="campo"><legend>Capa</legend><div class="capinhas"><label class="propria"><input type="file" accept="image/*" hidden><span>${ic('diario')}<b>Sua foto</b></span></label>${Object.entries(CAPAS).map(([k, t]) => `<button type="button" data-capa="${k}" aria-label="${t}"><img src="img/capa-${k}.jpg" alt=""></button>`).join('')}${CORES.map(c => `<button type="button" data-capa="${c}" style="background:${c}" aria-label="Cor lisa"></button>`).join('')}</div></fieldset>
    <div class="campo"><label for="p-lugar">Lugar</label><input id="p-lugar" name="lugar" maxlength="28" value="${esc(p.lugar)}"></div><fieldset class="campo"><legend>Letra</legend>${ops('letra', LETRAS)}</fieldset><fieldset class="campo"><legend>Papel</legend>${ops('papel', PAPEIS)}</fieldset>
    <div class="campo"><label for="p-para">Para quem</label><input id="p-para" name="para" maxlength="40" placeholder="Ex.: Vovó" autocomplete="off"></div><div class="campo"><label for="p-msg">Mensagem</label><textarea id="p-msg" name="mensagem" rows="4" maxlength="320" placeholder="Escreva como se fosse à mão"></textarea></div></div>
    <footer><p class="erro" role="alert"></p><button class="bt cheio coral">${ic('postal')} Criar e enviar o link</button></footer></form>`;
  document.body.append(d); d.showModal();
  const f = $('form', d), mostra = () => { $('.mesa', d).innerHTML = arte(p, url); $('.postal', d).classList.toggle('virado', virado); };
  const fim = () => { if (url) URL.revokeObjectURL(url); d.close(); d.remove(); };
  mostra();
  f.addEventListener('input', e => {
    if (e.target.type === 'file') return;
    const era = virado; virado = ['para', 'mensagem', 'papel'].includes(e.target.name);
    p[e.target.name] = e.target.value;
    if (era !== virado) { $('.postal', d).classList.toggle('virado', virado); setTimeout(mostra, 260); } else mostra();
  });
  f.addEventListener('change', async e => {
    if (e.target.type !== 'file' || !e.target.files[0]) return;
    blob = await encolher(e.target.files[0], 1280, 0.78);
    if (blob.type !== 'image/jpeg' || blob.size > 890000) blob = await encolher(e.target.files[0], 960, 0.7);
    if (blob.type !== 'image/jpeg') { blob = null; return aviso('Esta foto não abriu. Tente outra.', 'erro'); }
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); virado = false; mostra();
  });
  let mexeu = false; f.addEventListener('input', () => { mexeu = true; });
  d.addEventListener('cancel', e => { e.preventDefault(); if (!mexeu) fim(); });
  d.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) return fim();
    if (e.target.closest('[data-vira]')) { virado = !virado; $('.postal', d).classList.toggle('virado', virado); }
    const c = e.target.closest('[data-capa]');
    if (c) { p.capa = c.dataset.capa; blob = null; url = ''; virado = false; mostra(); }
    const pr = e.target.closest('.propria'); if (pr && e.target.type !== 'file') { e.preventDefault(); $('input', pr).click(); }
  });
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const erro = $('.erro', d), bt = $('footer .bt', d);
    for (const k of ['lugar', 'para', 'mensagem']) p[k] = f.elements[k].value.trim();
    if (!p.para || !p.mensagem) { erro.textContent = p.para ? 'Escreva a mensagem.' : 'Diga para quem vai o postal.'; f.elements[p.para ? 'mensagem' : 'para'].focus(); return; }
    if (!navigator.onLine) { erro.textContent = 'Sem internet: crie o postal quando voltar o sinal.'; return; }
    erro.textContent = ''; bt.disabled = true;
    const id = S.nuvem.novoId() + S.nuvem.novoId().slice(0, 6), doc = { ...p, viagem: v.id, foto: blob ? `postais/${id}/foto.jpg` : null, dono: S.usuario.uid, visibilidade: privada(v) ? 'privada' : 'compartilhada', visto: false, coracao: false, criado: Date.now() };
    try {
      await S.nuvem.criarPostal(id, doc);
      if (blob) try { await S.nuvem.enviar(doc.foto, blob); } catch (x) { await S.nuvem.apagarPostal(id).catch(() => {}); throw x; }
      fim(); aviso('Postal pronto!'); mandar(id, doc);
    } catch (x) { console.error(x); erro.textContent = x.message === 'cheio' ? 'O espaço grátis para fotos acabou.' : 'Não deu para criar o postal. Tente de novo.'; bt.disabled = false; }
  });
}

// ---------- quem recebe ----------
export async function abrirPublico(app, id, pub, marca) {
  let p, foto = '';
  try { p = await pub.ler(id); if (p.foto === `postais/${id}/foto.jpg`) foto = URL.createObjectURL(await pub.foto(p.foto)); }
  catch (e) { console.warn(e); app.innerHTML = `<main class="recebido"><img class="logo" src="img/icone-192.png" alt=""><h1>Este postal <em>não chegou</em></h1><p>${navigator.onLine ? 'O link pode estar incompleto, ou quem mandou apagou o postal.' : 'Confira a internet e abra o link de novo.'}</p></main>`; return; }
  app.innerHTML = `<main class="recebido"><span class="rot">Chegou um postal para ${esc(p.para)}</span><h1>${esc(p.de)} mandou <em>um postal de ${esc(p.lugar)}</em></h1><button class="mesa" aria-label="Virar o postal">${arte(p, foto)}</button><p class="legenda">Toque no postal para virar</p>
    <button class="bt coral" data-amor ${p.coracao ? 'disabled' : ''}>${ic('coracao', p.coracao ? 'cheio' : '')} ${p.coracao ? 'Coração enviado' : 'Mandar um coração'}</button><img class="logo" src="img/icone-192.png" alt="Vai Pra Onde?"></main>`;
  $('.mesa', app).onclick = () => $('.postal', app).classList.toggle('virado');
  const b = $('[data-amor]', app);
  b.onclick = async () => { b.disabled = true; try { if (marca) await pub.marcar(id, { visto: true, coracao: true }); b.innerHTML = `${ic('coracao', 'cheio')} Coração enviado`; b.classList.add('bate'); } catch (e) { console.warn(e); b.disabled = false; } };
  if (marca && !p.visto) pub.marcar(id, { visto: true, coracao: !!p.coracao }).catch(console.warn);
}
// Leitura pública direto pela API, sem carregar o Firebase inteiro nem pedir login.
export function publicoNuvem(projeto) {
  const raiz = `https://firestore.googleapis.com/v1/projects/${projeto}/databases/(default)/documents/`;
  const valor = x => x.stringValue ?? x.booleanValue ?? (x.integerValue != null ? +x.integerValue : null);
  const pega = async (u, o) => { const r = await fetch(raiz + u, o); if (!r.ok) throw new Error('postal-' + r.status); return r.json(); };
  return {
    ler: async id => Object.fromEntries(Object.entries((await pega(`postais/${encodeURIComponent(id)}`)).fields).map(([k, x]) => [k, valor(x)])),
    foto: async c => { const [a, id, f] = c.split('/'), x = (await pega(`${a}/${id}/arquivos/${f}_0`)).fields; return new Blob([Uint8Array.from(atob(x.dados.bytesValue), k => k.charCodeAt(0))], { type: 'image/jpeg' }); },
    marcar: (id, v) => pega(`postais/${encodeURIComponent(id)}?updateMask.fieldPaths=visto&updateMask.fieldPaths=coracao&currentDocument.exists=true`, { method: 'PATCH', body: JSON.stringify({ fields: Object.fromEntries(Object.entries(v).map(([k, b]) => [k, { booleanValue: b }])) }) }),
  };
}
