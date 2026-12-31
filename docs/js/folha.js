// Folhas que sobem de baixo (formulários, menus, confirmações) e avisos rápidos.
import { esc, $, $$, centavos, campoReais } from './util.js';
import { ic } from './icones.js';

export function aviso(txt, tipo = '') {
  const el = document.createElement('div');
  el.className = `aviso ${tipo}`;
  el.textContent = txt;
  $('#avisos').append(el);
  const some = () => { el.classList.add('sai'); setTimeout(() => el.remove(), 300); };
  if (tipo !== 'fixo') setTimeout(some, tipo === 'erro' ? 6000 : 2800);
  return { texto: t => { el.textContent = t; }, some };
}

function abrir(html, classe = '') {
  const d = document.createElement('dialog');
  d.className = `folha ${classe}`;
  d.innerHTML = html;
  document.body.append(d);
  d.showModal();
  const fechar = () => { d.classList.add('sai'); setTimeout(() => { d.close(); d.remove(); }, 200); };
  return { d, fechar };
}

export function confirmar({ titulo, texto, html = '', sim = 'Apagar', nao = 'Cancelar', perigo = true }) {
  return new Promise(ok => {
    const { d, fechar } = abrir(`<div class="puxador"></div><h2>${esc(titulo)}</h2>${html}<p>${esc(texto)}</p>
      <div class="acoes"><button class="bt fraco" data-r="0">${esc(nao)}</button><button class="bt ${perigo ? 'perigo' : ''}" data-r="1">${esc(sim)}</button></div>`, 'pequena');
    const fim = r => { fechar(); ok(r); };
    d.addEventListener('cancel', e => { e.preventDefault(); fim(false); });
    d.addEventListener('click', e => {
      if (e.target === d) return fim(false);
      const b = e.target.closest('[data-r]');
      if (b) fim(b.dataset.r === '1');
    });
  });
}

export function menu(titulo, opcoes) {
  return new Promise(ok => {
    const { d, fechar } = abrir(`<div class="puxador"></div><h2>${esc(titulo)}</h2><div class="menu">
      ${opcoes.map((o, i) => `<button data-i="${i}" class="${o.perigo ? 'vermelho' : ''}">${ic(o.icone)}<span>${esc(o.texto)}</span></button>`).join('')}</div>`, 'pequena');
    const fim = r => { fechar(); ok(r); };
    d.addEventListener('cancel', e => { e.preventDefault(); fim(null); });
    d.addEventListener('click', e => {
      if (e.target === d) return fim(null);
      const b = e.target.closest('[data-i]');
      if (b) fim(opcoes[+b.dataset.i].valor);
    });
  });
}

async function acharNoMapa(q) {
  const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=pt-BR&q=' + encodeURIComponent(q));
  if (!r.ok) throw new Error('busca');
  return (await r.json()).map(x => ({ nome: x.display_name, lat: +(+x.lat).toFixed(6), lng: +(+x.lon).toFixed(6) }));
}

