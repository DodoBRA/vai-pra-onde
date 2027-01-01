import { FIREBASE, SPLASH_VIDEO, SPLASH_MINIMO } from './config.js';
import { $, $$, esc, passou } from './util.js';
import { ic } from './icones.js';
import { S, viagem } from './estado.js';
import { aviso } from './folha.js';
import * as arq from './arquivos.js';
import * as mapa from './mapa.js';
import { previsao, situacao } from './clima.js';
import { inicio, resumo, cabecalho, navegacao, TELAS, SECOES, BOTAO } from './secoes.js';
import { ACOES, FORMS, ligar } from './acoes.js';
import { fase, faltam } from './embarque.js';
import * as cambio from './cambio.js';
import { abrirPublico, publicoNuvem } from './postais.js';
import { mundo, passaporte, cofres, carregarBrasil, brasilPronto, pontosMundo } from './mundo.js';
import { centavos, reais } from './util.js';

window.vpoLigou = true; // avisa o socorro do index.html que os arquivos carregaram
const app = $('#app'), t0 = performance.now();
const demo = ['localhost', '127.0.0.1'].includes(location.hostname) && !new URLSearchParams(location.search).has('nuvem');

// ---------- abertura ----------
if (SPLASH_VIDEO) {
  const v = Object.assign(document.createElement('video'), { src: SPLASH_VIDEO, poster: 'img/splash.jpg', muted: true, loop: true, autoplay: true, playsInline: true });
  v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
  v.onerror = () => v.remove();
  $('.splash-midia').append(v);
}
function fecharSplash() {
  const s = $('#splash');
  if (!s || s.dataset.saindo) return;
  s.dataset.saindo = 1;
  setTimeout(() => { s.classList.add('sai'); setTimeout(() => s.remove(), 500); }, Math.max(0, SPLASH_MINIMO - (performance.now() - t0)));
}

// ---------- desenho ----------
let marcado = false, ultimaRota = null;
const rolagens = {};
export function desenhar() {
  if (marcado) return;
  marcado = true;
  queueMicrotask(() => { marcado = false; pintar(); });
}
ligar(desenhar);
function lerRota() {
  const [, a, id, sec] = location.hash.split('/');
  return a === 'v' && id ? { tela: 'viagem', id: decodeURIComponent(id), sec: SECOES[sec] ? sec : '' } : { tela: GERAIS[a] ? a : 'inicio' };
}
const GERAIS = { mundo, passaporte, cofrinho: cofres };
function pintar() {
  if (!S.eu) return;
  S.rota = lerRota();
  const chave = location.hash || '#/', mudou = chave !== ultimaRota, v = S.rota.id && viagem(S.rota.id);
  if (S.rota.tela === 'viagem' && !v) {
    if (S.viagens) { location.hash = '#/'; return; }
    app.innerHTML = '<div class="gira" aria-label="Carregando"></div>'; return;
  }
  if (v) ouvirItens(v.id);
  if (GERAIS[S.rota.tela]) {
    (S.viagens || []).forEach(x => ouvirItens(x.id)); // selos e cofrinho olham todas as viagens
    if (!brasilPronto()) carregarBrasil().then(desenhar).catch(console.warn);
  }
  // O mapa não é refeito a cada mudança, só recebe os pontos novos.
  if (S.rota.sec === 'mapa' && !mudou && mapa.montado(v.id)) { mapa.atualizar(S.itens[v.id] || []); mapaVazio(v); return; }
  if (mudou) mapa.desmontar();

  const guardados = $$('[data-rapido]', app).map(i => [i.dataset.rapido, i.value, i === document.activeElement, i.selectionStart]);
  const { sec } = S.rota;
  app.innerHTML = GERAIS[S.rota.tela] ? GERAIS[S.rota.tela]() : !v ? inicio() : !sec ? resumo(v) + navegacao(v, '')
    : `${cabecalho(v, sec)}<main class="pagina sec-${sec}">${TELAS[sec](v)}</main>${BOTAO[sec] ? `<button class="fab" data-a="${BOTAO[sec][0]}">${ic('mais')} ${BOTAO[sec][1]}</button>` : ''}${navegacao(v, sec)}`;
  app.classList.toggle('entra', mudou);
  if (!mudou) for (const [k, val, foco, pos] of guardados) {
    const i = $(`[data-rapido="${k}"]`, app);
    if (i) { i.value = val; if (foco) { i.focus({ preventScroll: true }); try { i.setSelectionRange(pos, pos); } catch { /* tipo sem seleção */ } } }
  }
  arq.preencher(app);
  if ($('#mapa-mundo')) mapa.montarMundo($('#mapa-mundo'), pontosMundo()).catch(() => { $('#mapa-mundo').innerHTML = '<p class="legenda">O mapa precisa de internet para abrir.</p>'; });
  if (mudou) {
    ultimaRota = chave;
    scrollTo(0, rolagens[chave] || 0);
    if (sec === 'roteiro' && !rolagens[chave]) $('#dia-hoje')?.scrollIntoView({ block: 'center' });
    if (v) atualizarClima(v);
  }
  if (sec === 'mapa') { mapa.montar($('#mapa'), v.id, S.itens[v.id] || []).catch(() => { $('#mapa').innerHTML = '<p class="legenda">O mapa precisa de internet para abrir.</p>'; }); mapaVazio(v); }
}
function mapaVazio(v) {
  const n = (S.itens[v.id] || []).filter(i => ['roteiro', 'estadia'].includes(i.tipo) && i.dia && i.local?.lat != null).length;
  $('.mapa-vazio').hidden = n > 0; $('.mapa-botoes').hidden = !n;
}
addEventListener('hashchange', e => { if ([e.oldURL, e.newURL].some(x => x.includes('#/p/'))) return location.reload(); if (ultimaRota) rolagens[ultimaRota] = scrollY; $$('dialog').forEach(d => { d.close(); d.remove(); }); desenhar(); });

