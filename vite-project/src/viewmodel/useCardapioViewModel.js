import { useCallback, useEffect, useMemo, useState } from 'react'
import { MENSAGEM_SEM_CONEXAO } from '../model/api/httpClient.js'
import {
  FILTRO_DISPONIBILIDADE,
  contarPorCategoria,
  filtrarProdutos,
  formatarCodigoProduto,
  paginar,
} from '../model/entities/produto.js'
import * as cardapioService from '../model/services/cardapioService.js'
import { estadoDoBloco, useBloco } from './useBloco.js'

export const TAMANHO_PAGINA_CARDAPIO = 10

const CODIGO_NOME_PRODUTO_EXISTENTE = 'PRODUTO_NOME_EXISTENTE'
const CODIGO_NOME_CATEGORIA_EXISTENTE = 'CATEGORIA_NOME_EXISTENTE'

/** Resultado de uma tentativa de salvar: { ok: true } ou { ok: false, campos, mensagem }. */
const SUCESSO = Object.freeze({ ok: true })

function falha(erro, campos = {}) {
  const semConexao = erro?.status === undefined
  return { ok: false, campos, mensagem: semConexao ? MENSAGEM_SEM_CONEXAO : erro.message }
}

/** Erros de validação da API ({ campo: mensagem }) viram erros de campo; os demais, mensagem geral. */
function erroDeProduto(erro) {
  if (erro?.codigo === CODIGO_NOME_PRODUTO_EXISTENTE) {
    return { ok: false, campos: { nome: 'Já existe um produto com esse nome.' }, mensagem: null }
  }
  if (erro?.status === 400 && erro.erros && typeof erro.erros === 'object') {
    return { ok: false, campos: erro.erros, mensagem: null }
  }
  return falha(erro)
}

/**
 * ViewModel do Cardápio. Dois blocos (produtos e categorias) vindos da API; busca, filtros e paginação
 * são calculados aqui sobre a lista completa. As mutações atualizam a lista local com a resposta da API.
 */
