// Funções puras do Cliente (GET /usuarios): formatação, totais por cliente, indicadores, busca e paginação.
// Não conhecem React nem HTTP: recebem dados e devolvem dados/texto.
//
// As regras de cálculo espelham as do backend (UsuarioService), para a tela bater com
// GET /usuarios/{id}/resumo e GET /usuarios/{id}/pontos:
//  - totalPedidos: todos os pedidos, de todos os status, inclusive cancelados;
//  - totalGasto: soma dos pedidos CONCLUIDO;
//  - saldoPontos: pontos gerados (pedidos fora de PENDENTE e CANCELADO) menos pontos gastos em
//    recompensas (pedidos fora de CANCELADO).

import { FUSO_HORARIO, STATUS } from '../constants/pedidos.js'
import { formatarInteiro, formatarItens, lerDataApi } from './pedido.js'

const TRACO = '—'

const percentualFino = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const mesNoFuso = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO_HORARIO, year: 'numeric', month: '2-digit' })

const DIA_MS = 24 * 60 * 60 * 1000
export const JANELA_RETORNO_DIAS = 30

export const ROTULO_STATUS = Object.freeze({
  [STATUS.PENDENTE]: 'Pendente',
  [STATUS.PAGO]: 'Pago',
  [STATUS.EM_PREPARO]: 'Em preparo',
  [STATUS.PRONTO_PARA_RETIRADA]: 'Pronto para retirada',
  [STATUS.CONCLUIDO]: 'Concluído',
  [STATUS.CANCELADO]: 'Cancelado',
})

function ehNumero(valor) {
  return typeof valor === 'number' && Number.isFinite(valor)
}

function numero(valor) {
  const n = Number(valor)
  return Number.isFinite(n) ? n : 0
}

const centavos = (valor) => Math.round(valor * 100) / 100

// ---------------------------------------------------------------- formatação

/** 101 → "#C-101". */
export function formatarCodigoCliente(id) {
  return `#C-${id}`
}

/** "Mariana Silva" → "MS"; "Rodrigo" → "R"; nome ausente → "?". */
export function iniciais(nome) {
  const partes = String(nome ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0][0]
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return `${primeira}${ultima}`.toUpperCase()
}

/** 14 → "14 pedidos"; 1 → "1 pedido". */
export function formatarQuantidadePedidos(quantidade) {
  if (!ehNumero(quantidade)) return TRACO
  return `${formatarInteiro(quantidade)} ${quantidade === 1 ? 'pedido' : 'pedidos'}`
}

/** 18450 → "18.450 pts". */
export function formatarSaldoPontos(pontos) {
  return ehNumero(pontos) ? `${formatarInteiro(pontos)} pts` : TRACO
}

/** 68.4 → "68,4%". Sempre com uma casa decimal. */
export function formatarTaxa(percentual) {
  return ehNumero(percentual) ? `${percentualFino.format(percentual)}%` : TRACO
}

/** "12345678909" → "•••.456.789-••" (só o miolo do CPF aparece). Formato inesperado: traço. */
export function mascararCpf(cpf) {
  const d = String(cpf ?? '').replace(/\D/g, '')
  return d.length === 11 ? `•••.${d.slice(3, 6)}.${d.slice(6, 9)}-••` : TRACO
}

/** Cor do avatar, estável por cliente (alterna entre 3 tons). */
export function tomAvatar(id) {
  const n = Number(id)
  const tons = ['verde', 'neutro', 'claro']
  return tons[Number.isFinite(n) ? Math.abs(Math.trunc(n)) % tons.length : 0]
}

/** Pedido → "2× Bauru, 1× Açaí (resgate), 1× Combo Lanche e Suco" (itens e combos). */
export function descreverItensPedido(pedido) {
  // `recompensa` mantém o "(resgate)" dos itens trocados por pontos, como nas outras telas.
  const itens = (pedido?.itens ?? []).map((i) => ({ nome: i.produto?.nome ?? '', quantidade: i.quantidade, recompensa: i.recompensa }))
  const combos = (pedido?.combos ?? []).map((c) => ({ nome: c.nome ?? '', quantidade: c.quantidade }))
  return formatarItens([...itens, ...combos])
}

// ------------------------------------------------------------------- cálculo

function instante(pedido) {
  return lerDataApi(pedido?.dataHora)?.getTime() ?? 0
}

/**
 * Cliente da API → linha da tela:
 * { idUsuario, nome, cpf, telefone, totalPedidos, totalGasto, saldoPontos, pedidos (mais recentes primeiro) }.
 */
