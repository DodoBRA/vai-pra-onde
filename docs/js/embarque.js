// Cartão de embarque da próxima viagem e Modo Embarque: a tela muda sozinha na véspera, no dia, durante e na volta.
import { esc, hoje, difDias, somaDias, fmtDia, fmtPeriodo, paraData, passou, reais, ordenar, waze, plural } from './util.js';
import { ic } from './icones.js';
import { S, pessoa, itens, item, privada, progresso } from './estado.js';
import { tempo } from './clima.js';
import { resumo as contas } from './dinheiro.js';
import { FUSO_CASA } from './config.js';
import { estrangeira, taxa, MOEDAS, CREDITO } from './cambio.js';

export const TRANSPORTES = { aviao: 'Avião', carro: 'Carro', navio: 'Navio', onibus: 'Ônibus' };
export const meio = v => TRANSPORTES[v.transporte] ? v.transporte : v.capa?.padrao === 'cruzeiro' ? 'navio' : v.capa?.padrao === 'carro' ? 'carro' : 'aviao';
export const destino = v => (v.destino?.nome || v.nome).split(',')[0].trim();
const varios = v => (v.pessoas || []).length > 1;

export function fase(v) {
  const h = hoje(), falta = difDias(h, v.inicio);
  if (v.fim < h) return !v.carimbo && difDias(v.fim, h) <= 10 ? 'volta' : null;
  if (falta === 0) return 'dia';
  if (falta < 0) return h === v.fim ? 'volta' : 'viagem';
  return falta <= 2 ? 'vespera' : null;
}

// ---------- cartão de embarque ----------
const lado = (sigla, nome) => sigla ? `<div><b class="sigla">${esc(sigla)}</b><small>${esc(nome)}</small></div>` : `<div><b>${esc(nome)}</b></div>`;
const trecho = v => `<div class="trecho">${lado(v.de, 'Saída') .replace('<b>Saída</b>', '<b>Casa</b>')}<i class="linha-voo" aria-hidden="true">${ic(meio(v), meio(v))}</i>${lado(v.para, [v.destino, v.destino2, v.destino3].filter(x => x?.nome).map(x => x.nome.split(',')[0]).join(', ') || destino(v))}</div>`;

export function partida(v) {
  const h = itens(v.id, 'voo').concat(itens(v.id, 'roteiro')).filter(i => i.dia === v.inicio && i.hora).map(i => i.hora).sort()[0];
  const d = paraData(v.inicio);
  if (h) d.setHours(...h.split(':').map(Number));
  return d.getTime();
}
export function faltam(ate) {
  const m = Math.max(0, Math.floor((ate - Date.now()) / 6e4));
  return [Math.floor(m / 1440), Math.floor(m / 60) % 24, m % 60];
}
const fichinhas = ate => `<div class="fichinhas" data-ate="${ate}">${faltam(ate).map((n, i) => `<span><b>${n}</b><small>${['dias', 'horas', 'min'][i]}</small></span>`).join('')}</div>`;

export function passe(v, capa, primeiro) {
  const p = progresso(v), quem = (v.pessoas || []).map(id => pessoa(id).nome);
  return `<a class="passe" href="#/v/${v.id}"><div class="passe-topo"><span>${primeiro ? 'Próximo embarque' : `Faltam ${difDias(hoje(), v.inicio)} dias`}</span><span>${ic(privada(v) ? 'cadeado' : 'pessoas')}${privada(v) ? 'Privada' : 'Compartilhada'}</span></div>
    <div class="passe-capa">${capa}<h2>${esc(v.nome)}</h2></div>
    <div class="passe-corpo">${trecho(v)}<dl class="dados"><div><dt>Ida</dt><dd>${esc(fmtDia(v.inicio))}</dd></div><div><dt>Volta</dt><dd>${esc(fmtDia(v.fim))}</dd></div><div><dt>${quem.length > 1 ? 'Viajantes' : 'Viajante'}</dt><dd>${quem.length > 2 ? quem.length : esc(quem.join(' e '))}</dd></div></dl></div>
    <div class="corte"></div><div class="passe-pe">${primeiro ? fichinhas(partida(v)) : `<div class="prep"><div class="barra"><i style="width:${p.pct}%"></i></div><small>${p.total ? `${p.ok} de ${p.total} pendências resolvidas` : 'Nenhuma pendência anotada'}</small></div>`}<i class="codigo" aria-hidden="true"></i></div></a>`;
}

