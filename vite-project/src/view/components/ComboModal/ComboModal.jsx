import { useId, useMemo, useRef, useState } from 'react'
import {
  MAX_PRODUTOS_COMBO,
  QUANTIDADE_MAXIMA,
  UNIDADES_MINIMAS,
  calcularEconomia,
  comboParaFormulario,
  contarUnidades,
  formatarCodigoCombo,
  formularioComboVazio,
  indisponiveisEscolhidos,
  novaLinha,
  produtosParaLinha,
  referenciaAvulsa,
  validarCombo,
} from '../../../model/entities/combo.js'
import { formatarInteiro, formatarMoeda } from '../../../model/entities/pedido.js'
import { lerPreco } from '../../../model/entities/produto.js'
import BotaoAcao from '../BotaoAcao/BotaoAcao.jsx'
import CampoModal from '../CampoModal/CampoModal.jsx'
import Icone from '../Icone/Icone.jsx'
import JanelaModal from '../JanelaModal/JanelaModal.jsx'
import ProdutoImagem from '../ProdutoImagem/ProdutoImagem.jsx'
import styles from './ComboModal.module.css'

/** "R$ 3,10 (13%)" para a economia; valores negativos aparecem sem sinal (o texto diz "acima"). */
function textoEconomia(economia) {
  return `${formatarMoeda(Math.abs(economia.valor))} (${Math.abs(economia.percentual)}%)`
}

/**
 * Janela de cadastro e edição de combo. Sem `combo` é o cadastro (categoria "Combos" pré-selecionada, se
 * existir); com `combo` (item da API) é a edição, com a composição atual.
 *
 * - `produtos` e `categorias`: blocos da API ({ status, data, error }). Na composição, cada produto aparece uma
 *   vez; os indisponíveis podem ser escolhidos, com aviso de que o combo não vende até eles voltarem.
 * - Abaixo da composição, a referência do preço avulso e a economia do cliente (só informativas).
 * - `onSalvar({ idCombo, corpo, ativo })`: devolve `{ ok: true }` ou `{ ok: false, campos, mensagem }`.
 */
