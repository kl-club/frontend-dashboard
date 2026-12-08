import { useId, useRef, useState } from 'react'
import { validarNomeCategoria } from '../../../model/entities/produto.js'
import BotaoAcao from '../BotaoAcao/BotaoAcao.jsx'
import CampoModal from '../CampoModal/CampoModal.jsx'
import Icone from '../Icone/Icone.jsx'
import JanelaModal from '../JanelaModal/JanelaModal.jsx'
import styles from './CategoriaModal.module.css'

/**
 * Janela de criação de categoria: só o nome, com "Cancelar" e "Criar categoria".
 * `onCriar(nome)` devolve `{ ok: true }` ou `{ ok: false, mensagem }` (ex.: nome já existente).
 */
export default function CategoriaModal({ onCriar, onFechar }) {
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const campoRef = useRef(null)
  const idFormulario = useId()

  async function enviar(e) {
    e.preventDefault()
    if (enviando) return
    const invalido = validarNomeCategoria(nome)
    if (invalido) {
      setErro(invalido)
      campoRef.current?.focus()
      return
    }

    setEnviando(true)
    const resultado = await onCriar(nome.trim())
    setEnviando(false)

    if (resultado.ok) {
      onFechar()
      return
    }
    setErro(resultado.mensagem)
    campoRef.current?.focus()
  }

  return (
    <JanelaModal
      icone="categoria"
      titulo="Nova categoria"
      subtitulo="Agrupe os produtos do cardápio"
      largura={460}
      onFechar={onFechar}
      ocupado={enviando}
      rodape={
        <>
          <BotaoAcao variante="secundario" onClick={onFechar} desabilitado={enviando}>
            Cancelar
          </BotaoAcao>
          <BotaoAcao tipo="submit" form={idFormulario} carregando={enviando}>
            {!enviando && <Icone nome="check" tamanho={16} />}
            Criar categoria
          </BotaoAcao>
        </>
      }
    >
      <form id={idFormulario} className={styles.formulario} onSubmit={enviar} noValidate>
        <CampoModal rotulo="Nome" obrigatorio erro={erro}>
          {(a) => (
            <input
              {...a}
              ref={campoRef}
              name="nome"
              type="text"
              value={nome}
              onChange={(e) => {
                setNome(e.target.value)
                if (erro) setErro(null)
              }}
              placeholder="Ex: Sucos naturais"
              autoComplete="off"
              autoFocus
              disabled={enviando}
            />
          )}
        </CampoModal>
      </form>
    </JanelaModal>
  )
}
