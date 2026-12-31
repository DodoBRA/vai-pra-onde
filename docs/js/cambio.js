// Cotação do dia (open.er-api.com: grátis, sem chave, pede o crédito com link). Guarda a última para funcionar sem internet.
const CH = 'vpo-cambio', VALIDADE = 12 * 3600e3;
export const MOEDAS = { BRL: 'Real', USD: 'Dólar', EUR: 'Euro', ARS: 'Peso argentino', UYU: 'Peso uruguaio', CLP: 'Peso chileno', PYG: 'Guarani', PEN: 'Sol peruano', COP: 'Peso colombiano', MXN: 'Peso mexicano', GBP: 'Libra', JPY: 'Iene' };
export const CREDITO = '<small class="credito">Cotação: <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Exchange Rate API</a></small>';
let guardado = null;
try { guardado = JSON.parse(localStorage.getItem(CH)); } catch { /* cópia inválida */ }

export const estrangeira = v => MOEDAS[v?.moeda] && v.moeda !== 'BRL' ? v.moeda : null;
export const taxa = m => guardado?.t?.[m] > 0 ? 1 / guardado.t[m] : null; // quantos reais vale 1 unidade
export async function atualizar() {
  if (guardado && Date.now() - guardado.em < VALIDADE) return false;
  try {
    const x = await (await fetch('https://open.er-api.com/v6/latest/BRL')).json();
    if (x.result !== 'success') return false;
    guardado = { em: Date.now(), t: Object.fromEntries(Object.keys(MOEDAS).map(m => [m, x.rates[m]])) };
    localStorage.setItem(CH, JSON.stringify(guardado));
    return true;
  } catch { return false; }
}
export const naMoeda = (centavos, m) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: m }).format((centavos || 0) / 100);
