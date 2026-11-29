// Mock do dashboard (GET /pedidos/dashboard/*), servido a partir do db.json.
// Mesmas rotas, parâmetros e formato de resposta do backend, mas aceitando os 5 períodos
// (HOJE, ONTEM, SEMANA, MES, ANO). Quando o backend aceitar `periodo`, basta remover
// VITE_DASHBOARD_API_URL do .env: o front passa a consumir a API real, sem outra mudança.
//
//   npm run api       sobe o mock em http://localhost:3001
//   ?_delay=800       atrasa a resposta (ms); ?_erro=500 simula uma falha

import { readFileSync } from 'node:fs'
import jsonServer from 'json-server'
import { CAMINHO_DB, prepararBanco } from './banco.js'

const PORTA = Number(process.env.PORT ?? 3001)
const PERIODOS = ['HOJE', 'ONTEM', 'SEMANA', 'MES', 'ANO']

prepararBanco()

/** Lê o db.json a cada requisição: editar o arquivo vale na hora, sem reiniciar. */
const lerDashboard = () => JSON.parse(readFileSync(CAMINHO_DB, 'utf8')).dashboard

/** Erro no formato ProblemDetail do backend. */
function erro(req, res, status, codigo, detail) {
  return res.status(status).json({ title: status === 400 ? 'Bad Request' : 'Erro', status, detail, instance: req.path, codigo })
}

function inteiro(valor, padrao) {
  if (valor === undefined || valor === '') return padrao
  const n = Number(valor)
  return Number.isInteger(n) ? n : NaN
}

/** Valida `periodo` e devolve o bloco do período, ou responde 400. */
function periodoDe(req, res) {
  const periodo = String(req.query.periodo ?? '').toUpperCase()
  if (!PERIODOS.includes(periodo)) {
    erro(req, res, 400, 'PARAMETRO_INVALIDO', `O período é inválido. Use: ${PERIODOS.join(', ')}`)
    return null
  }
  return lerDashboard()[periodo]
}

/** Página da tabela. O db.json guarda só algumas linhas-modelo; elas se repetem até `total`. */
function paginaDaTabela({ total, base }, pagina, tamanho) {
  const inicio = (pagina - 1) * tamanho
  const fim = Math.min(inicio + tamanho, total)
  const conteudo = []
  for (let i = inicio; i < fim; i += 1) {
    const modelo = base[i % base.length]
    conteudo.push({ ...modelo, idPedido: modelo.idPedido - Math.floor(i / base.length) * base.length })
  }
  return { conteudo, pagina, tamanho, total, totalPaginas: Math.ceil(total / tamanho) }
}

const app = jsonServer.create()
app.use(jsonServer.defaults({ logger: true }))

// Simulação de falhas: ?_delay=600 e ?_erro=500
app.use((req, res, next) => {
  const atraso = Number(req.query._delay)
  const status = Number(req.query._erro)
  delete req.query._delay
  delete req.query._erro
  const seguir = () => (status >= 400 && status <= 599 ? erro(req, res, status, 'ERRO_SIMULADO', `Erro ${status} simulado pelo mock.`) : next())
  if (atraso > 0) setTimeout(seguir, Math.min(atraso, 30_000))
  else seguir()
})

app.get('/pedidos/dashboard/kpis', (req, res) => {
  const dados = periodoDe(req, res)
  if (dados) res.json(dados.kpis)
})

app.get('/pedidos/dashboard/tabela', (req, res) => {
  const dados = periodoDe(req, res)
  if (!dados) return
  const pagina = inteiro(req.query.pagina, 1)
  const tamanho = inteiro(req.query.tamanho, 10)
  if (!(pagina >= 1) || !(tamanho >= 1 && tamanho <= 50)) {
    return erro(req, res, 400, 'PARAMETRO_INVALIDO', 'A paginação é inválida (pagina ≥ 1, 1 ≤ tamanho ≤ 50)')
  }
  return res.json(paginaDaTabela(dados.tabela, pagina, tamanho))
})

app.get('/pedidos/dashboard/pagamentos', (req, res) => {
  const dados = periodoDe(req, res)
  if (dados) res.json(dados.pagamentos)
})

app.get('/pedidos/dashboard/produtos-mais-vendidos', (req, res) => {
  const dados = periodoDe(req, res)
  if (dados) res.json(dados.produtos)
})

app.use((req, res) => erro(req, res, 404, 'ROTA_NAO_ENCONTRADA', 'Rota inexistente no mock do dashboard.'))

app.listen(PORTA, () => {
  console.log(`Mock do dashboard em http://localhost:${PORTA} (dados: db.json)`)
})
