import { useCallback, useEffect, useMemo, useState } from 'react'
import { calcularIndicadores, filtrarClientes, paginar, resumirCliente } from '../model/entities/cliente.js'
import * as clientesService from '../model/services/clientesService.js'
import { estadoDoBloco, useBloco } from './useBloco.js'

export const TAMANHO_PAGINA_CLIENTES = 10

/**
 * ViewModel da tela de Clientes. O backend devolve todos os clientes de uma vez (GET /usuarios),
 * então uma única requisição alimenta tudo: busca, paginação e indicadores são calculados aqui,
 * sem novas chamadas. `lista` e `resumo` seguem o formato de bloco { status, data, error, recarregando }.
 */
export function useClientesViewModel() {
  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(1)
  const [selecionadoId, setSelecionadoId] = useState(null)

  const bloco = useBloco((signal) => clientesService.listar(signal))
  const { carregar } = bloco

  useEffect(() => {
    carregar()
  }, [carregar])

  const clientes = useMemo(
    () => (bloco.data ? bloco.data.map(resumirCliente).sort((a, b) => a.idUsuario - b.idUsuario) : null),
    [bloco.data],
  )

  const indicadores = useMemo(() => (clientes ? calcularIndicadores(clientes) : null), [clientes])

  const envelope = useMemo(
    () => (clientes ? paginar(filtrarClientes(clientes, busca), pagina, TAMANHO_PAGINA_CLIENTES) : null),
    [clientes, busca, pagina],
  )

  const definirBusca = useCallback((texto) => {
    setBusca(texto)
    setPagina(1)
  }, [])

  const limparBusca = useCallback(() => definirBusca(''), [definirBusca])

  const totalPaginas = envelope?.totalPaginas ?? 1
  const irParaPagina = useCallback(
    (n) => setPagina(Math.min(Math.max(1, n), Math.max(1, totalPaginas))),
    [totalPaginas],
  )

  const atualizar = useCallback(() => carregar(), [carregar])

  // O selecionado vem da lista atual: se os dados forem recarregados, o diálogo mostra os números novos.
  const selecionado = useMemo(
    () => clientes?.find((c) => c.idUsuario === selecionadoId) ?? null,
    [clientes, selecionadoId],
  )

  const base = estadoDoBloco(bloco)

  return {
    busca,
    definirBusca,
    limparBusca,
    algumaBusca: busca.trim() !== '',
    lista: { ...base, data: envelope },
    resumo: { ...base, data: indicadores },
    pagina: envelope?.pagina ?? pagina,
    irParaPagina,
    atualizar,
    selecionado,
    abrirDetalhes: (cliente) => setSelecionadoId(cliente.idUsuario),
    fecharDetalhes: () => setSelecionadoId(null),
  }
}
