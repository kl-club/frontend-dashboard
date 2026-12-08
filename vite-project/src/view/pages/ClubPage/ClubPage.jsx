import { useState } from 'react'
import { formatarInteiro } from '../../../model/entities/pedido.js'
import { doisDigitos } from '../../../model/entities/recompensa.js'
import { TAMANHO_PAGINA_PREMIOS, usePremiosViewModel } from '../../../viewmodel/usePremiosViewModel.js'
import Aviso from '../../components/Aviso/Aviso.jsx'
import BotaoAtualizar from '../../components/BotaoAtualizar/BotaoAtualizar.jsx'
import CampoBusca from '../../components/CampoBusca/CampoBusca.jsx'
import Esqueleto from '../../components/Esqueleto/Esqueleto.jsx'
import EstadoBloco from '../../components/EstadoBloco/EstadoBloco.jsx'
import FiltrosPremios from '../../components/FiltrosPremios/FiltrosPremios.jsx'
import Icone from '../../components/Icone/Icone.jsx'
import Paginacao from '../../components/Paginacao/Paginacao.jsx'
import PremioCard, { PremioCardEsqueleto } from '../../components/PremioCard/PremioCard.jsx'
import PremioModal from '../../components/PremioModal/PremioModal.jsx'
import styles from './ClubPage.module.css'

const ID_PAINEL = 'painel-filtros-premios'

/** Qual janela está aberta: null | { premio? } (cadastro quando não há `premio`). */
export default function ClubPage() {
  const vm = usePremiosViewModel()
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)
  const [janela, setJanela] = useState(null)
  const bloco = vm.premios
  const envelope = bloco.data
  const premios = envelope?.conteudo ?? []
  const carregando = bloco.status === 'loading'
  const carregandoTotal = vm.totalAtivos === null && bloco.status !== 'error'
  const primeiro = envelope && envelope.total > 0 ? (envelope.pagina - 1) * envelope.tamanho + 1 : 0
  const ultimo = envelope ? primeiro + premios.length - 1 : 0

  return (
    <div className={styles.pagina}>
      <header className={styles.cabecalho}>
        <div className={styles.titulos}>
          <nav className={styles.trilha} aria-label="Você está em">
            <Icone nome="clube" tamanho={14} />
            <span className={styles.trilhaAtual} aria-current="page">
              Regras de fidelidade &amp; autoatendimento
            </span>
          </nav>
          <h1 className={styles.titulo}>Gestão de Prêmios &amp; Fidelidade</h1>
          <p className={styles.subtitulo}>Configure os produtos resgatáveis pelos clientes com pontos, diretamente no totem.</p>
          <div className={styles.acoes}>
            <button type="button" className={styles.novo} onClick={() => setJanela({})}>
              <Icone nome="mais" tamanho={18} />
              Novo Prêmio
            </button>
          </div>
        </div>

        <div className={styles.destaque} aria-busy={carregandoTotal || undefined}>
          <span className={styles.destaqueRotulo}>Prêmios disponíveis</span>
          <span className={styles.destaqueTexto}>Total de Prêmios Ativos</span>
          {carregandoTotal ? <Esqueleto largura={60} altura={34} /> : <strong className={`${styles.destaqueValor} tabular`}>{doisDigitos(vm.totalAtivos ?? 0)}</strong>}
        </div>
      </header>

      <div className={styles.barraFerramentas}>
        <CampoBusca valor={vm.busca} onMudar={vm.definirBusca} placeholder="Buscar por prêmio ou categoria..." />
        <div className={styles.grupoBotoes}>
          <button
            type="button"
            className={`${styles.botaoFerramenta} ${filtrosAbertos ? styles.botaoAtivo : ''}`}
            aria-expanded={filtrosAbertos}
            aria-controls={ID_PAINEL}
            onClick={() => setFiltrosAbertos((v) => !v)}
          >
            <Icone nome="filtro" tamanho={16} />
            Filtrar
            {vm.filtrosAtivos > 0 && (
              <span className={`${styles.contadorFiltros} tabular`} aria-label={`${vm.filtrosAtivos} filtros ativos`}>
                {vm.filtrosAtivos}
              </span>
            )}
          </button>
          <BotaoAtualizar onClick={vm.atualizar} carregando={vm.atualizando} />
        </div>
      </div>

      {filtrosAbertos && (
        <FiltrosPremios
          id={ID_PAINEL}
          categorias={vm.categorias}
          total={vm.todasRecompensas?.length ?? 0}
          status={vm.status}
          idCategoria={vm.idCategoria}
          onStatus={vm.definirStatus}
          onCategoria={vm.definirCategoria}
          onLimpar={vm.limparFiltros}
          onFechar={() => setFiltrosAbertos(false)}
        />
      )}

      {bloco.status === 'error' ? (
        <div className={styles.painel}>
          <EstadoBloco tipo="erro" mensagem={bloco.error?.message} acao={vm.atualizar} />
        </div>
      ) : bloco.status === 'success' && premios.length === 0 ? (
        <div className={styles.painel}>
          <EstadoBloco
            mensagem={vm.algumFiltro ? 'Nenhum prêmio encontrado com esses filtros' : 'Nenhum prêmio cadastrado ainda'}
            acao={vm.algumFiltro ? vm.limparFiltros : () => setJanela({})}
            rotuloAcao={vm.algumFiltro ? 'Limpar filtros' : 'Cadastrar o primeiro prêmio'}
          />
        </div>
      ) : (
        <div className={styles.painel} aria-busy={carregando || bloco.recarregando || undefined}>
          <ul className={`${styles.grade} ${bloco.recarregando ? styles.recarregando : ''}`}>
            {carregando
              ? Array.from({ length: TAMANHO_PAGINA_PREMIOS }, (_, i) => (
                  <li key={i}>
                    <PremioCardEsqueleto />
                  </li>
                ))
              : premios.map((p) => (
                  <li key={p.idRecompensa}>
                    <PremioCard
                      premio={p}
                      ocupado={vm.alternandoId !== null}
                      alternando={vm.alternandoId === p.idRecompensa}
                      onEditar={(premio) => setJanela({ premio })}
                      onAlternar={vm.alternarAtivo}
                    />
                  </li>
                ))}
          </ul>

          {bloco.status === 'success' && (
            <footer className={styles.rodape}>
              <p className="tabular">
                Mostrando {formatarInteiro(primeiro)}-{formatarInteiro(ultimo)} de {formatarInteiro(envelope.total)}{' '}
                {envelope.total === 1 ? 'recompensa cadastrada' : 'recompensas cadastradas'}
              </p>
              <Paginacao pagina={envelope.pagina} totalPaginas={envelope.totalPaginas} onIrPara={vm.irParaPagina} desabilitado={bloco.recarregando} rotulo="Paginação dos prêmios" />
            </footer>
          )}
        </div>
      )}

      {janela && (
        <PremioModal
          key={janela.premio?.idRecompensa ?? 'novo'}
          premio={janela.premio}
          produtos={vm.produtos}
          recompensas={vm.todasRecompensas}
          onTentarProdutos={vm.recarregarProdutos}
          onSalvar={vm.salvarPremio}
          onFechar={() => setJanela(null)}
        />
      )}

      <Aviso aviso={vm.aviso} onFechar={vm.fecharAviso} />
    </div>
  )
}
