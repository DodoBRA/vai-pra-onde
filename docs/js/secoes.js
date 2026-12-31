// Desenho de todas as telas. Cada função devolve HTML; os toques são tratados em acoes.js.
import { esc, hoje, somaDias, diasEntre, difDias, fmtDia, fmtDiaLongo, fmtSemana, fmtPeriodo, contagem, passou, reais, waze, linkSeguro, linkAlbum, ordenar, plural, semAcento } from './util.js';
import { ic } from './icones.js';
import { S, pessoa, itens, privada, pagantes, progresso, souDono } from './estado.js';
import { img, offline } from './arquivos.js';
import { tempo, situacao } from './clima.js';
import { resumo as contas, acertos } from './dinheiro.js';

export const SECOES = {
  roteiro: 'Roteiro', mapa: 'Mapa', mala: 'Mala', passeios: 'Passeios e ideias', docs: 'Documentos',
  dinheiro: 'Dinheiro', diario: 'Diário de fotos', clima: 'Clima', pendencias: 'Pendências',
};
const ICONE = { passeios: 'passeio' };
export const iconeDe = s => ICONE[s] || s;
export const TIPOS_DOC = { passagem: 'Passagens', hotel: 'Hospedagem', carro: 'Aluguel de carro', ingresso: 'Ingressos', outro: 'Outros' };

const capa = v => v.capa?.arq ? img(v.capa.arq.caminho, '', 'capa') : `<img class="capa" src="img/capa-${['praia', 'aviao', 'carro', 'cruzeiro'].includes(v.capa?.padrao) ? v.capa.padrao : 'carro'}.jpg" alt="">`;
const selo = v => `<span class="selo">${ic(privada(v) ? 'cadeado' : 'pessoas')}${privada(v) ? 'Privada' : 'Compartilhada'}</span>`;
const vazio = (icone, titulo, texto) => `<div class="vazio">${ic(icone)}<h3>${esc(titulo)}</h3><p>${esc(texto)}</p></div>`;
const barra = (p, rotulo) => `<div class="barra" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(rotulo)}"><i style="width:${p}%"></i></div>`;
const botaoWaze = l => waze(l) ? `<a class="bt mini waze" href="${esc(waze(l))}" target="_blank" rel="noopener">${ic('navegar')} Abrir no Waze</a>` : '';
const bola = id => { const p = pessoa(id); return `<span class="bola" style="--cor:${esc(p.cor)}" title="${esc(p.nome)}">${esc(p.nome[0])}</span>`; };

// ---------- início ----------
function cartao(v, i) {
  const p = progresso(v), agora = v.inicio <= hoje();
  return `<a class="cartao" href="#/v/${v.id}" style="--i:${i}">${capa(v)}<div class="topo">${selo(v)}</div>
    <div class="base"><span class="conta ${agora ? 'agora' : ''}">${esc(contagem(v))}</span><h2>${esc(v.nome)}</h2><p>${esc(fmtPeriodo(v.inicio, v.fim))}</p>
    <div class="prep">${barra(p.pct, 'Preparação')}<small>${p.total ? (p.ok === p.total ? 'Tudo resolvido' : `${p.ok} de ${p.total} pendências resolvidas`) : 'Nenhuma pendência cadastrada'}</small></div></div></a>`;
}
export function inicio() {
  if (!S.viagens) return '<main class="pagina"><div class="gira" aria-label="Carregando"></div></main>';
  const q = semAcento(S.busca || '').trim();
  const bate = v => !q || semAcento([v.nome, v.destino?.nome, ...(S.itens[v.id] || []).map(i => i.texto + ' ' + (i.local?.nome || ''))].join(' ')).includes(q);
  const todas = S.viagens.filter(bate), prox = todas.filter(v => !passou(v)).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const foram = todas.filter(passou).sort((a, b) => b.fim.localeCompare(a.fim));
  return `<main class="pagina inicio">
    <header class="ola"><img src="img/icone-192.png" alt="" width="56" height="56"><div><small>Oi, ${esc(pessoa(S.eu).nome)}!</small><h1>Vai pra onde?</h1></div>
      <button class="redondo" data-a="buscar" aria-label="Buscar">${ic('busca')}</button><button class="redondo" data-a="conta" aria-label="Conta">${ic('ajustes')}</button></header>
    ${S.busca != null ? `<input class="busca" type="search" data-rapido="busca" data-busca placeholder="Buscar viagem, lugar ou passeio" value="${esc(S.busca)}">` : ''}
    ${prox.map(cartao).join('') || (q ? vazio('busca', 'Nada encontrado', 'Tente outra palavra.') : vazio('mapa', 'Nenhuma viagem marcada', 'Toque em Nova viagem e comece a sonhar.'))}
    ${foram.length ? `<h2 class="secao">Já fomos</h2><div class="memorias">${foram.map(v => `<a class="memoria" href="#/v/${v.id}">${capa(v)}<div><strong>${esc(v.nome)}</strong><small>${esc(fmtPeriodo(v.inicio, v.fim))}</small></div>${privada(v) ? ic('cadeado') : ''}</a>`).join('')}</div>` : ''}
  </main><button class="fab largo" data-a="nova-viagem">${ic('mais')} Nova viagem</button>`;
}

