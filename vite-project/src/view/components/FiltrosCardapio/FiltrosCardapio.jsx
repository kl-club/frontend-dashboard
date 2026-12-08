import { FILTRO_DISPONIBILIDADE, ROTULO_FILTRO_DISPONIBILIDADE } from '../../../model/entities/produto.js'
import BotaoAcao from '../BotaoAcao/BotaoAcao.jsx'
import styles from './FiltrosCardapio.module.css'

const DISPONIBILIDADES = Object.values(FILTRO_DISPONIBILIDADE)

/**
 * Painel de filtros do cardápio: categoria (com a quantidade de produtos de cada uma) e disponibilidade.
 * Aplica ao clicar. `categorias` é a lista da API; `contagem` mapeia idCategoria → quantidade; `total` é o
 * número de produtos de todas as categorias.
 */
export default function FiltrosCardapio({
  id,
  categorias,
  contagem,
  total,
  idCategoria,
  disponibilidade,
  onCategoria,
  onDisponibilidade,
  onLimpar,
  onFechar,
}) {
  const opcoes = [{ idCategoria: '', nome: 'Todas', quantidade: total }].concat(
    (categorias ?? []).map((c) => ({
      idCategoria: c.idCategoria,
      nome: c.ativo === false ? `${c.nome} (inativa)` : c.nome,
      quantidade: contagem[c.idCategoria] ?? 0,
    })),
  )

  return (
    <section
      id={id}
      className={styles.painel}
      aria-label="Filtros do cardápio"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onFechar()
      }}
    >
      <div className={styles.grupo}>
        <h3 className={styles.titulo}>Categoria</h3>
        <div className={styles.opcoes}>
          {opcoes.map((o) => {
            const ativo = String(o.idCategoria) === String(idCategoria)
            return (
              <button
                key={o.idCategoria === '' ? 'todas' : o.idCategoria}
                type="button"
                className={`${styles.opcao} ${ativo ? styles.opcaoAtiva : ''}`}
                aria-pressed={ativo}
                onClick={() => onCategoria(o.idCategoria === '' ? '' : String(o.idCategoria))}
              >
                {o.nome}
                <span className={`${styles.quantidade} tabular`}>{o.quantidade ?? 0}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className={styles.grupo}>
        <h3 className={styles.titulo}>Disponibilidade</h3>
        <div className={styles.opcoes}>
          {DISPONIBILIDADES.map((valor) => {
            const ativo = valor === disponibilidade
            return (
              <button
                key={valor}
                type="button"
                className={`${styles.opcao} ${ativo ? styles.opcaoAtiva : ''}`}
                aria-pressed={ativo}
                onClick={() => onDisponibilidade(valor)}
              >
                {ROTULO_FILTRO_DISPONIBILIDADE[valor]}
              </button>
            )
          })}
        </div>
      </div>

      <div className={styles.botoes}>
        <BotaoAcao variante="secundario" onClick={onLimpar}>
          Limpar filtros
        </BotaoAcao>
        <BotaoAcao onClick={onFechar}>Concluir</BotaoAcao>
      </div>
    </section>
  )
}
