// Firebase: login, dados em tempo real e arquivos. Toda a privacidade é garantida por firebase/*.rules.
import { criarCofre } from './cofre.js';

const FB = 'https://www.gstatic.com/firebasejs/12.6.0/';

// Ao abrir, o Firebase confere o login pela internet e espera até 60 s no celular, mesmo com tudo salvo no aparelho.
// Aqui a espera cai para 4 s: sem resposta, ele trata como falta de internet, mantém a pessoa logada e segue com a cópia local.
function apressarLogin(limite = 4000) {
  const original = window.fetch;
  window.fetch = (u, o) => /\/\/(identitytoolkit|securetoken)\./.test(String(u?.url || u))
    ? Promise.race([original.call(window, u, o), new Promise((_, nao) => setTimeout(() => nao(new Error('demorou')), limite))])
    : original.call(window, u, o);
  return () => { window.fetch = original; };
}

// semCopia: usa só a memória, quando o banco do aparelho não responde. O que está nele não é apagado.
export async function criarNuvem(config, semCopia) {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js'),
  ]);
  const app = initializeApp(config);
  let soltar = apressarLogin();
  const auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] });
  auth.languageCode = 'pt-BR';
  const bd = F.initializeFirestore(app, {
    ignoreUndefinedProperties: true,
    localCache: semCopia ? F.memoryLocalCache() : F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
  });
  const cofre = criarCofre(async (sufixo, corpo) => {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/(default)/documents${sufixo}`, {
      method: corpo ? 'POST' : 'GET', body: corpo && JSON.stringify(corpo),
      headers: { Authorization: `Bearer ${await auth.currentUser.getIdToken()}` },
    });
    if (!r.ok) throw Object.assign(new Error(r.status === 429 ? 'cota' : `firestore-${r.status}`), { status: r.status });
    return r.json();
  }, config.projectId);
  const docs = s => s.docs.map(d => ({ ...d.data(), id: d.id }));

  // Duas consultas (compartilhadas + minhas): as regras só aceitam consultas que não alcancem viagem privada alheia.
  function ouvirVisiveis(colecao, uid, cb, erro) {
    const partes = [null, null];
    const junta = (i, s) => {
      partes[i] = { itens: docs(s), cache: s.metadata.fromCache };
      if (!partes[0] || !partes[1]) return;
      const m = new Map([...partes[0].itens, ...partes[1].itens].map(x => [x.id, x]));
      cb([...m.values()], partes[0].cache || partes[1].cache);
    };
    const c = F.collection(bd, colecao), op = { includeMetadataChanges: true };
    const a = F.onSnapshot(F.query(c, F.where('visibilidade', '==', 'compartilhada')), op, s => junta(0, s), erro);
    const b = F.onSnapshot(F.query(c, F.where('dono', '==', uid)), op, s => junta(1, s), erro);
    return () => { a(); b(); };
  }

  return {
    aoEntrar: cb => A.onAuthStateChanged(auth, u => { soltar?.(); soltar = null; cb(u && { uid: u.uid, email: u.email }); }),
    entrar: (e, s) => A.signInWithEmailAndPassword(auth, e, s),
    redefinir: e => A.sendPasswordResetEmail(auth, e),
    async sair() {
      await A.signOut(auth);
      await F.terminate(bd);
      await F.clearIndexedDbPersistence(bd).catch(() => {});
    },
    ouvirMembro: (uid, cb, erro) => F.onSnapshot(F.doc(bd, 'membros', uid), s => cb(s.exists() ? s.data() : null, s.metadata.fromCache), erro),
    ouvirFamilia: (cb, erro) => F.onSnapshot(F.doc(bd, 'familia', 'config'), s => cb(s.exists() ? s.data() : null), erro),
    salvarFamilia: d => F.setDoc(F.doc(bd, 'familia', 'config'), d, { merge: true }),
    ouvirViagens: (uid, cb, erro) => ouvirVisiveis('viagens', uid, cb, erro),
    ouvirModelos: (uid, cb, erro) => ouvirVisiveis('modelos', uid, cb, erro),
    ouvirLugares: (uid, cb, erro) => ouvirVisiveis('lugares', uid, cb, erro),
    salvarLugar: (id, d) => F.setDoc(F.doc(bd, 'lugares', id), d, { merge: true }),
    apagarLugar: id => F.deleteDoc(F.doc(bd, 'lugares', id)),
    ouvirPostais: (uid, cb, erro) => ouvirVisiveis('postais', uid, cb, erro),
    criarPostal: (id, d) => F.setDoc(F.doc(bd, 'postais', id), d),
    apagarPostal: id => F.deleteDoc(F.doc(bd, 'postais', id)),
    ouvirItens: (vid, cb, erro) => F.onSnapshot(F.collection(bd, 'viagens', vid, 'itens'), s => cb(docs(s)), erro),
    novoId: () => F.doc(F.collection(bd, 'viagens')).id,
    salvarViagem: (id, d) => F.setDoc(F.doc(bd, 'viagens', id), d, { merge: true }),
    apagarViagem: id => F.deleteDoc(F.doc(bd, 'viagens', id)),
    salvarItem: (vid, id, d) => F.setDoc(F.doc(bd, 'viagens', vid, 'itens', id), d, { merge: true }),
    apagarItem: (vid, id) => F.deleteDoc(F.doc(bd, 'viagens', vid, 'itens', id)),
    salvarModelo: (id, d) => F.setDoc(F.doc(bd, 'modelos', id), d),
    apagarModelo: id => F.deleteDoc(F.doc(bd, 'modelos', id)),
    ...cofre, // enviar, baixar, apagarArquivo, espaco
  };
}
