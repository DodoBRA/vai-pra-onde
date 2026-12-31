// Configuração pública do app.
// A config do Firebase NÃO é senha: quem protege os dados são as regras em firebase/.
export const FIREBASE = {
  apiKey: 'AIzaSyBRqqMnWWDDsPQYsMMe3-hDQeI23d0iH0M',
  authDomain: 'vai-pra-onde-a34e5.firebaseapp.com',
  projectId: 'vai-pra-onde-a34e5',
  storageBucket: 'vai-pra-onde-a34e5.firebasestorage.app',
  messagingSenderId: '1001402789812',
  appId: '1:1001402789812:web:e21ff17bc5fea1d6a60ce1',
};

// Abertura em vídeo: coloque o arquivo em img/ e escreva o caminho, ex.: 'img/abertura.mp4'.
// Vídeo curto, sem som, quadrado (1:1). Enquanto carrega, aparece a imagem atual.
export const SPLASH_VIDEO = null;

// Tempo mínimo da abertura na tela, em milissegundos.
export const SPLASH_MINIMO = 1100;

// Fuso de casa, para o Modo Embarque comparar com a hora do destino.
export const FUSO_CASA = 'America/Sao_Paulo';
