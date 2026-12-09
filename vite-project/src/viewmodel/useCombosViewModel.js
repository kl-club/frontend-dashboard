import { useCallback, useEffect, useMemo, useState } from 'react'
import { MENSAGEM_SEM_CONEXAO } from '../model/api/httpClient.js'
import {
  FILTRO_STATUS_COMBO,
  FILTRO_VENDA,
  categoriasDosCombos,
  filtrarCombos,
  ordenarCombos,
} from '../model/entities/combo.js'
import { paginar } from '../model/entities/produto.js'
import * as cardapioService from '../model/services/cardapioService.js'
import * as combosService from '../model/services/combosService.js'
import { estadoDoBloco, useBloco } from './useBloco.js'

export const TAMANHO_PAGINA_COMBOS = 6

const SUCESSO = Object.freeze({ ok: true })

function falha(erro, campos = {}) {
  const semConexao = erro?.status === undefined
  return { ok: false, campos, mensagem: semConexao ? MENSAGEM_SEM_CONEXAO : erro.message }
}

/**
 * Num 400 de validação, a API manda `erros` com os nomes dos campos do DTO; os da composição vêm como
 * `produtos`, `produtos[0].quantidade` etc. e viram o erro geral da composição.
 */
function camposDaValidacao(mapa) {
  const campos = {}
  for (const [campo, mensagem] of Object.entries(mapa)) {
    if (campo.startsWith('produtos')) campos.produtos = campos.produtos ? `${campos.produtos} ${mensagem}` : mensagem
    else campos[campo] = mensagem
  }
  return campos
}

/** Traduz o erro da API para erros de campo (formulário) e/ou mensagem geral. */
function erroDeCombo(erro) {
  switch (erro?.codigo) {
    case 'COMBO_NOME_EXISTENTE':
      return { ok: false, campos: { nome: 'Já existe um combo com esse nome.' }, mensagem: null }
    case 'COMBO_INVALIDO':
      return { ok: false, campos: { produtos: erro.message }, mensagem: null }
    case 'PRODUTO_NAO_ENCONTRADO':
      return { ok: false, campos: { produtos: 'Algum produto não existe mais. A lista de produtos foi atualizada.' }, mensagem: null }
    case 'CATEGORIA_NAO_ENCONTRADA':
      return { ok: false, campos: { idCategoria: 'Categoria não encontrada. A lista foi atualizada.' }, mensagem: null }
    default:
      break
  }
  if (erro?.status === 400 && erro.erros && typeof erro.erros === 'object') {
    return { ok: false, campos: camposDaValidacao(erro.erros), mensagem: null }
  }
  return falha(erro)
}

/**
 * ViewModel da tela de Combos. Três blocos vindos da API: combos, produtos (para montar a composição) e
 * categorias (para o campo do formulário). Busca, filtros e paginação são calculados aqui sobre a lista completa,
 * porque GET /combos não pagina nem filtra por texto.
 */