function campoHtml(c, v) {
  const id = `c-${c.nome}`, req = c.obrigatorio ? 'required' : '';
  const rot = `<label for="${id}">${esc(c.rotulo)}</label>`;
  const at = `id="${id}" name="${c.nome}" ${req} placeholder="${esc(c.dica || '')}"`;
  switch (c.tipo) {
    case 'area': return `<div class="campo">${rot}<textarea ${at} rows="${c.linhas || 3}">${esc(v)}</textarea></div>`;
    case 'reais': return `<div class="campo">${rot}<div class="reais ${c.simbolo === '' ? 'sem' : ''}"><span>${c.simbolo ?? 'R$'}</span><input ${at} inputmode="decimal" autocomplete="off" value="${esc(campoReais(v))}"></div></div>`;
    case 'escolha': return `<fieldset class="campo"><legend>${esc(c.rotulo)}</legend><div class="fichas">${c.opcoes.map(o =>
      `<label><input type="radio" name="${c.nome}" value="${esc(o.valor)}" ${o.valor === (v ?? c.opcoes[0].valor) ? 'checked' : ''}><span>${o.icone ? ic(o.icone) : ''}${esc(o.texto)}</span></label>`).join('')}</div>${c.ajuda ? `<small>${esc(c.ajuda)}</small>` : ''}</fieldset>`;
    case 'lista': return `<div class="campo">${rot}<select id="${id}" name="${c.nome}">${c.opcoes.map(o => `<option value="${esc(o.valor)}" ${o.valor === (v ?? c.opcoes[0].valor) ? 'selected' : ''}>${esc(o.texto)}</option>`).join('')}</select></div>`;
    case 'varios': return `<fieldset class="campo"><legend>${esc(c.rotulo)}</legend><div class="fichas">${c.opcoes.map(o =>
      `<label><input type="checkbox" name="${c.nome}" value="${esc(o.valor)}" ${(v ?? []).includes(o.valor) ? 'checked' : ''}><span>${esc(o.texto)}</span></label>`).join('')}</div></fieldset>`;
    case 'capa': return `<fieldset class="campo"><legend>${esc(c.rotulo)}</legend><div class="capas">${['praia', 'aviao', 'carro', 'cruzeiro'].map(k =>
      `<label><input type="radio" name="${c.nome}" value="${k}" ${k === v?.padrao ? 'checked' : ''}><img src="img/capa-${k}.jpg" alt="${{ praia: 'Praia', aviao: 'Avião', carro: 'Carro', cruzeiro: 'Cruzeiro' }[k]}"></label>`).join('')}
      <label class="propria"><input type="radio" name="${c.nome}" value="propria" ${v?.arq ? 'checked' : ''}><input type="file" accept="image/*" hidden><span>${ic('diario')}<b>${v?.arq ? 'Trocar foto' : 'Foto própria'}</b></span></label></div></fieldset>`;
    case 'arquivo': return `<div class="campo">${rot}<label class="solta">${ic('enviar')}<span>${esc(v?.nome || c.dica || 'Escolher arquivo')}</span><input id="${id}" name="${c.nome}" type="file" accept="${c.aceita || 'application/pdf,image/*'}" ${c.multiplo ? 'multiple' : ''} hidden></label></div>`;
    case 'local': return `<div class="campo local" data-lat="${v?.lat ?? ''}" data-lng="${v?.lng ?? ''}" data-pais="${esc(v?.pais)}">${rot}
      <div class="linha"><input ${at} value="${esc(v?.nome)}" autocomplete="off"><button type="button" class="bt mini" data-achar>${ic('busca')} Achar</button></div>
      <small data-estado>${v?.lat != null ? 'Marcado no mapa' : 'Toque em Achar para marcar no mapa'}</small><div class="achados"></div></div>`;
    default: return `<div class="campo">${rot}<input type="${c.tipo || 'text'}" ${at} value="${esc(v)}" ${c.min ? `min="${c.min}"` : ''} ${c.max ? `max="${c.max}"` : ''} ${c.tipo === 'url' ? 'inputmode="url"' : ''} autocomplete="off">${c.ajuda ? `<small>${esc(c.ajuda)}</small>` : ''}</div>`;
  }
}

