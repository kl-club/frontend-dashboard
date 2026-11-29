import {
  formatarInteiro,
  formatarMoeda,
  formatarPercentual,
  formatarVariacaoFina,
} from '../../../model/entities/pedido.js'
import EstadoBloco from '../EstadoBloco/EstadoBloco.jsx'
import KpiCard from '../KpiCard/KpiCard.jsx'
import styles from './KpiGrid.module.css'

const ehNumero = (v) => typeof v === 'number' && Number.isFinite(v)

function plural(n, singular, pluralTexto) {
  return `${formatarInteiro(n)} ${n === 1 ? singular : pluralTexto}`
}

/** positivo | negativo | neutro, conforme o sinal da variação (0% é neutro). */
function tomDaVariacao(percentual) {
  if (!ehNumero(percentual) || Math.round(percentual * 10) === 0) return 'neutro'
  return percentual > 0 ? 'positivo' : 'negativo'
}

/** "Anteontem: R$ 42,00 (−3,5%)". Sem o valor anterior, sem linha de apoio. */
function linhaAnterior(rotulo, valor, variacao) {
  if (!ehNumero(valor)) return null
  const fina = formatarVariacaoFina(variacao)
  return `${rotulo}: ${formatarMoeda(valor)}${fina ? ` (${fina})` : ''}`
}

/** Linha de apoio do faturamento, conforme `apoioFaturamento` do período (ver periodos.js). */
function apoioFaturamento(dados, textos) {
  const variacao = formatarVariacaoFina(dados?.variacaoFaturamento)
  switch (textos.apoioFaturamento) {
    case 'meta':
      return ehNumero(dados?.metaFaturamento) ? `Meta: ${formatarMoeda(dados.metaFaturamento)}` : null
    case 'anterior':
      return linhaAnterior(textos.rotuloAnterior, dados?.faturamentoAnterior, dados?.variacaoFaturamento)
    case 'variacao':
      if (!variacao) return null
      return `${variacao} ${textos.comparativoFaturamento}${
        ehNumero(dados?.faturamentoAnterior) ? ` (${formatarMoeda(dados.faturamentoAnterior)})` : ''
      }`
    default:
      return null
  }
}

/** "83% via Totem • 126 novos". Partes ausentes (null) ficam de fora. */
function apoioClientes(dados, textos) {
  const partes = []
  if (ehNumero(dados?.percentualTotem)) partes.push(`${formatarPercentual(dados.percentualTotem)} via Totem`)
  const extra = textos.extraClientes
  if (extra && ehNumero(dados?.[extra.campo])) partes.push(`${formatarInteiro(dados[extra.campo])} ${extra.rotulo}`)
  return partes.length > 0 ? partes.join(' • ') : null
}

/**
 * Monta os 4 cartões a partir do retorno de GET /pedidos/dashboard/kpis, só formatando (sem recalcular):
 * { faturamento, quantidadePedidos, variacaoPedidos, ticketMedio, ticketMedioAnterior, clientesAtendidos }
 * mais, por período e quando existirem: metaFaturamento, faturamentoAnterior, variacaoFaturamento,
 * variacaoTicketMedio, percentualTotem, clientesNovos, clientesFidelizados e membrosClube.
 * Todos os campos além dos quatro valores principais podem vir null.
 * Os títulos e as legendas de cada período ficam em `periodo.kpis` (periodos.js).
 */
function montarCartoes(dados, periodo) {
  const textos = periodo.kpis
  const variacaoPedidos = dados?.variacaoPedidos
  const variacao = formatarVariacaoFina(variacaoPedidos)

  const ticket = dados?.ticketMedio
  const temTicket = ehNumero(ticket)

  return [
    {
      id: 'faturamento',
      icone: 'dinheiro',
      titulo: textos.tituloFaturamento,
      valor: formatarMoeda(dados?.faturamento ?? 0),
      apoio: apoioFaturamento(dados, textos),
      tomApoio: textos.apoioFaturamento === 'meta' ? 'neutro' : tomDaVariacao(dados?.variacaoFaturamento),
    },
    {
      id: 'pedidos',
      icone: 'pedidos',
      titulo: textos.tituloPedidos,
      valor: plural(dados?.quantidadePedidos ?? 0, 'pedido', 'pedidos'),
      apoio: variacao ? `${variacao} ${textos.comparativo}` : null,
      tomApoio: tomDaVariacao(variacaoPedidos),
    },
    {
      id: 'ticket',
      icone: 'voucher',
      titulo: 'Ticket médio',
      valor: temTicket ? formatarMoeda(ticket) : '—',
      apoio: temTicket
        ? linhaAnterior(textos.rotuloAnterior, dados?.ticketMedioAnterior, dados?.variacaoTicketMedio)
        : null,
    },
    {
      id: 'clientes',
      icone: 'clientes',
      titulo: 'Clientes atendidos',
      valor: plural(dados?.clientesAtendidos ?? 0, 'cliente', 'clientes'),
      apoio: apoioClientes(dados, textos),
    },
  ]
}

export default function KpiGrid({ bloco, periodo, onTentarNovamente }) {
  if (bloco.status === 'error') {
    return (
      <section className={styles.erro} aria-label="Indicadores">
        <EstadoBloco tipo="erro" mensagem={bloco.error?.message} acao={onTentarNovamente} />
      </section>
    )
  }

  const carregando = bloco.status === 'loading'
  const cartoes = montarCartoes(bloco.data, periodo)

  return (
    <section className={styles.grade} aria-label="Indicadores" aria-busy={carregando || undefined}>
      {cartoes.map((c) => (
        <KpiCard key={c.id} {...c} carregando={carregando} />
      ))}
    </section>
  )
}
