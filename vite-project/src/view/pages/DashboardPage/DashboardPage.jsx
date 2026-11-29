import { useDashboardViewModel } from '../../../viewmodel/useDashboardViewModel.js'
import DistribuicaoPagamentos from '../../components/DistribuicaoPagamentos/DistribuicaoPagamentos.jsx'
import KpiGrid from '../../components/KpiGrid/KpiGrid.jsx'
import PedidosDashboardTable from '../../components/PedidosDashboardTable/PedidosDashboardTable.jsx'
import PeriodoTabs from '../../components/PeriodoTabs/PeriodoTabs.jsx'
import ProdutosMaisVendidos from '../../components/ProdutosMaisVendidos/ProdutosMaisVendidos.jsx'
import styles from './DashboardPage.module.css'

export default function DashboardPage() {
  const vm = useDashboardViewModel()
  const { periodos } = vm

  return (
    <div className={styles.pagina}>
      <header className={styles.cabecalho}>
        <h1 className={styles.titulo}>Visão Geral</h1>
        <PeriodoTabs periodos={periodos.lista} ativo={periodos.ativo} onSelecionar={periodos.selecionar} />
      </header>

      <KpiGrid bloco={vm.kpis} periodo={periodos.info} onTentarNovamente={() => vm.recarregar('kpis')} />

      <PedidosDashboardTable
        bloco={vm.tabela}
        titulo={periodos.info.tabela.titulo}
        selo={periodos.info.tabela.selo}
        mensagemVazia={periodos.info.tabela.vazio}
        pagina={vm.tabela.pagina}
        tamanho={vm.tabela.tamanho}
        onIrParaPagina={vm.irParaPagina}
        onTentarNovamente={() => vm.recarregar('tabela')}
      />

      <div className={styles.ladoALado}>
        <DistribuicaoPagamentos
          bloco={vm.pagamentos}
          mensagemVazia={periodos.info.vazioPagamentos}
          onTentarNovamente={() => vm.recarregar('pagamentos')}
        />
        <ProdutosMaisVendidos
          bloco={vm.produtos}
          rotuloFiltro={periodos.info.rotuloFiltro}
          mensagemVazia={periodos.info.vazioProdutos}
          onTentarNovamente={() => vm.recarregar('produtos')}
        />
      </div>
    </div>
  )
}
