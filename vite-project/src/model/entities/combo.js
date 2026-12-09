// Funções puras da tela de Combos: formatação, validação do formulário (espelha o ComboRequestDTO), referência
// de preço avulso, busca e filtros.
import { LIMITE_IMAGEM, LIMITE_NOME, LIMITE_TEXTO, lerPreco, precoParaCampo } from './produto.js'

export const MAX_PRODUTOS_COMBO = 50
export const QUANTIDADE_MAXIMA = 99
export const UNIDADES_MINIMAS = 2

export const FILTRO_STATUS_COMBO = Object.freeze({
  TODOS: 'todos',
  ATIVOS: 'ativos',
  INATIVOS: 'inativos',
})

export const ROTULO_FILTRO_STATUS_COMBO = Object.freeze({
  [FILTRO_STATUS_COMBO.TODOS]: 'Todos',
  [FILTRO_STATUS_COMBO.ATIVOS]: 'Ativos',
  [FILTRO_STATUS_COMBO.INATIVOS]: 'Inativos',
})

export const FILTRO_VENDA = Object.freeze({
  TODOS: 'todos',
  DISPONIVEIS: 'disponiveis',
  INDISPONIVEIS: 'indisponiveis',
})

export const ROTULO_FILTRO_VENDA = Object.freeze({
  [FILTRO_VENDA.TODOS]: 'Todos',
  [FILTRO_VENDA.DISPONIVEIS]: 'Vendendo no totem',
  [FILTRO_VENDA.INDISPONIVEIS]: 'Fora do totem',
})

/** 1 → "#CMB-001"; 1234 → "#CMB-1234". */
export function formatarCodigoCombo(id) {
  return `#CMB-${String(id).padStart(3, '0')}`
}

export function rotuloStatusCombo(ativo) {
  return ativo ? 'Ativo no Totem' : 'Inativo / Oculto'
}

/** Composição do combo da API → "2× Espresso + 1× Pão de Queijo". */
export function descreverComposicao(combo) {
  return (combo?.produtos ?? [])
    .map((cp) => `${cp.quantidade}× ${cp.produto?.nome ?? ''}`.trim())
    .join(' + ')
}

/** Nomes dos produtos indisponíveis no cardápio, que impedem a venda do combo. */
export function produtosQueBloqueiam(combo) {
  return (combo?.produtos ?? []).filter((cp) => cp.produto && cp.produto.disponibilidade === false).map((cp) => cp.produto.nome)
}

/** Texto do aviso do cartão para um combo que não está à venda, ou null quando ele está vendendo. */
export function motivoForaDoTotem(combo) {
  if (!combo || combo.disponivel) return null
  if (!combo.ativo) return null // o selo "Inativo" já explica
  const nomes = produtosQueBloqueiam(combo)
  if (nomes.length === 0) return 'Fora do totem.'
  const lista = nomes.join(', ')
  return nomes.length === 1
    ? `Fora do totem: ${lista} está indisponível no cardápio.`
    : `Fora do totem: ${lista} estão indisponíveis no cardápio.`
}

