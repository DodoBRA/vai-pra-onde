// Fotos e PDFs dentro do próprio Firestore (sem o Storage, que exige cartão).
// Cada documento aceita até 1 MiB, então o arquivo é cortado em partes: viagens/{v}/arquivos/{nome}_{k} (ou postais/{p}/...).
// Usa a API REST para o conteúdo não passar pela cópia local do SDK, que é pequena e guarda o roteiro offline.
const PARTE = 900_000;
export const LIMITE = 900e6; // a cota grátis é 1 GiB; a sobra fica para o resto do app

const b64 = b => new Promise((ok, falha) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = () => falha(r.error);
  r.readAsDataURL(b);
});
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

// api(sufixo, corpo?) chama a REST e lança erro com .status quando falha.
export function criarCofre(api, projeto) {
  const raiz = `projects/${projeto}/databases/(default)/documents/`;
  const doc = (caminho, k) => { const [col, id, f] = caminho.split('/'); return `${col}/${id}/arquivos/${f}_${k}`; };
  const soma = n => ({ transform: { document: raiz + 'familia/uso', fieldTransforms: [{ fieldPath: 'bytes', increment: { integerValue: String(n) } }] } });
  const gravar = writes => api(':commit', { writes });
  const ler = async (caminho, k, campos) => (await api(`/${doc(caminho, k)}?${campos.map(c => 'mask.fieldPaths=' + c).join('&')}`)).fields;
  const apagarPartes = (caminho, ks, tam) => gravar([...ks.map(k => ({ delete: raiz + doc(caminho, k) })), soma(-tam)]);

  async function espaco() {
    try { return Math.max(0, +(await api('/familia/uso')).fields?.bytes?.integerValue || 0); }
    catch (e) { if (e.status === 404) return 0; throw e; }
  }
  return {
    espaco,
    async enviar(caminho, blob, progresso) {
      if (await espaco() + blob.size > LIMITE) throw new Error('cheio');
      const n = Math.ceil(blob.size / PARTE), foi = [];
      let tam = 0;
      try {
        // A parte 0 vai por último: enquanto ela não existe, o arquivo não existe para ninguém.
        for (let k = n - 1; k >= 0; k--) {
          const p = blob.slice(k * PARTE, (k + 1) * PARTE);
          await gravar([{ update: { name: raiz + doc(caminho, k), fields: {
            n: { integerValue: String(n) }, tam: { integerValue: String(blob.size) }, mime: { stringValue: blob.type }, dados: { bytesValue: await b64(p) },
          } } }, soma(p.size)]);
          foi.push(k); tam += p.size;
          progresso?.(foi.length / n);
        }
      } catch (e) {
        if (foi.length) await apagarPartes(caminho, foi, tam).catch(console.warn);
        throw e;
      }
    },
    async baixar(caminho) {
      const p0 = await ler(caminho, 0, ['n', 'mime', 'dados']);
      const resto = await Promise.all(Array.from({ length: +p0.n.integerValue - 1 }, (_, k) => ler(caminho, k + 1, ['dados'])));
      return new Blob([p0, ...resto].map(p => bytes(p.dados.bytesValue)), { type: p0.mime.stringValue });
    },
    async apagarArquivo(caminho) {
      let p0;
      try { p0 = await ler(caminho, 0, ['n', 'tam']); } catch (e) { if (e.status === 404) return; throw e; }
      await apagarPartes(caminho, Array.from({ length: +p0.n.integerValue }, (_, k) => k), +p0.tam.integerValue);
    },
  };
}
