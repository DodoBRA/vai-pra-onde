// Transporte e estadias, cofrinho e o roteiro para imprimir.
import { esc, hoje, difDias, diasEntre, fmtDia, fmtDiaLongo, fmtPeriodo, reais, waze, linkSeguro, ordenar, plural } from './util.js';
import { ic } from './icones.js';
import { S, pessoa, itens } from './estado.js';
import { TRANSPORTES, destino, meio } from './embarque.js';

const modo = i => TRANSPORTES[i.meio] ? i.meio : 'aviao';
export const nomeTrecho = i => `${i.de || '?'} → ${i.para || '?'}`;
const botoes = i => `<div class="acoes esq">${i.arq ? `<button class="bt mini" data-a="ver-arquivo" data-id="${i.id}">${ic('docs')} Abrir reserva</button>` : ''}`;

export function voos(v) {
  const t = itens(v.id, 'voo').sort(ordenar), e = itens(v.id, 'estadia').sort(ordenar);
  const trecho = i => `<article class="passe trecho-card"><div class="passe-topo"><span>${ic(modo(i))}${esc([i.texto, i.num].filter(Boolean).join(' ') || TRANSPORTES[modo(i)])}</span><span>${i.dia ? esc(fmtDia(i.dia)) : 'Sem data'}</span></div>
    <button class="limpo passe-corpo" data-a="editar-voo" data-id="${i.id}" aria-label="Editar ${esc(nomeTrecho(i))}"><div class="trecho"><div><b class="${(i.de || '').length < 5 ? 'sigla' : ''}">${esc(i.de || '?')}</b><small>${esc(i.hora || '--:--')}</small></div><i class="linha-voo" aria-hidden="true">${ic(modo(i), modo(i))}</i><div><b class="${(i.para || '').length < 5 ? 'sigla' : ''}">${esc(i.para || '?')}</b><small>${esc(i.chega || '--:--')}</small></div></div>
      ${i.reserva ? `<dl class="dados"><div><dt>Localizador</dt><dd>${esc(i.reserva)}</dd></div></dl>` : ''}${i.notas ? `<p>${esc(i.notas)}</p>` : ''}</button>
    ${i.arq ? `<div class="passe-corpo">${botoes(i)}</div></div>` : ''}<div class="respiro"></div></article>`;
  const estadia = i => { const n = i.dia && i.diaFim ? difDias(i.dia, i.diaFim) : 0, perto = i.local?.lat != null ? `https://www.google.com/maps/search/restaurantes/@${i.local.lat},${i.local.lng},15z` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('restaurantes perto de ' + (i.local?.nome || i.texto))}`;
    return `<article class="bloco"><button class="limpo" data-a="editar-estadia" data-id="${i.id}"><strong>${esc(i.texto)}</strong>${i.local?.nome ? `<small>${ic('pino')}${esc(i.local.nome)}</small>` : ''}
      <dl class="dados"><div><dt>Entrada</dt><dd>${i.dia ? esc(fmtDia(i.dia)) : '?'} ${esc(i.hora || '')}</dd></div><div><dt>Saída</dt><dd>${i.diaFim ? esc(fmtDia(i.diaFim)) : '?'} ${esc(i.horaFim || '')}</dd></div><div><dt>Noites</dt><dd>${n || '?'}</dd></div></dl>${i.reserva ? `<small>Reserva ${esc(i.reserva)}</small>` : ''}${i.notas ? `<p>${esc(i.notas)}</p>` : ''}</button>
      ${botoes(i)}${waze(i.local) ? `<a class="bt mini waze" href="${esc(waze(i.local))}" target="_blank" rel="noopener">${ic('navegar')} Waze</a>` : ''}<a class="bt mini fraco" href="${esc(perto)}" target="_blank" rel="noopener">${ic('busca')} Comer por perto</a>${linkSeguro(i.link) ? `<a class="bt mini fraco" href="${esc(linkSeguro(i.link))}" target="_blank" rel="noopener noreferrer">${ic('link')} Site</a>` : ''}</div></article>`; };
  const nada = (icone, titulo, texto, acao, bt) => `<div class="vazio">${ic(icone)}<h3>${titulo}</h3><p>${texto}</p><button class="bt" data-a="${acao}">${ic('mais')} ${bt}</button></div>`;
  return `<h2 class="secao com-bt">Transporte${t.length ? `<button class="bt mini" data-a="novo-voo">${ic('mais')} Trecho</button>` : ''}</h2>${t.map(trecho).join('') || nada(meio(v), 'Nenhum trecho ainda', 'Voo, navio, ônibus ou carro, com o cartão de embarque junto.', 'novo-voo', 'Adicionar trecho')}
    <h2 class="secao com-bt">Estadia${e.length ? `<button class="bt mini" data-a="nova-estadia">${ic('mais')} Estadia</button>` : ''}</h2>${e.map(estadia).join('') || nada('cama', 'Onde vão dormir?', 'Guarde hotel ou casa, datas, endereço e o PDF da reserva.', 'nova-estadia', 'Adicionar estadia')}`;
}

// Transporte e estadias aparecem sozinhos no dia certo do roteiro.
export function reservasDoDia(v, d) {
  return [
    ...itens(v.id, 'voo').filter(i => i.dia === d).map(i => ({ i, hora: i.hora, icone: modo(i), a: 'editar-voo', texto: nomeTrecho(i), menor: [[i.texto, i.num].filter(Boolean).join(' '), i.chega && `chega ${i.chega}`].filter(Boolean).join(' · ') })),
    ...itens(v.id, 'estadia').filter(i => i.dia === d).map(i => ({ i, hora: i.hora, icone: 'cama', a: 'editar-estadia', texto: `Entrada: ${i.texto}`, menor: i.local?.nome || '' })),
    ...itens(v.id, 'estadia').filter(i => i.diaFim === d).map(i => ({ i, hora: i.horaFim, icone: 'cama', a: 'editar-estadia', texto: `Saída: ${i.texto}`, menor: '' })),
  ];
}
export const linhaReserva = r => `<article class="ativ reserva"><time>${esc(r.hora || '')}</time><div><button class="limpo" data-a="${r.a}" data-id="${r.i.id}"><strong>${ic(r.icone)}${esc(r.texto)}</strong>${r.menor ? `<small>${esc(r.menor)}</small>` : ''}</button></div></article>`;

// ---------- cofrinho ----------
export function guardado(v) { return itens(v.id, 'deposito').reduce((s, i) => s + i.valor, 0); }
export const metaDe = v => v.meta || v.orcamento || 0;
export function trilho(v) {
  const m = metaDe(v), g = guardado(v), p = m ? Math.max(0, Math.min(100, Math.floor(g / m * 100))) : 0, t = meio(v);
  return `<div class="trilho" style="--p:${p}%" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" aria-label="Cofrinho"><i>${ic(t, t)}</i><b>${ic(p === 100 ? 'estrela' : 'pino')}</b></div>`;
}
export function cofrinho(v) {
  const m = metaDe(v), g = guardado(v), l = itens(v.id, 'deposito').sort((a, b) => (b.dia || '').localeCompare(a.dia || '') || b.ordem - a.ordem), falta = m - g;
  const meses = Math.max(1, Math.ceil(difDias(hoje(), v.inicio) / 30.4)), bola = id => { const p = pessoa(id); return `<span class="bola" style="--cor:${esc(p.cor)}">${esc(p.nome[0])}</span>`; };
  if (!m) return `<div class="vazio">${ic('porco')}<h3>Quanto querem juntar?</h3><p>Defina a meta e veja a viagem chegar mais perto a cada depósito.</p><button class="bt" data-a="meta">${ic('mais')} Definir meta</button></div>`;
  return `<section class="bloco cofre"><small>Guardado para ${esc(destino(v))}</small><strong>${reais(g)}</strong>${trilho(v)}<p>${falta > 0 ? `Faltam ${reais(falta)} de ${reais(m)}` : `Meta de ${reais(m)} batida!`}</p>
      ${falta > 0 && v.inicio > hoje() ? `<small>${meses === 1 ? 'Falta menos de um mês para a viagem.' : `Guardando ${reais(Math.ceil(falta / meses))} por mês, dá tempo.`}</small>` : ''}<div class="acoes esq"><button class="bt mini fraco" data-a="meta">${ic('lapis')} Mudar meta</button></div></section>
    <p class="legenda">O app só anota. O dinheiro continua onde vocês guardarem.</p>
    ${l.length ? `<h2 class="secao">Depósitos</h2><ul class="lista">${l.map(i => `<li><button class="gasto" data-a="editar-deposito" data-id="${i.id}">${bola(i.de)}<span>${esc(i.texto || (i.valor < 0 ? 'Retirada' : 'Depósito'))}<small>${i.dia ? esc(fmtDia(i.dia)) : ''} · ${esc(pessoa(i.de).nome)}</small></span><b class="${i.valor < 0 ? 'vermelho' : ''}">${reais(i.valor)}</b></button></li>`).join('')}</ul>` : ''}`;
}

