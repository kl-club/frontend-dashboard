import {
  FILTRO_STATUS_COMBO,
  FILTRO_VENDA,
  ROTULO_FILTRO_STATUS_COMBO,
  ROTULO_FILTRO_VENDA,
} from '../../../model/entities/combo.js'
import BotaoAcao from '../BotaoAcao/BotaoAcao.jsx'
import styles from './FiltrosCombos.module.css'

const STATUS = Object.values(FILTRO_STATUS_COMBO)
const VENDA = Object.values(FILTRO_VENDA)

function GrupoOpcoes({ titulo, opcoes, rotulos, valor, onEscolher }) {
  return (
    <div className={styles.grupo}>
      <h3 className={styles.titulo}>{titulo}</h3>
      <div className={styles.opcoes}>
        {opcoes.map((opcao) => {
          const ativo = opcao === valor
          return (
            <button key={opcao} type="button" className={`${styles.opcao} ${ativo ? styles.opcaoAtiva : ''}`} aria-pressed={ativo} onClick={() => onEscolher(opcao)}>
              {rotulos[opcao]}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Painel de filtros dos combos: status, venda no totem e categoria (com a quantidade de cada uma). */
export default function FiltrosCombos({ id, categorias, total, status, venda, idCategoria, onStatus, onVenda, onCategoria, onLimpar, onFechar }) {
  const categoriasOpcoes = [{ idCategoria: '', nome: 'Todas', quantidade: total }].concat(categorias)

  return (
    <section
      id={id}
      className={styles.painel}
      aria-label="Filtros dos combos"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onFechar()
      }}
    >
      <GrupoOpcoes titulo="Status" opcoes={STATUS} rotulos={ROTULO_FILTRO_STATUS_COMBO} valor={status} onEscolher={onStatus} />
      <GrupoOpcoes titulo="Venda no totem" opcoes={VENDA} rotulos={ROTULO_FILTRO_VENDA} valor={venda} onEscolher={onVenda} />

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
