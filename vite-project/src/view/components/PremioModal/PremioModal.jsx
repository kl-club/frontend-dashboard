import { useId, useMemo, useRef, useState } from 'react'
import { formatarMoeda } from '../../../model/entities/pedido.js'
import {
  FORMULARIO_PREMIO_VAZIO,
  PONTOS_MAXIMO,
  formatarCodigoRecompensa,
  premioParaFormulario,
  produtosParaPremio,
  validarPremio,
} from '../../../model/entities/recompensa.js'
import BotaoAcao from '../BotaoAcao/BotaoAcao.jsx'
import CampoModal from '../CampoModal/CampoModal.jsx'
import Icone from '../Icone/Icone.jsx'
import JanelaModal from '../JanelaModal/JanelaModal.jsx'
import styles from './PremioModal.module.css'

/**
 * Janela de cadastro e edição de prêmio (recompensa). Sem `premio` é o cadastro; com `premio` (item da API)
 * é a edição.
 *
 * - `produtos`: bloco da lista de produtos ({ status, data, error }); só aparecem os que ainda não têm prêmio
 *   (na edição, também o produto do próprio prêmio).
 * - `recompensas`: todas as recompensas da API, para saber quais produtos já têm prêmio.
 * - `onSalvar({ idRecompensa, corpo, ativo })`: devolve `{ ok: true }` ou `{ ok: false, campos, mensagem }`.
 */
