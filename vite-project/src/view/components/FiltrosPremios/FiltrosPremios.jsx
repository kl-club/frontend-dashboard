import { FILTRO_STATUS, ROTULO_FILTRO_STATUS } from '../../../model/entities/recompensa.js'
import BotaoAcao from '../BotaoAcao/BotaoAcao.jsx'
import styles from './FiltrosPremios.module.css'

const STATUS = Object.values(FILTRO_STATUS)

/** Painel de filtros dos prêmios: status no totem e categoria do produto (com a quantidade de cada uma). */
export default function FiltrosPremios({ id, categorias, total, status, idCategoria, onStatus, onCategoria, onLimpar, onFechar }) {
  const categoriasOpcoes = [{ idCategoria: '', nome: 'Todas', quantidade: total }].concat(categorias)

  return (
    <section
      id={id}
      className={styles.painel}
      aria-label="Filtros dos prêmios"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onFechar()
      }}
    >
      <div className={styles.grupo}>
        <h3 className={styles.titulo}>Status</h3>
        <div className={styles.opcoes}>
          {STATUS.map((valor) => {
            const ativo = valor === status
            return (
              <button key={valor} type="button" className={`${styles.opcao} ${ativo ? styles.opcaoAtiva : ''}`} aria-pressed={ativo} onClick={() => onStatus(valor)}>
                {ROTULO_FILTRO_STATUS[valor]}
              </button>
            )
          })}
        </div>
      </div>

      <div className={styles.grupo}>
        <h3 className={styles.titulo}>Categoria</h3>
        <div className={styles.opcoes}>
          {categoriasOpcoes.map((c) => {
            const ativo = String(c.idCategoria) === String(idCategoria)
            return (
              <button
                key={c.idCategoria === '' ? 'todas' : c.idCategoria}
                type="button"
                className={`${styles.opcao} ${ativo ? styles.opcaoAtiva : ''}`}
                aria-pressed={ativo}
                onClick={() => onCategoria(c.idCategoria === '' ? '' : String(c.idCategoria))}
              >
                {c.nome}
                <span className={`${styles.quantidade} tabular`}>{c.quantidade}</span>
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
