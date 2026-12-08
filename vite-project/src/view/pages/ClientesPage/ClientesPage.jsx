import { formatarSaldoPontos, formatarTaxa } from '../../../model/entities/cliente.js'
import { formatarInteiro, formatarMoeda } from '../../../model/entities/pedido.js'
import { TAMANHO_PAGINA_CLIENTES, useClientesViewModel } from '../../../viewmodel/useClientesViewModel.js'
import BotaoAtualizar from '../../components/BotaoAtualizar/BotaoAtualizar.jsx'
import CampoBusca from '../../components/CampoBusca/CampoBusca.jsx'
import ClienteDetalhes from '../../components/ClienteDetalhes/ClienteDetalhes.jsx'
import ClientesTable from '../../components/ClientesTable/ClientesTable.jsx'
import Esqueleto from '../../components/Esqueleto/Esqueleto.jsx'
import Icone from '../../components/Icone/Icone.jsx'
import KpiCard from '../../components/KpiCard/KpiCard.jsx'
import styles from './ClientesPage.module.css'

/** Cartão verde de destaque com o total de clientes. */
function DestaqueTotal({ bloco }) {
  const carregando = bloco.status === 'loading'
  const total = bloco.data?.totalClientes
  return (
    <div className={styles.destaque} aria-busy={carregando || undefined}>
      <span className={styles.destaqueIcone}>
        <Icone nome="clientes" tamanho={28} />
      </span>
      <div className={styles.destaqueTexto}>
        <span className={styles.destaqueRotulo}>Base ativa</span>
        {carregando ? (
          <Esqueleto largura={220} altura={30} />
        ) : (
          <strong className={`${styles.destaqueValor} tabular`}>Total de clientes: {formatarInteiro(total)}</strong>
        )}
      </div>
    </div>
  )
}

/** Os 3 indicadores abaixo do cabeçalho. Em erro de carga, valores "—" (a mensagem aparece na tabela). */
function Indicadores({ bloco }) {
  const carregando = bloco.status === 'loading'
  const dados = bloco.data

  return (
    <section className={styles.indicadores} aria-label="Indicadores de clientes" aria-busy={carregando || undefined}>
      <KpiCard
        titulo="Pontos acumulados no mês"
        valor={formatarSaldoPontos(dados?.pontosAcumuladosMes)}
        icone="clube"
        tom="laranja"
        carregando={carregando}
      />
      <KpiCard
        titulo="Ticket médio fidelizado"
        valor={formatarMoeda(dados?.ticketMedioFidelizado)}
        icone="sacola"
        tom="neutro"
        carregando={carregando}
      />
      <KpiCard
        titulo="Taxa de retorno (30 dias)"
        valor={formatarTaxa(dados?.taxaRetorno30Dias)}
        icone="atualizar"
        tom="verde"
        carregando={carregando}
      />
    </section>
  )
}

export default function ClientesPage() {
  const vm = useClientesViewModel()

  return (
    <div className={styles.pagina}>
      <header className={styles.cabecalho}>
        <div>
          <nav className={styles.trilha} aria-label="Você está em">
            <span>Operação</span>
            <Icone nome="setaDireita" tamanho={14} />
            <span className={styles.trilhaAtual} aria-current="page">
              Gestão de Clientes
            </span>
          </nav>
          <h1 className={styles.titulo}>Clientes</h1>
          <p className={styles.subtitulo}>Base de clientes cadastrados, consumo acumulado e pontos no KL CLUB.</p>
        </div>
        <DestaqueTotal bloco={vm.resumo} />
      </header>

      <Indicadores bloco={vm.resumo} />

      <div className={styles.barraFerramentas}>
        <CampoBusca valor={vm.busca} onMudar={vm.definirBusca} placeholder="Buscar por nome, telefone, CPF ou ID..." />
        <div className={styles.grupoBotoes}>
          <BotaoAtualizar onClick={vm.atualizar} carregando={vm.lista.recarregando} />
        </div>
      </div>

      <ClientesTable
        bloco={vm.lista}
        tamanho={TAMANHO_PAGINA_CLIENTES}
        onIrParaPagina={vm.irParaPagina}
        onTentarNovamente={vm.atualizar}
        onLimparBusca={vm.algumaBusca ? vm.limparBusca : undefined}
        onVerDetalhes={vm.abrirDetalhes}
      />

      <ClienteDetalhes cliente={vm.selecionado} onFechar={vm.fecharDetalhes} />
    </div>
  )
}
