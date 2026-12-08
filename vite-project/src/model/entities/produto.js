// Funções puras do Produto/Categoria (cardápio): formatação, validação do formulário, filtros e paginação.
// Não conhecem React nem HTTP. As regras de validação espelham as do backend (ProdutoRequestDTO e
// CategoriaRequestDTO), para o formulário avisar antes de enviar.

const TRACO = '—'

export const LIMITE_NOME = 100
export const LIMITE_TEXTO = 21845
export const LIMITE_IMAGEM = 500
export const MAX_DIGITOS_INTEIROS_PRECO = 8

export const FILTRO_DISPONIBILIDADE = Object.freeze({
  TODOS: 'todos',
  DISPONIVEIS: 'disponiveis',
  INDISPONIVEIS: 'indisponiveis',
})

export const ROTULO_FILTRO_DISPONIBILIDADE = Object.freeze({
  [FILTRO_DISPONIBILIDADE.TODOS]: 'Todos',
  [FILTRO_DISPONIBILIDADE.DISPONIVEIS]: 'Disponíveis',
  [FILTRO_DISPONIBILIDADE.INDISPONIVEIS]: 'Indisponíveis',
})

function ehNumero(valor) {
  return typeof valor === 'number' && Number.isFinite(valor)
}

// ---------------------------------------------------------------- formatação

/** 1 → "#PRD-01"; 128 → "#PRD-128". */
export function formatarCodigoProduto(id) {
  return `#PRD-${String(id).padStart(2, '0')}`
}

/** 9.5 → "9,50" (valor para o campo de preço, sem "R$"). */
export function precoParaCampo(preco) {
  return ehNumero(Number(preco)) && preco !== null && preco !== '' ? Number(preco).toFixed(2).replace('.', ',') : ''
}

export function rotuloDisponibilidade(disponivel) {
  return disponivel ? 'Ativo' : 'Indisponível'
}

/** Descrição curta da linha: a descrição ou, na falta dela, os ingredientes. */
export function resumoProduto(produto) {
  return (produto?.descricao || produto?.ingredientes || '').trim() || TRACO
}

// ---------------------------------------------------------------- formulário

export const FORMULARIO_VAZIO = Object.freeze({
  nome: '',
  idCategoria: '',
  preco: '',
  pontuacao: '',
  disponibilidade: true,
  imagem: '',
  descricao: '',
  ingredientes: '',
})

/** Produto da API → valores do formulário (texto, como o usuário digita). */
export function produtoParaFormulario(produto) {
  return {
    nome: produto.nome ?? '',
    idCategoria: produto.categoria?.idCategoria != null ? String(produto.categoria.idCategoria) : '',
    preco: precoParaCampo(produto.preco),
    pontuacao: produto.pontuacao != null ? String(produto.pontuacao) : '',
    disponibilidade: produto.disponibilidade !== false,
    imagem: produto.imagem ?? '',
    descricao: produto.descricao ?? '',
    ingredientes: produto.ingredientes ?? '',
  }
}

/**
 * "42,90" / "42.9" / "1.234,50" → 42.9 / 42.9 / 1234.5. Texto inválido → null.
 * Aceita no máximo 2 casas decimais e 8 dígitos inteiros (como o backend).
 */
export function lerPreco(texto) {
  const bruto = String(texto ?? '').trim().replace(/\s/g, '')
  if (!bruto) return null
  const normalizado = bruto.includes(',') ? bruto.replace(/\./g, '').replace(',', '.') : bruto
  const padrao = new RegExp(`^\\d{1,${MAX_DIGITOS_INTEIROS_PRECO}}(\\.\\d{1,2})?$`)
  return padrao.test(normalizado) ? Number(normalizado) : null
}

/**
 * Valida o formulário do produto. Devolve `{ erros, corpo }`: `erros` mapeia campo → mensagem (vazio se
 * tudo certo) e `corpo` é o que vai no POST/PUT (só preenchido sem erros).
 * Os nomes dos campos são os mesmos do backend (idCategoria, nome, preco, pontuacao, imagem...).
 */
