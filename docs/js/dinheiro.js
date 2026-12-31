// Contas da viagem. Tudo em centavos inteiros, sem arredondamento perdido.
export function dividir(valor, pessoas) {
  const n = pessoas.length, base = Math.floor(valor / n), resto = valor - base * n;
  return Object.fromEntries(pessoas.map((p, i) => [p, base + (i < resto ? 1 : 0)]));
}
export function resumo(itens) {
  const saldo = {}, pagou = {};
  let total = 0;
  const soma = (o, p, v) => { o[p] = (o[p] || 0) + v; };
  for (const g of itens) {
    if (g.tipo === 'gasto') {
      total += g.valor; soma(pagou, g.pago, g.valor); soma(saldo, g.pago, g.valor);
      for (const [p, v] of Object.entries(dividir(g.valor, g.divide?.length ? g.divide : [g.pago]))) soma(saldo, p, -v);
    } else if (g.tipo === 'acerto') { soma(saldo, g.de, g.valor); soma(saldo, g.para, -g.valor); }
  }
  return { total, pagou, saldo };
}
// Menor lista simples de "fulano paga X para sicrano"
export function acertos(saldo) {
  const dev = Object.entries(saldo).filter(([, v]) => v < 0).map(([p, v]) => [p, -v]).sort((a, b) => b[1] - a[1]);
  const cred = Object.entries(saldo).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(x => [...x]);
  const r = [];
  while (dev.length && cred.length) {
    const v = Math.min(dev[0][1], cred[0][1]);
    r.push({ de: dev[0][0], para: cred[0][0], valor: v });
    if (!(dev[0][1] -= v)) dev.shift();
    if (!(cred[0][1] -= v)) cred.shift();
  }
  return r;
}
