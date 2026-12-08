import { useEffect, useId, useRef } from 'react'
import { STATUS } from '../../../model/constants/pedidos.js'
import {
  ROTULO_STATUS,
  descreverItensPedido,
  formatarCodigoCliente,
  formatarQuantidadePedidos,
  formatarSaldoPontos,
  iniciais,
  mascararCpf,
} from '../../../model/entities/cliente.js'
import {
  formatarCodigo,
  formatarDataHora,
  formatarInteiro,
  formatarMoeda,
  formatarPontos,
  formatarTelefone,
} from '../../../model/entities/pedido.js'
import Chip from '../Chip/Chip.jsx'
import Icone from '../Icone/Icone.jsx'
import styles from './ClienteDetalhes.module.css'

const TOM_STATUS = {
  [STATUS.CONCLUIDO]: 'verde',
  [STATUS.CANCELADO]: 'cancelado',
}

function Pedido({ pedido }) {
  const cancelado = pedido.statusPedido === STATUS.CANCELADO
  const itens = descreverItensPedido(pedido)
  const gastos = Number(pedido.pontosGastos) || 0
  return (
    <li className={`${styles.pedido} ${cancelado ? styles.cancelado : ''}`}>
      <div className={styles.pedidoTopo}>
        <span className={`${styles.pedidoCodigo} tabular`}>{formatarCodigo(pedido.idPedido)}</span>
        <time className={`${styles.pedidoData} tabular`} dateTime={pedido.dataHora}>
          {formatarDataHora(pedido.dataHora)}
        </time>
        <Chip tom={TOM_STATUS[pedido.statusPedido] ?? 'neutro'}>
          {ROTULO_STATUS[pedido.statusPedido] ?? pedido.statusPedido}
        </Chip>
      </div>
      {itens && <p className={styles.itens}>{itens}</p>}
      <p className={`${styles.pedidoRodape} tabular`}>
        {cancelado ? <s>{formatarMoeda(pedido.valorTotal)}</s> : <strong>{formatarMoeda(pedido.valorTotal)}</strong>}
        {!cancelado && Number(pedido.pontosGerados) > 0 && <Chip tom="pontos">{formatarPontos(pedido.pontosGerados)}</Chip>}
        {!cancelado && gastos > 0 && <Chip tom="neutro">{`−${formatarInteiro(gastos)} pts resgatados`}</Chip>}
      </p>
    </li>
  )
}

/**
 * Detalhes do cliente num <dialog> modal (showModal prende o foco; Esc e clique no fundo fecham).
 * `cliente` é o resultado de `resumirCliente`; null mantém o diálogo fechado.
 */
export default function ClienteDetalhes({ cliente, onFechar }) {
  const ref = useRef(null)
  const idTitulo = useId()
  const aberto = Boolean(cliente)

  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return
    if (aberto && !dialogo.open) dialogo.showModal()
    else if (!aberto && dialogo.open) dialogo.close()
  }, [aberto])

  return (
    <dialog
      ref={ref}
      className={styles.dialogo}
      aria-labelledby={idTitulo}
      onCancel={(e) => {
        e.preventDefault()
        onFechar()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onFechar()
      }}
    >
      {cliente && (
        <div className={styles.caixa}>
          <header className={styles.cabecalho}>
            <span className={styles.avatar} aria-hidden="true">
              {iniciais(cliente.nome)}
            </span>
            <div className={styles.identificacao}>
              <h2 id={idTitulo} className={styles.titulo}>
                {cliente.nome}
              </h2>
              <p className={`${styles.contato} tabular`}>
                {formatarCodigoCliente(cliente.idUsuario)} · CPF {mascararCpf(cliente.cpf)} ·{' '}
                {formatarTelefone(cliente.telefone) || '—'}
              </p>
            </div>
            <button type="button" className={styles.fechar} onClick={onFechar} aria-label="Fechar detalhes">
              <Icone nome="fechar" tamanho={18} />
            </button>
          </header>

          <dl className={styles.numeros}>
            <div>
              <dt>Total gasto</dt>
              <dd className="tabular">{formatarMoeda(cliente.totalGasto)}</dd>
            </div>
            <div>
              <dt>Pedidos</dt>
              <dd className="tabular">{formatarQuantidadePedidos(cliente.totalPedidos)}</dd>
            </div>
            <div>
              <dt>Saldo de pontos</dt>
              <dd className={`${styles.pontos} tabular`}>{formatarSaldoPontos(cliente.saldoPontos)}</dd>
            </div>
          </dl>

          <section className={styles.historico} aria-label="Pedidos do cliente">
            <h3 className={styles.subtitulo}>Pedidos</h3>
            {cliente.pedidos.length === 0 ? (
              <p className={styles.vazio}>Este cliente ainda não fez pedidos.</p>
            ) : (
              <ul className={styles.lista}>
                {cliente.pedidos.map((p) => (
                  <Pedido key={p.idPedido} pedido={p} />
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </dialog>
  )
}
