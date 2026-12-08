import httpClient from '../api/httpClient.js'

// Cardápio: produtos (/produtos) e categorias (/categorias).
//
// Produto: { idProduto, categoria: { idCategoria, nome, ativo }, nome, descricao, ingredientes,
//   preco, pontuacao, imagem, disponibilidade }
// Categoria: { idCategoria, nome, ativo }
//
// A API não pagina: GET /produtos devolve todos os produtos (inclusive os de categoria inativa).

export async function listarProdutos(signal) {
  const { data } = await httpClient.get('/produtos', { signal })
  return Array.isArray(data) ? data : []
}

export async function listarCategorias(signal) {
  const { data } = await httpClient.get('/categorias', { signal })
  return Array.isArray(data) ? data : []
}

/**
 * Corpo aceito por POST /produtos e PUT /produtos/{id}:
 * { idCategoria, nome, descricao, ingredientes, preco, pontuacao, imagem }.
 * A disponibilidade NÃO faz parte dele: use `alterarDisponibilidade`.
 */
export async function criarProduto(corpo) {
  const { data } = await httpClient.post('/produtos', corpo)
  return data
}

export async function atualizarProduto(id, corpo) {
  const { data } = await httpClient.put(`/produtos/${id}`, corpo)
  return data
}

export async function alterarDisponibilidade(id, disponibilidade) {
  const { data } = await httpClient.patch(`/produtos/${id}/disponibilidade`, { disponibilidade })
  return data
}

export async function criarCategoria(nome) {
  const { data } = await httpClient.post('/categorias', { nome })
  return data
}
