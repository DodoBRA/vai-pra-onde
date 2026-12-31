// O que cada toque faz.
import { hoje, reais, semAcento, plural, linkAlbum } from './util.js';
import { S, pessoa, viagem, itens, item, privada, souDono, pagantes, gravar, criar, remover, gravarViagem } from './estado.js';
import { formulario, confirmar, menu, aviso } from './folha.js';
import * as arq from './arquivos.js';
import { LIMITE } from './cofre.js';
import * as mapa from './mapa.js';
import { MODELOS, itensDoModelo } from './modelos.js';
import { TRANSPORTES, meio, listaConfere, carimbo } from './embarque.js';
import { SECOES, TIPOS_DOC, iconeDe, arquivosDaViagem, fotosDe } from './secoes.js';

let redesenhar = () => {};
export const ligar = f => { redesenhar = f; };
// Na tela inicial, o Modo Embarque diz de qual viagem é o botão (S.alvo).
const vid = () => S.rota.id || S.alvo;
const atual = () => viagem(vid());
const diaPadrao = v => { const h = hoje(); return h >= v.inicio && h <= v.fim ? h : v.inicio; };

async function subir(vid, id, f, op) {
  const a = aviso('Enviando…', 'fixo');
  try { return await arq.enviar(vid, id, f, { ...op, progresso: p => a.texto(`Enviando… ${Math.round(p * 100)}%`) }); }
  catch (e) { console.error(e); aviso(arq.erroEnvio(e), 'erro'); return null; }
  finally { a.some(); }
}
async function apagarItem(v, i, titulo) {
  if (!await confirmar({ titulo, texto: `“${i.texto || 'Este item'}” vai ser apagado${privada(v) ? '' : ' para todos da viagem'}. Não dá para desfazer.` })) return false;
  if (i.arq) {
    if (!navigator.onLine) { aviso('Para apagar arquivos é preciso ter internet.', 'erro'); return false; }
    try { await arq.apagar(i.arq); } catch (e) { console.error(e); aviso('Não deu para apagar o arquivo. Nada foi removido.', 'erro'); return false; }
  }
  remover(v.id, i.id);
  aviso('Apagado');
  return true;
}