export default function ComboModal({ combo, produtos, categorias, onTentarProdutos, onTentarCategorias, onSalvar, onFechar }) {
  const edicao = Boolean(combo)
  const [valores, setValores] = useState(() => (combo ? comboParaFormulario(combo) : formularioComboVazio(categorias.data)))
  const [categoriaTocada, setCategoriaTocada] = useState(edicao)
  const [erros, setErros] = useState({})
  const [mensagem, setMensagem] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const formRef = useRef(null)
  const idFormulario = useId()
  const nomeStatus = useId()
  const nomeComposicao = useId()

  // Categorias chegaram depois de abrir o cadastro: pré-seleciona "Combos" se o admin ainda não escolheu.
  const [categoriasVistas, setCategoriasVistas] = useState(categorias.data)
  if (categorias.data !== categoriasVistas) {
    setCategoriasVistas(categorias.data)
    if (!categoriaTocada && !valores.idCategoria) {
      const vazio = formularioComboVazio(categorias.data)
      if (vazio.idCategoria) setValores((v) => ({ ...v, idCategoria: vazio.idCategoria }))
    }
  }

  const opcoesCategoria = useMemo(() => {
    const lista = (categorias.data ?? []).filter((c) => c.ativo !== false)
    const atual = combo?.categoria
    if (atual && !lista.some((c) => c.idCategoria === atual.idCategoria)) lista.unshift(atual)
    return lista
  }, [categorias.data, combo])

  // Na edição, produtos da composição que sumiram da lista (não deveria acontecer: não há exclusão) continuam
  // visíveis com os dados que o combo trouxe.
  const todosProdutos = useMemo(() => {
    const lista = [...(produtos.data ?? [])]
    for (const cp of combo?.produtos ?? []) {
      if (cp.produto && !lista.some((p) => p.idProduto === cp.produto.idProduto)) lista.push(cp.produto)
    }
    return lista
  }, [produtos.data, combo])

  const linhas = valores.linhas
  const unidades = contarUnidades(linhas)
  const avulso = useMemo(() => referenciaAvulsa(linhas, todosProdutos), [linhas, todosProdutos])
  const economia = calcularEconomia(lerPreco(valores.preco), avulso)
  const indisponiveis = useMemo(() => indisponiveisEscolhidos(linhas, todosProdutos), [linhas, todosProdutos])

  const carregandoProdutos = produtos.status === 'loading'
  const erroProdutos = produtos.status === 'error'
  const erroCategorias = categorias.status === 'error'
  const semCategorias = categorias.status === 'success' && opcoesCategoria.length === 0

  function limparErro(chave) {
    if (erros[chave]) setErros((x) => ({ ...x, [chave]: undefined }))
  }

  const mudar = (campo) => (e) => {
    const valor = e.target.value
    setValores((v) => ({ ...v, [campo]: valor }))
    if (campo === 'idCategoria') setCategoriaTocada(true)
    limparErro(campo)
  }

  const mudarFiltrado = (campo, proibido) => (e) => mudar(campo)({ target: { value: e.target.value.replace(proibido, '') } })

  function mudarLinha(chave, campo, valor) {
    setValores((v) => ({ ...v, linhas: v.linhas.map((l) => (l.chave === chave ? { ...l, [campo]: valor } : l)) }))
    setErros((x) => {
      if (!x.linhas?.[chave] && !x.produtos) return x
      const { [chave]: _removido, ...resto } = x.linhas ?? {}
      return { ...x, produtos: undefined, linhas: Object.keys(resto).length > 0 ? resto : undefined }
    })
  }

  function adicionarLinha() {
    const linha = novaLinha()
    setValores((v) => ({ ...v, linhas: [...v.linhas, linha] }))
    limparErro('produtos')
    // Foca o produto da linha nova depois de renderizar.
    requestAnimationFrame(() => formRef.current?.elements[`produto-${linha.chave}`]?.focus())
  }

  function removerLinha(chave) {
    setValores((v) => ({ ...v, linhas: v.linhas.filter((l) => l.chave !== chave) }))
    setErros((x) => {
      const { [chave]: _removido, ...resto } = x.linhas ?? {}
      return { ...x, produtos: undefined, linhas: Object.keys(resto).length > 0 ? resto : undefined }
    })
  }

  function focarPrimeiroInvalido(mapa) {
    const ordem = ['nome', 'idCategoria', 'preco', 'pontuacao', 'imagem', 'descricao']
    const campo = ordem.find((c) => mapa[c])
    if (campo) {
      formRef.current?.elements[campo]?.focus()
      return
    }
    const chaveLinha = linhas.find((l) => mapa.linhas?.[l.chave])?.chave
    if (chaveLinha) {
      formRef.current?.elements[`produto-${chaveLinha}`]?.focus()
      return
    }
    if (mapa.produtos) formRef.current?.querySelector(`.${styles.adicionar}`)?.focus()
  }

  async function enviar(e) {
    e.preventDefault()
    if (enviando) return
    const { erros: invalidos, corpo } = validarCombo(valores)
    if (!corpo) {
      setErros(invalidos)
      setMensagem(null)
      focarPrimeiroInvalido(invalidos)
      return
    }

    setEnviando(true)
    setMensagem(null)
    const resultado = await onSalvar({ idCombo: combo?.idCombo, corpo, ativo: valores.ativo })
    setEnviando(false)

    if (resultado.ok) {
      onFechar()
      return
    }
    setErros(resultado.campos ?? {})
    setMensagem(resultado.mensagem ?? null)
    // Os campos ainda estão desabilitados (enviando) neste render: foca depois de reabilitar.
    requestAnimationFrame(() => focarPrimeiroInvalido(resultado.campos ?? {}))
  }

  let dicaCategoria
  if (semCategorias) dicaCategoria = 'Nenhuma categoria ativa. Crie uma no Cardápio, em "Nova categoria".'
  else if (!edicao && !categoriaTocada && valores.idCategoria) dicaCategoria = 'Sugerida: a categoria "Combos" do cardápio.'

  return (
    <JanelaModal
      icone={edicao ? 'editar' : 'sacola'}
      titulo={edicao ? 'Editar combo' : 'Cadastro de combo'}
      subtitulo={
        edicao
          ? `${formatarCodigoCombo(combo.idCombo)} · altere os dados ou a composição (pedidos já feitos não mudam)`
          : 'Monte um pacote de produtos do cardápio com preço e pontos próprios para vender no totem.'
      }
      largura={720}
      onFechar={onFechar}
      ocupado={enviando}
      rodape={
        <>
          <BotaoAcao variante="secundario" onClick={onFechar} desabilitado={enviando}>
            Cancelar
          </BotaoAcao>
          <BotaoAcao tipo="submit" form={idFormulario} carregando={enviando} desabilitado={erroProdutos || carregandoProdutos}>
            {!enviando && <Icone nome="check" tamanho={16} />}
            {edicao ? 'Salvar alterações' : 'Salvar combo'}
          </BotaoAcao>
        </>
      }
    >
      <form id={idFormulario} ref={formRef} className={styles.formulario} onSubmit={enviar} noValidate>
        <div className={styles.linha2}>
          <CampoModal rotulo="Nome do combo" obrigatorio erro={erros.nome}>
            {(a) => (
              <input
                {...a}
                name="nome"
                type="text"
                value={valores.nome}
                onChange={mudar('nome')}
                placeholder="Ex: Combo Tapioca + Suco"
                autoComplete="off"
                autoFocus={!edicao}
                disabled={enviando}
              />
            )}
          </CampoModal>

          <CampoModal rotulo="Categoria" obrigatorio erro={erros.idCategoria} dica={dicaCategoria}>
            {(a) => (
              <select
                {...a}
                name="idCategoria"
                value={valores.idCategoria}
                onChange={mudar('idCategoria')}
                disabled={enviando || semCategorias || categorias.status === 'loading' || erroCategorias}
              >
                <option value="">{categorias.status === 'loading' ? 'Carregando...' : 'Selecione...'}</option>
                {opcoesCategoria.map((c) => (
                  <option key={c.idCategoria} value={c.idCategoria}>
                    {c.nome}
                    {c.ativo === false ? ' (inativa)' : ''}
                  </option>
                ))}
              </select>
            )}
          </CampoModal>
        </div>

        {erroCategorias && (
          <p className={styles.mensagem} role="alert">
            <Icone nome="alerta" tamanho={16} />
            {categorias.error?.message ?? 'Não foi possível carregar as categorias.'}
            <button type="button" className={styles.tentar} onClick={onTentarCategorias}>
              Tentar novamente
            </button>
          </p>
        )}

        <div className={styles.linha2}>
          <CampoModal rotulo="Preço do combo (R$)" obrigatorio erro={erros.preco}>
            {(a) => (
              <span className={styles.comAdorno}>
                <span className={styles.prefixo} aria-hidden="true">
                  R$
                </span>
                <input
                  {...a}
                  className={styles.entradaPreco}
                  name="preco"
                  type="text"
                  inputMode="decimal"
                  value={valores.preco}
                  onChange={mudarFiltrado('preco', /[^\d.,]/g)}
                  placeholder="0,00"
                  autoComplete="off"
                  disabled={enviando}
                />
              </span>
            )}
          </CampoModal>

          <CampoModal
            rotulo="Pontos ganhos"
            obrigatorio
            erro={erros.pontuacao}
            acessorio={
              <span className={styles.seloClube}>
                <Icone nome="clube" tamanho={12} />
                KL CLUB
              </span>
            }
          >
            {(a) => (
              <span className={styles.comAdorno}>
                <input
                  {...a}
                  className={styles.entradaPontos}
                  name="pontuacao"
                  type="text"
                  inputMode="numeric"
                  value={valores.pontuacao}
                  onChange={mudarFiltrado('pontuacao', /\D/g)}
                  placeholder="+20"
                  autoComplete="off"
                  disabled={enviando}
                />
                <span className={styles.sufixo} aria-hidden="true">
                  pts
                </span>
              </span>
            )}
          </CampoModal>
        </div>

        <fieldset className={styles.composicao} disabled={enviando} aria-describedby={`${nomeComposicao}-dica`}>
          <legend>
            Produtos do combo <span aria-hidden="true">*</span>
          </legend>
          <p id={`${nomeComposicao}-dica`} className={styles.composicaoDica}>
            Cada produto entra uma vez, com quantidade de 1 a {QUANTIDADE_MAXIMA}. O combo precisa somar pelo menos{' '}
            {UNIDADES_MINIMAS} unidades.
          </p>

          <ul className={styles.linhas}>
            {linhas.map((linha, i) => {
              const opcoes = produtosParaLinha(todosProdutos, linhas, linha.chave)
              const erroLinha = erros.linhas?.[linha.chave]
              return (
                <li key={linha.chave} className={styles.linhaProduto}>
                  <CampoModal rotulo={`Produto ${i + 1}`} erro={erroLinha}>
                    {(a) => (
                      <select
                        {...a}
                        name={`produto-${linha.chave}`}
                        value={linha.idProduto}
                        onChange={(e) => mudarLinha(linha.chave, 'idProduto', e.target.value)}
                        disabled={enviando || carregandoProdutos || erroProdutos}
                      >
                        <option value="">{carregandoProdutos ? 'Carregando...' : 'Selecione um produto...'}</option>
                        {opcoes.map((p) => (
                          <option key={p.idProduto} value={p.idProduto}>
                            {p.nome} · {formatarMoeda(Number(p.preco))}
                            {p.disponibilidade === false ? ' (indisponível)' : ''}
                          </option>
                        ))}
                      </select>
                    )}
                  </CampoModal>
                  <CampoModal rotulo="Qtd.">
                    {(a) => (
                      <input
                        {...a}
                        aria-invalid={erroLinha ? true : undefined}
                        name={`quantidade-${linha.chave}`}
                        type="text"
                        inputMode="numeric"
                        value={linha.quantidade}
                        onChange={(e) => mudarLinha(linha.chave, 'quantidade', e.target.value.replace(/\D/g, '').slice(0, 2))}
                        autoComplete="off"
                        disabled={enviando}
                      />
                    )}
                  </CampoModal>
                  <button
                    type="button"
                    className={styles.remover}
                    onClick={() => removerLinha(linha.chave)}
                    disabled={enviando || linhas.length === 1}
                    aria-label={`Remover produto ${i + 1}`}
                    title="Remover produto"
                  >
                    <Icone nome="fechar" tamanho={16} />
                  </button>
                </li>
              )
            })}
          </ul>

          <button type="button" className={styles.adicionar} onClick={adicionarLinha} disabled={enviando || linhas.length >= MAX_PRODUTOS_COMBO}>
            <Icone nome="mais" tamanho={16} />
            Adicionar produto
          </button>

          {erros.produtos && (
            <p className={styles.erroComposicao} role="alert">
              {erros.produtos}
            </p>
          )}

          {erroProdutos && (
            <p className={styles.mensagem} role="alert">
              <Icone nome="alerta" tamanho={16} />
              {produtos.error?.message ?? 'Não foi possível carregar os produtos.'}
              <button type="button" className={styles.tentar} onClick={onTentarProdutos}>
                Tentar novamente
              </button>
            </p>
          )}

          {avulso && (
            <p className={styles.referencia} aria-live="polite">
              <span>
                <strong className="tabular">{formatarInteiro(unidades)}</strong> {unidades === 1 ? 'unidade' : 'unidades'}
              </span>
              <span>
                Avulso: <strong className="tabular">{formatarMoeda(avulso.preco)}</strong> ·{' '}
                <span className="tabular">{formatarInteiro(avulso.pontos)} pts</span>
              </span>
              {economia && economia.valor > 0 && (
                <span className={`${styles.economia} tabular`}>Cliente economiza {textoEconomia(economia)}</span>
              )}
              {economia && economia.valor < 0 && (
                <span className={`${styles.acimaAvulso} tabular`}>Combo {textoEconomia(economia)} acima do avulso</span>
              )}
              {economia && economia.valor === 0 && <span>Mesmo preço do avulso</span>}
            </p>
          )}

          {indisponiveis.length > 0 && (
            <p className={styles.avisoIndisponivel}>
              <Icone nome="alerta" tamanho={14} />
              {indisponiveis.join(', ')} {indisponiveis.length === 1 ? 'está indisponível' : 'estão indisponíveis'} no
              cardápio: o combo não será vendido no totem até {indisponiveis.length === 1 ? 'ele voltar' : 'eles voltarem'}.
            </p>
          )}
        </fieldset>

        <div className={styles.imagem}>
          <span className={styles.previa}>
            <ProdutoImagem key={valores.imagem.trim()} url={valores.imagem.trim()} nome={valores.nome} tamanho={72} />
          </span>
          <CampoModal
            className={styles.imagemCampo}
            rotulo="Foto do combo (link da imagem)"
            erro={erros.imagem}
            dica="Cole o endereço de uma imagem PNG, JPG ou WEBP, de preferência quadrada (1:1). Opcional."
          >
            {(a) => (
              <input
                {...a}
                name="imagem"
                type="url"
                value={valores.imagem}
                onChange={mudar('imagem')}
                placeholder="https://..."
                autoComplete="off"
                spellCheck={false}
                disabled={enviando}
              />
            )}
          </CampoModal>
        </div>

        <CampoModal rotulo="Descrição" erro={erros.descricao}>
          {(a) => (
            <textarea
              {...a}
              name="descricao"
              rows={2}
              value={valores.descricao}
              onChange={mudar('descricao')}
              placeholder="Descreva o combo em uma ou duas frases... (opcional)"
              disabled={enviando}
            />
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
