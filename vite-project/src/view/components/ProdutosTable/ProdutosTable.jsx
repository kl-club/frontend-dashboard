import { formatarInteiro, formatarMoeda, formatarPontos } from '../../../model/entities/pedido.js'
import { formatarCodigoProduto, resumoProduto, rotuloDisponibilidade } from '../../../model/entities/produto.js'
import Chip from '../Chip/Chip.jsx'
import Esqueleto from '../Esqueleto/Esqueleto.jsx'
import EstadoBloco from '../EstadoBloco/EstadoBloco.jsx'
import Icone from '../Icone/Icone.jsx'
import Paginacao from '../Paginacao/Paginacao.jsx'
import ProdutoImagem from '../ProdutoImagem/ProdutoImagem.jsx'
import styles from './ProdutosTable.module.css'

const COLUNAS = ['ID', 'Foto', 'Prato / item', 'Categoria', 'Preço', 'Pontos', 'Status', 'Ações']

/**
 * Linha do produto (item de GET /produtos). `onEditar(produto)` abre a edição; `onAlternar(produto)` liga/desliga
 * a disponibilidade. `ocupado` desabilita o toggle enquanto uma troca está em andamento.
 */
function Linha({ produto, ocupado, alternando, onEditar, onAlternar }) {
  const disponivel = produto.disponibilidade
  const categoria = produto.categoria
  return (
    <tr className={`${styles.linha} ${disponivel ? '' : styles.indisponivel}`}>
      <td data-rotulo="ID" className={`${styles.codigo} tabular`}>
        {formatarCodigoProduto(produto.idProduto)}
      </td>
      <td data-rotulo="Foto" className={styles.foto}>
        <ProdutoImagem key={produto.imagem ?? ''} url={produto.imagem} nome={produto.nome} tamanho={52} />
      </td>
      <td data-rotulo="Prato" className={styles.prato}>
        <strong>{produto.nome}</strong>
        <span className={styles.resumo} title={resumoProduto(produto)}>
          {resumoProduto(produto)}
        </span>
      </td>
      <td data-rotulo="Categoria">
        {categoria ? (
          <Chip tom={categoria.ativo === false ? 'apagado' : 'neutro'} title={categoria.ativo === false ? 'Categoria inativa' : undefined}>
            {categoria.nome}
          </Chip>
        ) : (
          '—'
        )}
      </td>
      <td data-rotulo="Preço" className={`${styles.preco} tabular`}>
        {formatarMoeda(Number(produto.preco))}
      </td>
      <td data-rotulo="Pontos">
        <Chip tom="pontos" icone="clube" className="tabular">
          {formatarPontos(produto.pontuacao)}
        </Chip>
      </td>
      <td data-rotulo="Status">
        <Chip tom={disponivel ? 'verde' : 'apagado'}>
          <span className={`${styles.ponto} ${disponivel ? styles.pontoAtivo : ''}`} aria-hidden="true" />
          {rotuloDisponibilidade(disponivel)}
        </Chip>
      </td>
      <td data-rotulo="Ações" className={styles.acoes}>
        <div className={styles.grupoAcoes}>
          <button
            type="button"
            className={styles.editar}
            onClick={() => onEditar(produto)}
            aria-label={`Editar ${produto.nome}`}
            title="Editar produto"
          >
            <Icone nome="editar" tamanho={18} />
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={disponivel}
            aria-label={`Disponibilidade de ${produto.nome}`}
            title={disponivel ? 'Marcar como indisponível' : 'Marcar como disponível'}
            className={`${styles.toggle} ${disponivel ? styles.ligado : ''} ${alternando ? styles.alternando : ''}`}
            onClick={() => onAlternar(produto)}
            disabled={ocupado}
          >
            <span className={styles.bolinha} />
          </button>
        </div>
      </td>
    </tr>
  )
}

export default function ProdutosTable({
  bloco,
  tamanho,
  alternandoId,
  onIrParaPagina,
  onTentarNovamente,
  onLimparFiltros,
  onEditar,
  onAlternar,
}) {
  const envelope = bloco.data
  const produtos = envelope?.conteudo ?? []
  const carregando = bloco.status === 'loading'

  if (bloco.status === 'error') {
    return (
      <div className={styles.painel}>
        <EstadoBloco tipo="erro" mensagem={bloco.error?.message} acao={onTentarNovamente} />
      </div>
    )
  }

  if (bloco.status === 'success' && produtos.length === 0) {
    return (
      <div className={styles.painel}>
        <EstadoBloco
          mensagem={onLimparFiltros ? 'Nenhum produto encontrado com esses filtros' : 'Nenhum produto cadastrado ainda'}
          acao={onLimparFiltros}
          rotuloAcao="Limpar filtros"
        />
      </div>
    )
  }

  return (
    <div className={styles.painel} aria-busy={carregando || bloco.recarregando || undefined}>
      <div className={`${styles.rolagem} ${bloco.recarregando ? styles.recarregando : ''}`}>
        <table className={styles.tabela}>
          <thead>
            <tr>
              {COLUNAS.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {carregando
              ? Array.from({ length: Math.min(tamanho, 6) }, (_, i) => (
                  <tr key={i} className={styles.linha}>
                    {COLUNAS.map((c) => (
                      <td key={c} data-rotulo={c}>
                        <Esqueleto largura="75%" />
                      </td>
                    ))}
                  </tr>
                ))
              : produtos.map((p) => (
                  <Linha
                    key={p.idProduto}
                    produto={p}
                    ocupado={alternandoId !== null}
                    alternando={alternandoId === p.idProduto}
                    onEditar={onEditar}
                    onAlternar={onAlternar}
                  />
                ))}
          </tbody>
        </table>
      </div>

      {bloco.status === 'success' && (
        <footer className={styles.rodape}>
          <p className="tabular">
            Mostrando {formatarInteiro(produtos.length)} de {formatarInteiro(envelope.total)}{' '}
            {envelope.total === 1 ? 'item' : 'itens'}
          </p>
          <Paginacao
            pagina={envelope.pagina}
            totalPaginas={envelope.totalPaginas}
            onIrPara={onIrParaPagina}
            desabilitado={bloco.recarregando}
            rotulo="Paginação do cardápio"
          />
        </footer>
      )}
    </div>
  )
}
