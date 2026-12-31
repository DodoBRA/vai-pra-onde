import { aviso } from './folha.js';

export const S = {
  nuvem: null, usuario: null, eu: null, familia: { pessoas: [] },
  viagens: null, itens: {}, modelos: [], lugares: [], postais: [], clima: {}, rota: { tela: 'inicio' }, busca: null, pessoaMala: null,
};
const CORES = ['#0a84e8', '#ec6f93', '#ffb71b', '#2fa84f', '#8a5cf0'];
export const pessoa = id => {
  const i = S.familia.pessoas.findIndex(p => p.id === id);
  return i < 0 ? { id, nome: id || '?', cor: '#7b8ca3' } : { cor: CORES[i % CORES.length], ...S.familia.pessoas[i] };
};
export const viagem = id => (S.viagens || []).find(v => v.id === id);
export const itens = (vid, tipo) => (S.itens[vid] || []).filter(i => i.tipo === tipo);
export const item = (vid, id) => (S.itens[vid] || []).find(i => i.id === id);
export const privada = v => v.visibilidade === 'privada';
export const souDono = v => v.dono === S.usuario.uid;
export const pagantes = v => privada(v) ? [S.eu]
  : S.familia.pessoas.filter(p => p.tipo === 'adulto' && (v.pessoas || []).includes(p.id)).map(p => p.id);

export const progresso = v => {
  const p = itens(v.id, 'pendencia'), ok = p.filter(x => x.feito).length;
  return { total: p.length, ok, pct: p.length ? Math.round(ok / p.length * 100) : 0 };
};
// Gravações não esperam a rede: aparecem na hora e sincronizam quando houver sinal.
const falhou = e => { console.error(e); aviso('Não deu para salvar. Confira a internet e tente de novo.', 'erro'); };
export const gravar = (vid, id, d) => { S.nuvem.salvarItem(vid, id, d).catch(falhou); return id; };
export const criar = (vid, d) => gravar(vid, S.nuvem.novoId(), { ordem: Date.now(), autor: S.eu, ...d });
export const remover = (vid, id) => S.nuvem.apagarItem(vid, id).catch(falhou);
export const gravarViagem = (id, d) => S.nuvem.salvarViagem(id, d).catch(falhou);