// ---------- última conferida ----------
export function listaConfere(v) {
  const c = item(v.id, 'conferida');
  if (c?.lista?.length) return c.lista;
  const crianca = (v.pessoas || []).some(p => pessoa(p).tipo === 'crianca');
  return ['Documento com foto', ...(crianca ? ['Documentos das crianças'] : []), ...({ aviao: ['Check-in feito'], navio: ['Check-in do navio', 'Etiquetas das malas'], carro: ['Tanque cheio e pneus'], onibus: ['Passagem à mão'] })[meio(v)],
    'Carregador e power bank', 'Remédios na bagagem de mão', 'Dinheiro e cartões', 'Casa fechada'];
}
function confere(v) {
  const ok = item(v.id, 'conferida')?.ok || {}, l = listaConfere(v), n = l.filter(t => ok[t]).length;
  return `<section class="bloco"><header><div><span class="rot">Última conferida</span><h2>O que não pode faltar</h2></div><span class="pilula">${n}/${l.length}</span></header>
    <div class="barra"><i style="width:${Math.round(n / l.length * 100)}%"></i></div>
    <ul class="confere">${l.map(t => `<li class="${ok[t] ? 'feito' : ''}"><button class="marca" data-a="conferir" data-t="${esc(t)}" role="checkbox" aria-checked="${!!ok[t]}"><i>${ic('certo')}</i><span>${esc(t)}</span></button></li>`).join('')}</ul>
    <div class="acoes esq"><button class="bt mini fraco" data-a="editar-confere">${ic('lapis')} Editar lista</button><button class="bt mini fraco" data-a="validades">${ic('docs')} Validade dos documentos</button></div></section>`;
}
export function alertasDoc(v) {
  const val = S.familia.validades || {};
  return (v.pessoas || []).filter(p => val[p] && val[p] < v.fim)
    .map(p => `<p class="alerta">${ic('docs')}<span>O documento de ${esc(pessoa(p).nome)} ${val[p] < hoje() ? 'está vencido' : 'vence antes da volta'} (${esc(fmtDia(val[p]))} de ${val[p].slice(0, 4)}).</span></p>`).join('');
}