export function resumirCliente(usuario) {
  const pedidos = [...(usuario?.pedidos ?? [])].sort((a, b) => instante(b) - instante(a) || b.idPedido - a.idPedido)

  let ganhos = 0
  let gastos = 0
  let totalGasto = 0
  for (const p of pedidos) {
    const status = p.statusPedido
    if (status !== STATUS.PENDENTE && status !== STATUS.CANCELADO) ganhos += numero(p.pontosGerados)
    if (status !== STATUS.CANCELADO) gastos += numero(p.pontosGastos)
    if (status === STATUS.CONCLUIDO) totalGasto += numero(p.valorTotal)
  }

  return {
    idUsuario: usuario.idUsuario,
    nome: usuario.nome,
    cpf: usuario.cpf,
    telefone: usuario.telefone,
    totalPedidos: pedidos.length,
    totalGasto: centavos(totalGasto),
    saldoPontos: ganhos - gastos,
    pedidos,
  }
}

/** Mês ("AAAA-MM") de um instante, no fuso de São Paulo. */
function chaveMes(ms) {
  const partes = Object.fromEntries(mesNoFuso.formatToParts(new Date(ms)).map((p) => [p.type, p.value]))
  return `${partes.year}-${partes.month}`
}

/**
 * Indicadores do topo, calculados sobre a lista completa de clientes (já resumidos):
 *  - totalClientes: clientes cadastrados;
 *  - pontosAcumuladosMes: pontos gerados no mês atual por pedidos fora de PENDENTE e CANCELADO;
 *  - ticketMedioFidelizado: valor médio dos pedidos CONCLUIDO dos clientes cadastrados (null sem pedidos);
 *  - taxaRetorno30Dias: entre os clientes que já tinham pedido (não cancelado) antes dos últimos 30 dias,
 *    a % que pediu de novo dentro dos últimos 30 dias (null se não há base para comparar).
 */
export function calcularIndicadores(clientes, agora = Date.now()) {
  const mesAtual = chaveMes(agora)
  const inicioJanela = agora - JANELA_RETORNO_DIAS * DIA_MS

  let pontosMes = 0
  let somaConcluidos = 0
  let qtdConcluidos = 0
  let base = 0
  let voltaram = 0

  for (const cliente of clientes) {
    let antes = false
    let depois = false
    for (const p of cliente.pedidos) {
      const quando = instante(p)
      if (p.statusPedido !== STATUS.PENDENTE && p.statusPedido !== STATUS.CANCELADO && quando && chaveMes(quando) === mesAtual) {
        pontosMes += numero(p.pontosGerados)
      }
      if (p.statusPedido === STATUS.CONCLUIDO) {
        somaConcluidos += numero(p.valorTotal)
        qtdConcluidos += 1
      }
      if (p.statusPedido !== STATUS.CANCELADO && quando) {
        if (quando < inicioJanela) antes = true
        else if (quando <= agora) depois = true
      }
    }
    if (antes) {
      base += 1
      if (depois) voltaram += 1
    }
  }

  return {
    totalClientes: clientes.length,
    pontosAcumuladosMes: pontosMes,
    ticketMedioFidelizado: qtdConcluidos > 0 ? centavos(somaConcluidos / qtdConcluidos) : null,
    taxaRetorno30Dias: base > 0 ? (voltaram / base) * 100 : null,
  }
}

// --------------------------------------------------------------------- busca

function semAcento(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/**
 * Filtra por nome (sem acento), telefone, CPF ou código. "#C-101" e "C101" buscam o código exato;
 * outros números casam com parte do telefone/CPF ou com o código exato.
 */
export function filtrarClientes(clientes, busca) {
  const texto = String(busca ?? '').trim()
  if (!texto) return clientes

  const codigo = texto.match(/^#?\s*c\s*-?\s*(\d+)$/i)
  if (codigo) return clientes.filter((c) => String(c.idUsuario) === codigo[1])

  const nome = semAcento(texto)
  const digitos = texto.replace(/\D/g, '')
  return clientes.filter((c) => {
    if (semAcento(c.nome).includes(nome)) return true
    if (!digitos) return false
    return (
      String(c.idUsuario) === digitos ||
      String(c.telefone ?? '').replace(/\D/g, '').includes(digitos) ||
      String(c.cpf ?? '').replace(/\D/g, '').includes(digitos)
    )
  })
}

/** Fatia a lista no mesmo envelope usado pelas outras tabelas: { conteudo, pagina, tamanho, total, totalPaginas }. */
export function paginar(lista, pagina, tamanho) {
  const total = lista.length
  const totalPaginas = Math.max(1, Math.ceil(total / tamanho))
  const atual = Math.min(Math.max(1, pagina), totalPaginas)
  const inicio = (atual - 1) * tamanho
  return { conteudo: lista.slice(inicio, inicio + tamanho), pagina: atual, tamanho, total, totalPaginas }
}