export function useCardapioViewModel() {
  const produtos = useBloco((signal) => cardapioService.listarProdutos(signal))
  const categorias = useBloco((signal) => cardapioService.listarCategorias(signal))
  const { carregar: carregarProdutos, definirDados: definirProdutos } = produtos
  const { carregar: carregarCategorias, definirDados: definirCategorias } = categorias

  const [busca, setBusca] = useState('')
  const [idCategoria, setIdCategoria] = useState('')
  const [disponibilidade, setDisponibilidade] = useState(FILTRO_DISPONIBILIDADE.TODOS)
  const [pagina, setPagina] = useState(1)
  const [aviso, setAviso] = useState(null) // { tipo: 'sucesso' | 'erro', mensagem, chave } | null
  const [alternandoId, setAlternandoId] = useState(null)

  useEffect(() => {
    carregarProdutos()
    carregarCategorias()
  }, [carregarProdutos, carregarCategorias])

  const todos = produtos.data
  const filtrados = useMemo(
    () => (todos ? filtrarProdutos(todos, { busca, idCategoria, disponibilidade }) : null),
    [todos, busca, idCategoria, disponibilidade],
  )
  const envelope = useMemo(
    () => (filtrados ? paginar(filtrados, pagina, TAMANHO_PAGINA_CARDAPIO) : null),
    [filtrados, pagina],
  )
  const contagemPorCategoria = useMemo(() => (todos ? contarPorCategoria(todos) : {}), [todos])

  const avisar = useCallback((tipo, mensagem) => setAviso({ tipo, mensagem, chave: Date.now() }), [])
  const fecharAviso = useCallback(() => setAviso(null), [])

  const voltarParaPrimeira = useCallback((definir) => (valor) => {
    definir(valor)
    setPagina(1)
  }, [])

  const definirBusca = useMemo(() => voltarParaPrimeira(setBusca), [voltarParaPrimeira])
  const definirCategoriaFiltro = useMemo(() => voltarParaPrimeira(setIdCategoria), [voltarParaPrimeira])
  const definirDisponibilidadeFiltro = useMemo(() => voltarParaPrimeira(setDisponibilidade), [voltarParaPrimeira])

  const limparFiltros = useCallback(() => {
    setBusca('')
    setIdCategoria('')
    setDisponibilidade(FILTRO_DISPONIBILIDADE.TODOS)
    setPagina(1)
  }, [])

  const totalPaginas = envelope?.totalPaginas ?? 1
  const irParaPagina = useCallback(
    (n) => setPagina(Math.min(Math.max(1, n), Math.max(1, totalPaginas))),
    [totalPaginas],
  )

  const atualizar = useCallback(() => {
    carregarProdutos()
    carregarCategorias()
  }, [carregarProdutos, carregarCategorias])

  /** Troca o produto na lista local pelo devolvido pela API (ou o acrescenta, se for novo). */
  const guardarProduto = useCallback(
    (salvo) => {
      definirProdutos((lista) => {
        const atual = lista ?? []
        return atual.some((p) => p.idProduto === salvo.idProduto)
          ? atual.map((p) => (p.idProduto === salvo.idProduto ? salvo : p))
          : [...atual, salvo]
      })
    },
    [definirProdutos],
  )

  /** Liga/desliga a disponibilidade de um produto (o toggle da tabela). */
  const alternarDisponibilidade = useCallback(
    async (produto) => {
      if (alternandoId !== null) return
      setAlternandoId(produto.idProduto)
      try {
        const atualizado = await cardapioService.alterarDisponibilidade(produto.idProduto, !produto.disponibilidade)
        guardarProduto(atualizado)
        avisar(
          'sucesso',
          `${formatarCodigoProduto(atualizado.idProduto)} ${atualizado.nome} agora está ${atualizado.disponibilidade ? 'disponível' : 'indisponível'}.`,
        )
      } catch (erro) {
        avisar('erro', falha(erro).mensagem)
        if (erro?.status === 404) carregarProdutos()
      } finally {
        setAlternandoId(null)
      }
    },
    [alternandoId, guardarProduto, avisar, carregarProdutos],
  )

  /**
   * Cria (sem `idProduto`) ou atualiza um produto. `corpo` é o resultado de `validarProduto`;
   * `disponibilidade` vai à parte porque o POST/PUT da API não aceita esse campo.
   */
  const salvarProduto = useCallback(
    async ({ idProduto, corpo, disponibilidade: desejada }) => {
      const edicao = idProduto != null
      let salvo
      try {
        salvo = edicao
          ? await cardapioService.atualizarProduto(idProduto, corpo)
          : await cardapioService.criarProduto(corpo)
      } catch (erro) {
        if (erro?.codigo === 'PRODUTO_NAO_ENCONTRADO' || erro?.codigo === 'CATEGORIA_NAO_ENCONTRADA') {
          carregarProdutos()
          carregarCategorias()
        }
        return erroDeProduto(erro)
      }

      guardarProduto(salvo)

      if (salvo.disponibilidade !== desejada) {
        try {
          salvo = await cardapioService.alterarDisponibilidade(salvo.idProduto, desejada)
          guardarProduto(salvo)
        } catch (erro) {
          avisar(
            'erro',
            `${edicao ? 'Alterações salvas' : 'Produto cadastrado'}, mas não foi possível mudar a disponibilidade: ${falha(erro).mensagem}`,
          )
          return SUCESSO
        }
      }

      avisar('sucesso', edicao ? `Produto "${salvo.nome}" atualizado.` : `Produto "${salvo.nome}" cadastrado.`)
      return SUCESSO
    },
    [guardarProduto, avisar, carregarProdutos, carregarCategorias],
  )

  /** Cria uma categoria nova (ativa). Devolve { ok: true, categoria } ou { ok: false, mensagem }. */
  const criarCategoria = useCallback(
    async (nome) => {
      try {
        const criada = await cardapioService.criarCategoria(nome)
        definirCategorias((lista) => [...(lista ?? []), criada])
        avisar('sucesso', `Categoria "${criada.nome}" criada.`)
        return { ok: true, categoria: criada }
      } catch (erro) {
        if (erro?.codigo === CODIGO_NOME_CATEGORIA_EXISTENTE) {
          return { ok: false, mensagem: 'Já existe uma categoria com esse nome.' }
        }
        if (erro?.status === 400 && erro.erros?.nome) return { ok: false, mensagem: erro.erros.nome }
        return { ok: false, mensagem: falha(erro).mensagem }
      }
    },
    [definirCategorias, avisar],
  )

  const filtrosAtivos = (idCategoria !== '' ? 1 : 0) + (disponibilidade !== FILTRO_DISPONIBILIDADE.TODOS ? 1 : 0)

  return {
    produtos: { ...estadoDoBloco(produtos), data: envelope },
    totalProdutos: todos?.length ?? null,
    categorias: estadoDoBloco(categorias),
    contagemPorCategoria,
    busca,
    definirBusca,
    idCategoria,
    definirCategoriaFiltro,
    disponibilidade,
    definirDisponibilidadeFiltro,
    filtrosAtivos,
    algumFiltro: filtrosAtivos > 0 || busca.trim() !== '',
    limparFiltros,
    irParaPagina,
    atualizar,
    atualizando: produtos.recarregando || categorias.recarregando,
    recarregarProdutos: carregarProdutos,
    alternandoId,
    alternarDisponibilidade,
    salvarProduto,
    criarCategoria,
    aviso,
    fecharAviso,
  }
}
