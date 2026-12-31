// Modelos de mala que já vêm prontos. "todos" vale para adultos e crianças.
export const MODELOS = [
  { id: 'praia', nome: 'Praia',
    todos: ['Roupa de banho', 'Chinelo', 'Protetor solar', 'Boné ou chapéu', 'Camisetas', 'Shorts', 'Roupa íntima', 'Pijama', 'Escova de dentes', 'Toalha de praia', 'Óculos de sol'],
    adulto: ['Documento com foto', 'Carregador do celular', 'Remédios de uso', 'Repelente', 'Roupa para sair à noite'],
    crianca: ['Certidão ou RG', 'Boia', 'Brinquedos de areia', 'Camiseta com proteção UV', 'Repelente infantil', 'Remédio para febre', 'Lenços umedecidos', 'Bichinho de dormir'] },
  { id: 'trabalho', nome: 'Trabalho',
    todos: ['Roupa íntima', 'Pijama', 'Escova de dentes', 'Casaco leve'],
    adulto: ['Documento com foto', 'Notebook e carregador', 'Carregador do celular', 'Bíblia e anotações', 'Camisas sociais', 'Calças', 'Sapato social', 'Meias', 'Cinto', 'Desodorante', 'Remédios de uso', 'Garrafa de água'],
    crianca: ['Certidão ou RG', 'Brinquedo preferido', 'Lanchinho'] },
  { id: 'cruzeiro', nome: 'Cruzeiro',
    todos: ['Roupa de banho', 'Chinelo', 'Protetor solar', 'Roupa íntima', 'Pijama', 'Escova de dentes', 'Tênis confortável', 'Casaco para o ar-condicionado', 'Roupa para o jantar'],
    adulto: ['RG original ou passaporte', 'Cartão de embarque', 'Etiquetas das malas', 'Remédio para enjoo', 'Traje de gala', 'Cartão de crédito para o bordo', 'Carregador do celular', 'Bolsa para as escalas'],
    crianca: ['Certidão ou RG original', 'Remédio para enjoo infantil', 'Boia', 'Brinquedo preferido', 'Lenços umedecidos'] },
];
export const itensDoModelo = (m, tipoPessoa) => [...(tipoPessoa === 'crianca' ? m.crianca || [] : m.adulto || []), ...(m.todos || [])];
