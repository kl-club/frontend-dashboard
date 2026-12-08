// Funções puras dos prêmios do KL CLUB (recompensas): formatação, validação do formulário, filtros.
// As regras de validação espelham as do backend (RecompensaRequestDTO).

export const PONTOS_MINIMO = 1
export const PONTOS_MAXIMO = 100000

export const FILTRO_STATUS = Object.freeze({
  TODOS: 'todos',
  ATIVOS: 'ativos',
  INATIVOS: 'inativos',
})

export const ROTULO_FILTRO_STATUS = Object.freeze({
  [FILTRO_STATUS.TODOS]: 'Todos',
  [FILTRO_STATUS.ATIVOS]: 'Ativos no totem',
  [FILTRO_STATUS.INATIVOS]: 'Inativos',
})

/** 10 → "#PRM-010"; 1234 → "#PRM-1234". */
export function formatarCodigoRecompensa(id) {
  return `#PRM-${String(id).padStart(3, '0')}`
}

/** 8 → "08" (o cartão de destaque usa dois dígitos, como no design). */
export function doisDigitos(n) {
  return String(n).padStart(2, '0')
}

export function rotuloStatusPremio(ativo) {
  return ativo ? 'Ativo no Totem' : 'Inativo / Oculto'
}

// ---------------------------------------------------------------- formulário

export const FORMULARIO_PREMIO_VAZIO = Object.freeze({ idProduto: '', pontos: '', ativo: true })

export function premioParaFormulario(recompensa) {
  return {
    idProduto: String(recompensa.produto?.idProduto ?? ''),
    pontos: String(recompensa.pontosNecessarios ?? ''),
    ativo: recompensa.ativo !== false,
  }
}

/** Valida o formulário. Devolve { erros, corpo }: `corpo` só existe quando não há erros. */
export function validarPremio({ idProduto, pontos }) {
  const erros = {}
  if (idProduto === '' || idProduto == null) erros.idProduto = 'Escolha o produto do prêmio.'

  const texto = String(pontos ?? '').trim()
  let valor = null
  if (!texto) {
    erros.pontosNecessarios = 'Informe o custo em pontos.'
  } else if (!/^\d+$/.test(texto)) {
    erros.pontosNecessarios = 'Use apenas números inteiros.'
  } else {
    valor = Number(texto)
    if (valor < PONTOS_MINIMO) erros.pontosNecessarios = `O custo deve ser no mínimo ${PONTOS_MINIMO} ponto.`
    else if (valor > PONTOS_MAXIMO) erros.pontosNecessarios = `O custo deve ser no máximo ${PONTOS_MAXIMO.toLocaleString('pt-BR')} pontos.`
  }

  if (Object.keys(erros).length > 0) return { erros, corpo: null }
  return { erros, corpo: { idProduto: Number(idProduto), pontosNecessarios: valor } }
}

/**
 * Produtos que podem receber um prêmio: os que ainda não têm recompensa. Na edição, o produto da própria
 * recompensa continua na lista. Ordem alfabética.
 */
export function produtosParaPremio(produtos, recompensas, atual = null) {
  const comPremio = new Set((recompensas ?? []).map((r) => r.produto?.idProduto))
  if (atual?.produto) comPremio.delete(atual.produto.idProduto)
  return (produtos ?? [])
    .filter((p) => !comPremio.has(p.idProduto))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

// --------------------------------------------------------- busca e filtros

function semAcento(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/** Categorias (únicas) presentes nos prêmios, em ordem alfabética: [{ idCategoria, nome, quantidade }]. */
export function categoriasDosPremios(recompensas) {
  const mapa = new Map()
  for (const r of recompensas) {
    const c = r.produto?.categoria
    if (!c) continue
    const atual = mapa.get(c.idCategoria) ?? { idCategoria: c.idCategoria, nome: c.nome, quantidade: 0 }
    atual.quantidade += 1
    mapa.set(c.idCategoria, atual)
  }
  return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

/**
 * Aplica busca, status e categoria. A busca casa com o nome do produto, a categoria (sem acento) ou o código:
 * "#PRM-010", "PRM10" e "10" buscam a recompensa de id 10.
 */
export function filtrarPremios(recompensas, { busca = '', status = FILTRO_STATUS.TODOS, idCategoria = '' } = {}) {
  const texto = String(busca).trim()
  const codigo = texto.match(/^#?\s*(?:prm\s*-?\s*)?(\d+)$/i)
  const termo = semAcento(texto)

  return recompensas.filter((r) => {
    if (status === FILTRO_STATUS.ATIVOS && !r.ativo) return false
    if (status === FILTRO_STATUS.INATIVOS && r.ativo) return false
    if (idCategoria !== '' && String(r.produto?.categoria?.idCategoria) !== String(idCategoria)) return false
    if (!texto) return true
    if (codigo && String(r.idRecompensa) === String(Number(codigo[1]))) return true
    return semAcento(r.produto?.nome).includes(termo) || semAcento(r.produto?.categoria?.nome).includes(termo)
  })
}