// ---------- viagem ----------
async function editarViagem(v) {
  const gente = S.familia.pessoas.map(p => ({ valor: p.id, texto: p.nome }));
  const podeMudar = !v || souDono(v);
  const r = await formulario({
    titulo: v ? 'Editar viagem' : 'Nova viagem', salvar: v ? 'Salvar' : 'Criar viagem',
    valores: v ? { ...v, transporte: meio(v) } : { capa: { padrao: 'praia' }, pessoas: gente.map(g => g.valor), visibilidade: 'compartilhada' },
    campos: [
      { nome: 'nome', rotulo: 'Nome da viagem', obrigatorio: true, dica: 'Ex.: Férias em Gramado' },
      { nome: 'destino', rotulo: 'Destino principal', tipo: 'local', dica: 'Cidade, estado' },
      { nome: 'inicio', rotulo: 'Ida', tipo: 'date', obrigatorio: true }, { nome: 'fim', rotulo: 'Volta', tipo: 'date', obrigatorio: true },
      ...(podeMudar ? [{ nome: 'visibilidade', rotulo: 'Quem pode ver', tipo: 'escolha', ajuda: 'Viagem privada não aparece para mais ninguém. Dá para mudar depois.', opcoes: [{ valor: 'compartilhada', texto: 'Compartilhada', icone: 'pessoas' }, { valor: 'privada', texto: 'Só eu', icone: 'cadeado' }] }] : []),
      { nome: 'pessoas', rotulo: 'Quem vai', tipo: 'varios', opcoes: gente, obrigatorio: true },
      { nome: 'transporte', rotulo: 'Como vão', tipo: 'escolha', opcoes: Object.entries(TRANSPORTES).map(([valor, texto]) => ({ valor, texto, icone: valor })) },
      { nome: 'de', rotulo: 'Sigla de onde saem', dica: 'Ex.: VIX', ajuda: 'Opcional. Aparece no cartão de embarque.' }, { nome: 'para', rotulo: 'Sigla de onde chegam', dica: 'Ex.: MCZ' },
      { nome: 'capa', rotulo: 'Capa', tipo: 'capa' }, { nome: 'notas', rotulo: 'Anotações', tipo: 'area' },
    ],
    validar: x => x.fim < x.inicio ? 'A volta precisa ser depois da ida.' : '',
  });
  if (r?.acao !== 'salvar') return;
  const { capa, ...d } = r.v, id = v?.id || S.nuvem.novoId();
  d.de = d.de.toUpperCase().slice(0, 5); d.para = d.para.toUpperCase().slice(0, 5);
  if (v && d.visibilidade === 'compartilhada' && privada(v) && !await confirmar({ titulo: 'Compartilhar esta viagem?', texto: 'Tudo dentro dela passa a aparecer para a família: roteiro, gastos, documentos e fotos.', sim: 'Compartilhar', perigo: false })) d.visibilidade = 'privada';
  const antiga = v?.capa?.arq;
  if (capa.escolha && capa.escolha !== 'propria') d.capa = { padrao: capa.escolha, arq: null };
  else if (!v) d.capa = { padrao: 'carro', arq: null };
  if (!v) Object.assign(d, { dono: S.usuario.uid, criada: Date.now() });
  const gravou = gravarViagem(id, d);
  if (capa.escolha === 'propria' && capa.foto) {
    if (navigator.onLine) await gravou; // a regra dos arquivos confere a viagem, então ela precisa existir antes
    const a = await subir(id, 'capa', capa.foto, {});
    if (a) { gravarViagem(id, { capa: { padrao: null, arq: a } }); if (antiga) arq.apagar(antiga).catch(console.warn); }
  } else if (d.capa && antiga) arq.apagar(antiga).catch(console.warn);
  if (!v) location.hash = `#/v/${id}`;
}
async function apagarViagem(v) {
  if (!navigator.onLine) return aviso('Para apagar uma viagem é preciso ter internet.', 'erro');
  const l = S.itens[v.id] || [];
  if (!await confirmar({ titulo: `Apagar “${v.nome}”?`, texto: `A viagem e ${plural(l.length, 'item', 'itens')} dentro dela (roteiro, gastos, documentos e fotos) vão sumir para todos. Não dá para desfazer.`, sim: 'Continuar' })) return;
  if (!await confirmar({ titulo: 'Tem certeza mesmo?', texto: `Última chance de manter “${v.nome}”.`, sim: 'Apagar viagem' })) return;
  const a = aviso('Apagando…', 'fixo');
  try {
    for (const i of l.filter(x => x.arq)) await arq.apagar(i.arq);
    if (v.capa?.arq) await arq.apagar(v.capa.arq);
    await Promise.all(l.map(i => S.nuvem.apagarItem(v.id, i.id)));
    await S.nuvem.apagarViagem(v.id);
    location.hash = '#/';
    aviso('Viagem apagada');
  } catch (e) { console.error(e); aviso('Parou no meio: confira a internet e apague de novo.', 'erro'); } finally { a.some(); }
}