// ---------- viagem ----------
export function navegacao(v, sec) {
  const fixos = [['', 'casa', 'Resumo'], ['roteiro', 'roteiro', 'Roteiro'], ['mapa', 'mapa', 'Mapa'], ['docs', 'docs', 'Docs']];
  const fora = sec && !fixos.some(f => f[0] === sec);
  return `<nav class="abas">${fixos.map(([s, i, t]) => `<a href="#/v/${v.id}${s ? '/' + s : ''}" ${s === (sec || '') ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span></a>`).join('')}
    <button data-a="mais-secoes" ${fora ? 'aria-current="page"' : ''}>${ic(fora ? iconeDe(sec) : 'menu')}<span>${fora ? esc(SECOES[sec].split(' ')[0]) : 'Mais'}</span></button></nav>`;
}
export const cabecalho = (v, sec) => `<header class="cab"><a class="redondo" href="#/v/${v.id}" aria-label="Voltar">${ic('voltar')}</a><div><small>${esc(v.nome)}</small><h1>${SECOES[sec]}</h1></div></header>`;

function detalheBloco(v, s) {
  const n = t => itens(v.id, t);
  switch (s) {
    case 'roteiro': { const q = n('roteiro').length; return q ? plural(q, 'atividade', 'atividades') : 'Comece por aqui'; }
    case 'mapa': { const q = n('roteiro').filter(i => i.dia && i.local?.lat != null).length; return q ? plural(q, 'ponto', 'pontos') : 'Sem pontos'; }
    case 'mala': { const m = n('mala'); return m.length ? `${m.filter(i => i.feito).length} de ${m.length} na mala` : 'Montar mala'; }
    case 'passeios': { const p = n('passeio'), c = p.filter(i => i.comprado).length; return p.length ? `${plural(c, 'comprado', 'comprados')}, ${plural(p.length - c, 'ideia', 'ideias')}` : 'Guardar ideias'; }
    case 'docs': { const q = n('doc').length; return q ? plural(q, 'arquivo', 'arquivos') : 'Anexar PDFs'; }
    case 'dinheiro': { const t = contas(S.itens[v.id] || []).total; return t ? reais(t) : v.orcamento ? `Previsto ${reais(v.orcamento)}` : 'Definir orçamento'; }
    case 'diario': { const q = n('foto').length; return q ? plural(q, 'foto', 'fotos') : 'Álbum vazio'; }
    case 'clima': { const d = Object.keys(S.clima[v.id] || {}).sort()[0], c = d && S.clima[v.id][d]; return c ? `${tempo(c.cod).icone} ${Math.round(c.max)}° em ${fmtDia(d)}` : situacao(v) === 'cedo' ? `A partir de ${fmtDia(somaDias(v.inicio, -14))}` : situacao(v) === 'passou' ? 'Viagem encerrada' : 'Ver previsão'; }
    case 'pendencias': { const p = progresso(v); return p.total ? (p.ok === p.total ? 'Tudo resolvido' : `Faltam ${p.total - p.ok}`) : 'Nada anotado'; }
  }
}
export function resumo(v) {
  const p = progresso(v), h = hoje(), dia = h >= v.inicio && !passou(v) ? h : null;
  const deHoje = dia ? itens(v.id, 'roteiro').filter(i => i.dia && i.dia <= dia && (i.diaFim || i.dia) >= dia).sort(ordenar) : [];
  const ordem = passou(v) ? ['diario', 'roteiro', 'mapa', 'dinheiro', 'docs', 'passeios', 'mala', 'clima', 'pendencias'] : Object.keys(SECOES);
  return `<main class="pagina viagem"><div class="heroi">${capa(v)}<div class="topo"><a class="redondo" href="#/" aria-label="Voltar para o início">${ic('voltar')}</a>${selo(v)}<button class="redondo" data-a="opcoes-viagem" aria-label="Opções da viagem">${ic('menu')}</button></div>
      <div class="base"><span class="conta ${dia ? 'agora' : ''}">${esc(contagem(v))}</span><h1>${esc(v.nome)}</h1><p>${esc(fmtPeriodo(v.inicio, v.fim))}</p><div class="bolas">${(v.pessoas || []).map(bola).join('')}</div></div></div>
    <div class="folga">
    ${dia ? `<section class="bloco hoje"><h2>Hoje</h2>${deHoje.map(i => atividade(v, i, dia)).join('') || '<p>Dia livre. Aproveitem!</p>'}</section>` : ''}
    ${passou(v) ? '' : `<a class="bloco prepara" href="#/v/${v.id}/pendencias"><div><strong>Preparação</strong><b>${p.pct}%</b></div>${barra(p.pct, 'Preparação')}<small>${p.total ? `${p.ok} de ${p.total} pendências resolvidas` : 'Anote o que falta resolver'}</small></a>`}
    <div class="ladrilhos">${ordem.map((s, i) => `<a href="#/v/${v.id}/${s}" class="lad ${s}" style="--i:${i}"><span>${ic(iconeDe(s))}</span><strong>${SECOES[s]}</strong><small>${esc(detalheBloco(v, s))}</small></a>`).join('')}</div>
    ${v.notas ? `<section class="bloco"><h2>Anotações</h2><p class="notas">${esc(v.notas)}</p></section>` : ''}</div></main>`;
}

function atividade(v, i, dia) {
  const varios = i.diaFim && i.diaFim !== i.dia, segue = varios && dia !== i.dia;
  return `<article class="ativ ${segue ? 'segue' : ''}"><time>${segue ? '' : esc(i.hora || '')}</time><div><button class="limpo" data-a="editar-atividade" data-id="${i.id}"><strong>${esc(i.texto)}</strong>
    ${varios && dia ? `<small>Dia ${difDias(i.dia, dia) + 1} de ${difDias(i.dia, i.diaFim) + 1}</small>` : ''}${i.local?.nome ? `<small>${ic('pino')}${esc(i.local.nome)}</small>` : ''}${i.notas && !segue ? `<p>${esc(i.notas)}</p>` : ''}</button>${segue ? '' : botaoWaze(i.local)}</div></article>`;
}
export function roteiro(v) {
  const r = itens(v.id, 'roteiro').sort(ordenar), dentro = diasEntre(v.inicio, v.fim), h = hoje();
  const fora = [...new Set(r.filter(i => i.dia && !dentro.includes(i.dia)).map(i => i.dia))];
  const semDia = r.filter(i => !i.dia);
  return `${semDia.length ? `<section class="dia"><h2>Falta definir o dia</h2>${semDia.map(i => atividade(v, i)).join('')}</section>` : ''}
    ${[...dentro, ...fora].sort().map(d => {
    const l = r.filter(i => i.dia && i.dia <= d && (i.diaFim || i.dia) >= d), c = S.clima[v.id]?.[d];
    return `<section class="dia ${d === h ? 'atual' : ''}" ${d === h ? 'id="dia-hoje"' : ''}><h2><span>${esc(fmtDiaLongo(d))}</span>${d === h ? '<em>Hoje</em>' : ''}${c ? `<i title="${esc(tempo(c.cod).texto)}">${tempo(c.cod).icone} ${Math.round(c.max)}°</i>` : ''}</h2>
      ${l.map(i => atividade(v, i, d)).join('')}<button class="bt texto" data-a="nova-atividade" data-dia="${d}">${ic('mais')} ${l.length ? 'Adicionar' : 'Dia livre. Adicionar algo'}</button></section>`;
  }).join('')}`;
}

export function mapaTela(v) {
  return `<div id="mapa"></div><div class="mapa-cartao" hidden></div><div class="mapa-botoes"><button class="bt" data-a="animar-rota">${ic('tocar')} Ver rota animada</button><button class="redondo" data-a="enquadrar" aria-label="Ver rota inteira">${ic('mapa')}</button></div>
    <div class="mapa-vazio" hidden>${vazio('pino', 'Nenhum ponto no mapa', 'No roteiro, abra uma atividade, escreva o local e toque em Achar.')}</div>`;
}

export function mala(v) {
  const ps = v.pessoas?.length ? v.pessoas : [S.eu];
  if (!ps.includes(S.pessoaMala)) S.pessoaMala = ps.includes(S.eu) ? S.eu : ps[0];
  const eu = S.pessoaMala, todos = itens(v.id, 'mala'), l = todos.filter(i => i.pessoa === eu).sort((a, b) => !!a.feito - !!b.feito || a.ordem - b.ordem), ok = l.filter(i => i.feito).length;
  return `<div class="gente">${ps.map(id => { const m = todos.filter(i => i.pessoa === id), f = m.filter(i => i.feito).length; return `<button data-a="pessoa-mala" data-id="${esc(id)}" aria-pressed="${id === eu}">${bola(id)}<span>${esc(pessoa(id).nome)}<small>${f}/${m.length}</small></span></button>`; }).join('')}</div>
    ${l.length ? `${barra(Math.round(ok / l.length * 100), 'Mala pronta')}<p class="legenda">${ok === l.length ? 'Mala fechada!' : `${ok} de ${l.length} na mala`}</p><ul class="lista">${l.map(i => linhaMarca(i, 'item')).join('')}</ul>`
    : vazio('mala', `Mala de ${pessoa(eu).nome} vazia`, 'Use um modelo pronto ou escreva o primeiro item.')}
    <div class="acoes"><button class="bt fraco" data-a="usar-modelo">${ic('mala')} Usar modelo</button>${l.length ? `<button class="bt fraco" data-a="salvar-modelo">Salvar como modelo</button>` : ''}</div>
    ${rapido('mala', `Adicionar para ${pessoa(eu).nome}`)}`;
}
const linhaMarca = (i, qual) => `<li class="${i.feito ? 'feito' : ''}"><button class="marca" data-a="marcar" data-id="${i.id}" role="checkbox" aria-checked="${!!i.feito}"><i>${ic('certo')}</i><span>${esc(i.texto)}</span></button><button class="redondo leve" data-a="editar-${qual}" data-id="${i.id}" aria-label="Editar ${esc(i.texto)}">${ic('lapis')}</button></li>`;
const rapido = (tipo, dica) => `<form class="rapido" data-form="${tipo}"><input data-rapido="${tipo}" name="texto" placeholder="${esc(dica)}" autocomplete="off" enterkeyhint="done" aria-label="${esc(dica)}"><button class="redondo cheio" aria-label="Adicionar">${ic('mais')}</button></form>`;

export function pendencias(v) {
  const l = itens(v.id, 'pendencia').sort((a, b) => !!a.feito - !!b.feito || a.ordem - b.ordem), p = progresso(v);
  return `${l.length ? `<div class="bloco prepara"><div><strong>Preparação</strong><b>${p.pct}%</b></div>${barra(p.pct, 'Preparação')}</div><ul class="lista">${l.map(i => linhaMarca(i, 'item')).join('')}</ul>`
    : vazio('pendencias', 'Nada pendente', 'Anote o que falta: passagem, hotel, quem fica com as crianças…')}${rapido('pendencia', 'O que falta resolver?')}`;
}

export function passeios(v) {
  const p = itens(v.id, 'passeio'), c = p.filter(i => i.comprado).sort(ordenar), d = p.filter(i => !i.comprado).sort((a, b) => a.ordem - b.ordem);
  const card = i => `<article class="bloco passeio"><button class="limpo" data-a="editar-passeio" data-id="${i.id}"><strong>${esc(i.texto)}</strong>${i.preco ? `<b>${reais(i.preco)}</b>` : ''}
      ${i.dia ? `<small>${ic('roteiro')}${esc(fmtSemana(i.dia))}, ${esc(fmtDia(i.dia))}${i.hora ? ' às ' + esc(i.hora) : ''}</small>` : ''}${i.local?.nome ? `<small>${ic('pino')}${esc(i.local.nome)}</small>` : ''}${i.notas ? `<p>${esc(i.notas)}</p>` : ''}</button>
      <div class="acoes esq">${i.arq ? `<button class="bt mini" data-a="ver-arquivo" data-id="${i.id}">${ic('passeio')} Voucher</button>` : ''}${linkSeguro(i.link) ? `<a class="bt mini fraco" href="${esc(linkSeguro(i.link))}" target="_blank" rel="noopener noreferrer">${ic('link')} Abrir link</a>` : ''}
      ${i.comprado ? botaoWaze(i.local) : `<button class="bt mini fraco" data-a="comprei" data-id="${i.id}">${ic('certo')} Compramos</button>`}<button class="bt mini fraco" data-a="por-no-roteiro" data-id="${i.id}">${ic('roteiro')} Pôr no roteiro</button></div></article>`;
  if (!p.length) return vazio('passeio', 'Nenhum passeio ainda', 'Guarde aqui os passeios comprados e as ideias para decidir lá.');
  return `<h2 class="secao">Comprados</h2>${c.map(card).join('') || '<p class="legenda">Nada comprado ainda.</p>'}<h2 class="secao">Ideias</h2>${d.map(card).join('') || '<p class="legenda">Nenhuma ideia guardada.</p>'}`;
}

export const arquivosDaViagem = v => (S.itens[v.id] || []).filter(i => (i.tipo === 'doc' || i.tipo === 'passeio') && i.arq);
export function docs(v) {
  const l = itens(v.id, 'doc').sort((a, b) => a.ordem - b.ordem), vs = itens(v.id, 'passeio').filter(i => i.arq), tudo = arquivosDaViagem(v);
  if (!tudo.length) return vazio('docs', 'Nenhum documento', 'Anexe passagens, reserva do hotel, aluguel de carro e ingressos.');
  const falta = tudo.filter(i => !offline.has(i.arq.caminho)).length;
  const linha = i => `<li><button class="arquivo" data-a="ver-arquivo" data-id="${i.id}"><span class="tipo ${i.arq.mime === 'application/pdf' ? 'pdf' : 'foto'}">${i.arq.mime === 'application/pdf' ? 'PDF' : 'Foto'}</span><span>${esc(i.texto)}<small>${offline.has(i.arq.caminho) ? `${ic('certo')}Disponível offline` : 'Só com internet'}</small></span></button>${i.tipo === 'doc' ? `<button class="redondo leve" data-a="editar-doc" data-id="${i.id}" aria-label="Editar ${esc(i.texto)}">${ic('lapis')}</button>` : ''}</li>`;
  return `<button class="bt cheio ${falta ? '' : 'pronto'}" data-a="baixar-tudo" ${falta ? '' : 'disabled'}>${ic(falta ? 'baixar' : 'certo')} ${falta ? `Baixar para offline (${falta})` : 'Tudo disponível offline'}</button>
    ${Object.entries(TIPOS_DOC).map(([k, t]) => { const x = l.filter(i => (TIPOS_DOC[i.cat] ? i.cat : 'outro') === k); return x.length ? `<h2 class="secao">${t}</h2><ul class="lista">${x.map(linha).join('')}</ul>` : ''; }).join('')}
    ${vs.length ? `<h2 class="secao">Vouchers dos passeios</h2><ul class="lista">${vs.map(linha).join('')}</ul>` : ''}`;
}

export function dinheiro(v) {
  const l = (S.itens[v.id] || []).filter(i => i.tipo === 'gasto' || i.tipo === 'acerto').sort((a, b) => (b.dia || '').localeCompare(a.dia || '') || b.ordem - a.ordem);
  const c = contas(l), pct = v.orcamento ? Math.round(c.total / v.orcamento * 100) : 0, pg = pagantes(v), ac = acertos(c.saldo);
  const divide = i => (i.divide?.length || 1) > 1 ? 'dividido' : i.divide?.[0] && i.divide[0] !== i.pago ? `para ${pessoa(i.divide[0]).nome}` : 'sem dividir';
  return `<section class="bloco cofre"><small>Gasto até agora</small><strong>${reais(c.total)}</strong>${v.orcamento ? `${barra(Math.min(100, pct), 'Orçamento usado')}<p class="${pct > 100 ? 'vermelho' : ''}">${pct > 100 ? `Passou ${reais(c.total - v.orcamento)} do previsto de ${reais(v.orcamento)}` : `Restam ${reais(v.orcamento - c.total)} de ${reais(v.orcamento)}`}</p>` : ''}<button class="bt mini fraco" data-a="orcamento">${ic('lapis')} ${v.orcamento ? 'Mudar orçamento' : 'Definir orçamento'}</button></section>
    ${!privada(v) && pg.length > 1 && l.length ? `<section class="bloco acerto"><h2>Acerto</h2>${ac.map(a => `<p>${bola(a.de)} <span><b>${esc(pessoa(a.de).nome)}</b> deve <b>${reais(a.valor)}</b> para <b>${esc(pessoa(a.para).nome)}</b></span></p><button class="bt mini" data-a="acertar" data-de="${esc(a.de)}" data-para="${esc(a.para)}" data-valor="${a.valor}">${ic('certo')} Marcar como pago</button>`).join('') || '<p>Tudo certo entre vocês.</p>'}<small>${pg.map(p => `${esc(pessoa(p).nome)} pagou ${reais(c.pagou[p] || 0)}`).join(' · ')}</small></section>` : ''}
    ${l.length ? `<h2 class="secao">Lançamentos</h2><ul class="lista">${l.map(i => `<li><button class="gasto" data-a="editar-gasto" data-id="${i.id}">${bola(i.tipo === 'acerto' ? i.de : i.pago)}<span>${esc(i.tipo === 'acerto' ? `Acerto para ${pessoa(i.para).nome}` : i.texto)}<small>${i.dia ? esc(fmtDia(i.dia)) + ' · ' : ''}${i.tipo === 'acerto' ? 'pagamento entre vocês' : `${esc(pessoa(i.pago).nome)} pagou${privada(v) ? '' : ', ' + esc(divide(i))}`}</small></span><b>${reais(i.valor)}</b></button></li>`).join('')}</ul>` : vazio('dinheiro', 'Nenhum gasto lançado', 'Lance o primeiro gasto no botão abaixo.')}`;
}

export const fotosDe = v => itens(v.id, 'foto').sort((a, b) => (a.dia || '').localeCompare(b.dia || '') || a.ordem - b.ordem);
function album(v) {
  const u = linkAlbum(v.album);
  return u ? `<div class="acoes album"><a class="bt" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${ic('diario')} ${u.includes('drive.google.com') ? 'Álbum no Drive' : 'Álbum no Google Fotos'}</a><button class="redondo" data-a="album" aria-label="Mudar o link do álbum">${ic('lapis')}</button></div>`
    : `<div class="acoes album"><button class="bt fraco" data-a="album">${ic('link')} Ligar álbum do Drive</button></div>`;
}
export function diario(v) {
  const l = fotosDe(v);
  if (!l.length) return album(v) + vazio('diario', 'O álbum começa aqui', 'Adicione as fotos de cada dia da viagem.');
  return album(v) + [...new Set(l.map(i => i.dia))].map(d => `<h2 class="secao">${d ? `${esc(fmtDiaLongo(d))}${d >= v.inicio && d <= v.fim ? ` <small>dia ${difDias(v.inicio, d) + 1}</small>` : ''}` : 'Sem data'}</h2><div class="fotos">${l.filter(i => i.dia === d).map(i => `<button data-a="ver-foto" data-id="${i.id}" aria-label="${esc(i.texto || 'Foto')}">${img(i.arq.mini || i.arq.caminho, i.texto)}</button>`).join('')}</div>`).join('');
}

export function clima(v) {
  const s = situacao(v), c = S.clima[v.id] || {}, dias = Object.keys(c).sort();
  if (s === 'passou') return vazio('clima', 'Viagem encerrada', 'A previsão aparece só para as próximas viagens.');
  if (s === 'cedo') return vazio('clima', 'Ainda é cedo', `A previsão aparece sozinha a partir de ${fmtDiaLongo(somaDias(v.inicio, -14))}.`);
  if (!dias.length) return vazio('clima', 'Sem previsão agora', 'Marque o destino no mapa (em Opções, Editar viagem) e confira a internet.');
  const falta = diasEntre(v.inicio, v.fim).filter(d => d >= hoje() && !c[d]).length;
  return `<div class="previsao">${dias.map((d, i) => { const x = c[d], t = tempo(x.cod); return `<article class="bloco" style="--i:${i}"><div><strong>${esc(fmtSemana(d))}</strong><small>${esc(fmtDia(d))}</small></div><i>${t.icone}</i><div class="onde"><span>${esc(t.texto)}</span><small>${esc((x.local || '').split(',')[0])}</small></div><div class="graus"><b>${Math.round(x.max)}°</b><small>${Math.round(x.min)}°</small></div><small class="chuva">${x.chuva ?? 0}% chuva</small></article>`; }).join('')}</div>
    ${falta ? `<p class="legenda">${plural(falta, 'dia ainda está fora', 'dias ainda estão fora')} do alcance da previsão.</p>` : ''}<p class="legenda">Atualizado ${new Date(Math.min(...dias.map(d => c[d].em))).toLocaleString('pt-BR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}. Dados: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></p>`;
}

export const BOTAO = { roteiro: ['nova-atividade', 'Atividade'], passeios: ['novo-passeio', 'Passeio ou ideia'], docs: ['novo-doc', 'Documento'], dinheiro: ['novo-gasto', 'Gasto'], diario: ['novas-fotos', 'Fotos'] };
export const TELAS = { roteiro, mapa: mapaTela, mala, passeios, docs, dinheiro, diario, clima, pendencias };
export { souDono };
