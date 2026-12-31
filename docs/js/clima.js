// Previsão do tempo (Open-Meteo, uso não comercial, sem chave). Busca sozinha quando faltam menos de 15 dias.
import { hoje, somaDias, difDias, diasEntre, ordenar } from './util.js';

const VALIDADE = 3 * 3600e3;
const CODIGOS = [
  [[0], '☀️', 'Céu limpo'], [[1, 2], '🌤️', 'Sol com nuvens'], [[3], '☁️', 'Nublado'], [[45, 48], '🌫️', 'Neblina'],
  [[51, 53, 55, 56, 57], '🌦️', 'Garoa'], [[61, 63, 80, 81], '🌧️', 'Chuva'], [[65, 66, 67, 82], '🌧️', 'Chuva forte'],
  [[71, 73, 75, 77, 85, 86], '❄️', 'Neve'], [[95, 96, 99], '⛈️', 'Temporal'],
];
export const tempo = c => { const x = CODIGOS.find(k => k[0].includes(c)); return x ? { icone: x[1], texto: x[2] } : { icone: '🌡️', texto: '' }; };

// Cada dia usa o primeiro lugar marcado no roteiro; sem isso, o último lugar conhecido ou o destino da viagem.
export function locaisPorDia(v, itens) {
  const pts = itens.filter(i => ['roteiro', 'estadia'].includes(i.tipo) && i.dia && i.local?.lat != null).sort(ordenar);
  let ultimo = v.destino?.lat != null ? v.destino : null;
  const r = {};
  for (const d of diasEntre(v.inicio, v.fim)) {
    const p = pts.find(i => i.dia === d) || pts.find(i => i.dia < d && (i.diaFim || i.dia) >= d);
    if (p) ultimo = p.local;
    if (ultimo) r[d] = ultimo;
  }
  return r;
}
export function situacao(v) {
  const falta = difDias(hoje(), v.inicio);
  if (v.fim < hoje()) return 'passou';
  return falta < 15 ? 'aberta' : 'cedo';
}
export async function previsao(v, itens) {
  if (situacao(v) !== 'aberta') return {};
  const lugares = locaisPorDia(v, itens), ate = somaDias(hoje(), 15), grupos = new Map();
  for (const [d, l] of Object.entries(lugares)) {
    if (d < hoje() || d > ate) continue;
    const k = `${l.lat.toFixed(2)},${l.lng.toFixed(2)}`;
    if (!grupos.has(k)) grupos.set(k, { l, dias: [] });
    grupos.get(k).dias.push(d);
  }
  const r = {};
  await Promise.all([...grupos].map(async ([k, g]) => {
    const ch = `vpo-clima2:${k}`;
    let c = null;
    try { c = JSON.parse(localStorage.getItem(ch)); } catch { /* cópia inválida */ }
    if (!c || Date.now() - c.em > VALIDADE || g.dias.some(d => !c.dias[d])) {
      try {
        const u = `https://api.open-meteo.com/v1/forecast?latitude=${g.l.lat}&longitude=${g.l.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&past_days=1&forecast_days=16`;
        const { daily: x, timezone: fuso } = await (await fetch(u)).json();
        c = { em: Date.now(), dias: Object.fromEntries(x.time.map((t, i) => [t, { cod: x.weather_code[i], max: x.temperature_2m_max[i], min: x.temperature_2m_min[i], chuva: x.precipitation_probability_max[i], fuso }])) };
        localStorage.setItem(ch, JSON.stringify(c));
      } catch { /* sem internet: usa a última cópia, se houver */ }
    }
    if (c) for (const d of g.dias) if (c.dias[d]?.max != null) r[d] = { ...c.dias[d], local: g.l.nome, em: c.em };
  }));
  return r;
}
