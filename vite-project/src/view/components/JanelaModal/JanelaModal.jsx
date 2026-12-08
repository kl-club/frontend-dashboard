import { useEffect, useId, useRef } from 'react'
import Icone from '../Icone/Icone.jsx'
import styles from './JanelaModal.module.css'

/**
 * Janela modal sobre <dialog>: `showModal()` prende o foco; Esc e clique no fundo chamam `onFechar`
 * (ignorados enquanto `ocupado`, para não perder um envio em andamento). Monte-a só quando for exibir:
 * ela abre ao montar e o estado interno dos filhos nasce limpo a cada abertura.
 *
 * Slots: `icone` (nome de Icone), `titulo`, `subtitulo`, `children` (corpo) e `rodape` (botões).
 */
export default function JanelaModal({ icone, titulo, subtitulo, children, rodape, onFechar, ocupado = false, largura = 640 }) {
  const ref = useRef(null)
  const idTitulo = useId()

  useEffect(() => {
    const dialogo = ref.current
    if (dialogo && !dialogo.open) dialogo.showModal()
  }, [])

  const tentarFechar = () => {
    if (!ocupado) onFechar()
  }

  return (
    <dialog
      ref={ref}
      className={styles.dialogo}
      style={{ '--largura-modal': `${largura}px` }}
      aria-labelledby={idTitulo}
      onCancel={(e) => {
        e.preventDefault()
        tentarFechar()
      }}
      onClick={(e) => {
        if (e.target === ref.current) tentarFechar()
      }}
    >
      <div className={styles.caixa}>
        <header className={styles.cabecalho}>
          {icone && (
            <span className={styles.icone} aria-hidden="true">
              <Icone nome={icone} tamanho={22} />
            </span>
          )}
          <div className={styles.titulos}>
            <h2 id={idTitulo} className={styles.titulo}>
              {titulo}
            </h2>
            {subtitulo && <p className={styles.subtitulo}>{subtitulo}</p>}
          </div>
          <button type="button" className={styles.fechar} onClick={tentarFechar} aria-label="Fechar" disabled={ocupado}>
            <Icone nome="fechar" tamanho={18} />
          </button>
        </header>
        <div className={styles.corpo}>{children}</div>
        {rodape && <footer className={styles.rodape}>{rodape}</footer>}
      </div>
    </dialog>
  )
}