// Contagem do cartão de embarque e hora local andam sozinhas; na virada do dia a tela é refeita.
let diaAtual = new Date().getDate();
setInterval(() => {
  if (document.hidden) return;
  if (new Date().getDate() !== diaAtual) { diaAtual = new Date().getDate(); return desenhar(); }
  for (const el of $$('[data-ate]', app)) faltam(+el.dataset.ate).forEach((n, i) => { $$('b', el)[i].textContent = n; });
}, 20000);

// ---------- clima ----------
const climaEm = {};
async function atualizarClima(v) {
  if (situacao(v) !== 'aberta') return;
  const eu = climaEm[v.id] = Symbol();
  const c = await previsao(v, S.itens[v.id] || []);
  if (climaEm[v.id] !== eu || JSON.stringify(c) === JSON.stringify(S.clima[v.id] || {})) return;
  S.clima[v.id] = c;
  desenhar();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.rota.id && viagem(S.rota.id)) atualizarClima(viagem(S.rota.id)); });

// ---------- dados em tempo real ----------
const ouvintes = {};
function ouvirItens(vid, tentativa = 0) {
  if (ouvintes[vid]) return;
  ouvintes[vid] = S.nuvem.ouvirItens(vid, l => {
    tentativa = 0; S.itens[vid] = l; desenhar();
    if (viagem(vid) && (S.rota.id === vid || fase(viagem(vid)))) atualizarClima(viagem(vid));
  }, e => {
    // Viagem recém-criada pode ainda não ter chegado ao servidor: tenta de novo algumas vezes.
    console.warn('itens', vid, e.code); delete ouvintes[vid];
    if (viagem(vid) && tentativa < 8) setTimeout(() => viagem(vid) && ouvirItens(vid, tentativa + 1), 1000 * (tentativa + 1));
  });
}
// Quem já abriu neste aparelho tem cópia das viagens, que responde na hora. Se ela não responde, o banco do aparelho
// está preso: reabre lendo direto da internet, só nesta vez. Nada é apagado, nem o que ainda falta sincronizar.
const ABRIU = 'vpo-abriu', SEM_COPIA = 'vpo-sem-copia';
const lembrar = (onde, k, v) => { try { return v === undefined ? onde.getItem(k) : onde.setItem(k, v); } catch { return null; } };
const semCopia = !demo && lembrar(sessionStorage, SEM_COPIA) === '1';
if (semCopia) lembrar(sessionStorage, SEM_COPIA, ''); // a próxima abertura volta ao normal
let vigia;
function vigiarBanco(uid) {
  clearTimeout(vigia);
  if (semCopia || demo || lembrar(localStorage, ABRIU) !== uid) return;
  vigia = setTimeout(() => {
    if (S.viagens || !navigator.onLine) return;
    lembrar(sessionStorage, SEM_COPIA, '1');
    if (lembrar(sessionStorage, SEM_COPIA) === '1') location.reload();
  }, 6000);
}
function receberViagens(l, doCache) {
  clearTimeout(vigia);
  if (!S.viagens) {
    lembrar(localStorage, ABRIU, S.usuario.uid);
    if (semCopia) aviso('Abri direto da internet. Para voltar a usar sem sinal, feche o app e abra de novo.');
  }
  S.viagens = l.filter(v => v.inicio && v.fim);
  const ids = new Set(l.map(v => v.id));
  for (const id of Object.keys(ouvintes)) if (!ids.has(id)) { ouvintes[id]?.(); delete ouvintes[id]; delete S.itens[id]; }
  if (!doCache) arq.limparSemAcesso(ids);
  S.viagens.filter(v => !passou(v)).forEach(v => ouvirItens(v.id));
  if (S.viagens.some(v => !passou(v) && cambio.estrangeira(v))) cambio.atualizar().then(x => x && desenhar());
  desenhar(); fecharSplash();
}
const erroLeitura = e => { console.error(e); fecharSplash(); aviso('Não deu para carregar as viagens. Confira a internet.', 'erro'); };

