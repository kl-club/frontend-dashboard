// Abas de período do dashboard e os textos que mudam com cada uma.
// Todas as abas estão habilitadas; `habilitado: false` voltaria a travar uma aba.

export const PERIODOS = Object.freeze([
  {
    id: 'HOJE',
    rotulo: 'HOJE',
    rotuloFiltro: 'Hoje',
    habilitado: true,
    kpis: {
      tituloFaturamento: 'Faturamento hoje',
      tituloPedidos: 'Pedidos hoje',
      comparativo: 'vs. ontem',
      rotuloAnterior: 'Ontem',
      apoioFaturamento: 'meta',
    },
    tabela: { titulo: 'Pedidos', selo: { texto: 'Ao vivo', tom: 'ao-vivo' }, vazio: 'Nenhum pedido hoje ainda' },
    vazioPagamentos: 'Nenhum pagamento hoje ainda',
    vazioProdutos: 'Nenhum produto vendido hoje ainda',
  },
  {
    id: 'ONTEM',
    rotulo: 'ONTEM',
    rotuloFiltro: 'Ontem',
    habilitado: true,
    kpis: {
      tituloFaturamento: 'Faturamento ontem',
      tituloPedidos: 'Pedidos ontem',
      comparativo: 'vs. anteontem',
      rotuloAnterior: 'Anteontem',
      apoioFaturamento: 'anterior',
    },
    tabela: {
      titulo: 'Pedidos Fechados (Ontem)',
      selo: { texto: 'Finalizados', tom: 'verde', icone: 'check' },
      vazio: 'Nenhum pedido ontem',
    },
    vazioPagamentos: 'Nenhum pagamento ontem',
    vazioProdutos: 'Nenhum produto vendido ontem',
  },
  {
    id: 'SEMANA',
    rotulo: '7 DIAS',
    rotuloFiltro: '7 Dias',
    habilitado: true,
    kpis: {
      tituloFaturamento: 'Faturamento (últimos 7 dias)',
      tituloPedidos: 'Pedidos (7 dias)',
      comparativo: 'vs. semana anterior',
      comparativoFaturamento: 'vs. 7 dias anteriores',
      rotuloAnterior: 'Semana anterior',
      apoioFaturamento: 'variacao',
      extraClientes: { campo: 'clientesNovos', rotulo: 'novos' },
    },
    tabela: {
      titulo: 'Pedidos Recentes (7 Dias)',
      selo: { texto: 'Ao vivo', tom: 'ao-vivo' },
      vazio: 'Nenhum pedido nos últimos 7 dias',
    },
    vazioPagamentos: 'Nenhum pagamento nos últimos 7 dias',
    vazioProdutos: 'Nenhum produto vendido nos últimos 7 dias',
  },
  {
    id: 'MES',
    rotulo: 'MENSAL',
    rotuloFiltro: 'Mensal',
    habilitado: true,
    kpis: {
      tituloFaturamento: 'Faturamento mensal',
      tituloPedidos: 'Pedidos no mês',
      comparativo: 'vs. mês anterior',
      comparativoFaturamento: 'vs. mês anterior',
      rotuloAnterior: 'Mês anterior',
      apoioFaturamento: 'variacao',
      extraClientes: { campo: 'clientesFidelizados', rotulo: 'fidelizados' },
    },
    tabela: {
      titulo: 'Pedidos Consolidados (Mês Atual)',
      selo: { texto: 'Ao vivo', tom: 'ao-vivo' },
      vazio: 'Nenhum pedido neste mês',
    },
    vazioPagamentos: 'Nenhum pagamento neste mês',
    vazioProdutos: 'Nenhum produto vendido neste mês',
  },
  {
    id: 'ANO',
    rotulo: 'ANUAL',
    rotuloFiltro: 'Anual',
    habilitado: true,
    kpis: {
      tituloFaturamento: 'Faturamento anual',
      tituloPedidos: 'Pedidos no ano',
      comparativo: 'vs. ano anterior',
      comparativoFaturamento: 'vs. ano anterior',
      rotuloAnterior: 'Ano anterior',
      apoioFaturamento: 'variacao',
      extraClientes: { campo: 'membrosClube', rotulo: 'membros clube' },
    },
    tabela: {
      titulo: 'Pedidos Consolidados (Ano Atual)',
      selo: { texto: 'Consolidado', tom: 'consolidado' },
      vazio: 'Nenhum pedido neste ano',
    },
    vazioPagamentos: 'Nenhum pagamento neste ano',
    vazioProdutos: 'Nenhum produto vendido neste ano',
  },
])

export const PERIODO_PADRAO = 'HOJE'

export const DICA_PERIODO_DESABILITADO = 'Disponível na próxima sprint'

export function buscarPeriodo(id) {
  return PERIODOS.find((p) => p.id === id) ?? PERIODOS[0]
}
