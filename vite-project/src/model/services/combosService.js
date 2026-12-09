import httpClient from '../api/httpClient.js'

// Combos (/combos): pacote de produtos com nome, preço e pontos próprios, definidos pelo admin.
//
// Combo: { idCombo, nome, descricao, imagem, categoria: { idCategoria, nome, ativo }, preco, pontuacao, ativo,
//   disponivel, produtos: [{ produto: { idProduto, nome, preco, pontuacao, disponibilidade, ... }, quantidade }] }
//
// `disponivel` vem da API: true só com o combo ativo e todos os produtos disponíveis.
// A API não pagina e não exclui: GET /combos devolve todos (ordenados por nome) e o status muda só por
// PATCH /combos/{id}/ativo.

export async function listarCombos(signal) {
  const { data } = await httpClient.get('/combos', { signal })
  return Array.isArray(data) ? data : []
}

/**
 * Corpo de POST/PUT: { nome, idCategoria, preco, pontuacao, descricao, imagem, produtos: [{ idProduto, quantidade }] }.
 * O combo nasce ativo; o PUT não muda o status.
 */
export async function criarCombo(corpo) {
  const { data } = await httpClient.post('/combos', corpo)
  return data
}

export async function atualizarCombo(id, corpo) {
  const { data } = await httpClient.put(`/combos/${id}`, corpo)
  return data
}

export async function alterarAtivo(id, ativo) {
  const { data } = await httpClient.patch(`/combos/${id}/ativo`, { ativo })
  return data
}