// ---------- login ----------
function telaLogin(msg = '') {
  app.innerHTML = `<main class="login"><img src="img/splash.jpg" alt="Vai Pra Onde?" width="1080" height="1080"><form><h1>Bora viajar?</h1>
    <div class="campo"><label for="email">E-mail</label><input id="email" type="email" autocomplete="username" required></div>
    <div class="campo"><label for="senha">Senha</label><div class="senha"><input id="senha" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" required><button type="button" data-olho aria-label="Mostrar a senha">${ic('olho')}</button></div></div>
    <p class="erro" role="alert">${esc(msg)}</p><button class="bt cheio">Entrar</button><button type="button" class="bt texto" data-redefinir>Esqueci a senha</button></form></main>`;
  const f = $('form', app), erro = $('.erro', app);
  f.onsubmit = async e => {
    e.preventDefault(); erro.textContent = ''; $('.bt', f).disabled = true;
    try { await S.nuvem.entrar($('#email').value.trim(), $('#senha').value); }
    catch (x) {
      console.warn(x.code);
      erro.textContent = { 'auth/network-request-failed': 'Sem internet. Tente de novo quando voltar o sinal.', 'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.' }[x.code] || 'E-mail ou senha não conferem.';
      $('.bt', f).disabled = false;
    }
  };
  $('[data-olho]', f).onclick = e => {
    const i = $('#senha'), ver = i.type === 'password', fim = i.value.length;
    i.type = ver ? 'text' : 'password';
    e.currentTarget.innerHTML = ic(ver ? 'olhoFechado' : 'olho');
    e.currentTarget.setAttribute('aria-label', ver ? 'Esconder a senha' : 'Mostrar a senha');
    i.focus({ preventScroll: true }); i.setSelectionRange(fim, fim);
  };
  $('[data-redefinir]').onclick = async () => {
    const m = $('#email').value.trim();
    if (!m) { erro.textContent = 'Escreva seu e-mail acima e toque de novo.'; return; }
    await S.nuvem.redefinir(m).catch(console.warn);
    aviso('Se esse e-mail tiver conta, chega um link para criar outra senha.');
  };
  fecharSplash();
}
function telaRecado(titulo, texto, sair) {
  app.innerHTML = `<main class="login"><img src="img/splash.jpg" alt="" width="1080" height="1080"><div class="recado"><h1>${esc(titulo)}</h1><p>${texto}</p>${sair ? '<button class="bt fraco">Sair</button>' : ''}</div></main>`;
  if (sair) $('button', app).onclick = () => S.nuvem.sair().then(() => location.reload());
  fecharSplash();
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b && app.contains(b)) { S.alvo = b.closest('[data-v]')?.dataset.v; ACOES[b.dataset.a]?.(b); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  const t = f.texto.value.trim();
  if (t) { f.texto.value = ''; FORMS[f.dataset.form](t); }
});
document.addEventListener('input', e => {
  if (e.target.matches('[data-conv]')) $('output', e.target.closest('.conversor')).textContent = reais(Math.round((centavos(e.target.value) || 0) * (cambio.taxa(e.target.dataset.conv) || 0))); if (e.target.matches('[data-busca]')) { S.busca = e.target.value; desenhar(); } });