export default function PremioModal({ premio, produtos, recompensas, onTentarProdutos, onSalvar, onFechar }) {
  const edicao = Boolean(premio)
  const [valores, setValores] = useState(() => (premio ? premioParaFormulario(premio) : { ...FORMULARIO_PREMIO_VAZIO }))
  const [erros, setErros] = useState({})
  const [mensagem, setMensagem] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const formRef = useRef(null)
  const idFormulario = useId()
  const nomeStatus = useId()

  const opcoes = useMemo(
    () => produtosParaPremio(produtos.data, recompensas, premio),
    [produtos.data, recompensas, premio],
  )
  const escolhido = useMemo(() => {
    const todos = produtos.data ?? []
    return todos.find((p) => String(p.idProduto) === valores.idProduto) ?? (premio && String(premio.produto.idProduto) === valores.idProduto ? premio.produto : null)
  }, [produtos.data, valores.idProduto, premio])

  const carregandoProdutos = produtos.status === 'loading'
  const erroProdutos = produtos.status === 'error'
  const semProdutos = produtos.status === 'success' && opcoes.length === 0

  const mudar = (campo) => (e) => {
    const valor = e.target.value
    setValores((v) => ({ ...v, [campo]: valor }))
    const chaveErro = campo === 'pontos' ? 'pontosNecessarios' : campo
    if (erros[chaveErro]) setErros((x) => ({ ...x, [chaveErro]: undefined }))
  }

  function focarPrimeiroInvalido(mapa) {
    const primeiro = Object.keys(mapa).find((c) => mapa[c])
    const campo = primeiro === 'pontosNecessarios' ? 'pontos' : primeiro
    formRef.current?.elements[campo]?.focus()
  }

  async function enviar(e) {
    e.preventDefault()
    if (enviando) return
    const { erros: invalidos, corpo } = validarPremio(valores)
    if (!corpo) {
      setErros(invalidos)
      setMensagem(null)
      focarPrimeiroInvalido(invalidos)
      return
    }

    setEnviando(true)
    setMensagem(null)
    const resultado = await onSalvar({ idRecompensa: premio?.idRecompensa, corpo, ativo: valores.ativo })
    setEnviando(false)

    if (resultado.ok) {
      onFechar()
      return
    }
    setErros(resultado.campos ?? {})
    setMensagem(resultado.mensagem ?? null)
    focarPrimeiroInvalido(resultado.campos ?? {})
  }

  let dicaProduto
  if (carregandoProdutos) dicaProduto = 'Carregando produtos...'
  else if (semProdutos) dicaProduto = 'Todos os produtos já têm prêmio. Cadastre um novo produto no Cardápio.'
  else if (escolhido) dicaProduto = `Preço no cardápio: ${formatarMoeda(Number(escolhido.preco))}`

  return (
    <JanelaModal
      icone="presente"
      titulo={edicao ? 'Editar prêmio' : 'Cadastro de Novo Prêmio'}
      subtitulo={
        edicao
          ? `${formatarCodigoRecompensa(premio.idRecompensa)} · altere o produto ou o custo em pontos`
          : 'Escolha um produto do cardápio que o cliente poderá levar de graça trocando pontos no autoatendimento.'
      }
      largura={560}
      onFechar={onFechar}
      ocupado={enviando}
      rodape={
        <>
          <BotaoAcao variante="secundario" onClick={onFechar} desabilitado={enviando}>
            Cancelar
          </BotaoAcao>
          <BotaoAcao tipo="submit" form={idFormulario} carregando={enviando} desabilitado={erroProdutos}>
            {!enviando && <Icone nome="check" tamanho={16} />}
            {edicao ? 'Salvar alterações' : 'Salvar Prêmio'}
          </BotaoAcao>
        </>
      }
    >
      <form id={idFormulario} ref={formRef} className={styles.formulario} onSubmit={enviar} noValidate>
        <CampoModal rotulo="Produto do prêmio" obrigatorio erro={erros.idProduto} dica={dicaProduto}>
          {(a) => (
            <select
              {...a}
              name="idProduto"
              value={valores.idProduto}
              onChange={mudar('idProduto')}
              disabled={enviando || carregandoProdutos || erroProdutos}
            >
              <option value="">{carregandoProdutos ? 'Carregando...' : 'Selecione um produto...'}</option>
              {opcoes.map((p) => (
                <option key={p.idProduto} value={p.idProduto}>
                  {p.nome}
                  {p.disponibilidade ? '' : ' (indisponível)'}
                </option>
              ))}
            </select>
          )}
        </CampoModal>

        {erroProdutos && (
          <p className={styles.mensagem} role="alert">
            <Icone nome="alerta" tamanho={16} />
            {produtos.error?.message ?? 'Não foi possível carregar os produtos.'}
            <button type="button" className={styles.tentar} onClick={onTentarProdutos}>
              Tentar novamente
            </button>
          </p>
        )}

        <CampoModal
          rotulo="Custo (Pontos)"
          obrigatorio
          erro={erros.pontosNecessarios}
          acessorio={<span className={styles.exemplo}>EX: 10 PTS</span>}
        >
          {(a) => (
            <span className={styles.comAdorno}>
              <Icone nome="clube" tamanho={16} className={styles.iconePontos} />
              <input
                {...a}
                className={styles.entradaPontos}
                name="pontos"
                type="text"
                inputMode="numeric"
                value={valores.pontos}
                onChange={(e) => mudar('pontos')({ target: { value: e.target.value.replace(/\D/g, '').slice(0, String(PONTOS_MAXIMO).length) } })}
                placeholder="Ex: 12"
                autoComplete="off"
                disabled={enviando}
              />
            </span>
          )}
        </CampoModal>

        <fieldset className={styles.status} disabled={enviando}>
          <legend id={nomeStatus}>Status operacional no totem</legend>
          <div className={styles.radios} role="radiogroup" aria-labelledby={nomeStatus}>
            <label className={styles.radio}>
              <input type="radio" name="ativo" checked={valores.ativo} onChange={() => setValores((v) => ({ ...v, ativo: true }))} />
              Ativo no Totem
            </label>
            <label className={styles.radio}>
              <input type="radio" name="ativo" checked={!valores.ativo} onChange={() => setValores((v) => ({ ...v, ativo: false }))} />
              Inativo / Oculto
            </label>
          </div>
        </fieldset>

        {mensagem && (
          <p className={styles.mensagem} role="alert">
            <Icone nome="alerta" tamanho={16} />
            {mensagem}
          </p>
        )}
      </form>
    </JanelaModal>
  )
}
