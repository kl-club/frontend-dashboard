import { useId, useMemo, useRef, useState } from 'react'
import {
  FORMULARIO_VAZIO,
  formatarCodigoProduto,
  produtoParaFormulario,
  validarProduto,
} from '../../../model/entities/produto.js'
import BotaoAcao from '../BotaoAcao/BotaoAcao.jsx'
import CampoModal from '../CampoModal/CampoModal.jsx'
import Icone from '../Icone/Icone.jsx'
import JanelaModal from '../JanelaModal/JanelaModal.jsx'
import ProdutoImagem from '../ProdutoImagem/ProdutoImagem.jsx'
import styles from './ProdutoModal.module.css'

const OPCOES_STATUS = [
  { valor: 'true', rotulo: 'Disponível (Ativo)' },
  { valor: 'false', rotulo: 'Indisponível' },
]

/**
 * Janela de cadastro e edição de produto. Sem `produto` é o cadastro; com `produto` (item da lista da API)
 * é a edição, com os campos já preenchidos.
 *
 * - `categorias`: lista da API ({ idCategoria, nome, ativo }). Só as ativas aparecem para escolha; na edição,
 *   a categoria atual do produto aparece mesmo se estiver inativa.
 * - `onSalvar({ idProduto, corpo, disponibilidade })`: devolve `{ ok: true }` ou `{ ok: false, campos, mensagem }`
 *   (erros por campo vindos da API e/ou mensagem geral).
 */
export default function ProdutoModal({ produto, categorias, onSalvar, onFechar }) {
  const edicao = Boolean(produto)
  const inicial = useMemo(() => (produto ? produtoParaFormulario(produto) : { ...FORMULARIO_VAZIO }), [produto])
  const [valores, setValores] = useState(inicial)
  const [erros, setErros] = useState({})
  const [mensagem, setMensagem] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const formRef = useRef(null)
  const idFormulario = useId()

  const opcoesCategoria = useMemo(() => {
    const lista = (categorias ?? []).filter((c) => c.ativo !== false)
    const atual = produto?.categoria
    if (atual && !lista.some((c) => c.idCategoria === atual.idCategoria)) lista.unshift(atual)
    return lista
  }, [categorias, produto])

  const mudar = (campo) => (e) => {
    const valor = e.target.value
    setValores((v) => ({ ...v, [campo]: valor }))
    if (erros[campo]) setErros((x) => ({ ...x, [campo]: undefined }))
  }

  const mudarFiltrado = (campo, permitido) => (e) => mudar(campo)({ target: { value: e.target.value.replace(permitido, '') } })

  function focarPrimeiroInvalido(mapa) {
    const primeiro = Object.keys(mapa).find((c) => mapa[c] && formRef.current?.elements[c])
    formRef.current?.elements[primeiro]?.focus()
  }

  function limpar() {
    setValores({ ...FORMULARIO_VAZIO })
    setErros({})
    setMensagem(null)
    formRef.current?.elements.nome?.focus()
  }

  async function enviar(e) {
    e.preventDefault()
    if (enviando) return
    const { erros: invalidos, corpo } = validarProduto(valores)
    if (!corpo) {
      setErros(invalidos)
      setMensagem(null)
      focarPrimeiroInvalido(invalidos)
      return
    }

    setEnviando(true)
    setMensagem(null)
    const resultado = await onSalvar({
      idProduto: produto?.idProduto,
      corpo,
      disponibilidade: valores.disponibilidade,
    })
    setEnviando(false)

    if (resultado.ok) {
      onFechar()
      return
    }
    setErros(resultado.campos ?? {})
    setMensagem(resultado.mensagem ?? null)
    focarPrimeiroInvalido(resultado.campos ?? {})
  }

  const semCategorias = Array.isArray(categorias) && opcoesCategoria.length === 0

  return (
    <JanelaModal
      icone={edicao ? 'editar' : 'mais'}
      titulo={edicao ? 'Editar produto' : 'Cadastro de produto'}
      subtitulo={
        edicao
          ? `${formatarCodigoProduto(produto.idProduto)} · altere os dados e salve`
          : 'Preencha os dados e ingredientes para disponibilizar no totem e balcão'
      }
      onFechar={onFechar}
      ocupado={enviando}
      rodape={
        <>
          <BotaoAcao variante="secundario" onClick={edicao ? onFechar : limpar} desabilitado={enviando}>
            {edicao ? 'Cancelar' : 'Limpar'}
          </BotaoAcao>
          <BotaoAcao tipo="submit" form={idFormulario} carregando={enviando}>
            {!enviando && <Icone nome="check" tamanho={16} />}
            {edicao ? 'Salvar alterações' : 'Salvar prato'}
          </BotaoAcao>
        </>
      }
    >
      <form id={idFormulario} ref={formRef} className={styles.formulario} onSubmit={enviar} noValidate>
        <div className={styles.linha2}>
          <CampoModal rotulo="Nome do prato" obrigatorio erro={erros.nome}>
            {(a) => (
              <input
                {...a}
                name="nome"
                type="text"
                value={valores.nome}
                onChange={mudar('nome')}
                placeholder="Ex: Poke Atum & Salmão"
                autoComplete="off"
                autoFocus={!edicao}
                disabled={enviando}
              />
            )}
          </CampoModal>

          <CampoModal
            rotulo="Categoria vinculada"
            obrigatorio
            erro={erros.idCategoria}
            dica={semCategorias ? 'Nenhuma categoria ativa. Crie uma em "Nova categoria".' : undefined}
          >
            {(a) => (
              <select {...a} name="idCategoria" value={valores.idCategoria} onChange={mudar('idCategoria')} disabled={enviando || semCategorias}>
                <option value="">{categorias ? 'Selecione...' : 'Carregando...'}</option>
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

        <div className={styles.linha3}>
          <CampoModal rotulo="Preço (R$)" obrigatorio erro={erros.preco}>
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
            rotulo="Pontos"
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
                  placeholder="+10"
                  autoComplete="off"
                  disabled={enviando}
                />
                <span className={styles.sufixo} aria-hidden="true">
                  pts
                </span>
              </span>
            )}
          </CampoModal>

          <CampoModal rotulo="Status operacional" obrigatorio>
            {(a) => (
              <select
                {...a}
                name="disponibilidade"
                value={String(valores.disponibilidade)}
                onChange={(e) => setValores((v) => ({ ...v, disponibilidade: e.target.value === 'true' }))}
                disabled={enviando}
              >
                {OPCOES_STATUS.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.rotulo}
                  </option>
                ))}
              </select>
            )}
          </CampoModal>
        </div>

        <div className={styles.imagem}>
          <span className={styles.previa}>
            <ProdutoImagem key={valores.imagem.trim()} url={valores.imagem.trim()} nome={valores.nome} tamanho={72} />
          </span>
          <CampoModal
            className={styles.imagemCampo}
            rotulo="Foto do prato (link da imagem)"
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
              placeholder="Descreva o prato em uma ou duas frases..."
              disabled={enviando}
            />
          )}
        </CampoModal>

        <CampoModal rotulo="Ingredientes" erro={erros.ingredientes}>
          {(a) => (
            <textarea
              {...a}
              name="ingredientes"
              rows={2}
              value={valores.ingredientes}
              onChange={mudar('ingredientes')}
              placeholder="Liste a composição e a gramatura, ex.: salmão 80 g, avocado, edamame, quinoa..."
              disabled={enviando}
            />
          )}
        </CampoModal>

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