// ---------- formulários dos itens ----------
async function editarAtividade(v, i, dia) {
  const r = await formulario({
    titulo: i ? 'Editar atividade' : 'Nova atividade', valores: i || { dia: dia || diaPadrao(v) }, excluir: i && 'Apagar atividade',
    campos: [{ nome: 'texto', rotulo: 'O que vamos fazer', obrigatorio: true, dica: 'Ex.: Almoço na praia' }, { nome: 'dia', rotulo: 'Dia', tipo: 'date' }, { nome: 'hora', rotulo: 'Horário', tipo: 'time' },
      { nome: 'diaFim', rotulo: 'Até o dia (se durar mais de um)', tipo: 'date' }, { nome: 'local', rotulo: 'Local ou endereço', tipo: 'local', dica: 'Rua, número, cidade' }, { nome: 'notas', rotulo: 'Observações', tipo: 'area' }],
    validar: x => x.diaFim && !x.dia ? 'Escolha o dia em que começa.' : x.diaFim && x.diaFim < x.dia ? 'O último dia precisa ser depois do primeiro.' : '',
  });
  if (r?.acao === 'excluir') return apagarItem(v, i, 'Apagar atividade?');
  if (!r) return;
  i ? gravar(v.id, i.id, r.v) : criar(v.id, { tipo: 'roteiro', ...r.v });
}
async function editarPasseio(v, i, extra = {}) {
  const r = await formulario({
    titulo: i ? 'Editar passeio' : 'Novo passeio ou ideia', excluir: i && 'Apagar passeio',
    valores: { ...(i ? { ...i, situacao: i.comprado ? 'sim' : 'nao', voucher: i.arq } : { situacao: 'nao' }), ...extra },
    campos: [{ nome: 'texto', rotulo: 'Nome', obrigatorio: true, dica: 'Ex.: Passeio de jangada' }, { nome: 'situacao', rotulo: 'Situação', tipo: 'escolha', opcoes: [{ valor: 'nao', texto: 'Ideia' }, { valor: 'sim', texto: 'Comprado' }] },
      { nome: 'preco', rotulo: 'Preço', tipo: 'reais' }, { nome: 'link', rotulo: 'Link', tipo: 'url', dica: 'https://' }, { nome: 'dia', rotulo: 'Data', tipo: 'date' }, { nome: 'hora', rotulo: 'Horário', tipo: 'time' },
      { nome: 'local', rotulo: 'Local', tipo: 'local' }, { nome: 'voucher', rotulo: 'Voucher (PDF ou foto)', tipo: 'arquivo' }, { nome: 'notas', rotulo: 'Observações', tipo: 'area' }],
  });
  if (r?.acao === 'excluir') return apagarItem(v, i, 'Apagar passeio?');
  if (!r) return;
  const { situacao, voucher, ...d } = r.v;
  if (d.link && !/^https?:\/\//i.test(d.link)) d.link = 'https://' + d.link;
  d.comprado = situacao === 'sim';
  const id = i ? gravar(v.id, i.id, d) : criar(v.id, { tipo: 'passeio', ...d });
  if (voucher) { const a = await subir(v.id, id, voucher); if (a) { gravar(v.id, id, { arq: a }); if (i?.arq) arq.apagar(i.arq).catch(console.warn); } }
}
async function editarDoc(v, i) {
  const cat = { nome: 'cat', rotulo: 'Tipo', tipo: 'escolha', opcoes: Object.entries(TIPOS_DOC).map(([valor, texto]) => ({ valor, texto })) };
  const r = await formulario({
    titulo: i ? 'Editar documento' : 'Novo documento', valores: i || {}, excluir: i && 'Apagar documento',
    campos: i ? [{ nome: 'texto', rotulo: 'Nome', obrigatorio: true }, cat] : [{ nome: 'arquivos', rotulo: 'Arquivos (PDF ou foto)', tipo: 'arquivo', multiplo: true, obrigatorio: true }, cat, { nome: 'texto', rotulo: 'Nome', dica: 'Se ficar vazio, usa o nome do arquivo' }],
  });
  if (r?.acao === 'excluir') return apagarItem(v, i, 'Apagar documento?');
  if (!r) return;
  if (i) return gravar(v.id, i.id, r.v);
  for (const [n, f] of r.v.arquivos.entries()) {
    const id = S.nuvem.novoId(), a = await subir(v.id, id, f);
    if (a) gravar(v.id, id, { tipo: 'doc', ordem: Date.now(), autor: S.eu, cat: r.v.cat, texto: r.v.texto ? r.v.texto + (r.v.arquivos.length > 1 ? ` ${n + 1}` : '') : f.name.replace(/\.[^.]+$/, ''), arq: a });
  }
}
async function editarGasto(v, i) {
  if (i?.tipo === 'acerto') return apagarItem(v, { ...i, texto: `Acerto de ${reais(i.valor)}` }, 'Apagar este acerto?');
  const pg = pagantes(v), op = pg.map(p => ({ valor: p, texto: pessoa(p).nome })), divide = pg.length > 1;
  const r = await formulario({
    titulo: i ? 'Editar gasto' : 'Novo gasto', excluir: i && 'Apagar gasto',
    valores: i ? { ...i, como: (i.divide?.length || 1) > 1 ? 'todos' : i.divide?.[0] } : { dia: hoje() > v.fim ? v.fim : hoje(), pago: pg.includes(S.eu) ? S.eu : pg[0], como: 'todos' },
    campos: [{ nome: 'valor', rotulo: 'Valor', tipo: 'reais', obrigatorio: true, dica: '0,00' }, { nome: 'texto', rotulo: 'Com o quê', obrigatorio: true, dica: 'Ex.: Jantar' },
      ...(divide ? [{ nome: 'pago', rotulo: 'Quem pagou', tipo: 'escolha', opcoes: op }, { nome: 'como', rotulo: 'É gasto de quem', tipo: 'escolha', opcoes: [{ valor: 'todos', texto: 'Dividir igual' }, ...op.map(o => ({ valor: o.valor, texto: `Só ${o.texto}` }))] }] : []),
      { nome: 'dia', rotulo: 'Data', tipo: 'date' }],
    validar: x => x.valor <= 0 ? 'O valor precisa ser maior que zero.' : '',
  });
  if (r?.acao === 'excluir') return apagarItem(v, i, 'Apagar gasto?');
  if (!r) return;
  const { como, ...d } = r.v;
  d.pago ||= i?.pago || pg[0] || S.eu;
  d.divide = !divide ? i?.divide || [d.pago] : como === 'todos' ? pg : [como];
  i ? gravar(v.id, i.id, d) : criar(v.id, { tipo: 'gasto', ...d });
}

export const ACOES = {
  buscar() { S.busca = S.busca == null ? '' : null; redesenhar(); document.querySelector('[data-busca]')?.focus(); },
  'nova-viagem': () => editarViagem(),
  async 'opcoes-viagem'() {
    const v = atual();
    const r = await menu(v.nome, [{ valor: 'editar', texto: 'Editar viagem', icone: 'lapis' }, ...(souDono(v) ? [{ valor: 'apagar', texto: 'Apagar viagem', icone: 'lixo', perigo: true }] : [])]);
    if (r === 'editar') editarViagem(v); else if (r === 'apagar') apagarViagem(v);
  },
  async 'mais-secoes'() {
    const v = atual(), l = ['pendencias', 'mala', 'passeios', 'dinheiro', 'diario', 'clima'];
    const r = await menu(v.nome, l.map(s => ({ valor: s, texto: SECOES[s], icone: iconeDe(s) })));
    if (r) location.hash = `#/v/${v.id}/${r}`;
  },
  conferir(el) {
    const c = item(vid(), 'conferida'), t = el.dataset.t;
    gravar(vid(), 'conferida', { tipo: 'conferida', ok: { ...c?.ok, [t]: !c?.ok?.[t] } }); navigator.vibrate?.(12);
  },
  async 'editar-confere'() {
    const v = atual(), r = await formulario({ titulo: 'Última conferida', valores: { lista: listaConfere(v).join('\n') }, campos: [{ nome: 'lista', rotulo: 'Um item por linha', tipo: 'area', linhas: 9, obrigatorio: true }] });
    if (r) gravar(v.id, 'conferida', { tipo: 'conferida', lista: [...new Set(r.v.lista.split('\n').map(x => x.trim()).filter(Boolean))].slice(0, 40) });
  },
  async validades() {
    const r = await formulario({ titulo: 'Validade dos documentos', valores: S.familia.validades || {}, campos: S.familia.pessoas.map((p, i) => ({ nome: p.id, rotulo: p.nome, tipo: 'date', ajuda: i ? '' : 'RG, CNH ou passaporte: o que vencer primeiro. O app avisa se vencer antes da volta.' })) });
    if (!r) return;
    S.nuvem.salvarFamilia({ validades: r.v }).catch(e => { console.error(e); aviso('Não deu para salvar.', 'erro'); });
    aviso('Validades guardadas');
  },
  async carimbar() {
    const v = atual();
    gravarViagem(v.id, { carimbo: hoje() }); navigator.vibrate?.([20, 40, 60]);
    await confirmar({ titulo: 'Viagem carimbada!', html: `<div class="festa">${carimbo(v, 'bate')}</div>`, texto: `${v.nome} agora faz parte das memórias da família.`, sim: 'Ver o diário', nao: 'Fechar', perigo: false }) && (location.hash = `#/v/${v.id}/diario`);
  },
  'nova-atividade': el => editarAtividade(atual(), null, el.dataset.dia),
  'editar-atividade': el => editarAtividade(atual(), item(vid(), el.dataset.id)),
  marcar(el) { const i = item(vid(), el.dataset.id); gravar(vid(), i.id, { feito: !i.feito }); navigator.vibrate?.(12); },
  async 'editar-item'(el) {
    const v = atual(), i = item(v.id, el.dataset.id);
    const r = await formulario({ titulo: 'Editar', valores: i, excluir: 'Apagar', campos: [{ nome: 'texto', rotulo: 'Item', obrigatorio: true }] });
    if (r?.acao === 'excluir') apagarItem(v, i, 'Apagar item?'); else if (r) gravar(v.id, i.id, r.v);
  },
  'pessoa-mala'(el) { S.pessoaMala = el.dataset.id; redesenhar(); },
  async 'usar-modelo'() {
    const v = atual(), quem = S.pessoaMala, todos = [...MODELOS, ...S.modelos.map(m => ({ ...m, meu: true }))];
    const r = await formulario({ titulo: 'Usar modelo de mala', salvar: 'Adicionar itens', valores: { quem: [quem] }, campos: [
      { nome: 'modelo', rotulo: 'Modelo', tipo: 'escolha', opcoes: todos.map(m => ({ valor: m.id, texto: m.nome })) },
      { nome: 'quem', rotulo: 'Para quem', tipo: 'varios', obrigatorio: true, opcoes: (v.pessoas || [S.eu]).map(p => ({ valor: p, texto: pessoa(p).nome })) }] });
    if (!r) return;
    const m = todos.find(x => x.id === r.v.modelo);
    let n = 0;
    for (const p of r.v.quem) {
      const tem = new Set(itens(v.id, 'mala').filter(i => i.pessoa === p).map(i => semAcento(i.texto)));
      for (const t of m.meu ? m.itens : itensDoModelo(m, pessoa(p).tipo)) if (!tem.has(semAcento(t))) criar(v.id, { tipo: 'mala', pessoa: p, texto: t, feito: false, ordem: Date.now() + n++ });
    }
    aviso(n ? `${plural(n, 'item adicionado', 'itens adicionados')}` : 'Esses itens já estavam na lista');
  },
  async 'salvar-modelo'() {
    const v = atual(), l = itens(v.id, 'mala').filter(i => i.pessoa === S.pessoaMala).sort((a, b) => a.ordem - b.ordem).map(i => i.texto);
    const r = await formulario({ titulo: 'Salvar como modelo', campos: [{ nome: 'nome', rotulo: 'Nome do modelo', obrigatorio: true, dica: 'Ex.: Acampamento' }] });
    if (!r) return;
    // Modelo criado numa viagem privada também fica privado.
    S.nuvem.salvarModelo(S.nuvem.novoId(), { nome: r.v.nome, itens: l, dono: S.usuario.uid, visibilidade: v.visibilidade }).catch(() => aviso('Não deu para salvar o modelo.', 'erro'));
    aviso('Modelo salvo');
  },
  'novo-passeio': () => editarPasseio(atual()),
  'editar-passeio': el => editarPasseio(atual(), item(vid(), el.dataset.id)),
  comprei: el => editarPasseio(atual(), item(vid(), el.dataset.id), { situacao: 'sim' }),
  'por-no-roteiro'(el) {
    const i = item(vid(), el.dataset.id), ja = itens(vid(), 'roteiro').some(x => x.passeio === i.id);
    if (ja) return aviso('Este passeio já está no roteiro');
    criar(vid(), { tipo: 'roteiro', passeio: i.id, texto: i.texto, dia: i.dia || '', hora: i.hora || '', diaFim: '', local: i.local || null, notas: i.notas || '' });
    aviso(i.dia ? 'Colocado no roteiro' : 'Colocado no roteiro, falta definir o dia');
  },
  'novo-doc': () => editarDoc(atual()),
  'editar-doc': el => editarDoc(atual(), item(vid(), el.dataset.id)),
  'ver-arquivo'(el) { const i = item(vid(), el.dataset.id); arq.ver([{ arq: i.arq, titulo: i.texto }]); },
  async 'baixar-tudo'() {
    const l = arquivosDaViagem(atual()).filter(i => !arq.offline.has(i.arq.caminho)), a = aviso('Baixando…', 'fixo');
    let ok = 0;
    for (const i of l) { a.texto(`Baixando ${ok + 1} de ${l.length}…`); try { if (await arq.baixarParaOffline(i.arq.caminho)) ok++; } catch (e) { console.error(e); } }
    navigator.storage?.persist?.().catch(() => {});
    a.some(); redesenhar();
    ok === l.length ? aviso('Pronto! Tudo disponível sem internet') : aviso(`${l.length - ok} de ${l.length} não baixaram. Tente de novo com internet.`, 'erro');
  },
  'novo-gasto': () => editarGasto(atual()),
  'editar-gasto': el => editarGasto(atual(), item(vid(), el.dataset.id)),
  async orcamento() {
    const v = atual(), r = await formulario({ titulo: 'Orçamento da viagem', valores: { orcamento: v.orcamento }, campos: [{ nome: 'orcamento', rotulo: 'Quanto pretendem gastar', tipo: 'reais', dica: '0,00' }] });
    if (r) gravarViagem(v.id, { orcamento: r.v.orcamento });
  },
  async acertar(el) {
    const { de, para, valor } = el.dataset;
    if (await confirmar({ titulo: 'Marcar como pago?', texto: `${pessoa(de).nome} pagou ${reais(+valor)} para ${pessoa(para).nome}. O app só anota, não movimenta dinheiro.`, sim: 'Anotar', perigo: false })) criar(vid(), { tipo: 'acerto', de, para, valor: +valor, dia: hoje() });
  },
  async album() {
    const v = atual(), completo = u => u && !/^[a-z]+:/i.test(u) ? 'https://' + u : u;
    const r = await formulario({ titulo: 'Álbum da viagem', valores: { album: v.album }, excluir: v.album && 'Tirar o link do app', campos: [{ nome: 'album', rotulo: 'Link da pasta no Drive', tipo: 'url', obrigatorio: true, dica: 'https://drive.google.com/…', ajuda: privada(v) ? 'Esta viagem é privada: só você vê o link aqui.' : 'No Drive, compartilhe a pasta com quem também vai usar.' }],
      validar: x => linkAlbum(completo(x.album)) ? '' : 'Cole o link de uma pasta do Google Drive ou de um álbum do Google Fotos.' });
    if (!r) return;
    if (r.acao === 'excluir') { gravarViagem(v.id, { album: '' }); return aviso('Link tirado. A pasta no Drive continua lá.'); }
    gravarViagem(v.id, { album: linkAlbum(completo(r.v.album)) });
    aviso('Álbum ligado à viagem');
  },
  async 'novas-fotos'() {
    const v = atual(), r = await formulario({ titulo: 'Adicionar fotos', salvar: 'Enviar fotos', valores: { dia: diaPadrao(v) }, campos: [{ nome: 'fotos', rotulo: 'Fotos', tipo: 'arquivo', aceita: 'image/*', multiplo: true, obrigatorio: true, dica: 'Escolher fotos' }, { nome: 'dia', rotulo: 'De que dia são', tipo: 'date', obrigatorio: true }, { nome: 'texto', rotulo: 'Legenda' }] });
    if (!r) return;
    for (const f of r.v.fotos) {
      const id = S.nuvem.novoId(), a = await subir(v.id, id, f, { foto: true });
      if (!a) break;
      gravar(v.id, id, { tipo: 'foto', dia: r.v.dia, texto: r.v.texto, arq: a, ordem: Date.now(), autor: S.eu });
    }
  },
  'ver-foto'(el) {
    const v = atual(), l = fotosDe(v);
    arq.ver(l.map(i => ({ arq: i.arq, titulo: i.texto })), l.findIndex(i => i.id === el.dataset.id), [{ icone: 'lixo', texto: 'Apagar foto', async faz(n, fechar) { if (await apagarItem(v, { ...l[n], texto: l[n].texto || 'Esta foto' }, 'Apagar foto?')) fechar(); } }]);
  },
  'animar-rota'(el) {
    const c = document.querySelector('.mapa-cartao'), rotulo = el.innerHTML;
    if (el.parar) return el.parar();
    el.textContent = 'Parar'; c.hidden = false;
    el.parar = mapa.animar(h => { c.innerHTML = h; }, () => { el.innerHTML = rotulo; el.parar = null; setTimeout(() => { if (!el.parar) c.hidden = true; }, 4500); });
    if (!el.parar) { el.innerHTML = rotulo; c.hidden = true; aviso('Marque pelo menos dois lugares no roteiro'); }
  },
  enquadrar: () => mapa.enquadrar(),
  async conta() {
    const r = await menu(S.usuario.email || pessoa(S.eu).nome, [{ valor: 'importar', texto: 'Importar viagens de um arquivo', icone: 'enviar' }, { valor: 'validades', texto: 'Validade dos documentos', icone: 'passaporte' }, { valor: 'espaco', texto: 'Espaço de fotos e PDFs', icone: 'docs' }, { valor: 'sair', texto: 'Sair da conta', icone: 'voltar' }]);
    if (r === 'importar') {
      const f = await formulario({ titulo: 'Importar viagens', salvar: 'Importar', campos: [{ nome: 'arquivo', rotulo: 'Arquivo de viagens (.json)', tipo: 'arquivo', aceita: '.json,application/json', obrigatorio: true }] });
      if (f) try { importar(JSON.parse(await f.v.arquivo.text())); } catch (e) { console.error(e); aviso('Este arquivo não é uma lista de viagens válida.', 'erro'); }
    } else if (r === 'validades') ACOES.validades();
    else if (r === 'espaco') {
      try { const mb = Math.ceil(await S.nuvem.espaco() / 1e6); aviso(`Usados ${mb} MB de ${LIMITE / 1e6} MB grátis`); } catch (e) { console.error(e); aviso('Não deu para ver o espaço. Confira a internet.', 'erro'); }
    } else if (r === 'sair' && await confirmar({ titulo: 'Sair da conta?', texto: 'Os documentos baixados para offline saem deste celular. Na nuvem continua tudo guardado.', sim: 'Sair' })) {
      await arq.limparTudo(); localStorage.clear(); await S.nuvem.sair(); location.hash = '#/'; location.reload();
    }
  },
};

// Importa sem sobrescrever: viagem que já existe é pulada; privada só entra na conta do dono.
export function importar(d) {
  if (!Array.isArray(d.viagens)) throw new Error('formato');
  if (d.familia && !S.familia.pessoas.length) S.nuvem.salvarFamilia(d.familia).catch(console.error);
  let n = 0;
  for (const { id, dono, itens: l = [], ...v } of d.viagens) {
    if (viagem(id) || (v.visibilidade !== 'compartilhada' && dono !== S.eu)) continue;
    gravarViagem(id, { ...v, dono: S.usuario.uid, criada: Date.now() });
    l.forEach((i, k) => S.nuvem.salvarItem(id, `${id}-${k + 1}`, { ordem: k + 1, autor: S.eu, ...i }).catch(console.error));
    n++;
  }
  aviso(n ? `${plural(n, 'viagem importada', 'viagens importadas')}` : 'Nada novo para importar');
  return n;
}

export const FORMS = {
  mala: t => criar(vid(), { tipo: 'mala', pessoa: S.pessoaMala, texto: t, feito: false }),
  pendencia: t => criar(vid(), { tipo: 'pendencia', texto: t, feito: false }),
};