export function useCombosViewModel() {
  const combos = useBloco((signal) => combosService.listarCombos(signal))
  const produtos = useBloco((signal) => cardapioService.listarProdutos(signal))
  const categorias = useBloco((signal) => cardapioService.listarCategorias(signal))
  const { carregar: carregarCombos, definirDados: definirCombos } = combos
  const { carregar: carregarProdutos } = produtos
  const { carregar: carregarCategorias } = categorias

  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState(FILTRO_STATUS_COMBO.TODOS)
  const [venda, setVenda] = useState(FILTRO_VENDA.TODOS)
  const [idCategoria, setIdCategoria] = useState('')
  const [pagina, setPagina] = useState(1)
  const [aviso, setAviso] = useState(null)
  const [alternandoId, setAlternandoId] = useState(null)

  useEffect(() => {
    carregarCombos()
    carregarProdutos()
    carregarCategorias()
  }, [carregarCombos, carregarProdutos, carregarCategorias])

  const todos = combos.data
  const filtrados = useMemo(
    () => (todos ? filtrarCombos(todos, { busca, status, venda, idCategoria }) : null),
    [todos, busca, status, venda, idCategoria],
  )
  const envelope = useMemo(() => (filtrados ? paginar(filtrados, pagina, TAMANHO_PAGINA_COMBOS) : null), [filtrados, pagina])
  const categoriasFiltro = useMemo(() => (todos ? categoriasDosCombos(todos) : []), [todos])
  const totalAtivos = useMemo(() => (todos ? todos.filter((c) => c.ativo).length : null), [todos])
  const totalForaDoTotem = useMemo(() => (todos ? todos.filter((c) => c.ativo && !c.disponivel).length : null), [todos])

  const avisar = useCallback((tipo, mensagem) => setAviso({ tipo, mensagem, chave: Date.now() }), [])
  const fecharAviso = useCallback(() => setAviso(null), [])

  const comVoltaParaPrimeira = useCallback((definir) => (valor) => {
    definir(valor)
    setPagina(1)
  }, [])
  const definirBusca = useMemo(() => comVoltaParaPrimeira(setBusca), [comVoltaParaPrimeira])
  const definirStatus = useMemo(() => comVoltaParaPrimeira(setStatus), [comVoltaParaPrimeira])
  const definirVenda = useMemo(() => comVoltaParaPrimeira(setVenda), [comVoltaParaPrimeira])
  const definirCategoria = useMemo(() => comVoltaParaPrimeira(setIdCategoria), [comVoltaParaPrimeira])

  const limparFiltros = useCallback(() => {
    setBusca('')
    setStatus(FILTRO_STATUS_COMBO.TODOS)
    setVenda(FILTRO_VENDA.TODOS)
    setIdCategoria('')
    setPagina(1)
  }, [])

  const totalPaginas = envelope?.totalPaginas ?? 1
  const irParaPagina = useCallback((n) => setPagina(Math.min(Math.max(1, n), Math.max(1, totalPaginas))), [totalPaginas])

  const atualizar = useCallback(() => {
    carregarCombos()
    carregarProdutos()
    carregarCategorias()
  }, [carregarCombos, carregarProdutos, carregarCategorias])

  const guardar = useCallback(
    (salvo) => {
      definirCombos((lista) => {
        const atual = lista ?? []
        const nova = atual.some((c) => c.idCombo === salvo.idCombo)
          ? atual.map((c) => (c.idCombo === salvo.idCombo ? salvo : c))
          : [...atual, salvo]
        return ordenarCombos(nova)
      })
    },
    [definirCombos],
  )

  /** Ativa/desativa um combo (toggle do cartão). */
  const alternarAtivo = useCallback(
    async (combo) => {
      if (alternandoId !== null) return
      setAlternandoId(combo.idCombo)
      try {
        const atualizado = await combosService.alterarAtivo(combo.idCombo, !combo.ativo)
        guardar(atualizado)
        avisar('sucesso', `"${atualizado.nome}" agora está ${atualizado.ativo ? 'ativo no totem' : 'inativo / oculto'}.`)
      } catch (erro) {
        avisar('erro', falha(erro).mensagem)
        if (erro?.status === 404) carregarCombos()
      } finally {
        setAlternandoId(null)
      }
    },
    [alternandoId, guardar, avisar, carregarCombos],
  )

  /**
   * Cria (sem `idCombo`) ou atualiza um combo. `corpo` vem de `validarCombo`; `ativo` vai à parte porque o
   * POST/PUT não o aceitam (o combo nasce ativo e só o PATCH muda o status).
   */
  const salvarCombo = useCallback(
    async ({ idCombo, corpo, ativo: desejado }) => {
      const edicao = idCombo != null
      let salvo
      try {
        salvo = edicao ? await combosService.atualizarCombo(idCombo, corpo) : await combosService.criarCombo(corpo)
      } catch (erro) {
        if (erro?.codigo === 'COMBO_NAO_ENCONTRADO') carregarCombos()
        if (erro?.codigo === 'PRODUTO_NAO_ENCONTRADO') carregarProdutos()
        if (erro?.codigo === 'CATEGORIA_NAO_ENCONTRADA') carregarCategorias()
        if (erro?.codigo === 'COMBO_NOME_EXISTENTE') carregarCombos()
        return erroDeCombo(erro)
      }
      guardar(salvo)

      if (salvo.ativo !== desejado) {
        try {
          salvo = await combosService.alterarAtivo(salvo.idCombo, desejado)
          guardar(salvo)
        } catch (erro) {
          avisar('erro', `${edicao ? 'Alterações salvas' : 'Combo cadastrado'}, mas não foi possível mudar o status: ${falha(erro).mensagem}`)
          return SUCESSO
        }
      }

      avisar('sucesso', edicao ? `Combo "${salvo.nome}" atualizado.` : `Combo "${salvo.nome}" cadastrado.`)
      return SUCESSO
    },
    [guardar, avisar, carregarCombos, carregarProdutos, carregarCategorias],
  )

  const filtrosAtivos =
    (status !== FILTRO_STATUS_COMBO.TODOS ? 1 : 0) + (venda !== FILTRO_VENDA.TODOS ? 1 : 0) + (idCategoria !== '' ? 1 : 0)

  return {
    combos: { ...estadoDoBloco(combos), data: envelope },
    todosCombos: todos,
    produtos: estadoDoBloco(produtos),
    categorias: estadoDoBloco(categorias),
    recarregarProdutos: carregarProdutos,
    recarregarCategorias: carregarCategorias,
    totalAtivos,
    totalForaDoTotem,
    categoriasFiltro,
    busca,
    definirBusca,
    status,
    definirStatus,
    venda,
    definirVenda,
    idCategoria,
    definirCategoria,
    filtrosAtivos,
    algumFiltro: filtrosAtivos > 0 || busca.trim() !== '',
    limparFiltros,
    irParaPagina,
    atualizar,
    atualizando: combos.recarregando || produtos.recarregando || categorias.recarregando,
    alternandoId,
    alternarAtivo,
    salvarCombo,
    aviso,
    fecharAviso,
  }
}
