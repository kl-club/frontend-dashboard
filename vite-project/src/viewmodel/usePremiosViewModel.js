import { useCallback, useEffect, useMemo, useState } from 'react'
import { MENSAGEM_SEM_CONEXAO } from '../model/api/httpClient.js'
import { paginar } from '../model/entities/produto.js'
import { FILTRO_STATUS, categoriasDosPremios, filtrarPremios } from '../model/entities/recompensa.js'
import * as cardapioService from '../model/services/cardapioService.js'
import * as premiosService from '../model/services/premiosService.js'
import { estadoDoBloco, useBloco } from './useBloco.js'

export const TAMANHO_PAGINA_PREMIOS = 6

const SUCESSO = Object.freeze({ ok: true })

function falha(erro, campos = {}) {
  const semConexao = erro?.status === undefined
  return { ok: false, campos, mensagem: semConexao ? MENSAGEM_SEM_CONEXAO : erro.message }
}

/** Traduz o erro da API para erros de campo (formulário) e/ou mensagem geral. */
function erroDePremio(erro) {
  if (erro?.codigo === 'RECOMPENSA_JA_CADASTRADA') {
    return { ok: false, campos: { idProduto: 'Esse produto já tem um prêmio cadastrado.' }, mensagem: null }
  }
  if (erro?.codigo === 'PRODUTO_NAO_ENCONTRADO') {
    return { ok: false, campos: { idProduto: 'Produto não encontrado. A lista foi atualizada.' }, mensagem: null }
  }
  if (erro?.status === 400 && erro.erros && typeof erro.erros === 'object') {
    return { ok: false, campos: erro.erros, mensagem: null }
  }
  return falha(erro)
}

/**
 * ViewModel dos prêmios do KL CLUB. Dois blocos vindos da API (recompensas e produtos, estes para escolher o
 * produto do prêmio); busca, filtros e paginação são calculados aqui sobre a lista completa.
 */