// ---------- quadros ----------
const horaEm = tz => new Intl.DateTimeFormat('pt-BR', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(new Date());
const quadro = (icone, cor, rot, forte, menor, href) => `<${href ? `a href="${href}"` : 'div'}><span class="icone ${cor}">${icone}</span><span class="rot">${rot}</span><strong>${forte}</strong><small>${menor}</small></${href ? 'a' : 'div'}>`;
function quadroClima(v, dia) {
  const c = S.clima[v.id] || {}, d = c[dia] ? dia : Object.keys(c).sort().find(x => x >= dia), x = c[d];
  const lugar = esc((x?.local || destino(v)).split(',')[0]);
  return x ? quadro(tempo(x.cod).icone, '', d === hoje() ? 'Clima hoje' : `Clima em ${esc(fmtDia(d))}`, `${Math.round(x.min)}° a ${Math.round(x.max)}°`, `${esc(tempo(x.cod).texto)}, ${x.chuva ?? 0}% de chuva · ${lugar}`, `#/v/${v.id}/clima`)
    : quadro(ic('clima'), '', 'Clima', 'Sem previsão', v.destino?.lat == null ? 'Marque o destino no mapa, em Editar viagem' : 'Aparece quando houver internet', `#/v/${v.id}/clima`);
}
function quadroFuso(v, dia) {
  const c = S.clima[v.id] || {}, tz = (c[dia] || Object.values(c)[0])?.fuso;
  if (!tz || horaEm(tz) === horaEm(FUSO_CASA)) return '';
  return quadro(ic('relogio'), 'azul', 'Hora local', horaEm(tz), `Em casa são ${horaEm(FUSO_CASA)}`);
}
function quadroGastos(v) {
  const l = S.itens[v.id] || [], t = contas(l), hj = l.filter(i => i.tipo === 'gasto' && i.dia === hoje()).reduce((s, i) => s + i.valor, 0);
  return quadro(ic('dinheiro'), 'verde', 'Gastos', reais(t.total), `${reais(hj)} hoje${v.orcamento ? ` · ${v.orcamento >= t.total ? `restam ${reais(v.orcamento - t.total)}` : `passou ${reais(t.total - v.orcamento)}`}` : ''}`, `#/v/${v.id}/dinheiro`);
}
function quadroDocs(v) {
  const n = (S.itens[v.id] || []).filter(i => i.arq && i.tipo !== 'foto').length;
  return quadro(ic('docs'), 'rosa', 'Documentos', n ? plural(n, 'arquivo', 'arquivos') : 'Nenhum', n ? 'Toque para abrir ou baixar' : 'Anexe passagens e reservas', `#/v/${v.id}/docs`);
}
export const doDia = (v, d) => itens(v.id, 'roteiro').filter(i => i.dia && i.dia <= d && (i.diaFim || i.dia) >= d).sort(ordenar);

function linhaDias(v, dia, total) {
  const n = Math.min(total, 9), aqui = total <= 9 ? dia : Math.max(1, Math.round(1 + (dia - 1) / (total - 1) * (n - 1))), m = meio(v);
  let s = '';
  for (let i = 1; i <= n; i++) s += `${i > 1 ? `<u class="${i <= aqui ? 'foi' : ''}"></u>` : ''}<i class="${i === aqui ? 'aqui' : i < aqui ? 'foi' : ''}">${i === aqui ? ic(m, m) : ''}</i>`;
  return `<div class="dias" aria-hidden="true">${s}</div><div class="pontas"><span>Ida</span><b>Dia ${dia} de ${total}</b><span>Volta</span></div>`;
}

// `linhas` vem de secoes.js para o roteiro de hoje ser igual ao do roteiro.
export function painel(v, f, linhas, naViagem) {
  const h = hoje(), dia = difDias(v.inicio, h) + 1, total = difDias(v.inicio, v.fim) + 1, falta = difDias(h, v.inicio), voces = varios(v), onde = esc(destino(v));
  const hojeRoteiro = (d, titulo) => { const l = doDia(v, d), html = linhas(v, l, d); return `<section class="bloco hoje"><header><div><span class="rot">${titulo}</span><h2>${html ? (l.length ? plural(l.length, 'atividade', 'atividades') : 'Reservas do dia') : 'Dia livre'}</h2></div><button class="redondo" data-a="nova-atividade" data-dia="${d}" aria-label="Adicionar atividade">${ic('mais')}</button></header>${html || '<p>Nada programado. Aproveitem para descansar ou descobrir algo novo.</p>'}</section>`; };
  const abrir = naViagem ? '' : `<a class="bt cheio fraco" href="#/v/${v.id}">Abrir ${esc(v.nome)} ${ic('seta')}</a>`;
  let corpo;
  if (f === 'vespera') corpo = `<section class="painel noite"><span class="rot">${esc(v.nome)}</span><button class="redondo postar" data-a="stories" data-id="contagem" aria-label="Fazer story da contagem">${ic('enviar')}</button><h2>${falta === 1 ? `Amanhã ${voces ? 'vocês' : 'você'} <em>${voces ? 'embarcam.' : 'embarca.'}</em>` : 'Só faltam <em>dois dias.</em>'}</h2>${trecho(v)}</section>
    ${alertasDoc(v)}<div class="duplas">${quadroClima(v, v.inicio)}${quadroDocs(v)}</div>${confere(v)}${hojeRoteiro(v.inicio, `Primeiro dia · ${esc(fmtDia(v.inicio))}`)}`;
  else if (f === 'dia') corpo = `<section class="painel noite"><span class="rot">${esc(v.nome)} · hoje</span><h2>Chegou o dia. <em>Boa viagem!</em></h2>${trecho(v)}${waze(doDia(v, h)[0]?.local) ? `<a class="bt mel" href="${esc(waze(doDia(v, h)[0].local))}" target="_blank" rel="noopener">${ic('navegar')} Ir para ${esc(doDia(v, h)[0].local.nome.split(',')[0])}</a>` : ''}</section>
    ${alertasDoc(v)}<div class="duplas">${quadroDocs(v)}${quadroClima(v, h)}</div>${hojeRoteiro(h, 'Hoje no roteiro')}${confere(v)}`;
  else if (f === 'viagem') corpo = `<section class="painel"><span class="rot">${esc(v.nome)}</span><h2>Aproveitem <em>${onde}.</em></h2>${linhaDias(v, dia, total)}</section>`.replace('Aproveitem', voces ? 'Aproveitem' : 'Aproveite')
    + `<div class="duplas">${quadroClima(v, h)}${quadroFuso(v, h)}${quadroGastos(v)}</div>${hojeRoteiro(h, `Hoje · dia ${dia}`)}
    <div class="acoes"><button class="bt fraco" data-a="novo-gasto">${ic('dinheiro')} Anotar gasto</button><button class="bt fraco" data-a="novas-fotos">${ic('diario')} Pôr fotos</button></div>${conversor(v)}`
    + (doDia(v, somaDias(h, 1)).length ? hojeRoteiro(somaDias(h, 1), 'Amanhã') : '');
  else corpo = `<section class="painel"><span class="rot">${esc(v.nome)}</span><h2>${passou(v) ? `${voces ? 'Bem-vindos' : 'Que bom ter você'} <em>de volta!</em>` : 'Último dia <em>por aqui.</em>'}</h2><p>${passou(v) ? 'Falta só guardar esta viagem na memória.' : 'Confira se nada ficou no hotel e carimbe quando chegar em casa.'}</p>${passou(v) ? '' : linhaDias(v, dia, total)}
      ${v.carimbo ? '' : `<button class="bt cheio coral" data-a="carimbar">${ic('carimbo')} Carimbar a viagem</button>`}</section>
    ${passou(v) ? '' : hojeRoteiro(h, 'Hoje no roteiro')}<div class="duplas">${quadroGastos(v)}${quadro(ic('diario'), 'rosa', 'Diário', plural(itens(v.id, 'foto').length, 'foto', 'fotos'), 'Guarde as melhores', `#/v/${v.id}/diario`)}</div>`;
  return `<section class="embarque" data-v="${v.id}"><div class="etiqueta"><span class="etq">Modo embarque</span></div>${corpo}${abrir}</section>`;
}

function conversor(v) {
  const m = estrangeira(v), t = m && taxa(m);
  if (!t) return '';
  return `<section class="bloco"><span class="rot">Quanto dá em reais?</span><h2>Conversor rápido</h2><div class="conversor"><label><span>${m}</span><input data-rapido="conv" data-conv="${m}" inputmode="decimal" value="10" aria-label="Valor em ${esc(MOEDAS[m])}"></label><b>=</b><output>${reais(Math.round(1000 * t))}</output></div>${CREDITO}</section>`;
}

// ---------- carimbo ----------
const TINTAS = ['#a9655c', '#53698a', '#3f7d72', '#9a7a22'];
export function carimboDe({ semente, icone, titulo, sub }, classe = '') {
  const n = [...semente].reduce((s, c) => s + c.charCodeAt(0), 0);
  return `<span class="carimbo ${n % 3 === 1 ? 'redondo-c' : ''} ${classe}" style="--t:${TINTAS[n % 4]}">${ic(icone, icone)}<b>${esc(titulo)}</b>${esc(sub)}</span>`;
}
export const carimbo = (v, classe) => carimboDe({ semente: v.id, icone: meio(v), titulo: destino(v), sub: fmtPeriodo(v.inicio, v.fim).replace(/ de (\d{4})$/, ' $1') }, classe);