addEventListener('offline', () => aviso('Sem internet: suas mudanças sincronizam quando o sinal voltar'));

async function comecar() {
  if (demo) S.nuvem = await (await import('./demo.js')).criarDemo();
  const [, tela, id, modo] = location.hash.split('/');
  if (tela === 'p' && id) { // postal recebido: abre sem login e sem carregar o resto
    await abrirPublico(app, decodeURIComponent(id), demo ? S.nuvem.publico : publicoNuvem(FIREBASE.projectId), modo !== 'ver');
    return fecharSplash();
  }
  if (demo) { /* já criada acima */ }
  else if (!FIREBASE) return telaRecado('Quase lá!', 'O app ainda não foi conectado ao Firebase.');
  else S.nuvem = await (await import('./nuvem.js')).criarNuvem(FIREBASE, semCopia);
  await arq.iniciar(S.nuvem);
  let parar = [];
  S.nuvem.aoEntrar(u => {
    parar.forEach(f => f()); parar = []; S.usuario = u; S.eu = null;
    clearTimeout(vigia);
    if (!u) return telaLogin();
    vigiarBanco(u.uid);
    parar.push(S.nuvem.ouvirMembro(u.uid, (m, doCache) => {
      if (!m) { if (!doCache) telaRecado('Falta liberar esta conta', `Crie em <b>membros</b>, no Firestore, um documento com este código:<br><code>${esc(u.uid)}</code>`, true); return; }
      const primeira = !S.eu; S.eu = m.pessoa;
      if (!primeira) return desenhar();
      parar.push(S.nuvem.ouvirFamilia(f => { S.familia = f?.pessoas ? f : { pessoas: [] }; desenhar(); }, erroLeitura),
        S.nuvem.ouvirViagens(u.uid, receberViagens, erroLeitura),
        S.nuvem.ouvirLugares(u.uid, l => { S.lugares = l.filter(x => x.local?.nome); desenhar(); }, console.warn),
        S.nuvem.ouvirPostais(u.uid, l => { S.postais = l; desenhar(); }, console.warn),
        S.nuvem.ouvirModelos(u.uid, l => { S.modelos = l; }, console.warn));
      desenhar();
    }, erroLeitura));
  });
}
comecar().catch(e => { console.error(e); telaRecado('Não deu para abrir', 'Confira a internet e abra o app de novo.'); });

if ('serviceWorker' in navigator && (!demo || new URLSearchParams(location.search).has('sw'))) navigator.serviceWorker.register('sw.js').catch(console.warn);