// ---------- impressão ----------
export function impresso(v) {
  const r = itens(v.id, 'roteiro').sort(ordenar), dias = diasEntre(v.inicio, v.fim), e = itens(v.id, 'estadia').sort(ordenar);
  const linha = (h, t, m) => `<tr><td>${esc(h || '')}</td><td><b>${esc(t)}</b>${m ? `<br>${esc(m)}` : ''}</td></tr>`;
  return `<h1>${esc(v.nome)}</h1><p>${esc(fmtPeriodo(v.inicio, v.fim))} · ${esc((v.pessoas || []).map(p => pessoa(p).nome).join(', '))}</p>
    ${e.length ? `<h2>Estadia</h2><table>${e.map(i => linha('', i.texto, [i.local?.nome, i.dia && i.diaFim && `${fmtDia(i.dia)} a ${fmtDia(i.diaFim)}`, i.reserva && `reserva ${i.reserva}`].filter(Boolean).join(' · '))).join('')}</table>` : ''}
    ${dias.map(d => { const l = [...reservasDoDia(v, d).map(x => [x.hora, x.texto, x.menor]), ...r.filter(i => i.dia && i.dia <= d && (i.diaFim || i.dia) >= d).map(i => [d === i.dia ? i.hora : '', i.texto, [i.local?.nome, d === i.dia && i.notas].filter(Boolean).join(' · ')])].sort((a, b) => (a[0] || '').localeCompare(b[0] || '')); return `<section><h2>${esc(fmtDiaLongo(d))}</h2>${l.length ? `<table>${l.map(x => linha(...x)).join('')}</table>` : '<p>Dia livre</p>'}</section>`; }).join('')}
    ${itens(v.id, 'pendencia').some(i => !i.feito) ? `<h2>Falta resolver</h2><ul>${itens(v.id, 'pendencia').filter(i => !i.feito).map(i => `<li>${esc(i.texto)}</li>`).join('')}</ul>` : ''}<footer>Vai Pra Onde? · ${plural(dias.length, 'dia', 'dias')}</footer>`;
}
export { S };
