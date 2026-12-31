const MAPA_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => MAPA_ESC[c]);
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ---------- datas (sempre AAAA-MM-DD no fuso do celular) ----------
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hoje = () => iso(new Date());
export const paraData = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
export const somaDias = (s, n) => { const d = paraData(s); d.setDate(d.getDate() + n); return iso(d); };
const utc = s => { const [a, m, d] = s.split('-').map(Number); return Date.UTC(a, m - 1, d); };
export const difDias = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export function diasEntre(a, b) {
  const r = [];
  for (let d = a; d <= b && r.length < 366; d = somaDias(d, 1)) r.push(d);
  return r;
}
const f = o => new Intl.DateTimeFormat('pt-BR', o);
const F_DIA = f({ day: 'numeric', month: 'short' });
const F_LONGA = f({ weekday: 'long', day: 'numeric', month: 'long' });
const F_SEM = f({ weekday: 'short' });
const limpa = s => s.replace(/\./g, '');
export const fmtDia = s => limpa(F_DIA.format(paraData(s)));
export const fmtDiaLongo = s => F_LONGA.format(paraData(s));
export const fmtSemana = s => limpa(F_SEM.format(paraData(s)));
export function fmtPeriodo(a, b) {
  const A = paraData(a), B = paraData(b);
  const mes = d => limpa(f({ month: 'short' }).format(d));
  if (a === b) return `${A.getDate()} de ${mes(A)} de ${A.getFullYear()}`;
  if (A.getFullYear() !== B.getFullYear()) return `${A.getDate()} ${mes(A)} ${A.getFullYear()} a ${B.getDate()} ${mes(B)} ${B.getFullYear()}`;
  if (A.getMonth() === B.getMonth()) return `${A.getDate()} a ${B.getDate()} de ${mes(A)} de ${A.getFullYear()}`;
  return `${A.getDate()} ${mes(A)} a ${B.getDate()} ${mes(B)} de ${A.getFullYear()}`;
}
export function contagem(v) {
  const h = hoje();
  if (h > v.fim) { const n = difDias(v.fim, h); return n === 1 ? 'Voltamos ontem' : `Há ${n} dias`; }
  if (h >= v.inicio) return `Dia ${difDias(v.inicio, h) + 1} de ${difDias(v.inicio, v.fim) + 1}`;
  const n = difDias(h, v.inicio);
  return n === 1 ? 'É amanhã!' : `Faltam ${n} dias`;
}
export const passou = v => v.fim < hoje();

// ---------- dinheiro (sempre em centavos inteiros) ----------
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const reais = c => BRL.format((c || 0) / 100);
export function centavos(txt) {
  let s = String(txt ?? '').replace(/[^\d.,-]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Math.round(parseFloat(s) * 100);
  return Number.isFinite(n) ? n : null;
}
export const campoReais = c => c == null ? '' : (c / 100).toFixed(2).replace('.', ',');

// ---------- diversos ----------
export const linkAlbum = u => { try { const x = new URL(u); return x.protocol === 'https:' && ['drive.google.com', 'photos.google.com', 'photos.app.goo.gl'].includes(x.hostname) ? x.href : ''; } catch { return ''; } };
export const linkSeguro = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
export const semAcento = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const waze = l => l?.lat != null
  ? `https://waze.com/ul?ll=${l.lat},${l.lng}&navigate=yes`
  : l?.nome ? `https://waze.com/ul?q=${encodeURIComponent(l.nome)}&navigate=yes` : '';
export const ordenar = (a, b) => (a.dia || '9').localeCompare(b.dia || '9')
  || (a.hora || '').localeCompare(b.hora || '') || (a.ordem || 0) - (b.ordem || 0);
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