function semAcento(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/** Categoria ativa chamada "Combos" (sem diferenciar acento e maiúsculas), para pré-selecionar no cadastro. */
export function categoriaPadraoCombo(categorias) {
  return (categorias ?? []).find((c) => c.ativo !== false && semAcento(c.nome).trim() === 'combos') ?? null
}

// ---------------------------------------------------------------- formulário

let proximaChave = 0
/** Linha da composição no formulário: `chave` só serve para o React (linhas podem ser removidas). */
export function novaLinha(idProduto = '', quantidade = '1') {
  proximaChave += 1
  return { chave: `linha-${proximaChave}`, idProduto: String(idProduto), quantidade: String(quantidade) }
}

export function formularioComboVazio(categorias) {
  const padrao = categoriaPadraoCombo(categorias)
  return {
    nome: '',
    idCategoria: padrao ? String(padrao.idCategoria) : '',
    preco: '',
    pontuacao: '',
    descricao: '',
    imagem: '',
    ativo: true,
    linhas: [novaLinha()],
  }
}

/** Combo da API → valores do formulário (texto, como o usuário digita). */
export function comboParaFormulario(combo) {
  const linhas = (combo.produtos ?? []).map((cp) => novaLinha(cp.produto?.idProduto ?? '', cp.quantidade ?? 1))
  return {
    nome: combo.nome ?? '',
    idCategoria: combo.categoria?.idCategoria != null ? String(combo.categoria.idCategoria) : '',
    preco: precoParaCampo(combo.preco),
    pontuacao: combo.pontuacao != null ? String(combo.pontuacao) : '',
    descricao: combo.descricao ?? '',
    imagem: combo.imagem ?? '',
    ativo: combo.ativo !== false,
    linhas: linhas.length > 0 ? linhas : [novaLinha()],
  }
}

function quantidadeDaLinha(linha) {
  const texto = String(linha.quantidade ?? '').trim()
  return /^\d+$/.test(texto) ? Number(texto) : null
}

/** Total de unidades das linhas com quantidade válida. */
export function contarUnidades(linhas) {
  return (linhas ?? []).reduce((soma, l) => soma + (quantidadeDaLinha(l) ?? 0), 0)
}

/**
 * Valida o formulário do combo. Devolve `{ erros, corpo }`: `erros` mapeia campo → mensagem (`linhas` mapeia a
 * chave de cada linha → mensagem; `produtos` é o erro geral da composição) e `corpo` é o que vai no POST/PUT
 * (só preenchido sem erros). Mesmas regras do backend: até 50 produtos, cada um uma vez, quantidade de 1 a 99 e
 * pelo menos 2 unidades no total.
 */
export function validarCombo(valores) {
  const erros = {}
  const nome = valores.nome.trim()
  const descricao = valores.descricao.trim()
  const imagem = valores.imagem.trim()

  if (!nome) erros.nome = 'Informe o nome do combo.'
  else if (nome.length > LIMITE_NOME) erros.nome = `O nome deve ter no máximo ${LIMITE_NOME} caracteres.`

  if (!valores.idCategoria) erros.idCategoria = 'Escolha uma categoria.'

  const preco = lerPreco(valores.preco)
  if (!String(valores.preco).trim()) erros.preco = 'Informe o preço.'
  else if (preco === null) erros.preco = 'Use um valor como 19,90 (até 2 casas decimais).'
  else if (preco <= 0) erros.preco = 'O preço deve ser maior que zero.'

  const textoPontos = String(valores.pontuacao).trim()
  if (!textoPontos) erros.pontuacao = 'Informe os pontos.'
  else if (!/^\d+$/.test(textoPontos) || Number(textoPontos) > 2_147_483_647) erros.pontuacao = 'Use um número inteiro, zero ou maior.'

  if (imagem.length > LIMITE_IMAGEM) erros.imagem = `O link deve ter no máximo ${LIMITE_IMAGEM} caracteres.`
  if (descricao.length > LIMITE_TEXTO) erros.descricao = `A descrição deve ter no máximo ${LIMITE_TEXTO} caracteres.`

  const linhas = valores.linhas ?? []
  const errosLinhas = {}
  const vistos = new Set()
  for (const linha of linhas) {
    const qtd = quantidadeDaLinha(linha)
    if (!linha.idProduto) errosLinhas[linha.chave] = 'Escolha o produto.'
    else if (vistos.has(linha.idProduto)) errosLinhas[linha.chave] = 'Produto repetido: ajuste a quantidade na outra linha.'
    else if (qtd === null || qtd < 1 || qtd > QUANTIDADE_MAXIMA) errosLinhas[linha.chave] = `Quantidade de 1 a ${QUANTIDADE_MAXIMA}.`
    if (linha.idProduto) vistos.add(linha.idProduto)
  }
  if (Object.keys(errosLinhas).length > 0) erros.linhas = errosLinhas

  if (linhas.length === 0) erros.produtos = 'Adicione os produtos do combo.'
  else if (linhas.length > MAX_PRODUTOS_COMBO) erros.produtos = `O combo pode ter no máximo ${MAX_PRODUTOS_COMBO} produtos.`
  else if (!erros.linhas && contarUnidades(linhas) < UNIDADES_MINIMAS) {
    erros.produtos = `O combo precisa somar pelo menos ${UNIDADES_MINIMAS} unidades (ex.: 2 produtos, ou 1 produto com quantidade 2).`
  }

  if (Object.keys(erros).length > 0) return { erros, corpo: null }

  return {
    erros,
    corpo: {
      nome,
      idCategoria: Number(valores.idCategoria),
      preco,
      pontuacao: Number(textoPontos),
      descricao: descricao || null,
      imagem: imagem || null,
      produtos: linhas.map((l) => ({ idProduto: Number(l.idProduto), quantidade: quantidadeDaLinha(l) })),
    },
  }
}

/**
 * Referência de preço do combo comprado avulso (só informativa; a API não compara): soma de preço × quantidade e
 * de pontos × quantidade das linhas com produto e quantidade válidos. Devolve null sem nenhuma linha completa.
 */
export function referenciaAvulsa(linhas, produtos) {
  const porId = new Map((produtos ?? []).map((p) => [String(p.idProduto), p]))
  let preco = 0
  let pontos = 0
  let completas = 0
  for (const linha of linhas ?? []) {
    const produto = porId.get(String(linha.idProduto))
    const qtd = quantidadeDaLinha(linha)
    if (!produto || !qtd) continue
    completas += 1
    preco += Number(produto.preco ?? 0) * qtd
    pontos += Number(produto.pontuacao ?? 0) * qtd
  }
  if (completas === 0) return null
  return { preco: Math.round(preco * 100) / 100, pontos }
}

/**
 * Economia do cliente em relação ao avulso: { valor, percentual } (positivos quando o combo sai mais barato,
 * negativos quando sai mais caro). Null sem preço do combo ou sem referência.
 */
export function calcularEconomia(precoCombo, avulso) {
  if (precoCombo == null || !avulso || avulso.preco <= 0) return null
  const valor = Math.round((avulso.preco - precoCombo) * 100) / 100
  const percentual = Math.round((valor / avulso.preco) * 100)
  return { valor, percentual }
}

/** Produtos do cardápio para as linhas da composição, em ordem alfabética, sem os já escolhidos em outras linhas. */
export function produtosParaLinha(produtos, linhas, chaveAtual) {
  const usados = new Set((linhas ?? []).filter((l) => l.chave !== chaveAtual && l.idProduto).map((l) => String(l.idProduto)))
  return (produtos ?? [])
    .filter((p) => !usados.has(String(p.idProduto)))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

/** Produtos escolhidos que estão indisponíveis no cardápio (nomes), para o aviso do formulário. */
export function indisponiveisEscolhidos(linhas, produtos) {
  const porId = new Map((produtos ?? []).map((p) => [String(p.idProduto), p]))
  return (linhas ?? [])
    .map((l) => porId.get(String(l.idProduto)))
    .filter((p) => p && p.disponibilidade === false)
    .map((p) => p.nome)
}

// --------------------------------------------------------- busca e filtros

/** Categorias (únicas) presentes nos combos, em ordem alfabética: [{ idCategoria, nome, quantidade }]. */
export function categoriasDosCombos(combos) {
  const mapa = new Map()
  for (const c of combos ?? []) {
    const cat = c.categoria
    if (!cat) continue
    const atual = mapa.get(cat.idCategoria) ?? { idCategoria: cat.idCategoria, nome: cat.nome, quantidade: 0 }
    atual.quantidade += 1
    mapa.set(cat.idCategoria, atual)
  }
  return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

/**
 * Aplica busca, status, venda no totem e categoria. A busca casa com o nome do combo, a categoria, o nome de um
 * produto da composição (sem acento) ou o código: "#CMB-001", "CMB1" e "1" buscam o combo de id 1.
 */
export function filtrarCombos(
  combos,
  { busca = '', status = FILTRO_STATUS_COMBO.TODOS, venda = FILTRO_VENDA.TODOS, idCategoria = '' } = {},
) {
  const texto = String(busca).trim()
  const codigo = texto.match(/^#?\s*(?:cmb\s*-?\s*)?(\d+)$/i)
  const termo = semAcento(texto)

  return (combos ?? []).filter((c) => {
    if (status === FILTRO_STATUS_COMBO.ATIVOS && !c.ativo) return false
    if (status === FILTRO_STATUS_COMBO.INATIVOS && c.ativo) return false
    if (venda === FILTRO_VENDA.DISPONIVEIS && !c.disponivel) return false
    if (venda === FILTRO_VENDA.INDISPONIVEIS && c.disponivel) return false
    if (idCategoria !== '' && String(c.categoria?.idCategoria) !== String(idCategoria)) return false
    if (!texto) return true
    if (codigo && String(c.idCombo) === String(Number(codigo[1]))) return true
    return (
      semAcento(c.nome).includes(termo) ||
      semAcento(c.categoria?.nome).includes(termo) ||
      (c.produtos ?? []).some((cp) => semAcento(cp.produto?.nome).includes(termo))
    )
  })
}

/** Ordem da API (GET /combos): por nome. Usada para manter a lista ordenada depois de criar/editar. */
export function ordenarCombos(combos) {
  return [...combos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.idCombo - b.idCombo)
}