export function validarProduto(valores) {
  const erros = {}
  const nome = valores.nome.trim()
  const descricao = valores.descricao.trim()
  const ingredientes = valores.ingredientes.trim()
  const imagem = valores.imagem.trim()

  if (!nome) erros.nome = 'Informe o nome do prato.'
  else if (nome.length > LIMITE_NOME) erros.nome = `O nome deve ter no máximo ${LIMITE_NOME} caracteres.`

  if (!valores.idCategoria) erros.idCategoria = 'Escolha uma categoria.'

  const preco = lerPreco(valores.preco)
  if (!String(valores.preco).trim()) erros.preco = 'Informe o preço.'
  else if (preco === null) erros.preco = 'Use um valor como 42,90 (até 2 casas decimais).'
  else if (preco <= 0) erros.preco = 'O preço deve ser maior que zero.'

  const textoPontos = String(valores.pontuacao).trim()
  if (!textoPontos) erros.pontuacao = 'Informe os pontos.'
  else if (!/^\d+$/.test(textoPontos) || Number(textoPontos) > 2_147_483_647) erros.pontuacao = 'Use um número inteiro, zero ou maior.'

  if (imagem.length > LIMITE_IMAGEM) erros.imagem = `O link deve ter no máximo ${LIMITE_IMAGEM} caracteres.`
  if (descricao.length > LIMITE_TEXTO) erros.descricao = `A descrição deve ter no máximo ${LIMITE_TEXTO} caracteres.`
  if (ingredientes.length > LIMITE_TEXTO) erros.ingredientes = `Os ingredientes devem ter no máximo ${LIMITE_TEXTO} caracteres.`

  if (Object.keys(erros).length > 0) return { erros, corpo: null }

  return {
    erros,
    corpo: {
      idCategoria: Number(valores.idCategoria),
      nome,
      descricao: descricao || null,
      ingredientes: ingredientes || null,
      preco,
      pontuacao: Number(textoPontos),
      imagem: imagem || null,
    },
  }
}

/** Valida o nome da categoria (obrigatório, até 100 caracteres). Devolve a mensagem ou null. */
export function validarNomeCategoria(nome) {
  const texto = String(nome ?? '').trim()
  if (!texto) return 'Informe o nome da categoria.'
  if (texto.length > LIMITE_NOME) return `O nome deve ter no máximo ${LIMITE_NOME} caracteres.`
  return null
}

// --------------------------------------------------------- busca e filtros

function semAcento(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/** Produtos por categoria: { [idCategoria]: quantidade }. */
export function contarPorCategoria(produtos) {
  const contagem = {}
  for (const p of produtos) {
    const id = p.categoria?.idCategoria
    if (id != null) contagem[id] = (contagem[id] ?? 0) + 1
  }
  return contagem
}

/**
 * Aplica busca, categoria e disponibilidade. A busca casa com nome/descrição (sem acento) ou com o código:
 * "#PRD-01", "PRD01" e "1" buscam o produto de id 1.
 */
export function filtrarProdutos(produtos, { busca = '', idCategoria = '', disponibilidade = FILTRO_DISPONIBILIDADE.TODOS } = {}) {
  const texto = String(busca).trim()
  const codigo = texto.match(/^#?\s*(?:prd\s*-?\s*)?(\d+)$/i)
  const termo = semAcento(texto)

  return produtos.filter((p) => {
    if (idCategoria !== '' && String(p.categoria?.idCategoria) !== String(idCategoria)) return false
    if (disponibilidade === FILTRO_DISPONIBILIDADE.DISPONIVEIS && !p.disponibilidade) return false
    if (disponibilidade === FILTRO_DISPONIBILIDADE.INDISPONIVEIS && p.disponibilidade) return false
    if (!texto) return true
    if (codigo && String(p.idProduto) === String(Number(codigo[1]))) return true
    return semAcento(p.nome).includes(termo) || semAcento(p.descricao).includes(termo)
  })
}

/** Fatia a lista no envelope usado pelas outras tabelas: { conteudo, pagina, tamanho, total, totalPaginas }. */
export function paginar(lista, pagina, tamanho) {
  const total = lista.length
  const totalPaginas = Math.max(1, Math.ceil(total / tamanho))
  const atual = Math.min(Math.max(1, pagina), totalPaginas)
  const inicio = (atual - 1) * tamanho
  return { conteudo: lista.slice(inicio, inicio + tamanho), pagina: atual, tamanho, total, totalPaginas }
}
