import { formatarInteiro, formatarMoeda } from '../../../model/entities/pedido.js'
import { formatarCodigoRecompensa, rotuloStatusPremio } from '../../../model/entities/recompensa.js'
import { resumoProduto } from '../../../model/entities/produto.js'
import Chip from '../Chip/Chip.jsx'
import Esqueleto from '../Esqueleto/Esqueleto.jsx'
import Icone from '../Icone/Icone.jsx'
import ProdutoImagem from '../ProdutoImagem/ProdutoImagem.jsx'
import styles from './PremioCard.module.css'

const TONS = ['tomVerde', 'tomLaranja', 'tomNeutro']

/** Cartão de um prêmio (item de GET /recompensas). */
export default function PremioCard({ premio, ocupado, alternando, onEditar, onAlternar }) {
  const produto = premio.produto
  const ativo = premio.ativo
  const tom = TONS[(produto.categoria?.idCategoria ?? 0) % TONS.length]
  const acao = ativo ? 'Desativar no totem' : 'Ativar no totem'

  return (
    <article className={`${styles.cartao} ${ativo ? '' : styles.inativo}`} aria-label={produto.nome}>
      <div className={`${styles.capa} ${styles[tom]}`}>
        <span className={styles.categoria}>{produto.categoria?.nome ?? 'Sem categoria'}</span>
        <span className={`${styles.pontos} tabular`}>
          <Icone nome="clube" tamanho={12} />
          {formatarInteiro(premio.pontosNecessarios)} pts
        </span>
        <span className={styles.foto}>
          <ProdutoImagem key={produto.imagem ?? ''} url={produto.imagem} nome={produto.nome} tamanho={76} />
        </span>
        <span className={`${styles.codigo} tabular`}>{formatarCodigoRecompensa(premio.idRecompensa)}</span>
      </div>

      <h3 className={styles.nome}>{produto.nome}</h3>
      <p className={styles.descricao}>{resumoProduto(produto)}</p>

      <div className={styles.valor}>
        <span>Preço do produto</span>
        <strong className="tabular">{formatarMoeda(Number(produto.preco))}</strong>
      </div>

      {!produto.disponibilidade && (
        <p className={styles.alerta}>
          <Icone nome="alerta" tamanho={14} />
          Produto indisponível no cardápio: a troca é recusada até voltar.
        </p>
      )}

      <footer className={styles.rodape}>
        <Chip tom={ativo ? 'verde' : 'apagado'}>
          <span className={`${styles.ponto} ${ativo ? styles.pontoAtivo : ''}`} aria-hidden="true" />
          {rotuloStatusPremio(ativo)}
        </Chip>
        <div className={styles.acoes}>
          <button type="button" className={styles.botaoIcone} onClick={() => onEditar(premio)} aria-label={`Editar ${produto.nome}`} title="Editar prêmio">
            <Icone nome="editar" tamanho={18} />
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={ativo}
            aria-label={`Prêmio ativo no totem: ${produto.nome}`}
            title={acao}
            className={`${styles.toggle} ${ativo ? styles.ligado : ''} ${alternando ? styles.alternando : ''}`}
            onClick={() => onAlternar(premio)}
            disabled={ocupado}
          >
            <span className={styles.bolinha} />
          </button>
        </div>
      </footer>
    </article>
  )
}

export function PremioCardEsqueleto() {
  return (
    <div className={styles.cartao} aria-hidden="true">
      <Esqueleto altura={146} raio={10} />
      <Esqueleto largura="70%" altura={18} />
      <Esqueleto largura="90%" />
      <Esqueleto largura="40%" />
    </div>
  )
}
