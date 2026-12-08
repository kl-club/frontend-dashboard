import { useState } from 'react'
import { formatarInteiro } from '../../../model/entities/pedido.js'
import { TAMANHO_PAGINA_CARDAPIO, useCardapioViewModel } from '../../../viewmodel/useCardapioViewModel.js'
import Aviso from '../../components/Aviso/Aviso.jsx'
import BotaoAtualizar from '../../components/BotaoAtualizar/BotaoAtualizar.jsx'
import CampoBusca from '../../components/CampoBusca/CampoBusca.jsx'
import CategoriaModal from '../../components/CategoriaModal/CategoriaModal.jsx'
import Esqueleto from '../../components/Esqueleto/Esqueleto.jsx'
import FiltrosCardapio from '../../components/FiltrosCardapio/FiltrosCardapio.jsx'
import Icone from '../../components/Icone/Icone.jsx'
import ProdutoModal from '../../components/ProdutoModal/ProdutoModal.jsx'
import ProdutosTable from '../../components/ProdutosTable/ProdutosTable.jsx'
import styles from './CardapioPage.module.css'

const ID_PAINEL = 'painel-filtros-cardapio'

/** Qual janela está aberta: null | { tipo: 'produto', produto? } | { tipo: 'categoria' }. */
export default function CardapioPage() {
  const vm = useCardapioViewModel()
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)
  const [janela, setJanela] = useState(null)
  const fecharJanela = () => setJanela(null)
  const carregandoTotal = vm.totalProdutos === null && vm.produtos.status !== 'error'

  return (
    <div className={styles.pagina}>
      <header className={styles.cabecalho}>
        <div className={styles.titulos}>
          <nav className={styles.trilha} aria-label="Você está em">
            <span>Cardápio</span>
            <Icone nome="setaDireita" tamanho={14} />
            <span className={styles.trilhaAtual} aria-current="page">
              Itens &amp; categorias
            </span>
          </nav>
          <h1 className={styles.titulo}>Gestão do Cardápio</h1>
          <p className={styles.subtitulo}>Controle de pratos, bebidas, preços e disponibilidade no totem de autoatendimento.</p>
          <div className={styles.acoes}>
            <button type="button" className={styles.novo} onClick={() => setJanela({ tipo: 'produto' })}>
              <Icone nome="mais" tamanho={18} />
              Novo produto
            </button>
            <button type="button" className={styles.secundario} onClick={() => setJanela({ tipo: 'categoria' })}>
              <Icone nome="categoria" tamanho={18} />
              Nova categoria
            </button>
          </div>
        </div>

        <div className={styles.destaque} aria-busy={carregandoTotal || undefined}>
          <span className={styles.destaqueRotulo}>Base ativa</span>
          {carregandoTotal ? (
            <Esqueleto largura={200} altura={30} />
          ) : (
            <strong className={`${styles.destaqueValor} tabular`}>Total de itens: {formatarInteiro(vm.totalProdutos ?? 0)}</strong>
          )}
        </div>
      </header>

      <div className={styles.barraFerramentas}>
        <CampoBusca valor={vm.busca} onMudar={vm.definirBusca} placeholder="Buscar por prato ou código..." />
        <div className={styles.grupoBotoes}>
          <button
            type="button"
            className={`${styles.botaoFerramenta} ${filtrosAbertos ? styles.botaoAtivo : ''}`}
            aria-expanded={filtrosAbertos}
            aria-controls={ID_PAINEL}
            onClick={() => setFiltrosAbertos((v) => !v)}
          >
            <Icone nome="filtro" tamanho={16} />
            Filtros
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
        <FiltrosCardapio
          id={ID_PAINEL}
          categorias={vm.categorias.data}
          contagem={vm.contagemPorCategoria}
          total={vm.totalProdutos ?? 0}
          idCategoria={vm.idCategoria}
          disponibilidade={vm.disponibilidade}
          onCategoria={vm.definirCategoriaFiltro}
          onDisponibilidade={vm.definirDisponibilidadeFiltro}
          onLimpar={vm.limparFiltros}
          onFechar={() => setFiltrosAbertos(false)}
        />
      )}

      <ProdutosTable
        bloco={vm.produtos}
        tamanho={TAMANHO_PAGINA_CARDAPIO}
        alternandoId={vm.alternandoId}
        onIrParaPagina={vm.irParaPagina}
        onTentarNovamente={vm.atualizar}
        onLimparFiltros={vm.algumFiltro ? vm.limparFiltros : undefined}
        onEditar={(produto) => setJanela({ tipo: 'produto', produto })}
        onAlternar={vm.alternarDisponibilidade}
      />

      {janela?.tipo === 'produto' && (
        <ProdutoModal
          key={janela.produto?.idProduto ?? 'novo'}
          produto={janela.produto}
          categorias={vm.categorias.data}
          onSalvar={vm.salvarProduto}
          onFechar={fecharJanela}
        />
      )}
      {janela?.tipo === 'categoria' && <CategoriaModal onCriar={vm.criarCategoria} onFechar={fecharJanela} />}

      <Aviso aviso={vm.aviso} onFechar={vm.fecharAviso} />
    </div>
  )
}
