import httpClient from '../api/httpClient.js'

// Prêmios do KL CLUB = recompensas (/recompensas): um produto que o cliente leva de graça gastando pontos.
//
// Recompensa: { idRecompensa, produto: { idProduto, nome, descricao, preco, imagem, disponibilidade,
//   categoria: { idCategoria, nome, ativo }, ... }, pontosNecessarios, ativo }
//
// A API não pagina e não exclui: GET /recompensas devolve todas (ordenadas por pontos, do menor ao maior)
// e o status muda só por PATCH /recompensas/{id}/ativo.

export async function listarRecompensas(signal) {
  const { data } = await httpClient.get('/recompensas', { signal })
  return Array.isArray(data) ? data : []
}

/** Corpo de POST/PUT: { idProduto, pontosNecessarios }. A recompensa nasce ativa. */
export async function criarRecompensa(corpo) {
  const { data } = await httpClient.post('/recompensas', corpo)
  return data
}

export async function atualizarRecompensa(id, corpo) {
  const { data } = await httpClient.put(`/recompensas/${id}`, corpo)
  return data
}

export async function alterarAtivo(id, ativo) {
  const { data } = await httpClient.patch(`/recompensas/${id}/ativo`, { ativo })
  return data
}