export function usePremiosViewModel() {
  const recompensas = useBloco((signal) => premiosService.listarRecompensas(signal))
  const produtos = useBloco((signal) => cardapioService.listarProdutos(signal))
  const { carregar: carregarRecompensas, definirDados: definirRecompensas } = recompensas
  const { carregar: carregarProdutos } = produtos

  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState(FILTRO_STATUS.TODOS)
  const [idCategoria, setIdCategoria] = useState('')
  const [pagina, setPagina] = useState(1)
  const [aviso, setAviso] = useState(null)
  const [alternandoId, setAlternandoId] = useState(null)

  useEffect(() => {
    carregarRecompensas()
    carregarProdutos()
  }, [carregarRecompensas, carregarProdutos])

  const todas = recompensas.data
  const filtradas = useMemo(
    () => (todas ? filtrarPremios(todas, { busca, status, idCategoria }) : null),
    [todas, busca, status, idCategoria],
  )
  const envelope = useMemo(() => (filtradas ? paginar(filtradas, pagina, TAMANHO_PAGINA_PREMIOS) : null), [filtradas, pagina])
  const categorias = useMemo(() => (todas ? categoriasDosPremios(todas) : []), [todas])
  const totalAtivos = useMemo(() => (todas ? todas.filter((r) => r.ativo).length : null), [todas])

  const avisar = useCallback((tipo, mensagem) => setAviso({ tipo, mensagem, chave: Date.now() }), [])
  const fecharAviso = useCallback(() => setAviso(null), [])

  const comVoltaParaPrimeira = useCallback((definir) => (valor) => {
    definir(valor)
    setPagina(1)
  }, [])
  const definirBusca = useMemo(() => comVoltaParaPrimeira(setBusca), [comVoltaParaPrimeira])
  const definirStatus = useMemo(() => comVoltaParaPrimeira(setStatus), [comVoltaParaPrimeira])
  const definirCategoria = useMemo(() => comVoltaParaPrimeira(setIdCategoria), [comVoltaParaPrimeira])

  const limparFiltros = useCallback(() => {
    setBusca('')
    setStatus(FILTRO_STATUS.TODOS)
    setIdCategoria('')
    setPagina(1)
  }, [])

  const totalPaginas = envelope?.totalPaginas ?? 1
  const irParaPagina = useCallback((n) => setPagina(Math.min(Math.max(1, n), Math.max(1, totalPaginas))), [totalPaginas])

  const atualizar = useCallback(() => {
    carregarRecompensas()
    carregarProdutos()
  }, [carregarRecompensas, carregarProdutos])

  const guardar = useCallback(
    (salva) => {
      definirRecompensas((lista) => {
        const atual = lista ?? []
        const nova = atual.some((r) => r.idRecompensa === salva.idRecompensa)
          ? atual.map((r) => (r.idRecompensa === salva.idRecompensa ? salva : r))
          : [...atual, salva]
        // A API lista do menor ao maior custo; mantém a mesma ordem após criar/editar.
        return nova.sort((a, b) => a.pontosNecessarios - b.pontosNecessarios || a.idRecompensa - b.idRecompensa)
      })
    },
    [definirRecompensas],
  )

  /** Ativa/desativa um prêmio (botão de pausa do cartão). */
  const alternarAtivo = useCallback(
    async (premio) => {
      if (alternandoId !== null) return
      setAlternandoId(premio.idRecompensa)
      try {
        const atualizada = await premiosService.alterarAtivo(premio.idRecompensa, !premio.ativo)
        guardar(atualizada)
        avisar('sucesso', `"${atualizada.produto.nome}" agora está ${atualizada.ativo ? 'ativo no totem' : 'inativo / oculto'}.`)
      } catch (erro) {
        avisar('erro', falha(erro).mensagem)
        if (erro?.status === 404) carregarRecompensas()
      } finally {
        setAlternandoId(null)
      }
    },
    [alternandoId, guardar, avisar, carregarRecompensas],
  )

  /**
   * Cria (sem `idRecompensa`) ou atualiza um prêmio. `corpo` vem de `validarPremio`; `ativo` vai à parte porque
   * o POST/PUT não o aceitam (a recompensa nasce ativa e só o PATCH muda o status).
   */
  const salvarPremio = useCallback(
    async ({ idRecompensa, corpo, ativo: desejado }) => {
      const edicao = idRecompensa != null
      let salva
      try {
        salva = edicao
          ? await premiosService.atualizarRecompensa(idRecompensa, corpo)
          : await premiosService.criarRecompensa(corpo)
      } catch (erro) {
        if (erro?.codigo === 'RECOMPENSA_NAO_ENCONTRADA' || erro?.codigo === 'PRODUTO_NAO_ENCONTRADO') atualizar()
        if (erro?.codigo === 'RECOMPENSA_JA_CADASTRADA') carregarRecompensas()
        return erroDePremio(erro)
      }
      guardar(salva)

      if (salva.ativo !== desejado) {
        try {
          salva = await premiosService.alterarAtivo(salva.idRecompensa, desejado)
          guardar(salva)
        } catch (erro) {
          avisar('erro', `${edicao ? 'Alterações salvas' : 'Prêmio cadastrado'}, mas não foi possível mudar o status: ${falha(erro).mensagem}`)
          return SUCESSO
        }
      }

      avisar('sucesso', edicao ? `Prêmio "${salva.produto.nome}" atualizado.` : `Prêmio "${salva.produto.nome}" cadastrado.`)
      return SUCESSO
    },
    [guardar, avisar, atualizar, carregarRecompensas],
  )

  const filtrosAtivos = (status !== FILTRO_STATUS.TODOS ? 1 : 0) + (idCategoria !== '' ? 1 : 0)

  return {
    premios: { ...estadoDoBloco(recompensas), data: envelope },
    todasRecompensas: todas,
    produtos: estadoDoBloco(produtos),
    recarregarProdutos: carregarProdutos,
    totalAtivos,
    categorias,
    busca,
    definirBusca,
    status,
    definirStatus,
    idCategoria,
    definirCategoria,
    filtrosAtivos,
    algumFiltro: filtrosAtivos > 0 || busca.trim() !== '',
    limparFiltros,
    irParaPagina,
    atualizar,
    atualizando: recompensas.recarregando || produtos.recarregando,
    alternandoId,
    alternarAtivo,
    salvarPremio,
    aviso,
    fecharAviso,
  }
}