// Resolve com { acao: 'salvar', v } | { acao: 'excluir' } | null
export function formulario({ titulo, campos, valores = {}, salvar = 'Salvar', excluir, validar }) {
  return new Promise(ok => {
    const { d, fechar } = abrir(`<form novalidate><header><h2>${esc(titulo)}</h2><button type="button" class="redondo" data-x aria-label="Fechar">${ic('fechar')}</button></header>
      <div class="corpo">${campos.map(c => campoHtml(c, valores[c.nome])).join('')}
      ${excluir ? `<button type="button" class="bt texto vermelho" data-excluir>${ic('lixo')} ${esc(excluir)}</button>` : ''}</div>
      <footer><p class="erro" role="alert"></p><button class="bt cheio">${esc(salvar)}</button></footer></form>`);
    const form = $('form', d);
    let mexeu = false;
    const fim = r => { fechar(); ok(r); };
    const desistir = async () => {
      if (mexeu && !await confirmar({ titulo: 'Sair sem salvar?', texto: 'O que você preencheu aqui vai se perder.', sim: 'Sair', nao: 'Continuar editando' })) return;
      fim(null);
    };
    form.addEventListener('input', e => {
      mexeu = true;
      const l = e.target.closest('.local');
      if (l && e.target.type === 'text') { l.dataset.lat = l.dataset.lng = l.dataset.pais = ''; $('[data-estado]', l).textContent = 'Toque em Achar para marcar no mapa'; }
    });
    form.addEventListener('change', e => {
      if (e.target.type !== 'file') return;
      const fs = [...e.target.files], cp = e.target.closest('.propria');
      if (cp) { if (fs[0]) { $('input[type=radio]', cp).checked = true; $('b', cp).textContent = 'Foto escolhida'; cp.style.backgroundImage = `url(${URL.createObjectURL(fs[0])})`; } return; }
      $('span', e.target.closest('.solta')).textContent = fs.length > 1 ? `${fs.length} arquivos` : fs[0]?.name || 'Escolher arquivo';
    });
    d.addEventListener('cancel', e => { e.preventDefault(); desistir(); });
    d.addEventListener('click', async e => {
      if (e.target === d || e.target.closest('[data-x]')) return desistir();
      if (e.target.closest('[data-excluir]')) return fim({ acao: 'excluir' });
      const propria = e.target.closest('.propria');
      if (propria && e.target.type !== 'file') { e.preventDefault(); $('input[type=file]', propria).click(); return; }
      const achado = e.target.closest('[data-achado]');
      if (achado) {
        const l = achado.closest('.local'), i = $('input', l);
        if (!i.value.trim()) i.value = achado.textContent.trim();
        l.dataset.lat = achado.dataset.lat; l.dataset.lng = achado.dataset.lng; l.dataset.pais = achado.textContent.split(',').pop().trim();
        $('[data-estado]', l).textContent = 'Marcado no mapa';
        $('.achados', l).innerHTML = ''; mexeu = true; return;
      }
      const b = e.target.closest('[data-achar]');
      if (b) {
        const l = b.closest('.local'), q = $('input', l).value.trim(), r = $('.achados', l);
        if (!q) return $('input', l).focus();
        b.disabled = true; r.innerHTML = '<p>Procurando…</p>';
        try {
          const lista = await acharNoMapa(q);
          r.innerHTML = lista.length ? lista.map(x => `<button type="button" data-achado data-lat="${x.lat}" data-lng="${x.lng}">${ic('pino')}<span>${esc(x.nome)}</span></button>`).join('')
            : '<p>Nada encontrado. Tente incluir a cidade e o estado.</p>';
        } catch { r.innerHTML = '<p>Não deu para buscar agora. Confira a internet.</p>'; }
        b.disabled = false;
      }
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = {}, erro = $('.erro', d);
      for (const c of campos) {
        const el = form.elements[c.nome];
        if (c.tipo === 'reais') { v[c.nome] = centavos(el.value); if (el.value.trim() && v[c.nome] == null) { erro.textContent = `Confira o valor em “${c.rotulo}”.`; return el.focus(); } }
        else if (c.tipo === 'varios') v[c.nome] = $$(`[name="${c.nome}"]:checked`, form).map(x => x.value);
        else if (c.tipo === 'arquivo') v[c.nome] = c.multiplo ? [...el.files] : el.files[0] || null;
        else if (c.tipo === 'capa') v[c.nome] = { escolha: $(`[name="${c.nome}"]:checked`, form)?.value, foto: $('.propria input[type=file]', form).files[0] || null };
        else if (c.tipo === 'local') { const l = el.closest('.local'), n = el.value.trim(); v[c.nome] = n ? { nome: n, lat: l.dataset.lat ? +l.dataset.lat : null, lng: l.dataset.lng ? +l.dataset.lng : null, ...(l.dataset.pais ? { pais: l.dataset.pais } : {}) } : null; }
        else v[c.nome] = el.value.trim();
        const x = v[c.nome];
        if (c.obrigatorio && (x == null || x === '' || x.length === 0)) { erro.textContent = `Falta preencher “${c.rotulo}”.`; el.focus?.(); return; }
      }
      const pb = validar?.(v);
      if (pb) { erro.textContent = pb; return; }
      fim({ acao: 'salvar', v });
    });
  });
}
