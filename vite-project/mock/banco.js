// Prepara o db.json local a partir do db.example.json.
// O db.json fica fora do git (.gitignore): edite-o à vontade para testar valores.
//
// Uso direto (restaurar o estado inicial):  npm run db:reset

import { copyFileSync, existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const CAMINHO_EXEMPLO = resolve(RAIZ, 'db.example.json')
export const CAMINHO_DB = resolve(RAIZ, 'db.json')

function temDashboard(caminho) {
  try {
    return Boolean(JSON.parse(readFileSync(caminho, 'utf8')).dashboard)
  } catch {
    return false
  }
}

/** Cria o db.json se faltar (ou se for de uma versão antiga, sem a chave `dashboard`). */
export function prepararBanco({ resetar = false } = {}) {
  if (resetar || !existsSync(CAMINHO_DB) || !temDashboard(CAMINHO_DB)) {
    copyFileSync(CAMINHO_EXEMPLO, CAMINHO_DB)
  }
  return CAMINHO_DB
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  prepararBanco({ resetar: true })
  console.log('db.json restaurado a partir do db.example.json')
}
