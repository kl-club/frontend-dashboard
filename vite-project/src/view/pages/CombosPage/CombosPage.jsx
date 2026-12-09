import { useState } from 'react'
import { formatarInteiro } from '../../../model/entities/pedido.js'
import { doisDigitos } from '../../../model/entities/recompensa.js'
import { TAMANHO_PAGINA_COMBOS, useCombosViewModel } from '../../../viewmodel/useCombosViewModel.js'
import Aviso from '../../components/Aviso/Aviso.jsx'
import BotaoAtualizar from '../../components/BotaoAtualizar/BotaoAtualizar.jsx'
import CampoBusca from '../../components/CampoBusca/CampoBusca.jsx'
import ComboCard, { ComboCardEsqueleto } from '../../components/ComboCard/ComboCard.jsx'
import ComboModal from '../../components/ComboModal/ComboModal.jsx'
import Esqueleto from '../../components/Esqueleto/Esqueleto.jsx'
import EstadoBloco from '../../components/EstadoBloco/EstadoBloco.jsx'
import FiltrosCombos from '../../components/FiltrosCombos/FiltrosCombos.jsx'
import Icone from '../../components/Icone/Icone.jsx'
import Paginacao from '../../components/Paginacao/Paginacao.jsx'
import styles from './CombosPage.module.css'

const ID_PAINEL = 'painel-filtros-combos'

/** Tela de Combos (/combos). `janela`: null | { combo? } (cadastro quando não há `combo`). */
export default function CombosPage() {
  const vm = useCombosViewModel()
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)
  const [janela, setJanela] = useState(null)
  const bloco = vm.combos
  const envelope = bloco.data
  const combos = envelope?.conteudo ?? []
  const carregando = bloco.status === 'loading'
  const carregandoTotal = vm.totalAtivos === null && bloco.status !== 'error'
  const primeiro = envelope && envelope.total > 0 ? (envelope.pagina - 1) * envelope.tamanho + 1 : 0
  const ultimo = envelope ? primeiro + combos.length - 1 : 0

  return (
    <div className={styles.pagina}>
      <header className={styles.cabecalho}>
        <div className={styles.titulos}>
          <nav className={styles.trilha} aria-label="Você está em">
            <Icone nome="sacola" tamanho={14} />
            <span className={styles.trilhaAtual} aria-current="page">
              Cardápio &amp; autoatendimento
            </span>
          </nav>
          <h1 className={styles.titulo}>Gestão de Combos</h1>
          <p className={styles.subtitulo}>Monte pacotes de produtos com preço e pontos próprios para vender no totem.</p>
          <div className={styles.acoes}>
            <button type="button" className={styles.novo} onClick={() => setJanela({})}>
              <Icone nome="mais" tamanho={18} />
              Novo Combo
            </button>
          </div>
        </div>

        <div className={styles.destaque} aria-busy={carregandoTotal || undefined}>
          <span className={styles.destaqueRotulo}>Combos no totem</span>
          <span className={styles.destaqueTexto}>Total de Combos Ativos</span>
          {carregandoTotal ? (
            <Esqueleto largura={60} altura={34} />
          ) : (
            <strong className={`${styles.destaqueValor} tabular`}>{doisDigitos(vm.totalAtivos ?? 0)}</strong>
          )}
          {vm.totalForaDoTotem > 0 && (
            <span className={styles.destaqueExtra}>
              {vm.totalForaDoTotem === 1 ? '1 ativo fora do totem' : `${vm.totalForaDoTotem} ativos fora do totem`} (produto indisponível)
            </span>
          )}
        </div>
      </header>

      <div className={styles.barraFerramentas}>
        <CampoBusca valor={vm.busca} onMudar={vm.definirBusca} placeholder="Buscar por combo, produto, categoria ou código..." />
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
        <FiltrosCombos
          id={ID_PAINEL}
          categorias={vm.categoriasFiltro}
          total={vm.todosCombos?.length ?? 0}
          status={vm.status}
          venda={vm.venda}
          idCategoria={vm.idCategoria}
          onStatus={vm.definirStatus}
          onVenda={vm.definirVenda}
          onCategoria={vm.definirCategoria}
          onLimpar={vm.limparFiltros}
          onFechar={() => setFiltrosAbertos(false)}
        />
      )}

      {bloco.status === 'error' ? (
        <div className={styles.painel}>
          <EstadoBloco tipo="erro" mensagem={bloco.error?.message} acao={vm.atualizar} />
        </div>
      ) : bloco.status === 'success' && combos.length === 0 ? (
        <div className={styles.painel}>
          <EstadoBloco
            mensagem={vm.algumFiltro ? 'Nenhum combo encontrado com esses filtros' : 'Nenhum combo cadastrado ainda'}
            acao={vm.algumFiltro ? vm.limparFiltros : () => setJanela({})}
            rotuloAcao={vm.algumFiltro ? 'Limpar filtros' : 'Cadastrar o primeiro combo'}
          />
        </div>
      ) : (
        <div className={styles.painel} aria-busy={carregando || bloco.recarregando || undefined}>
          <ul className={`${styles.grade} ${bloco.recarregando ? styles.recarregando : ''}`}>
            {carregando
              ? Array.from({ length: TAMANHO_PAGINA_COMBOS }, (_, i) => (
                  <li key={i}>
                    <ComboCardEsqueleto />
                  </li>
                ))
              : combos.map((c) => (
                  <li key={c.idCombo}>
                    <ComboCard
                      combo={c}
                      ocupado={vm.alternandoId !== null}
                      alternando={vm.alternandoId === c.idCombo}
                      onEditar={(combo) => setJanela({ combo })}
                      onAlternar={vm.alternarAtivo}
                    />
                  </li>
                ))}
          </ul>

          {bloco.status === 'success' && (
            <footer className={styles.rodape}>
              <p className="tabular">
                Mostrando {formatarInteiro(primeiro)}-{formatarInteiro(ultimo)} de {formatarInteiro(envelope.total)}{' '}
                {envelope.total === 1 ? 'combo cadastrado' : 'combos cadastrados'}
              </p>
              <Paginacao
                pagina={envelope.pagina}
                totalPaginas={envelope.totalPaginas}
                onIrPara={vm.irParaPagina}
                desabilitado={bloco.recarregando}
                rotulo="Paginação dos combos"
              />
            </footer>
          )}
        </div>
      )}

      {janela && (
        <ComboModal
          key={janela.combo?.idCombo ?? 'novo'}
          combo={janela.combo}
          produtos={vm.produtos}
          categorias={vm.categorias}
          onTentarProdutos={vm.recarregarProdutos}
          onTentarCategorias={vm.recarregarCategorias}
          onSalvar={vm.salvarCombo}
          onFechar={() => setJanela(null)}
        />
      )}

      <Aviso aviso={vm.aviso} onFechar={vm.fecharAviso} />
    </div>
  )
}
