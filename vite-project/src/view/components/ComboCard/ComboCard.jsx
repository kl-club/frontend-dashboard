import { formatarInteiro, formatarMoeda } from '../../../model/entities/pedido.js'
import { formatarCodigoCombo, motivoForaDoTotem, rotuloStatusCombo } from '../../../model/entities/combo.js'
import Chip from '../Chip/Chip.jsx'
import Esqueleto from '../Esqueleto/Esqueleto.jsx'
import Icone from '../Icone/Icone.jsx'
import ProdutoImagem from '../ProdutoImagem/ProdutoImagem.jsx'
import styles from './ComboCard.module.css'

const TONS = ['tomVerde', 'tomLaranja', 'tomNeutro']

/**
 * Cartão de um combo (item de GET /combos): categoria, pontos, foto, código, nome, descrição, composição,
 * preço e status. Combo ativo que não está à venda (`disponivel: false`) mostra quais produtos o bloqueiam.
 */
export default function ComboCard({ combo, ocupado, alternando, onEditar, onAlternar }) {
  const ativo = combo.ativo
  const tom = TONS[(combo.categoria?.idCategoria ?? 0) % TONS.length]
  const acao = ativo ? 'Desativar no totem' : 'Ativar no totem'
  const motivo = motivoForaDoTotem(combo)

  return (
    <article className={`${styles.cartao} ${ativo ? '' : styles.inativo}`} aria-label={combo.nome}>
      <div className={`${styles.capa} ${styles[tom]}`}>
        <span className={styles.categoria}>{combo.categoria?.nome ?? 'Sem categoria'}</span>
        <span className={`${styles.pontos} tabular`} title="Pontos que o cliente ganha por combo">
          <Icone nome="clube" tamanho={12} />+{formatarInteiro(combo.pontuacao)} pts
        </span>
        <span className={styles.foto}>
          <ProdutoImagem key={combo.imagem ?? ''} url={combo.imagem} nome={combo.nome} tamanho={76} />
        </span>
        <span className={`${styles.codigo} tabular`}>{formatarCodigoCombo(combo.idCombo)}</span>
      </div>

      <h3 className={styles.nome}>{combo.nome}</h3>
      <p className={styles.descricao}>{combo.descricao?.trim() || '—'}</p>

      <ul className={styles.composicao} aria-label="Produtos do combo">
        {(combo.produtos ?? []).map((cp) => {
          const indisponivel = cp.produto?.disponibilidade === false
          return (
            <li
              key={cp.produto?.idProduto}
              className={indisponivel ? styles.indisponivel : undefined}
              title={indisponivel ? 'Indisponível no cardápio' : undefined}
            >
              {cp.quantidade}× {cp.produto?.nome}
            </li>
          )
        })}
      </ul>

      <div className={styles.valor}>
        <span>Preço do combo</span>
        <strong className="tabular">{formatarMoeda(Number(combo.preco))}</strong>
      </div>

      {motivo && (
        <p className={styles.alerta}>
          <Icone nome="alerta" tamanho={14} />
          {motivo}
        </p>
      )}

      <footer className={styles.rodape}>
        <Chip tom={ativo ? 'verde' : 'apagado'}>
          <span className={`${styles.ponto} ${ativo ? styles.pontoAtivo : ''}`} aria-hidden="true" />
          {rotuloStatusCombo(ativo)}
        </Chip>
        <div className={styles.acoes}>
          <button type="button" className={styles.botaoIcone} onClick={() => onEditar(combo)} aria-label={`Editar ${combo.nome}`} title="Editar combo">
            <Icone nome="editar" tamanho={18} />
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={ativo}
            aria-label={`Combo ativo no totem: ${combo.nome}`}
            title={acao}
            className={`${styles.toggle} ${ativo ? styles.ligado : ''} ${alternando ? styles.alternando : ''}`}
            onClick={() => onAlternar(combo)}
            disabled={ocupado}
          >
            <span className={styles.bolinha} />
          </button>
        </div>
      </footer>
    </article>
  )
}

export function ComboCardEsqueleto() {
  return (
    <div className={styles.cartao} aria-hidden="true">
      <Esqueleto altura={146} raio={10} />
      <Esqueleto largura="70%" altura={18} />
      <Esqueleto largura="90%" />
      <Esqueleto largura="60%" />
      <Esqueleto largura="40%" />
    </div>
  )
}
