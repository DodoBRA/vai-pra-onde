const P = {
  casa: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  roteiro: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16M8 14h4M8 17h7"/>',
  mapa: '<path d="m9 5-5 2v12l5-2 6 2 5-2V5l-5 2zM9 5v12M15 7v12"/>',
  mala: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M9 8V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M9 12v4M15 12v4"/>',
  passeio: '<path d="M4 9V7a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2a3 3 0 0 0 0 6v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2a3 3 0 0 0 0-6zM14 6v2M14 11v2M14 16v2"/>',
  docs: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M9 13h6M9 17h4"/>',
  dinheiro: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 15h2"/>',
  diario: '<path d="M5 8h3l1.5-3h5L16 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.2"/>',
  clima: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  pendencias: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  menu: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  voltar: '<path d="m15 5-7 7 7 7"/>',
  seta: '<path d="m9 5 7 7-7 7"/>',
  cadeado: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  pessoas: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19c.5-3.4 3-5 6-5s5.500 1.600 6 5M15.500 5.600a3.200 3.200 0 0 1 0 5.800M17.500 14.500c2 .7 3.200 2.200 3.500 4.500"/>',
  busca: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  lapis: '<path d="m5 19 1-4L16 5l3 3L9 18zM14 7l3 3"/>',
  lixo: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-12"/>',
  navegar: '<path d="m4 11 16-7-7 16-2-7z"/>',
  baixar: '<path d="M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14"/>',
  tocar: '<path d="M8 5.500v13l11-6.500z" fill="currentColor"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 .400l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-6-.400l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
  fechar: '<path d="m6 6 12 12M18 6 6 18"/>',
  ajustes: '<circle cx="12" cy="8.500" r="3.500"/><path d="M5 20c.600-4 3.400-6 7-6s6.400 2 7 6"/>',
  enviar: '<path d="M12 15V4M7.500 8 12 3.500 16.500 8M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5"/>',
  certo: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  aviao: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.500 4 21 3c-1-.500-3 0-4.500 1.500L13 8 4.800 6.200c-.500-.100-.900.100-1.100.500l-.300.500c-.200.500-.100 1 .300 1.300L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.500 5.300c.300.400.800.500 1.300.300l.500-.200c.400-.300.600-.700.500-1.200z"/>',
  carro: '<path d="M4 16v-3.500L6 7.500A2 2 0 0 1 7.900 6h8.200A2 2 0 0 1 18 7.500l2 5V16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4.500 12h15M6 17v2M18 17v2M7.500 14.500h.01M16.500 14.500h.01"/>',
  navio: '<path d="M4 13h16l-2 6H6zM7 13V9h10v4M10 9V5h4v4M3 21c1.500 0 1.500-1 3-1s1.500 1 3 1 1.500-1 3-1 1.500 1 3 1 1.500-1 3-1 1.500 1 3 1"/>',
  onibus: '<rect x="5" y="4" width="14" height="14" rx="3"/><path d="M5 11h14M8 18v2M16 18v2M8.500 14.500h.01M15.500 14.500h.01"/>',
  relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  carimbo: '<path d="M9.500 13 10 9.500a3 3 0 1 1 4 0l.5 3.500H17a2 2 0 0 1 2 2v2H5v-2a2 2 0 0 1 2-2zM5 20h14"/>',
  mundo: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.500 3.500 5.500 3.500 8.500s-1 6-3.500 8.500c-2.500-2.500-3.500-5.500-3.500-8.500s1-6 3.500-8.500z"/>',
  porco: '<path d="M4 12.500C4 9 7.500 7 11.500 7c1 0 2 .100 2.900.400C15.300 6.500 16.500 6 18 6l-.500 2.900c.900.700 1.500 1.500 1.800 2.400H21v4h-2c-.500.900-1.200 1.600-2 2.200V20h-3v-1.300c-.800.200-3.200.200-4 0V20H7v-2.700c-1.800-1.100-3-2.800-3-4.800zM15.500 11.500h.01M9.500 10c1.200-.400 2.400-.400 3.500 0"/>',
  passaporte: '<rect x="5" y="3" width="14" height="18" rx="2.500"/><circle cx="12" cy="10" r="3.500"/><path d="M8.500 10h7M9 17h6"/>',
  postal: '<rect x="3" y="6" width="18" height="13" rx="2.500"/><path d="m4 8 8 6 8-6"/>',
  coracao: '<path d="M12 20c-5-4-8-7-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 13 17 16 12 20z"/>',
  estrela: '<path d="m12 4 2.400 5.100 5.600.700-4.100 3.900 1 5.500L12 16.500 7.100 19.200l1-5.500L4 9.800l5.600-.700z"/>',
  cama: '<path d="M4 18V7M4 15h16v3M20 15v-2a3 3 0 0 0-3-3h-6v5M7.500 12.500h.01"/>',
  salvo: '<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/>',
  imprimir: '<path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2M7 14h10v6H7z"/>',
  troca: '<path d="M5 9h14l-4-4M19 15H5l4 4"/>',
  olho: '<path d="M2.5 12C4.600 8 8 6 12 6s7.400 2 9.500 6c-2.100 4-5.500 6-9.500 6s-7.400-2-9.500-6z"/><circle cx="12" cy="12" r="3"/>',
  olhoFechado: '<path d="M2.500 12C4.600 8 8 6 12 6s7.400 2 9.500 6c-2.100 4-5.500 6-9.500 6s-7.400-2-9.500-6zM4 4l16 16"/><circle cx="12" cy="12" r="3"/>',
  cima: '<path d="m6 15 6-6 6 6"/>', baixo: '<path d="m6 9 6 6 6-6"/>',
  pino: '<path d="M12 21c4.500-4.700 7-8 7-11a7 7 0 0 0-14 0c0 3 2.500 6.300 7 11z"/><circle cx="12" cy="10" r="2.500"/>',
};
export const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
// O mesmo desenho em formato de canvas, para as imagens dos stories e da câmera.
export function caminhos(n) {
  const r = [];
  for (const [, tag, at] of (P[n] || '').matchAll(/<(path|circle|rect)([^>]*)>/g)) {
    const v = k => +(at.match(new RegExp(`(?:^|\\s)${k}="([^"]+)"`))?.[1] || 0);
    if (tag === 'path') r.push(at.match(/d="([^"]+)"/)[1]);
    else if (tag === 'circle') r.push(`M${v('cx') - v('r')} ${v('cy')}a${v('r')} ${v('r')} 0 1 0 ${2 * v('r')} 0a${v('r')} ${v('r')} 0 1 0 ${-2 * v('r')} 0`);
    else { const q = v('rx'), w = v('width') - 2 * q, h = v('height') - 2 * q; r.push(`M${v('x') + q} ${v('y')}h${w}a${q} ${q} 0 0 1 ${q} ${q}v${h}a${q} ${q} 0 0 1 ${-q} ${q}h${-w}a${q} ${q} 0 0 1 ${-q} ${-q}v${-h}a${q} ${q} 0 0 1 ${q} ${-q}z`); }
  }
  return r;
}
