import {
  formatarCodigoCliente,
  formatarQuantidadePedidos,
  formatarSaldoPontos,
  iniciais,
  mascararCpf,
  tomAvatar,
} from '../../../model/entities/cliente.js'
import { formatarInteiro, formatarMoeda, formatarTelefone } from '../../../model/entities/pedido.js'
import Chip from '../Chip/Chip.jsx'
import Esqueleto from '../Esqueleto/Esqueleto.jsx'
import EstadoBloco from '../EstadoBloco/EstadoBloco.jsx'
import Paginacao from '../Paginacao/Paginacao.jsx'
import styles from './ClientesTable.module.css'

const ROTULO_SEM_NOME = 'Sem nome'

const COLUNAS = ['ID', 'Nome do cliente', 'Total gasto', 'Total de pedidos', 'Saldo de pontos', 'Telefone / contato', 'Ação']

const CLASSE_AVATAR = {
  verde: styles.avatarVerde,
  neutro: styles.avatarNeutro,
  claro: styles.avatarClaro,
}

/**
 * Linha da tabela (resultado de `resumirCliente`): `{ idUsuario, nome, cpf, telefone, totalGasto,
 * totalPedidos, saldoPontos }`. `onVerDetalhes` ausente deixa o botão desabilitado.
 */
function Linha({ cliente, onVerDetalhes }) {
  const nome = cliente.nome || ROTULO_SEM_NOME
  const telefone = formatarTelefone(cliente.telefone)

  return (
    <tr className={styles.linha}>
      <td data-rotulo="ID" className={`${styles.codigo} tabular`}>
        {formatarCodigoCliente(cliente.idUsuario)}
      </td>
      <td data-rotulo="Cliente">
        <div className={styles.cliente}>
          <span className={`${styles.avatar} ${CLASSE_AVATAR[tomAvatar(cliente.idUsuario)]}`} aria-hidden="true">
            {iniciais(cliente.nome)}
          </span>
          <span className={styles.identificacao}>
            <strong>{nome}</strong>
            <span className={`${styles.documento} tabular`} title="CPF (parcialmente oculto)">
              {mascararCpf(cliente.cpf)}
            </span>
          </span>
        </div>
      </td>
      <td data-rotulo="Total gasto" className={`${styles.gasto} tabular`}>
        {formatarMoeda(cliente.totalGasto)}
      </td>
      <td data-rotulo="Pedidos" className={`${styles.pedidos} tabular`}>
        {formatarQuantidadePedidos(cliente.totalPedidos)}
      </td>
      <td data-rotulo="Pontos">
        <Chip tom="pontos" icone="chama" className="tabular">
          {formatarSaldoPontos(cliente.saldoPontos)}
        </Chip>
      </td>
      <td data-rotulo="Telefone" className={`${styles.telefone} tabular`}>
        {telefone || '—'}
      </td>
      <td data-rotulo="Ação" className={styles.acao}>
        <button
          type="button"
          className={styles.detalhes}
          onClick={onVerDetalhes ? () => onVerDetalhes(cliente) : undefined}
          disabled={!onVerDetalhes}
          title={onVerDetalhes ? undefined : 'Disponível em uma próxima sprint'}
          aria-label={`Ver detalhes de ${nome}`}
        >
          Ver detalhes
        </button>
      </td>
    </tr>
  )
}

export default function ClientesTable({ bloco, tamanho, onIrParaPagina, onTentarNovamente, onLimparBusca, onVerDetalhes }) {
  const envelope = bloco.data
  const clientes = envelope?.conteudo ?? []
  const carregando = bloco.status === 'loading'

  if (bloco.status === 'error') {
    return (
      <div className={styles.painel}>
        <EstadoBloco tipo="erro" mensagem={bloco.error?.message} acao={onTentarNovamente} />
      </div>
    )
  }

  if (bloco.status === 'success' && clientes.length === 0) {
    return (
      <div className={styles.painel}>
        <EstadoBloco
          mensagem={onLimparBusca ? 'Nenhum cliente encontrado com essa busca' : 'Nenhum cliente cadastrado ainda'}
          acao={onLimparBusca}
          rotuloAcao="Limpar busca"
        />
      </div>
    )
  }

  const inicio = envelope ? (envelope.pagina - 1) * envelope.tamanho + 1 : 0
  const fim = envelope ? inicio + clientes.length - 1 : 0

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
              : clientes.map((c) => <Linha key={c.idUsuario} cliente={c} onVerDetalhes={onVerDetalhes} />)}
          </tbody>
        </table>
      </div>

      {bloco.status === 'success' && (
        <footer className={styles.rodape}>
          <p className="tabular">
            Exibindo {formatarInteiro(inicio)}–{formatarInteiro(fim)} de {formatarInteiro(envelope.total)} registros
          </p>
          <Paginacao
            pagina={envelope.pagina}
            totalPaginas={envelope.totalPaginas}
            onIrPara={onIrParaPagina}
            desabilitado={bloco.recarregando}
            rotulo="Paginação de clientes"
          />
        </footer>
      )}
    </div>
  )
}
