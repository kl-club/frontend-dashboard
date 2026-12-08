import { useId } from 'react'
import styles from './CampoModal.module.css'

/**
 * Campo de formulário para janelas modais: rótulo, controle, dica e mensagem de erro, já ligados por
 * aria-describedby. O controle é passado como função: `{(props) => <input {...props} />}` recebe
 * `{ id, 'aria-invalid', 'aria-describedby' }`.
 *
 * `acessorio`: elemento opcional à direita do rótulo (ex.: selo "KL CLUB").
 */
export default function CampoModal({ rotulo, obrigatorio = false, erro, dica, acessorio, className = '', children }) {
  const id = useId()
  const idMensagem = `${id}-msg`
  const mensagem = erro || dica

  return (
    <div className={`${styles.campo} ${className}`}>
      <div className={styles.cabecalho}>
        <label htmlFor={id} className={styles.rotulo}>
          {rotulo}
          {obrigatorio && (
            <span className={styles.obrigatorio} aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
        {acessorio}
      </div>
      {children({
        id,
        'aria-invalid': erro ? true : undefined,
        'aria-describedby': mensagem ? idMensagem : undefined,
        'aria-required': obrigatorio || undefined,
      })}
      {mensagem && (
        <p id={idMensagem} className={erro ? styles.erro : styles.dica} role={erro ? 'alert' : undefined}>
          {mensagem}
        </p>
      )}
    </div>
  )
}
